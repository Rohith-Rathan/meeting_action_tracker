import { api } from './apiClient';

const taskPath = (taskId) => `/api/tasks/${encodeURIComponent(taskId)}`;

/** Creator only: add a task to a meeting, assigned to one attendee. */
export function createTask(meetingId, { title, assignee }) {
  return api.post(`/api/meetings/${encodeURIComponent(meetingId)}/tasks`, { title, assignee });
}

/** Creator only: change the title and/or assignee (send only what changed). */
export function updateTask(taskId, changes) {
  const body = {};
  if (changes.title !== undefined) body.title = changes.title;
  if (changes.assignee !== undefined) body.assignee = changes.assignee;
  return api.patch(taskPath(taskId), body);
}

/** Creator only. */
export function deleteTask(taskId) {
  return api.delete(taskPath(taskId));
}

/** Assignee only: set status to 'todo' | 'in_progress' | 'completed'. */
export function setTaskStatus(taskId, status) {
  return api.put(`${taskPath(taskId)}/status`, { status });
}

/** Tasks assigned to the current person, across all meetings. */
export function listMyTasks() {
  return api.get('/api/me/tasks');
}
