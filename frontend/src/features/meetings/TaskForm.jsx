import { useId, useState } from 'react';
import Button from '../../components/ui/Button';
import { fieldErrorsFromDetails } from '../calendar/CreateMeetingModal';
import styles from './TaskForm.module.css';

/**
 * Add or edit a task (creator only). The assignee list is limited to the meeting's attendees;
 * the server still validates everything (FR-017–FR-021).
 * `onSubmit(payload)` returns a promise; 422 errors are shown inline, others go to `onError`.
 */
export default function TaskForm({
  mode = 'add',
  attendees,
  initialTitle = '',
  initialAssignee = '',
  onSubmit,
  onCancel,
  onError,
}) {
  const ids = { title: useId(), assignee: useId(), titleError: useId(), assigneeError: useId() };
  const [title, setTitle] = useState(initialTitle);
  const [assignee, setAssignee] = useState(initialAssignee || attendees[0] || '');
  const [errors, setErrors] = useState({});
  const [formError, setFormError] = useState('');
  const [submitting, setSubmitting] = useState(false);

  if (attendees.length === 0) {
    return (
      <div className={styles.form}>
        <p className={styles.noAttendees}>
          This meeting has no attendees, so tasks can&apos;t be assigned. Tasks can only be assigned
          to the meeting&apos;s attendees.
        </p>
      </div>
    );
  }

  async function handleSubmit(event) {
    event.preventDefault();
    const trimmed = title.trim();
    if (!trimmed) {
      setErrors({ title: 'Task title is required.' });
      return;
    }
    const payload =
      mode === 'add'
        ? { title: trimmed, assignee }
        : {
            ...(trimmed !== initialTitle ? { title: trimmed } : {}),
            ...(assignee !== initialAssignee ? { assignee } : {}),
          };
    if (mode === 'edit' && Object.keys(payload).length === 0) {
      onCancel();
      return;
    }

    setErrors({});
    setFormError('');
    setSubmitting(true);
    try {
      await onSubmit(payload);
      if (mode === 'add') {
        setTitle('');
        setSubmitting(false);
      }
    } catch (error) {
      setSubmitting(false);
      if (error.status === 422) {
        const fieldErrors = fieldErrorsFromDetails(error.details);
        setErrors(fieldErrors);
        if (Object.keys(fieldErrors).length === 0) setFormError(error.message);
      } else {
        onError?.(error);
      }
    }
  }

  return (
    <form
      className={`${styles.form} ${mode === 'edit' ? styles.edit : ''}`}
      onSubmit={handleSubmit}
      noValidate
      aria-label={mode === 'add' ? 'Add task' : 'Edit task'}
    >
      {formError && (
        <p className="form-error" role="alert">
          {formError}
        </p>
      )}
      <div className={styles.fields}>
        <div className={styles.titleField}>
          <label htmlFor={ids.title} className="field-label">
            Task title
          </label>
          <input
            id={ids.title}
            className="input"
            type="text"
            placeholder="e.g. Prepare presentation"
            maxLength={120}
            value={title}
            onChange={(event) => setTitle(event.target.value)}
            aria-invalid={Boolean(errors.title)}
            aria-describedby={errors.title ? ids.titleError : undefined}
            autoFocus
          />
          {errors.title && (
            <p id={ids.titleError} className="field-error">
              {errors.title}
            </p>
          )}
        </div>
        <div className={styles.assigneeField}>
          <label htmlFor={ids.assignee} className="field-label">
            Assign to
          </label>
          <select
            id={ids.assignee}
            className="input"
            value={assignee}
            onChange={(event) => setAssignee(event.target.value)}
            aria-invalid={Boolean(errors.assignee)}
            aria-describedby={errors.assignee ? ids.assigneeError : undefined}
          >
            {attendees.map((name) => (
              <option key={name} value={name}>
                {name}
              </option>
            ))}
          </select>
          {errors.assignee && (
            <p id={ids.assigneeError} className="field-error">
              {errors.assignee}
            </p>
          )}
        </div>
        <div className={styles.actions}>
          {onCancel && (
            <Button variant="ghost" size="sm" onClick={onCancel}>
              Cancel
            </Button>
          )}
          <Button type="submit" size="sm" disabled={submitting}>
            {mode === 'add' ? 'Add Task' : 'Save'}
          </Button>
        </div>
      </div>
    </form>
  );
}
