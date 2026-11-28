import { TASK_STATUSES, statusTone } from '../../constants/taskStatus';
import styles from './Status.module.css';

/**
 * Tap- and keyboard-friendly status control styled as a chip (FR-026/FR-027, research R12).
 * A native <select> works on touch devices where drag-and-drop does not.
 */
export default function StatusSelect({ status, taskTitle, onChange, disabled = false }) {
  return (
    <select
      className={`${styles.chip} ${styles.select} ${styles[statusTone(status)]}`}
      value={status}
      disabled={disabled}
      aria-label={`Status for ${taskTitle}`}
      onChange={(event) => onChange(event.target.value)}
      onClick={(event) => event.stopPropagation()}
    >
      {TASK_STATUSES.map(({ code, label }) => (
        <option key={code} value={code}>
          {label}
        </option>
      ))}
    </select>
  );
}
