import { TASK_STATUSES } from '../../constants/taskStatus';
import KanbanColumn from './KanbanColumn';
import styles from './KanbanBoard.module.css';

/** Three columns in status order: To Do, In Progress, Completed (FR-025). */
export default function KanbanBoard({ tasks, onStatusChange, onOpenMeeting }) {
  return (
    <div className={styles.board}>
      {TASK_STATUSES.map((status) => (
        <KanbanColumn
          key={status.code}
          status={status}
          tasks={tasks.filter((task) => task.status === status.code)}
          onStatusChange={onStatusChange}
          onOpenMeeting={onOpenMeeting}
        />
      ))}
    </div>
  );
}
