import { useId, useState } from 'react';
import Button from '../../components/ui/Button';
import Modal from '../../components/ui/Modal';
import NameTagInput from '../../components/ui/NameTagInput';
import { usePerson } from '../../context/PersonContext';
import { createMeeting } from '../../services/meetingsApi';
import styles from './CreateMeetingModal.module.css';

/** Map server validation details ("title", "attendees.2", …) onto the form's fields. */
export function fieldErrorsFromDetails(details = []) {
  const errors = {};
  for (const { field, message } of details) {
    const name = field.split('.')[0];
    if (!errors[name]) errors[name] = message;
  }
  return errors;
}

/** Screen 3 — anyone can create a meeting; the server stays authoritative (FR-012–FR-015). */
export default function CreateMeetingModal({ initialDate = '', onClose, onCreated }) {
  const { personName } = usePerson();
  const ids = { title: useId(), date: useId(), titleError: useId(), dateError: useId() };
  const attendeesErrorId = useId();
  const [title, setTitle] = useState('');
  const [date, setDate] = useState(initialDate);
  const [attendees, setAttendees] = useState(personName ? [personName] : []);
  const [errors, setErrors] = useState({});
  const [formError, setFormError] = useState('');
  const [submitting, setSubmitting] = useState(false);

  async function handleSubmit(event) {
    event.preventDefault();
    const nextErrors = {};
    if (!title.trim()) nextErrors.title = 'Meeting title is required.';
    if (!date) nextErrors.date = 'Date is required.';
    setErrors(nextErrors);
    setFormError('');
    if (Object.keys(nextErrors).length > 0) return;

    setSubmitting(true);
    try {
      const meeting = await createMeeting({ title: title.trim(), date, attendees });
      onCreated(meeting);
    } catch (error) {
      const fieldErrors = fieldErrorsFromDetails(error.details);
      setErrors(fieldErrors);
      if (Object.keys(fieldErrors).length === 0) setFormError(error.message);
      setSubmitting(false);
    }
  }

  return (
    <Modal title="Create Meeting" onClose={onClose}>
      <form onSubmit={handleSubmit} noValidate>
        {formError && (
          <p className="form-error" role="alert">
            {formError}
          </p>
        )}
        <div className="field">
          <label htmlFor={ids.title} className="field-label">
            Meeting title
          </label>
          <input
            id={ids.title}
            className="input"
            type="text"
            placeholder="e.g. Project Discussion"
            maxLength={120}
            value={title}
            onChange={(event) => setTitle(event.target.value)}
            aria-invalid={Boolean(errors.title)}
            aria-describedby={errors.title ? ids.titleError : undefined}
            data-autofocus
          />
          {errors.title && (
            <p id={ids.titleError} className="field-error">
              {errors.title}
            </p>
          )}
        </div>
        <div className="field">
          <label htmlFor={ids.date} className="field-label">
            Date
          </label>
          <input
            id={ids.date}
            className="input"
            type="date"
            value={date}
            onChange={(event) => setDate(event.target.value)}
            aria-invalid={Boolean(errors.date)}
            aria-describedby={errors.date ? ids.dateError : undefined}
          />
          {errors.date && (
            <p id={ids.dateError} className="field-error">
              {errors.date}
            </p>
          )}
        </div>
        <NameTagInput
          label="Attendees"
          names={attendees}
          onChange={setAttendees}
          error={errors.attendees}
          errorId={attendeesErrorId}
        />
        <div className={styles.footer}>
          <Button variant="ghost" onClick={onClose}>
            Cancel
          </Button>
          <Button type="submit" disabled={submitting}>
            {submitting ? 'Creating…' : 'Create Meeting'}
          </Button>
        </div>
      </form>
    </Modal>
  );
}
