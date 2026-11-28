import Avatar from './Avatar';
import styles from './AvatarStack.module.css';

export default function AvatarStack({ names }) {
  if (names.length === 0) {
    return <p className={styles.none}>No attendees</p>;
  }
  return (
    <div className={styles.row}>
      <div className={styles.stack} aria-hidden="true">
        {names.map((name) => (
          <Avatar key={name} name={name} size="sm" decorative />
        ))}
      </div>
      <span className={styles.names}>
        <span className="visually-hidden">Attendees: </span>
        {names.join(' • ')}
      </span>
    </div>
  );
}
