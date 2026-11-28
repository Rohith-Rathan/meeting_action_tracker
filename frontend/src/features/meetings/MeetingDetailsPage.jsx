import { useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import Button from '../../components/ui/Button';
import Card from '../../components/ui/Card';
import EmptyState from '../../components/ui/EmptyState';
import ErrorState from '../../components/ui/ErrorState';
import LoadingState from '../../components/ui/LoadingState';
import { useToast } from '../../components/ui/Toast';
import { useApiResource } from '../../hooks/useApiResource';
import { getMeeting } from '../../services/meetingsApi';
import { createTask, deleteTask, setTaskStatus, updateTask } from '../../services/tasksApi';
import MeetingHeader from './MeetingHeader';
import TaskForm from './TaskForm';
import TaskList from './TaskList';
import styles from './MeetingDetailsPage.module.css';

function NotShared() {
  return (
    <Card>
      <EmptyState
        title="This meeting doesn't exist or isn't shared with you"
        hint="Only the meeting's creator and attendees can open it."
      >
        <Link to="/calendar">Back to calendar</Link>
      </EmptyState>
    </Card>
  );
}

/**
 * Screen 4 — meeting title, date, attendees and every task (FR-016). The creator manages tasks
 * (FR-017–FR-022); assignees change their own task's status (FR-027). After every change the
 * page reloads from the backend, the single source of truth (Principle II).
 */
export default function MeetingDetailsPage() {
  const { meetingId } = useParams();
  const { showToast } = useToast();
  const [adding, setAdding] = useState(false);
  const {
    data: meeting,
    loading,
    error,
    slow,
    reload,
  } = useApiResource(() => getMeeting(meetingId), [meetingId]);

  /** Shared handling for failed task actions, including stale views (spec Edge Cases). */
  function handleActionError(actionError) {
    if (actionError.code === 'TASK_NOT_FOUND') {
      showToast('This task no longer exists.');
      reload();
    } else if (actionError.code === 'MEETING_NOT_FOUND') {
      reload();
    } else {
      showToast(actionError.message);
    }
  }

  async function handleCreate(payload) {
    await createTask(meetingId, payload);
    reload();
  }

  async function handleUpdate(taskId, changes) {
    await updateTask(taskId, changes);
    reload();
  }

  async function handleDelete(taskId) {
    await deleteTask(taskId);
    reload();
  }

  async function handleStatusChange(taskId, status) {
    await setTaskStatus(taskId, status);
    reload();
  }

  let content;
  if (error?.status === 404) content = <NotShared />;
  else if (error) content = <ErrorState error={error} onRetry={reload} />;
  else if (loading && !meeting) content = <LoadingState slow={slow} label="Loading meeting…" />;
  else
    content = (
      <>
        <MeetingHeader meeting={meeting} />
        <Card>
          <div className={styles.tasksHead}>
            <h2 className={styles.tasksTitle}>Tasks</h2>
            {meeting.can_manage_tasks && (
              <Button size="sm" onClick={() => setAdding((open) => !open)} aria-expanded={adding}>
                {adding ? 'Close' : '+ Add Task'}
              </Button>
            )}
          </div>
          {meeting.can_manage_tasks && adding && (
            <TaskForm
              attendees={meeting.attendees}
              onSubmit={handleCreate}
              onError={handleActionError}
            />
          )}
          <TaskList
            tasks={meeting.tasks}
            attendees={meeting.attendees}
            canManage={meeting.can_manage_tasks}
            onUpdate={handleUpdate}
            onDelete={handleDelete}
            onStatusChange={handleStatusChange}
            onError={handleActionError}
          />
        </Card>
        {!meeting.can_manage_tasks && (
          <p className={styles.note}>
            Only {meeting.created_by} (the creator) can add, edit, or delete tasks in this meeting.
          </p>
        )}
      </>
    );

  return (
    <div className="page">
      <Link to="/calendar" className={styles.back}>
        ← Back to calendar
      </Link>
      {content}
    </div>
  );
}
