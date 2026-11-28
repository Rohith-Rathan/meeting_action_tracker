import { personColor } from '../../utils/personColor';
import styles from './MeetingPill.module.css';

export default function MeetingPill({ meeting, onOpen }) {
  return (
    <button
      type="button"
      className={`${styles.pill} ${styles[personColor(meeting.created_by)]}`}
      title={meeting.title}
      onClick={() => onOpen(meeting.id)}
    >
      <span className={styles.label}>{meeting.title}</span>
    </button>
  );
}
