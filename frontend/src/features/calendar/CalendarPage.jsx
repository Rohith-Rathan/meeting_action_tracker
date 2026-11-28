import { useMemo, useState } from 'react';
import { useNavigate, useSearchParams } from 'react-router-dom';
import ErrorState from '../../components/ui/ErrorState';
import LoadingState from '../../components/ui/LoadingState';
import { useApiResource } from '../../hooks/useApiResource';
import { useMediaQuery } from '../../hooks/useMediaQuery';
import { listMeetings } from '../../services/meetingsApi';
import { buildMonthGrid } from '../../utils/calendarGrid';
import {
  addMonths,
  currentMonth,
  formatMonthParam,
  formatMonthTitle,
  monthRange,
  parseMonthParam,
  todayIso,
} from '../../utils/dates';
import CreateMeetingModal from './CreateMeetingModal';
import DayOverflowPopover from './DayOverflowPopover';
import MonthGrid from './MonthGrid';
import MonthHeader from './MonthHeader';
import styles from './CalendarPage.module.css';

/** Screen 2 — the shared monthly calendar (FR-007–FR-011). Data always comes from the backend. */
export default function CalendarPage() {
  const navigate = useNavigate();
  const compact = useMediaQuery();
  const [searchParams, setSearchParams] = useSearchParams();
  const { year, month } = parseMonthParam(searchParams.get('month')) ?? currentMonth();
  const range = monthRange(year, month);
  const title = formatMonthTitle(year, month);

  const { data, loading, error, slow, reload } = useApiResource(
    () => listMeetings(range),
    [range.from, range.to],
  );
  const [createDate, setCreateDate] = useState(null);
  const [shownDay, setShownDay] = useState(null);

  const grid = useMemo(() => buildMonthGrid(year, month), [year, month]);
  const meetingsByDate = useMemo(() => {
    const byDate = new Map();
    for (const meeting of [...(data ?? [])].reverse()) {
      if (!byDate.has(meeting.date)) byDate.set(meeting.date, []);
      byDate.get(meeting.date).push(meeting);
    }
    return byDate;
  }, [data]);

  function goToMonth(next) {
    setSearchParams({ month: formatMonthParam(next.year, next.month) });
  }

  const openMeeting = (meetingId) => navigate(`/meetings/${meetingId}`);
  const visibleCount = data?.length ?? 0;

  return (
    <div className="page">
      <MonthHeader
        title={title}
        onPrevious={() => goToMonth(addMonths(year, month, -1))}
        onNext={() => goToMonth(addMonths(year, month, 1))}
        onToday={() => goToMonth(currentMonth())}
        onNewMeeting={() => setCreateDate('')}
      />

      {error ? (
        <ErrorState error={error} onRetry={reload} title="Couldn't load the calendar" />
      ) : (
        loading && !data && <LoadingState slow={slow} label="Loading meetings…" />
      )}

      <MonthGrid
        title={title}
        grid={grid}
        meetingsByDate={meetingsByDate}
        today={todayIso()}
        compact={compact}
        onCreate={setCreateDate}
        onShowDay={setShownDay}
        onOpen={openMeeting}
      />

      {data && (
        <p className={styles.summary} aria-live="polite">
          {visibleCount === 0
            ? `No meetings in ${title}. Select a date to create one.`
            : `${visibleCount} meeting${visibleCount === 1 ? '' : 's'} in ${title}.`}
        </p>
      )}

      {shownDay && (
        <DayOverflowPopover
          iso={shownDay}
          meetings={meetingsByDate.get(shownDay) ?? []}
          onOpenMeeting={openMeeting}
          onCreate={(iso) => {
            setShownDay(null);
            setCreateDate(iso);
          }}
          onClose={() => setShownDay(null)}
        />
      )}

      {createDate !== null && (
        <CreateMeetingModal
          initialDate={createDate}
          onClose={() => setCreateDate(null)}
          onCreated={(meeting) => navigate(`/meetings/${meeting.id}`)}
        />
      )}
    </div>
  );
}
