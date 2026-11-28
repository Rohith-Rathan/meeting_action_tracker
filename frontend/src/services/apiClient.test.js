import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { ApiError, request, setPersonNameGetter } from './apiClient';

function mockResponse(status, body) {
  return {
    status,
    ok: status >= 200 && status < 300,
    text: () => Promise.resolve(body === undefined ? '' : JSON.stringify(body)),
  };
}

describe('apiClient.request', () => {
  beforeEach(() => {
    vi.stubGlobal('fetch', vi.fn());
    setPersonNameGetter(() => 'Sheba');
  });

  afterEach(() => {
    vi.unstubAllGlobals();
    setPersonNameGetter(() => null);
  });

  it('joins base URL, path and query, skipping empty values', async () => {
    fetch.mockResolvedValue(mockResponse(200, []));
    await request('GET', '/api/meetings', {
      baseUrl: 'https://api.example',
      query: { from: '2026-09-01', to: '2026-09-30', empty: undefined },
    });
    expect(fetch.mock.calls[0][0]).toBe(
      'https://api.example/api/meetings?from=2026-09-01&to=2026-09-30',
    );
  });

  it('sends a JSON body with the right headers', async () => {
    fetch.mockResolvedValue(mockResponse(201, { id: 'M001' }));
    const result = await request('POST', '/api/meetings', { body: { title: 'Sync' } });
    const [, init] = fetch.mock.calls[0];
    expect(init.method).toBe('POST');
    expect(init.body).toBe('{"title":"Sync"}');
    expect(init.headers['Content-Type']).toBe('application/json');
    expect(result).toEqual({ id: 'M001' });
  });

  it('URI-encodes the X-Person-Name header', async () => {
    setPersonNameGetter(() => 'Zoë Ann');
    fetch.mockResolvedValue(mockResponse(200, {}));
    await request('GET', '/api/me');
    expect(fetch.mock.calls[0][1].headers['X-Person-Name']).toBe('Zo%C3%AB%20Ann');
  });

  it('lets a caller override the person name for a single request', async () => {
    fetch.mockResolvedValue(mockResponse(200, {}));
    await request('GET', '/api/me', { personName: 'Rahul' });
    expect(fetch.mock.calls[0][1].headers['X-Person-Name']).toBe('Rahul');
  });

  it('omits the header when there is no current person', async () => {
    setPersonNameGetter(() => null);
    fetch.mockResolvedValue(mockResponse(200, {}));
    await request('GET', '/health');
    expect(fetch.mock.calls[0][1].headers['X-Person-Name']).toBeUndefined();
  });

  it('maps the backend error shape to ApiError', async () => {
    fetch.mockResolvedValue(
      mockResponse(422, {
        error: {
          code: 'ASSIGNEE_NOT_ATTENDEE',
          message: 'Priya is not an attendee of this meeting.',
          details: [{ field: 'assignee', message: 'Must be an attendee' }],
        },
      }),
    );
    const error = await request('POST', '/api/meetings/M001/tasks', { body: {} }).catch((e) => e);
    expect(error).toBeInstanceOf(ApiError);
    expect(error.status).toBe(422);
    expect(error.code).toBe('ASSIGNEE_NOT_ATTENDEE');
    expect(error.message).toBe('Priya is not an attendee of this meeting.');
    expect(error.details).toEqual([{ field: 'assignee', message: 'Must be an attendee' }]);
  });

  it('falls back to a generic error when the body is not the error shape', async () => {
    fetch.mockResolvedValue({ status: 502, ok: false, text: () => Promise.resolve('<html>') });
    const error = await request('GET', '/api/meetings').catch((e) => e);
    expect(error.code).toBe('HTTP_ERROR');
    expect(error.status).toBe(502);
  });

  it('turns network failures into a NETWORK ApiError', async () => {
    fetch.mockRejectedValue(new TypeError('Failed to fetch'));
    const error = await request('GET', '/api/meetings').catch((e) => e);
    expect(error).toBeInstanceOf(ApiError);
    expect(error.code).toBe('NETWORK');
    expect(error.status).toBe(0);
  });

  it('returns null for 204 No Content', async () => {
    fetch.mockResolvedValue({ status: 204, ok: true, text: () => Promise.resolve('') });
    await expect(request('DELETE', '/api/tasks/T001')).resolves.toBeNull();
  });
});
