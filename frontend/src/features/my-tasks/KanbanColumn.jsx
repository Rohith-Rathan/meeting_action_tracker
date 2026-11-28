import { useState } from 'react';
import TaskCard, { DRAG_MIME } from './TaskCard';
import styles from './KanbanColumn.module.css';

export default function KanbanColumn({ status, tasks, onStatusChange, onOpenMeeting }) {
  const [dragOver, setDragOver] = useState(false);
  const headingId = `column-${status.code}`;

  function handleDragOver(event) {
    if (![...event.dataTransfer.types].includes(DRAG_MIME)) return;
    event.preventDefault();
    event.dataTransfer.dropEffect = 'move';
    setDragOver(true);
  }

  function handleDrop(event) {
    event.preventDefault();
    setDragOver(false);
    const taskId = event.dataTransfer.getData(DRAG_MIME);
    if (taskId) onStatusChange(taskId, status.code);
  }

  return (
    <section
      className={`${styles.column} ${dragOver ? styles.dragOver : ''}`}
      aria-labelledby={headingId}
      data-status={status.code}
      onDragOver={handleDragOver}
      onDragLeave={(event) => {
        if (!event.currentTarget.contains(event.relatedTarget)) setDragOver(false);
      }}
      onDrop={handleDrop}
    >
      <h2 id={headingId} className={styles.head}>
        <span className={`${styles.dot} ${styles[status.tone]}`} aria-hidden="true" />
        {status.label.toUpperCase()}
        <span className={styles.count}>{tasks.length}</span>
      </h2>
      {tasks.length === 0 ? (
        <p className={styles.empty}>No tasks</p>
      ) : (
        tasks.map((task) => (
          <TaskCard
            key={task.id}
            task={task}
            onStatusChange={onStatusChange}
            onOpenMeeting={onOpenMeeting}
          />
        ))
      )}
    </section>
  );
}
