import Card from '../../components/ui/Card';
import EmptyState from '../../components/ui/EmptyState';
import ErrorState from '../../components/ui/ErrorState';
import LoadingState from '../../components/ui/LoadingState';
import { usePerson } from '../../context/PersonContext';
import { useApiResource } from '../../hooks/useApiResource';
import { listMeetings } from '../../services/meetingsApi';
import MeetingListItem from './MeetingListItem';
import styles from './PreviousMeetingsPage.module.css';

/** Screen 7 — every meeting the person created or attends, newest first (FR-029, FR-030). */
export default function PreviousMeetingsPage() {
  const { personName } = usePerson();
  const {
    data: meetings,
    loading,
    error,
    slow,
    reload,
  } = useApiResource(() => listMeetings(), [personName]);

  let content;
  if (error) content = <ErrorState error={error} onRetry={reload} />;
  else if (loading && !meetings) content = <LoadingState slow={slow} label="Loading meetings…" />;
  else if (meetings.length === 0)
    content = (
      <EmptyState
        title="No meetings yet."
        hint="Meetings you create or are invited to will appear here."
      />
    );
  else
    content = (
      <ul className={styles.list} aria-label="Meetings">
        {meetings.map((meeting) => (
          <MeetingListItem key={meeting.id} meeting={meeting} />
        ))}
      </ul>
    );

  return (
    <div className="page">
      <h1 className="page-title">Previous Meetings</h1>
      <p className="page-sub">Every meeting you created or attend, newest first</p>
      <Card>{content}</Card>
    </div>
  );
}
