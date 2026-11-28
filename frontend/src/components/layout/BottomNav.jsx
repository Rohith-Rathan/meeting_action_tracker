import NavLinks from './NavLinks';
import styles from './BottomNav.module.css';

/** Mobile navigation bar (BRD Screen 8). Hidden on desktop by CSS. */
export default function BottomNav() {
  return (
    <nav aria-label="Main mobile" className={styles.bottomNav}>
      <NavLinks
        compact
        className={styles.list}
        linkClassName={styles.link}
        activeClassName={styles.active}
      />
    </nav>
  );
}
