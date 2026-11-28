import { beforeEach, describe, expect, it, vi } from 'vitest';
import { ApiError } from './apiClient';
import { createTask, deleteTask, listMyTasks, setTaskStatus, updateTask } from './tasksApi';

vi.mock('./apiClient', async (importOriginal) => {
  const actual = await importOriginal();
  return {
    ...actual,
    api: { get: vi.fn(), post: vi.fn(), patch: vi.fn(), put: vi.fn(), delete: vi.fn() },
  };
});

const { api } = await import('./apiClient');

describe('tasksApi', () => {
  beforeEach(() => {
    Object.values(api).forEach((fn) => fn.mockReset().mockResolvedValue({}));
  });

  it('creates a task in a meeting', async () => {
    await createTask('M001', { title: 'Prepare', assignee: 'Rahul', status: 'completed' });
    expect(api.post).toHaveBeenCalledWith('/api/meetings/M001/tasks', {
      title: 'Prepare',
      assignee: 'Rahul',
    });
  });

  it('updates only the fields that changed', async () => {
    await updateTask('T001', { title: 'Prepare slides' });
    expect(api.patch).toHaveBeenLastCalledWith('/api/tasks/T001', { title: 'Prepare slides' });
    await updateTask('T001', { assignee: 'John' });
    expect(api.patch).toHaveBeenLastCalledWith('/api/tasks/T001', { assignee: 'John' });
  });

  it('deletes a task', async () => {
    await deleteTask('T001');
    expect(api.delete).toHaveBeenCalledWith('/api/tasks/T001');
  });

  it('sets a task status with PUT', async () => {
    await setTaskStatus('T001', 'in_progress');
    expect(api.put).toHaveBeenCalledWith('/api/tasks/T001/status', { status: 'in_progress' });
  });

  it('lists my tasks', async () => {
    api.get.mockResolvedValue([{ id: 'T001' }]);
    await expect(listMyTasks()).resolves.toEqual([{ id: 'T001' }]);
    expect(api.get).toHaveBeenCalledWith('/api/me/tasks');
  });

  it('propagates ApiError', async () => {
    const error = new ApiError({ status: 403, code: 'NOT_TASK_ASSIGNEE', message: 'Nope' });
    api.put.mockRejectedValue(error);
    await expect(setTaskStatus('T001', 'todo')).rejects.toBe(error);
  });
});
