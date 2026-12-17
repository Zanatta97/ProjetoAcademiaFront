import { ApiError, NetworkError } from '@/lib/http/ApiError';
import { apiRequest, buildQueryString, getApiBaseUrl } from '@/lib/http/client';

const mockSignOut = jest.fn<Promise<void>, []>();
const mockTokens = { accessToken: null as string | null, refreshToken: null as string | null };

jest.mock('@/lib/auth/authStore', () => ({
  useAuthStore: { getState: () => ({ signOut: mockSignOut }) },
}));

jest.mock('@/lib/auth/tokenStorage', () => ({
  getAccessToken: jest.fn(async () => mockTokens.accessToken),
  getRefreshToken: jest.fn(async () => mockTokens.refreshToken),
  saveTokens: jest.fn(async (tokens: { accessToken: string; refreshToken: string }) => {
    mockTokens.accessToken = tokens.accessToken;
    mockTokens.refreshToken = tokens.refreshToken;
  }),
}));

const BASE_URL = 'https://api.teste.local';

interface FakeResponseInit {
  status: number;
  body?: unknown;
}

function fakeResponse({ status, body }: FakeResponseInit): Response {
  const text = body === undefined ? '' : JSON.stringify(body);
  return {
    ok: status >= 200 && status < 300,
    status,
    text: async () => text,
  } as Response;
}

const fetchMock = jest.fn<Promise<Response>, [string, RequestInit]>();

function headersOf(call: [string, RequestInit] | undefined): Record<string, string> {
  return (call?.[1].headers ?? {}) as Record<string, string>;
}

function calledUrls(): string[] {
  return fetchMock.mock.calls.map(([url]) => url);
}

beforeEach(() => {
  process.env.EXPO_PUBLIC_API_URL = `${BASE_URL}/`;
  mockTokens.accessToken = 'token-antigo';
  mockTokens.refreshToken = 'refresh-1';
  mockSignOut.mockReset().mockResolvedValue(undefined);
  fetchMock.mockReset();
  globalThis.fetch = fetchMock as unknown as typeof fetch;
});

describe('getApiBaseUrl', () => {
  it('remove a barra final', () => {
    expect(getApiBaseUrl()).toBe(BASE_URL);
  });

  it('avisa com clareza quando EXPO_PUBLIC_API_URL não está definido', () => {
    process.env.EXPO_PUBLIC_API_URL = '';

    expect(() => getApiBaseUrl()).toThrow(/EXPO_PUBLIC_API_URL não está definido/);
  });
});

describe('buildQueryString', () => {
  it('ignora null e undefined e codifica os valores', () => {
    expect(
      buildQueryString({
        search: 'supino reto',
        muscleGroup: null,
        page: 2,
        includeArchived: false,
        pageSize: undefined,
      }),
    ).toBe('?search=supino%20reto&page=2&includeArchived=false');
  });

  it('sem valores, não gera "?"', () => {
    expect(buildQueryString({ a: null })).toBe('');
    expect(buildQueryString(undefined)).toBe('');
  });
});

