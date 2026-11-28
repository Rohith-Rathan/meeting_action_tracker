import { useNavigate } from 'react-router-dom';
import { usePerson } from '../../context/PersonContext';
import Avatar from '../ui/Avatar';
import NavLinks from './NavLinks';
import styles from './TopBar.module.css';

export default function TopBar() {
  const { personName, clearPerson } = usePerson();
  const navigate = useNavigate();

  function switchPerson() {
    clearPerson();
    navigate('/', { replace: true });
  }

  return (
    <header className={styles.topbar}>
      <div className={styles.brand}>
        <span className={styles.mark} aria-hidden="true">
          M
        </span>
        <span className={styles.brandName}>Meeting Action Tracker</span>
      </div>
      <nav aria-label="Main" className={styles.nav}>
        <NavLinks
          className={styles.navList}
          linkClassName={styles.navLink}
          activeClassName={styles.active}
        />
      </nav>
      <div className={styles.person}>
        <Avatar name={personName ?? '?'} decorative />
        <div className={styles.personText}>
          <span className={styles.personName}>{personName}</span>
          <button type="button" className={styles.switch} onClick={switchPerson}>
            Not you? Switch
          </button>
        </div>
      </div>
    </header>
  );
}
