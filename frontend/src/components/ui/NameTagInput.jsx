import { useId, useState } from 'react';
import { cleanName } from '../../context/PersonContext';
import Button from './Button';
import styles from './NameTagInput.module.css';

const MAX_NAME_LENGTH = 50;
const MAX_NAMES = 50;

const nameKey = (name) => cleanName(name).toLocaleLowerCase();

/** Attendee names as removable tags; duplicates (ignoring case/spaces) are ignored (FR-014). */
export default function NameTagInput({ label, names, onChange, error, errorId }) {
  const inputId = useId();
  const hintId = useId();
  const [draft, setDraft] = useState('');
  const full = names.length >= MAX_NAMES;

  function addDraft() {
    const cleaned = cleanName(draft);
    setDraft('');
    if (!cleaned || full) return;
    if (names.some((name) => nameKey(name) === nameKey(cleaned))) return;
    onChange([...names, cleaned]);
  }

  function remove(nameToRemove) {
    onChange(names.filter((name) => name !== nameToRemove));
  }

  return (
    <div className="field">
      <label htmlFor={inputId} className="field-label">
        {label}
      </label>
      {names.length > 0 ? (
        <ul className={styles.tags} aria-label={`${label} added`}>
          {names.map((name) => (
            <li key={name} className={styles.tag}>
              <span className={styles.tagName}>{name}</span>
              <button
                type="button"
                className={styles.remove}
                aria-label={`Remove ${name}`}
                onClick={() => remove(name)}
              >
                ×
              </button>
            </li>
          ))}
        </ul>
      ) : (
        <p className={styles.empty}>No attendees yet.</p>
      )}
      <div className={styles.addRow}>
        <input
          id={inputId}
          className={`input ${styles.input}`}
          type="text"
          placeholder="Add a name"
          maxLength={MAX_NAME_LENGTH}
          value={draft}
          disabled={full}
          aria-describedby={
            [full ? hintId : null, error ? errorId : null].filter(Boolean).join(' ') || undefined
          }
          aria-invalid={Boolean(error)}
          onChange={(event) => setDraft(event.target.value)}
          onKeyDown={(event) => {
            if (event.key === 'Enter') {
              event.preventDefault();
              addDraft();
            }
          }}
        />
        <Button variant="ghost" size="sm" onClick={addDraft} disabled={full}>
          Add
        </Button>
      </div>
      {full && (
        <p id={hintId} className={styles.hint}>
          A meeting can have at most {MAX_NAMES} attendees.
        </p>
      )}
      {error && (
        <p id={errorId} className="field-error" role="alert">
          {error}
        </p>
      )}
    </div>
  );
}