describe('apiRequest', () => {
  it('envia o bearer token, a query string e o corpo em JSON', async () => {
    fetchMock.mockResolvedValueOnce(fakeResponse({ status: 200, body: { id: '1' } }));

    const result = await apiRequest<{ id: string }>('POST', '/api/workouts', {
      body: { name: 'Treino A' },
      query: { includeArchived: true, search: null },
    });

    expect(result).toEqual({ id: '1' });
    const [url, init] = fetchMock.mock.calls[0]!;
    expect(url).toBe(`${BASE_URL}/api/workouts?includeArchived=true`);
    expect(init.method).toBe('POST');
    expect(init.body).toBe(JSON.stringify({ name: 'Treino A' }));
    expect(headersOf(fetchMock.mock.calls[0])).toMatchObject({
      Authorization: 'Bearer token-antigo',
      'Content-Type': 'application/json',
      Accept: 'application/json',
    });
  });

  it('com auth: false, não envia o token', async () => {
    fetchMock.mockResolvedValueOnce(fakeResponse({ status: 200 }));

    await apiRequest('POST', '/api/auth/register', { body: {}, auth: false });

    expect(headersOf(fetchMock.mock.calls[0]).Authorization).toBeUndefined();
  });

  it('201 (CreatedAtAction) devolve o recurso criado do corpo', async () => {
    const created = { id: 42, userId: 'u1', entryDate: '2026-12-05', weight: 82.5 };
    fetchMock.mockResolvedValueOnce(fakeResponse({ status: 201, body: created }));

    const result = await apiRequest<typeof created>('POST', '/api/weight-entries', {
      body: { entryDate: '2026-12-05', weight: 82.5 },
    });

    expect(result).toEqual(created);
  });

  it('204 e corpo vazio viram undefined', async () => {
    fetchMock
      .mockResolvedValueOnce(fakeResponse({ status: 204 }))
      .mockResolvedValueOnce(fakeResponse({ status: 200 }));

    await expect(apiRequest('DELETE', '/api/weight-entries/1')).resolves.toBeUndefined();
    await expect(
      apiRequest('POST', '/api/auth/register', { auth: false }),
    ).resolves.toBeUndefined();
  });

  it('erro HTTP vira ApiError com o ProblemDetails', async () => {
    fetchMock.mockResolvedValueOnce(
      fakeResponse({ status: 404, body: { status: 404, detail: 'Ficha não encontrada.' } }),
    );

    const error = await apiRequest('GET', '/api/workouts/9').catch((e: unknown) => e);

    expect(error).toBeInstanceOf(ApiError);
    expect((error as ApiError).status).toBe(404);
    expect((error as ApiError).problem.detail).toBe('Ficha não encontrada.');
  });

  it('falha de rede vira NetworkError', async () => {
    fetchMock.mockRejectedValueOnce(new TypeError('Network request failed'));

    const error = await apiRequest('GET', '/api/profile').catch((e: unknown) => e);

    expect(error).toBeInstanceOf(NetworkError);
    expect((error as NetworkError).reason).toBe('offline');
  });

  it('tempo esgotado vira NetworkError de timeout', async () => {
    fetchMock.mockImplementationOnce(
      (_url, init) =>
        new Promise((_resolve, reject) => {
          init.signal?.addEventListener('abort', () => {
            const abort = new Error('Aborted');
            abort.name = 'AbortError';
            reject(abort);
          });
        }),
    );

    const error = await apiRequest('GET', '/api/profile', { timeoutMs: 10 }).catch(
      (e: unknown) => e,
    );

    expect(error).toBeInstanceOf(NetworkError);
    expect((error as NetworkError).reason).toBe('timeout');
  });

  describe('401 e refresh', () => {
    /** API fake: aceita só `token-novo`; o refresh responde com `refreshStatus`. */
    function serveApi(refreshStatus: number | 'offline' = 200) {
      fetchMock.mockImplementation(async (url, init) => {
        if (url.endsWith('/api/auth/refresh')) {
          if (refreshStatus === 'offline') {
            throw new TypeError('Network request failed');
          }
          // Dá tempo para a segunda requisição chegar enquanto o refresh está no ar.
          await new Promise((resolve) => setTimeout(resolve, 5));
          return fakeResponse(
            refreshStatus === 200
              ? {
                  status: 200,
                  body: {
                    tokenType: 'Bearer',
                    accessToken: 'token-novo',
                    expiresIn: 3600,
                    refreshToken: 'refresh-2',
                  },
                }
              : { status: refreshStatus },
          );
        }

        const auth = (init.headers as Record<string, string>).Authorization;
        return auth === 'Bearer token-novo'
          ? fakeResponse({ status: 200, body: { url } })
          : fakeResponse({ status: 401 });
      });
    }

    it('renova o token e repete a requisição', async () => {
      serveApi();

      const result = await apiRequest<{ url: string }>('GET', '/api/profile');

      expect(result.url).toBe(`${BASE_URL}/api/profile`);
      expect(calledUrls()).toEqual([
        `${BASE_URL}/api/profile`,
        `${BASE_URL}/api/auth/refresh`,
        `${BASE_URL}/api/profile`,
      ]);
      expect(fetchMock.mock.calls[1]![1].body).toBe(JSON.stringify({ refreshToken: 'refresh-1' }));
      expect(mockTokens.accessToken).toBe('token-novo');
    });

    it('duas requisições com 401 ao mesmo tempo fazem um só refresh', async () => {
      serveApi();

      const [profile, workouts] = await Promise.all([
        apiRequest<{ url: string }>('GET', '/api/profile'),
        apiRequest<{ url: string }>('GET', '/api/workouts'),
      ]);

      expect(profile.url).toBe(`${BASE_URL}/api/profile`);
      expect(workouts.url).toBe(`${BASE_URL}/api/workouts`);
      expect(calledUrls().filter((url) => url.endsWith('/api/auth/refresh'))).toHaveLength(1);
    });

    it.each([401, 400])('refresh recusado (%i) encerra a sessão', async (status) => {
      serveApi(status);

      const error = await apiRequest('GET', '/api/profile').catch((e: unknown) => e);

      expect(error).toBeInstanceOf(ApiError);
      expect((error as ApiError).status).toBe(401);
      expect(mockSignOut).toHaveBeenCalledTimes(1);
    });

    it('refresh sem rede mantém a sessão e propaga NetworkError', async () => {
      serveApi('offline');

      const error = await apiRequest('GET', '/api/profile').catch((e: unknown) => e);

      expect(error).toBeInstanceOf(NetworkError);
      expect(mockSignOut).not.toHaveBeenCalled();
      expect(mockTokens.refreshToken).toBe('refresh-1');
    });

    it('sem refresh token, encerra a sessão sem chamar o refresh', async () => {
      mockTokens.refreshToken = null;
      serveApi();

      await expect(apiRequest('GET', '/api/profile')).rejects.toBeInstanceOf(ApiError);
      expect(mockSignOut).toHaveBeenCalledTimes(1);
      expect(calledUrls()).toEqual([`${BASE_URL}/api/profile`]);
    });

    it('401 em requisição sem auth não tenta refresh', async () => {
      serveApi();

      await expect(
        apiRequest('POST', '/api/auth/login', { body: {}, auth: false }),
      ).rejects.toBeInstanceOf(ApiError);
      expect(calledUrls()).toEqual([`${BASE_URL}/api/auth/login`]);
      expect(mockSignOut).not.toHaveBeenCalled();
    });
  });
});
