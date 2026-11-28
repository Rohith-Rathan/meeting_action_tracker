import { Navigate, Route, Routes } from 'react-router-dom';
import AppShell from './components/layout/AppShell';
import RequirePerson from './components/layout/RequirePerson';
import CalendarPage from './features/calendar/CalendarPage';
import MeetingDetailsPage from './features/meetings/MeetingDetailsPage';
import MyTasksPage from './features/my-tasks/MyTasksPage';
import NameEntryPage from './features/name-entry/NameEntryPage';
import PreviousMeetingsPage from './features/previous-meetings/PreviousMeetingsPage';

/** Routes from contracts/ui-routes.md. Only three app destinations (FR-037). */
export default function App() {
  return (
    <Routes>
      <Route path="/" element={<NameEntryPage />} />
      <Route
        element={
          <RequirePerson>
            <AppShell />
          </RequirePerson>
        }
      >
        <Route path="/calendar" element={<CalendarPage />} />
        <Route path="/meetings/:meetingId" element={<MeetingDetailsPage />} />
        <Route path="/my-tasks" element={<MyTasksPage />} />
        <Route path="/previous" element={<PreviousMeetingsPage />} />
      </Route>
      <Route path="*" element={<Navigate to="/calendar" replace />} />
    </Routes>
  );
}
