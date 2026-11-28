import { formatLongDate } from '../../utils/dates';
import MeetingPill from './MeetingPill';
import styles from './DayCell.module.css';

export const MAX_VISIBLE_PILLS = 2;

/**
 * One calendar day. The whole cell is a button that creates a meeting on that date (desktop) or
 * lists the day's meetings (mobile, when there are any). Pills open their meetings directly.
 */
export default function DayCell({ cell, meetings, isToday, compact, onCreate, onShowDay, onOpen }) {
  if (cell.outside) {
    return (
      <td className={`${styles.cell} ${styles.outside}`} aria-hidden="true">
        <span className={styles.number}>{cell.day}</span>
      </td>
    );
  }

  const label = formatLongDate(cell.iso);
  const count = meetings.length;
  const visible = compact ? meetings : meetings.slice(0, MAX_VISIBLE_PILLS);
  const hidden = count - visible.length;
  const showDayOnTap = compact && count > 0;
  const actionLabel = showDayOnTap ? 'show meetings' : 'create a meeting';
  const meetingsLabel = count ? `, ${count} meeting${count === 1 ? '' : 's'}` : '';

  return (
    <td className={`${styles.cell} ${isToday ? styles.today : ''}`}>
      <button
        type="button"
        className={styles.dayButton}
        aria-label={`${label}${isToday ? ' (today)' : ''}${meetingsLabel} — ${actionLabel}`}
        aria-current={isToday ? 'date' : undefined}
        onClick={() => (showDayOnTap ? onShowDay(cell.iso) : onCreate(cell.iso))}
      />
      <span className={styles.number} aria-hidden="true">
        {cell.day}
      </span>
      <div className={styles.pills}>
        {visible.map((meeting) => (
          <MeetingPill key={meeting.id} meeting={meeting} onOpen={onOpen} />
        ))}
        {hidden > 0 && (
          <button type="button" className={styles.more} onClick={() => onShowDay(cell.iso)}>
            +{hidden} more
          </button>
        )}
      </div>
    </td>
  );
}
