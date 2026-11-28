import { useNavigate } from 'react-router-dom';
import ErrorState from '../../components/ui/ErrorState';
import LoadingState from '../../components/ui/LoadingState';
import { useToast } from '../../components/ui/Toast';
import { usePerson } from '../../context/PersonContext';
import { useApiResource } from '../../hooks/useApiResource';
import { listMyTasks, setTaskStatus } from '../../services/tasksApi';
import KanbanBoard from './KanbanBoard';

/**
 * Screen 5 — only the current person's tasks (FR-025). Status changes are optimistic: the card
 * moves at once, is replaced by the server's TaskOut on success, and moves back on failure
 * (FR-028, Principle II).
 */
export default function MyTasksPage() {
  const { personName } = usePerson();
  const navigate = useNavigate();
  const { showToast } = useToast();
  const {
    data: tasks,
    loading,
    error,
    slow,
    reload,
    setData,
  } = useApiResource(listMyTasks, [personName]);

  const patchTask = (taskId, changes) =>
    setData((current) =>
      (current ?? []).map((task) => (task.id === taskId ? { ...task, ...changes } : task)),
    );

  async function handleStatusChange(taskId, status) {
    const previous = tasks?.find((task) => task.id === taskId);
    if (!previous || previous.status === status) return;
    patchTask(taskId, { status });
    try {
      const saved = await setTaskStatus(taskId, status);
      patchTask(taskId, { status: saved.status, title: saved.title });
    } catch (apiError) {
      if (apiError.code === 'TASK_NOT_FOUND') {
        showToast('This task no longer exists.');
        reload();
        return;
      }
      patchTask(taskId, { status: previous.status });
      showToast(apiError.message);
    }
  }

  let content;
  if (error) content = <ErrorState error={error} onRetry={reload} />;
  else if (loading && !tasks) content = <LoadingState slow={slow} label="Loading your tasks…" />;
  else
    content = (
      <KanbanBoard
        tasks={tasks}
        onStatusChange={handleStatusChange}
        onOpenMeeting={(meetingId) => navigate(`/meetings/${meetingId}`)}
      />
    );

  return (
    <div className="page">
      <h1 className="page-title">My Tasks</h1>
      <p className="page-sub">
        Tasks assigned to {personName}, across all meetings. Drag a card or use its status menu.
      </p>
      {content}
    </div>
  );
}
