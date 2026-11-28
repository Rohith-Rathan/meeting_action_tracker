const rawBaseUrl = import.meta.env.VITE_API_BASE_URL ?? 'http://localhost:8000';

/** Backend base URL from VITE_API_BASE_URL (baked in at build time), without a trailing slash. */
export const API_BASE_URL = rawBaseUrl.replace(/\/+$/, '');
