import { Link } from 'react-router-dom';
import { formatLongDate, parseIsoDate } from '../../utils/dates';
import { personColor } from '../../utils/personColor';
import { taskCountLabel } from '../meetings/MeetingHeader';
import styles from './MeetingListItem.module.css';

export default function MeetingListItem({ meeting }) {
  const { day } = parseIsoDate(meeting.date);
  return (
    <li>
      <Link to={`/meetings/${meeting.id}`} className={styles.row}>
        <span className={styles.left}>
          <span className={`${styles.badge} ${styles[personColor(meeting.created_by)]}`}>
            {day}
          </span>
          <span className={styles.text}>
            <span className={styles.title}>{meeting.title}</span>
            <span className={styles.date}>
              {formatLongDate(meeting.date)} · by {meeting.created_by}
            </span>
          </span>
        </span>
        <span className={styles.count}>{taskCountLabel(meeting.task_count)}</span>
      </Link>
    </li>
  );
}
