import { beforeEach, describe, expect, it, vi } from 'vitest';
import { ApiError } from './apiClient';
import { createMeeting, getMeeting, listMeetings } from './meetingsApi';

vi.mock('./apiClient', async (importOriginal) => {
  const actual = await importOriginal();
  return { ...actual, api: { get: vi.fn(), post: vi.fn() } };
});

const { api } = await import('./apiClient');

describe('meetingsApi', () => {
  beforeEach(() => {
    api.get.mockReset().mockResolvedValue([]);
    api.post.mockReset().mockResolvedValue({ id: 'M001' });
  });

  it('lists meetings for a date range', async () => {
    await listMeetings({ from: '2026-09-01', to: '2026-09-30' });
    expect(api.get).toHaveBeenCalledWith('/api/meetings', {
      query: { from: '2026-09-01', to: '2026-09-30' },
    });
  });

  it('lists all visible meetings when no range is given', async () => {
    await listMeetings();
    expect(api.get).toHaveBeenCalledWith('/api/meetings', {
      query: { from: undefined, to: undefined },
    });
  });

  it('creates a meeting with title, date and attendees only', async () => {
    await createMeeting({
      title: 'Sync',
      date: '2026-09-10',
      attendees: ['Sheba'],
      extra: 'ignored',
    });
    expect(api.post).toHaveBeenCalledWith('/api/meetings', {
      title: 'Sync',
      date: '2026-09-10',
      attendees: ['Sheba'],
    });
  });

  it('gets one meeting by encoded id', async () => {
    await getMeeting('M001');
    expect(api.get).toHaveBeenCalledWith('/api/meetings/M001');
  });

  it('propagates ApiError', async () => {
    const error = new ApiError({ status: 404, code: 'MEETING_NOT_FOUND', message: 'Gone' });
    api.get.mockRejectedValue(error);
    await expect(getMeeting('M404')).rejects.toBe(error);
  });
});
