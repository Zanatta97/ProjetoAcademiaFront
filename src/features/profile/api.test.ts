import { ApiError, NetworkError } from '@/lib/http/ApiError';
import { apiRequest } from '@/lib/http/client';

import { getBmi, getProfile } from './api';
import type { UserProfileBmiResponse, UserProfileResponse } from './types';

jest.mock('@/lib/http/client', () => ({ apiRequest: jest.fn() }));

const requestMock = jest.mocked(apiRequest);

const defaultProfile: UserProfileResponse = {
  userId: 'u1',
  name: null,
  heightCm: null,
  weeklyCardioGoalMinutes: 0,
  defaultRestTimeSeconds: 90,
  timeZone: 'America/Sao_Paulo',
};

beforeEach(() => {
  requestMock.mockReset();
});

describe('getProfile', () => {
  it('devolve o perfil da API, inclusive os padrões de quem nunca salvou', async () => {
    requestMock.mockResolvedValueOnce(defaultProfile);

    await expect(getProfile()).resolves.toEqual(defaultProfile);
    expect(requestMock).toHaveBeenCalledWith('GET', '/api/profile', { signal: undefined });
  });

  it('erro da API sobe (não há mais "sem perfil")', async () => {
    requestMock.mockRejectedValueOnce(new ApiError(404, { status: 404 }));

    await expect(getProfile()).rejects.toBeInstanceOf(ApiError);
  });
});

describe('getBmi', () => {
  it('devolve o IMC calculado pela API', async () => {
    const bmi: UserProfileBmiResponse = {
      lastWeightDate: '2026-12-04',
      lastWeightKg: 82.5,
      bmi: 25.46,
    };
    requestMock.mockResolvedValueOnce(bmi);

    await expect(getBmi()).resolves.toEqual(bmi);
    expect(requestMock).toHaveBeenCalledWith('GET', '/api/profile/bmi', { signal: undefined });
  });

  it('404 (sem perfil ou sem peso) vira null', async () => {
    requestMock.mockRejectedValueOnce(new ApiError(404, { status: 404, title: 'Não encontrado' }));

    await expect(getBmi()).resolves.toBeNull();
  });

  it('400 (perfil sem altura, DomainException) vira null', async () => {
    requestMock.mockRejectedValueOnce(
      new ApiError(400, { status: 400, title: 'Regra de Negócio Violada' }),
    );

    await expect(getBmi()).resolves.toBeNull();
  });

  it.each([
    ['500', new ApiError(500, { status: 500 })],
    ['falha de rede', new NetworkError('offline')],
  ])('%s sobe', async (_label, error) => {
    requestMock.mockRejectedValueOnce(error);

    await expect(getBmi()).rejects.toBe(error);
  });
});
