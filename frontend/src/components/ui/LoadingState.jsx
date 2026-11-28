import styles from './ViewState.module.css';

/** Loading placeholder; after ~5 s explains that the free-tier server may be waking up (R14). */
export default function LoadingState({ slow = false, label = 'Loading…' }) {
  return (
    <div className={styles.state} role="status" aria-live="polite">
      <span className={styles.spinner} aria-hidden="true" />
      <p className={styles.title}>{slow ? 'Waking up the server…' : label}</p>
      {slow && (
        <p className={styles.hint}>
          The server sleeps when idle. The first request can take up to a minute.
        </p>
      )}
    </div>
  );
}
