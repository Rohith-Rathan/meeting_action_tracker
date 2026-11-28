# UI Routes Contract: Meeting Action Tracker MVP

These are client-side routes (`react-router-dom` v6). Vercel rewrites every non-asset path to
`/index.html`, so deep links and refreshes work (research R14).

| Path                    | Screen (mockup)       | Guard          | Data loaded on mount                                   | Nav item          |
|-------------------------|-----------------------|----------------|--------------------------------------------------------|-------------------|
| `/`                     | Name Entry (Screen 1) | none           | `GET /api/me` on Continue                              | — (no app shell)  |
| `/calendar`             | Shared Calendar (2, 3)| RequirePerson  | `GET /api/meetings?from&to` for the displayed month    | Calendar          |
| `/meetings/:meetingId`  | Meeting Details (4)   | RequirePerson  | `GET /api/meetings/{id}`                               | — (back link)     |
| `/my-tasks`             | My Tasks (5, 6, 8)    | RequirePerson  | `GET /api/me/tasks`                                    | My Tasks          |
| `/previous`             | Previous Meetings (7) | RequirePerson  | `GET /api/meetings`                                    | Previous Meetings |
| `*`                     | —                     | —              | redirect to `/calendar` (or `/` if no person)          | —                 |

## Behavior

- **Navigation**: exactly three items appear in the top bar on desktop and the bottom bar under
  720 px: Calendar, My Tasks, and Previous Meetings (FR-037).
- **RequirePerson guard**: if no current person is set, it redirects to `/` and remembers the
  requested path, then returns there after the name is entered.
- **Calendar month**: the displayed month lives in the URL query (`/calendar?month=2026-09`), so
  refresh and back navigation keep it. The default is the current month.
- **Create Meeting**: a modal over `/calendar` (route state, not a separate URL). On success it
  navigates to `/meetings/{newId}`.
- **Hidden or missing meeting** (404 from the API): the page shows "This meeting doesn't exist
  or isn't shared with you" and a link back to the Calendar.
- **Refresh on any route**: the page re-fetches from the backend (FR-033). The current person is
  restored from `sessionStorage` (R10).
