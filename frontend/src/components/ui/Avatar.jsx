import { initial, personColor } from '../../utils/personColor';
import styles from './Avatar.module.css';

export default function Avatar({ name, size = 'md', decorative = false }) {
  const tone = personColor(name);
  return (
    <span
      className={`${styles.avatar} ${styles[size]} ${styles[tone]}`}
      {...(decorative ? { 'aria-hidden': true } : { role: 'img', 'aria-label': name })}
    >
      {initial(name)}
    </span>
  );
}
