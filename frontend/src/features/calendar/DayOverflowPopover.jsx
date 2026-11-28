import Button from '../../components/ui/Button';
import Modal from '../../components/ui/Modal';
import { formatLongDate } from '../../utils/dates';
import { personColor } from '../../utils/personColor';
import styles from './DayOverflowPopover.module.css';

/** Lists every meeting on a day so none is unreachable when a cell overflows (spec Edge Cases). */
export default function DayOverflowPopover({ iso, meetings, onOpenMeeting, onCreate, onClose }) {
  return (
    <Modal title={formatLongDate(iso)} onClose={onClose} size="sm">
      {meetings.length > 0 ? (
        <ul className={styles.list}>
          {meetings.map((meeting) => (
            <li key={meeting.id}>
              <button
                type="button"
                className={styles.item}
                onClick={() => onOpenMeeting(meeting.id)}
              >
                <span
                  className={`${styles.dot} ${styles[personColor(meeting.created_by)]}`}
                  aria-hidden="true"
                />
                <span className={styles.title}>{meeting.title}</span>
                <span className={styles.creator}>by {meeting.created_by}</span>
              </button>
            </li>
          ))}
        </ul>
      ) : (
        <p className={styles.empty}>No meetings on this day.</p>
      )}
      <div className={styles.footer}>
        <Button variant="ghost" onClick={onClose}>
          Close
        </Button>
        <Button onClick={() => onCreate(iso)}>+ New meeting this day</Button>
      </div>
    </Modal>
  );
}
