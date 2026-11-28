import { api } from './apiClient';

/** Validate and normalize a name on the server before it becomes the current person. */
export function getMe(name) {
  return api.get('/api/me', { personName: name });
}
