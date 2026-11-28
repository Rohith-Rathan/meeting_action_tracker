import { api } from './apiClient';

/** Meetings visible to the current person. Pass a range for the calendar; none for history. */
export function listMeetings({ from, to } = {}) {
  return api.get('/api/meetings', { query: { from, to } });
}

export function createMeeting({ title, date, attendees }) {
  return api.post('/api/meetings', { title, date, attendees });
}

export function getMeeting(meetingId) {
  return api.get(`/api/meetings/${encodeURIComponent(meetingId)}`);
}
