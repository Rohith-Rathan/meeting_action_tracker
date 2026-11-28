import EmptyState from '../../components/ui/EmptyState';
import TaskRow from './TaskRow';
import styles from './TaskList.module.css';

export default function TaskList({ tasks, canManage, ...rowProps }) {
  if (tasks.length === 0) {
    return (
      <EmptyState
        title="No tasks yet."
        hint={canManage ? 'Use "+ Add Task" to create one.' : undefined}
      />
    );
  }
  return (
    <ul className={styles.list} aria-label="Tasks">
      {tasks.map((task) => (
        <TaskRow key={task.id} task={task} canManage={canManage} {...rowProps} />
      ))}
    </ul>
  );
}
