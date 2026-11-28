import AvatarStack from '../../components/ui/AvatarStack';
import Card from '../../components/ui/Card';
import { formatLongDate } from '../../utils/dates';
import styles from './MeetingHeader.module.css';

export function taskCountLabel(count) {
  return `${count} ${count === 1 ? 'task' : 'tasks'}`;
}

export default function MeetingHeader({ meeting }) {
  return (
    <Card className={styles.header}>
      <div className={styles.top}>
        <div className={styles.titleBlock}>
          <h1 className="page-title">{meeting.title}</h1>
          <p className={styles.meta}>
            {formatLongDate(meeting.date)} · Created by {meeting.created_by}
            {meeting.is_creator && ' (you)'}
          </p>
        </div>
        <span className={styles.count}>{taskCountLabel(meeting.task_count)}</span>
      </div>
      <AvatarStack names={meeting.attendees} />
    </Card>
  );
}
