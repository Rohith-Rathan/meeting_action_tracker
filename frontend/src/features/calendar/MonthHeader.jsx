import Button from '../../components/ui/Button';
import styles from './MonthHeader.module.css';

export default function MonthHeader({ title, onPrevious, onNext, onToday, onNewMeeting }) {
  return (
    <div className={styles.toolbar}>
      <div>
        <h1 className="page-title">Shared Calendar</h1>
        <p className={styles.sub}>Meetings you created or were invited to</p>
      </div>
      <div className={styles.controls}>
        <div className={styles.monthNav}>
          <button
            type="button"
            className={styles.arrow}
            onClick={onPrevious}
            aria-label="Previous month"
          >
            ‹
          </button>
          <h2 className={styles.month} aria-live="polite">
            {title}
          </h2>
          <button type="button" className={styles.arrow} onClick={onNext} aria-label="Next month">
            ›
          </button>
        </div>
        <Button variant="ghost" size="sm" onClick={onToday}>
          Today
        </Button>
        <Button onClick={onNewMeeting}>+ New Meeting</Button>
      </div>
    </div>
  );
}
