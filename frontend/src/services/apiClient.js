import { API_BASE_URL } from '../config';

/** Render's free tier can take ~60 s to wake up, so allow generous time before giving up. */
const DEFAULT_TIMEOUT_MS = 75_000;

export class ApiError extends Error {
  constructor({ status, code, message, details = [] }) {
    super(message);
    this.name = 'ApiError';
    this.status = status;
    this.code = code;
    this.details = details;
  }
}

let getPersonName = () => null;

/** PersonContext registers how to read the current person's name for every request. */
export function setPersonNameGetter(getter) {
  getPersonName = getter;
}

function buildUrl(baseUrl, path, query) {
  const entries = Object.entries(query ?? {}).filter(
    ([, value]) => value !== undefined && value !== null && value !== '',
  );
  const search = entries.length ? `?${new URLSearchParams(entries).toString()}` : '';
  return `${baseUrl}${path}${search}`;
}

async function readJson(response) {
  const text = await response.text();
  if (!text) return null;
  try {
    return JSON.parse(text);
  } catch {
    return null;
  }
}

/**
 * The only place in the app that calls fetch (constitution Principle IV).
 * Adds the URI-encoded X-Person-Name header (research R1) and turns every failure into ApiError.
 */
export async function request(
  method,
  path,
  { body, query, personName, timeoutMs = DEFAULT_TIMEOUT_MS, baseUrl = API_BASE_URL } = {},
) {
  const headers = { Accept: 'application/json' };
  const name = personName ?? getPersonName();
  if (name) headers['X-Person-Name'] = encodeURIComponent(name);
  if (body !== undefined) headers['Content-Type'] = 'application/json';

  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), timeoutMs);
  let response;
  try {
    response = await fetch(buildUrl(baseUrl, path, query), {
      method,
      headers,
      body: body !== undefined ? JSON.stringify(body) : undefined,
      signal: controller.signal,
    });
  } catch {
    throw new ApiError({
      status: 0,
      code: 'NETWORK',
      message: "Can't reach the server. Check your connection and try again.",
    });
  } finally {
    clearTimeout(timer);
  }

  if (response.status === 204) return null;
  const payload = await readJson(response);
  if (!response.ok) {
    const error = payload?.error;
    throw new ApiError({
      status: response.status,
      code: error?.code ?? 'HTTP_ERROR',
      message: error?.message ?? `Request failed (${response.status}).`,
      details: error?.details ?? [],
    });
  }
  return payload;
}

export const api = {
  get: (path, options) => request('GET', path, options),
  post: (path, body, options) => request('POST', path, { ...options, body }),
  patch: (path, body, options) => request('PATCH', path, { ...options, body }),
  put: (path, body, options) => request('PUT', path, { ...options, body }),
  delete: (path, options) => request('DELETE', path, options),
};
