import { ApiError, NetworkError } from '@/lib/http/ApiError';
import { shouldRetry } from '@/lib/query/queryClient';

describe('shouldRetry', () => {
  it('repete falha de rede e 5xx até 2 vezes', () => {
    expect(shouldRetry(0, new NetworkError('offline'))).toBe(true);
    expect(shouldRetry(1, new ApiError(503, {}))).toBe(true);
    expect(shouldRetry(2, new NetworkError('offline'))).toBe(false);
  });

  it('não repete 4xx nem erro desconhecido', () => {
    expect(shouldRetry(0, new ApiError(400, {}))).toBe(false);
    expect(shouldRetry(0, new ApiError(401, {}))).toBe(false);
    expect(shouldRetry(0, new ApiError(404, {}))).toBe(false);
    expect(shouldRetry(0, new Error('x'))).toBe(false);
  });
});
