import { beforeEach, describe, expect, it, vi } from 'vitest';
import { ApiError } from './apiClient';
import { getMe } from './peopleApi';

vi.mock('./apiClient', async (importOriginal) => {
  const actual = await importOriginal();
  return { ...actual, api: { get: vi.fn() } };
});

const { api } = await import('./apiClient');

describe('peopleApi.getMe', () => {
  beforeEach(() => {
    api.get.mockClear();
  });

  it('calls GET /api/me with the typed name as the acting person', async () => {
    api.get.mockResolvedValue({ name: 'Rahul', key: 'rahul' });
    await expect(getMe(' Rahul ')).resolves.toEqual({ name: 'Rahul', key: 'rahul' });
    expect(api.get).toHaveBeenCalledWith('/api/me', { personName: ' Rahul ' });
  });

  it('propagates ApiError from the server', async () => {
    const error = new ApiError({ status: 400, code: 'INVALID_PERSON_NAME', message: 'Too long' });
    api.get.mockRejectedValue(error);
    await expect(getMe('x'.repeat(60))).rejects.toBe(error);
  });
});
