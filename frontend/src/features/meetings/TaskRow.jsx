import { useState } from 'react';
import ConfirmDialog from '../../components/ui/ConfirmDialog';
import StatusChip from '../../components/ui/StatusChip';
import StatusSelect from '../../components/ui/StatusSelect';
import TaskForm from './TaskForm';
import styles from './TaskRow.module.css';

/**
 * One task in Meeting Details. Creators get Edit/Delete (FR-021/FR-022); the assignee gets a
 * status control (FR-027); everyone else sees a read-only status.
 */
export default function TaskRow({
  task,
  attendees,
  canManage,
  onUpdate,
  onDelete,
  onStatusChange,
  onError,
}) {
  const [editing, setEditing] = useState(false);
  const [confirming, setConfirming] = useState(false);
  const [deleting, setDeleting] = useState(false);
  const [savingStatus, setSavingStatus] = useState(false);

  async function handleDelete() {
    setDeleting(true);
    try {
      await onDelete(task.id);
    } catch (error) {
      onError(error);
    } finally {
      setDeleting(false);
      setConfirming(false);
    }
  }

  async function handleStatus(status) {
    setSavingStatus(true);
    try {
      await onStatusChange(task.id, status);
    } catch (error) {
      onError(error);
    } finally {
      setSavingStatus(false);
    }
  }

  return (
    <li className={styles.row}>
      <div className={styles.main}>
        <div className={styles.text}>
          <div className={styles.title}>{task.title}</div>
          <div className={styles.person}>
            Assigned to {task.assignee}
            {task.can_update_status && ' (you)'}
          </div>
        </div>
        <div className={styles.controls}>
          {task.can_update_status ? (
            <StatusSelect
              status={task.status}
              taskTitle={task.title}
              disabled={savingStatus}
              onChange={handleStatus}
            />
          ) : (
            <StatusChip status={task.status} />
          )}
          {canManage && !editing && (
            <>
              <button
                type="button"
                className={styles.action}
                onClick={() => setEditing(true)}
                aria-label={`Edit task ${task.title}`}
              >
                Edit
              </button>
              <button
                type="button"
                className={`${styles.action} ${styles.danger}`}
                onClick={() => setConfirming(true)}
                aria-label={`Delete task ${task.title}`}
              >
                Delete
              </button>
            </>
          )}
        </div>
      </div>
      {editing && (
        <TaskForm
          mode="edit"
          attendees={attendees}
          initialTitle={task.title}
          initialAssignee={task.assignee}
          onSubmit={async (changes) => {
            await onUpdate(task.id, changes);
            setEditing(false);
          }}
          onCancel={() => setEditing(false)}
          onError={(error) => {
            setEditing(false);
            onError(error);
          }}
        />
      )}
      {confirming && (
        <ConfirmDialog
          title="Delete task?"
          message={`"${task.title}" will be removed from this meeting and from ${task.assignee}'s tasks.`}
          confirmLabel="Delete"
          busy={deleting}
          onConfirm={handleDelete}
          onCancel={() => setConfirming(false)}
        />
      )}
    </li>
  );
}
