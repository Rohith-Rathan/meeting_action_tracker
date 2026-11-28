import StatusSelect from '../../components/ui/StatusSelect';
import { formatLongDate } from '../../utils/dates';
import styles from './TaskCard.module.css';

export const DRAG_MIME = 'application/x-mat-task';

/** A draggable task card. The status select is the touch/keyboard alternative to dragging. */
export default function TaskCard({ task, onStatusChange, onOpenMeeting }) {
  function handleDragStart(event) {
    event.dataTransfer.setData(DRAG_MIME, task.id);
    event.dataTransfer.setData('text/plain', task.id);
    event.dataTransfer.effectAllowed = 'move';
    event.currentTarget.classList.add(styles.dragging);
  }

  return (
    <article
      className={styles.card}
      draggable
      onDragStart={handleDragStart}
      onDragEnd={(event) => event.currentTarget.classList.remove(styles.dragging)}
      aria-label={task.title}
    >
      <button
        type="button"
        className={styles.open}
        onClick={() => onOpenMeeting(task.meeting_id)}
        aria-label={`${task.title} — open meeting ${task.meeting_title}`}
      >
        <span className={styles.title}>{task.title}</span>
        <span className={styles.meeting}>
          {task.meeting_title} · {formatLongDate(task.meeting_date)}
        </span>
      </button>
      <StatusSelect
        status={task.status}
        taskTitle={task.title}
        onChange={(status) => onStatusChange(task.id, status)}
      />
    </article>
  );
}
