import { useEffect, useId, useState } from 'react';
import { useLocation, useNavigate } from 'react-router-dom';
import Button from '../../components/ui/Button';
import { cleanName, usePerson } from '../../context/PersonContext';
import { SLOW_AFTER_MS } from '../../hooks/useApiResource';
import { getMe } from '../../services/peopleApi';
import styles from './NameEntryPage.module.css';

const QUICK_NAMES = [
  { name: 'Sheba', tone: 'indigo' },
  { name: 'Rahul', tone: 'rose' },
  { name: 'John', tone: 'gold' },
];

/** Screen 1 — the only entry point. A single name field: no password, no role (FR-001–FR-004). */
export default function NameEntryPage() {
  const { personName, setPerson } = usePerson();
  const navigate = useNavigate();
  const location = useLocation();
  const inputId = useId();
  const errorId = useId();
  const [name, setName] = useState(personName ?? '');
  const [error, setError] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [slow, setSlow] = useState(false);

  const destination = location.state?.from || '/calendar';

  useEffect(() => {
    if (!submitting) return undefined;
    const timer = setTimeout(() => setSlow(true), SLOW_AFTER_MS);
    return () => {
      clearTimeout(timer);
      setSlow(false);
    };
  }, [submitting]);

  async function enter(rawName) {
    const cleaned = cleanName(rawName);
    if (!cleaned) {
      setError('Please enter your name to continue.');
      return;
    }
    setError('');
    setSubmitting(true);
    try {
      const me = await getMe(cleaned);
      setPerson(me.name);
      navigate(destination, { replace: true });
    } catch (apiError) {
      setError(apiError.message);
      setSubmitting(false);
    }
  }

  function handleSubmit(event) {
    event.preventDefault();
    enter(name);
  }

  function handleQuickName(quickName) {
    setName(quickName);
    enter(quickName);
  }

  return (
    <div className={styles.screen}>
      <main className={styles.panel}>
        <div className={styles.mark} aria-hidden="true">
          M
        </div>
        <h1 className={styles.heading}>Welcome to Meeting Action Tracker</h1>
        <p className={styles.sub}>Enter your name to see your meetings and tasks</p>

        <form onSubmit={handleSubmit} noValidate>
          <div className={styles.field}>
            <label htmlFor={inputId} className="field-label">
              Your name
            </label>
            <input
              id={inputId}
              className="input"
              type="text"
              autoComplete="name"
              placeholder="e.g. Sheba"
              maxLength={50}
              value={name}
              onChange={(event) => setName(event.target.value)}
              aria-invalid={Boolean(error)}
              aria-describedby={error ? errorId : undefined}
              autoFocus
            />
            {error && (
              <p id={errorId} className="field-error" role="alert">
                {error}
              </p>
            )}
          </div>
          <Button type="submit" className={styles.continue} disabled={submitting}>
            {submitting ? (slow ? 'Waking up the server…' : 'Continuing…') : 'Continue'}
          </Button>
        </form>

        <p className={styles.note}>
          No password needed — Meeting Action Tracker uses your name to find your meetings and
          tasks.
        </p>

        <div className={styles.quickRow} aria-label="Try a sample name">
          {QUICK_NAMES.map(({ name: quickName, tone }) => (
            <button
              key={quickName}
              type="button"
              className={`${styles.quickChip} ${styles[tone]}`}
              onClick={() => handleQuickName(quickName)}
              disabled={submitting}
            >
              <span className={styles.dot} aria-hidden="true">
                {quickName.charAt(0)}
              </span>
              {quickName}
            </button>
          ))}
        </div>
        <p className={styles.hint}>
          Try any of these names, or type your own, to see the shared workspace.
        </p>
      </main>
    </div>
  );
}
