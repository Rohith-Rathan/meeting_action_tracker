import Button from './Button';
import styles from './ViewState.module.css';

export default function ErrorState({ error, onRetry, title = "Couldn't load this page" }) {
  return (
    <div className={`${styles.state} ${styles.error}`} role="alert">
      <p className={styles.title}>{title}</p>
      <p className={styles.hint}>{error?.message ?? 'Something went wrong.'}</p>
      {onRetry && (
        <Button variant="ghost" size="sm" onClick={onRetry}>
          Retry
        </Button>
      )}
    </div>
  );
}
