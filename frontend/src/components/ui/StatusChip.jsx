import { statusLabel, statusTone } from '../../constants/taskStatus';
import styles from './Status.module.css';

/** Read-only status label, coloured per status (To Do amber, In Progress teal, Completed green). */
export default function StatusChip({ status }) {
  return (
    <span className={`${styles.chip} ${styles[statusTone(status)]}`}>{statusLabel(status)}</span>
  );
}
