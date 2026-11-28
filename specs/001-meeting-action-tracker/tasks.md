---

description: "Task list for Meeting Action Tracker MVP implementation"
---

# Tasks: Meeting Action Tracker MVP

**Input**: Design documents from `specs/001-meeting-action-tracker/`

**Prerequisites**: plan.md, spec.md, research.md, data-model.md, contracts/rest-api.md,
contracts/ui-routes.md, quickstart.md

**Tests**: Required. Constitution Principle IX mandates backend pytest coverage of every
endpoint and business rule, a BRD §19 end-to-end test, and Vitest/RTL tests for API services and
critical components. Within each story, write the test tasks first and confirm they fail before
implementing.

**Organization**: Tasks are grouped by user story (spec.md US1–US5), so each story can be built
and tested on its own.

## Format: `[ID] [P?] [Story] Description`

- **[P]**: Can run in parallel (different files, no dependencies on incomplete tasks)
- **[Story]**: The user story the task belongs to (US1–US5)
- Paths follow the plan.md structure: `backend/app/…`, `backend/tests/…`, `frontend/src/…`
- Rule IDs (B1–B13) and record fields refer to `data-model.md`. Error codes and schemas refer to
  `contracts/rest-api.md`. Routes refer to `contracts/ui-routes.md`. Decisions R1–R16 refer to
  `research.md`.

---

## Phase 1: Setup (Shared Infrastructure)

**Purpose**: Create the two independent applications and their tooling (Principle I)

- [X] T001 Create the backend package skeleton:
  - empty `__init__.py` files in `backend/app/`, `backend/app/api/`, `backend/app/api/routes/`,
    `backend/app/services/`, `backend/app/models/`, `backend/app/schemas/`, and
    `backend/app/store/`;
  - test folders `backend/tests/unit/`, `backend/tests/api/`, `backend/tests/integration/`, and
    `backend/tests/e2e/`, each with an `__init__.py`.
- [X] T002 [P] Create the backend dependency files:
  - `backend/requirements.txt`: fastapi>=0.115, uvicorn[standard], pydantic>=2.
  - `backend/requirements-dev.txt`: `-r requirements.txt`, pytest, httpx, ruff.
- [X] T003 [P] Create `backend/pyproject.toml` with:
  - ruff settings: line-length 100, target py311, lint rules E, F, I, B, UP, ANN. The `ANN`
    rules enforce Principle X's type hints on public functions. Ignore `ANN` under `tests/`
    via `per-file-ignores`.
  - pytest settings: `testpaths = ["tests"]`, `pythonpath = ["."]`.
- [X] T004 [P] Create `backend/.env.example` documenting `CORS_ORIGINS=http://localhost:5173`,
  `CORS_ORIGIN_REGEX=`, and `SEED_DEMO_DATA=false` (research R14, R16).
- [X] T005 Scaffold the Vite + React 18 JavaScript app in `frontend/` (`package.json`,
  `index.html`, `src/main.jsx`, `vite.config.js`):
  - Add the dependency `react-router-dom@6`.
  - Add the dev dependencies vitest, jsdom, @testing-library/react,
    @testing-library/jest-dom, @testing-library/user-event, eslint, eslint-plugin-react,
    eslint-plugin-react-hooks, and prettier.
  - Configure Vitest in `vite.config.js` with `environment: 'jsdom'`, `globals: true`, and the
    setup file `src/setupTests.js`, which imports jest-dom.
- [X] T006 [P] Configure frontend linting and formatting:
  - `frontend/eslint.config.js` (flat config with react and react-hooks plugins). Set
    `react/no-danger` to `error`, so `dangerouslySetInnerHTML` can't be used (FR-041,
    Principle IV);
  - `frontend/.prettierrc`;
  - npm scripts `lint`, `format`, `format:check`, and `test` in `frontend/package.json`.
- [X] T007 [P] Create `frontend/.env.example` with `VITE_API_BASE_URL=http://localhost:8000`.
  Create `frontend/vercel.json` with a rewrite that sends all non-file paths to `/index.html`
  (research R14).
- [X] T008 [P] Create the root `.gitignore`. It covers `.venv/`, `__pycache__/`,
  `.pytest_cache/`, `.ruff_cache/`, `node_modules/`, `dist/`, `.env`, and `.env.local`.

---

## Phase 2: Foundational (Blocking Prerequisites)

**Purpose**: The domain core, the store, the error/identity plumbing, the API client, and the app
shell that every story uses

**⚠️ CRITICAL**: No user story work can begin until this phase is complete

### Backend core

- [X] T009 [P] Implement `normalize_name()` and `clean_display_name()` in
  `backend/app/models/names.py`:
  - `clean_display_name()` produces `data-model.md` Person.display_name: trim and collapse
    internal whitespace.
  - `normalize_name()` produces `data-model.md` Person.key: the cleaned name passed through
    `casefold()` (research R2).
  - This is the single name implementation for the whole backend (Principle VI).
- [X] T010 [P] Define the domain types in `backend/app/models/domain.py`. These are frozen
  dataclasses or Pydantic models with no FastAPI imports:
  - `Person` (`data-model.md` Person.display_name, Person.key);
  - `TaskStatus` StrEnum (`data-model.md` TaskStatus: `todo`, `in_progress`, `completed`);
  - `MeetingRecord` (`data-model.md` MeetingRecord.id, MeetingRecord.title,
    MeetingRecord.date, MeetingRecord.created_by, MeetingRecord.attendees,
    MeetingRecord.created_at);
  - `TaskRecord` (`data-model.md` TaskRecord.id, TaskRecord.meeting_id, TaskRecord.title,
    TaskRecord.assignee, TaskRecord.status, TaskRecord.created_at, TaskRecord.updated_at).
- [X] T011 [P] Implement the domain exceptions in `backend/app/services/exceptions.py`:
  `DomainError(code, message, details)` with the subclasses `InvalidPerson`, `NotFound`,
  `Forbidden`, and `ValidationFailed` (research R7). No FastAPI imports.
- [X] T012 Implement `InMemoryStore` in `backend/app/store/memory_store.py` (depends on T010):
  - a `threading.RLock`, plus the `_meetings`, `_tasks`, and `_task_ids_by_meeting` dicts;
  - `transaction()` as a context manager;
  - `next_meeting_id()` / `next_task_id()`, which issue `data-model.md` MeetingRecord.id and
    TaskRecord.id from never-reused counters formatted `M001`/`T001` (research R5);
  - `add_meeting`, `get_meeting`, `list_meetings`, `add_task`, `get_task`, `update_task`,
    `delete_task`, `list_tasks_for_meeting`, and `list_tasks`. Every one of these returns copies
    (research R6).
  - `reset()`.
- [X] T013 [P] Create `ErrorResponse` (with error code, message, and optional details) and
  `HealthOut` in `backend/app/schemas/common.py`, following `contracts/rest-api.md`.
- [X] T014 [P] Implement settings in `backend/app/config.py`. They read `CORS_ORIGINS`
  (comma-separated, defaulting to `http://localhost:5173`), `CORS_ORIGIN_REGEX` (optional), and
  `SEED_DEMO_DATA` (boolean, default false) from the environment once.
- [X] T015 Implement the exception handlers in `backend/app/api/errors.py`:
  - `DomainError` subclasses map to 400, 404, 403, and 422 with the `ErrorResponse` body.
  - `RequestValidationError` maps to 422 `VALIDATION_ERROR`, with `details` built from the
    Pydantic errors.
  - `StarletteHTTPException` maps into the same error shape.
  - Any other exception returns 500 `INTERNAL_ERROR` and is logged with method and path only.
- [X] T016 Implement `backend/app/api/deps.py`:
  - `get_store()`, which reads `request.app.state.store`.
  - `get_current_person()`, which reads the `X-Person-Name` header, URI-decodes it
    (`urllib.parse.unquote`), and builds the `Person` with the names helpers. It enforces rule
    B1 for `data-model.md` Person.display_name. If the name is missing, blank, or too long, it
    raises `InvalidPerson` with code `INVALID_PERSON_NAME` (research R1).
- [X] T017 [P] Implement `GET /health`, returning `HealthOut`, in
  `backend/app/api/routes/health.py`. It needs no person header and takes no store lock.
- [X] T018 Implement `create_app(store: InMemoryStore | None = None)` in `backend/app/main.py`:
  - attach the store to `app.state.store`;
  - add `CORSMiddleware` using the config values: allowed methods GET, POST, PATCH, PUT, DELETE,
    OPTIONS; allowed headers Content-Type and X-Person-Name; no credentials;
  - register the error handlers;
  - include the health router;
  - expose a module-level `app = create_app()`.
- [X] T019 Create `backend/tests/conftest.py` with:
  - a `store` fixture that returns a fresh `InMemoryStore`;
  - a `client` fixture that builds `TestClient(create_app(store=store))`;
  - an `as_person(name)` helper that builds an `X-Person-Name` header with URI encoding.
- [X] T020 [P] Write unit tests in `backend/tests/unit/test_names.py` for trim, internal
  whitespace collapse, `casefold` equality ("rahul" == " Rahul "), and non-ASCII names.
- [X] T021 [P] Write unit tests in `backend/tests/unit/test_memory_store.py` for:
  - sequential `M001`/`T001` IDs;
  - IDs never reused after delete;
  - returned copies not mutating the store;
  - `reset()` clearing data and counters.
- [X] T022 [P] Write API tests in `backend/tests/api/test_health_and_cors.py`:
  - `GET /health` returns 200 `{"status":"ok"}`;
  - a CORS preflight from an allowed origin is echoed back;
  - a preflight from a disallowed origin gets no `Access-Control-Allow-Origin` header.

### Frontend core

- [X] T023 [P] Create `frontend/src/styles/tokens.css` and `frontend/src/styles/global.css`:
  - copy the mockup's `:root` variables (colors, radius, shadow) into `tokens.css`;
  - put the base resets, typography scale, body background, visible focus outlines, and the
    720 px breakpoint custom media comment in `global.css`;
  - import both in `src/main.jsx` (research R13).
- [X] T024 [P] Create `frontend/src/config.js`, which exports `API_BASE_URL` from
  `import.meta.env.VITE_API_BASE_URL` and strips any trailing slash.
- [X] T025 Implement `frontend/src/services/apiClient.js`:
  - `request(method, path, { body, query })` prefixes `API_BASE_URL`, sends JSON, and adds
    `X-Person-Name: encodeURIComponent(name)` from a registered `getPersonName()` getter.
  - It also exports `setPersonNameGetter()`.
  - Error responses become `ApiError(status, code, message, details)`, parsed from the
    `ErrorResponse` body.
  - Network failures and timeouts become `ApiError` with code `NETWORK`.
  - A 204 response returns null.
  - This module is the only place that calls `fetch` (Principle IV).
- [X] T026 [P] Implement `frontend/src/context/PersonContext.jsx`:
  - a `PersonProvider` and `usePerson()` hook exposing `{ personName, setPerson, clearPerson }`;
  - the name is mirrored to `sessionStorage` under the key `mat.personName`, which is the only
    browser storage the app uses (research R10);
  - the provider registers the getter with `apiClient`.
- [X] T027 [P] Implement `useApiResource(fetcher, deps)` in
  `frontend/src/hooks/useApiResource.js`:
  - it returns `{ data, loading, error, reload, slow }`;
  - it fetches on mount and whenever `deps` change;
  - `slow` becomes true after 5 s of loading (research R14);
  - it ignores stale responses after unmount or deps change.
- [X] T028 [P] Create `frontend/src/constants/taskStatus.js`. It exports `TASK_STATUSES` in
  column order, mapping each code (`data-model.md` TaskStatus) to its label and color tokens:
  `todo` → "To Do"/amber, `in_progress` → "In Progress"/brand, `completed` → "Completed"/green
  (research R3).
- [X] T029 [P] Implement the date and color utilities:
  - `frontend/src/utils/dates.js`: `toIsoDate`, `parseIsoDate`, `monthRange(year, month)`,
    `formatLongDate`, and `formatMonthTitle`, using `Intl.DateTimeFormat` with no time zone
    shifts (research R8);
  - `frontend/src/utils/personColor.js`: `personColor(name)`, the mockup's hash mapped to the
    indigo, rose, and gold classes.
- [X] T030 [P] Build the shared UI primitives in `frontend/src/components/ui/`, each with a
  co-located `.module.css`: `Button.jsx` (primary, ghost, small), `Card.jsx`, `Modal.jsx` (focus
  trap, Esc to close, `aria-modal`), `ConfirmDialog.jsx`, `Avatar.jsx`, and `AvatarStack.jsx`.
- [X] T031 [P] Build the view-state primitives in `frontend/src/components/ui/`:
  - `LoadingState.jsx`, which shows "Waking up the server…" when `slow` is true;
  - `EmptyState.jsx`;
  - `ErrorState.jsx`, which shows the `ApiError` message and a Retry button;
  - `Toast.jsx`, a `ToastProvider` plus a `useToast` hook.
- [X] T032 Build the layout in `frontend/src/components/layout/`:
  - `AppShell.jsx`;
  - `TopBar.jsx`, with the brand, the current person's avatar and name, and "Not you? Switch",
    which clears the person and navigates to `/`;
  - `NavLinks.jsx`, with exactly Calendar, My Tasks, and Previous Meetings (FR-037);
  - `BottomNav.jsx`, which uses the same three items;
  - `RequirePerson.jsx`, which redirects to `/` and remembers the requested path.
- [X] T033 Implement `frontend/src/App.jsx` and finish `frontend/src/main.jsx`:
  - `main.jsx` wraps the app in `PersonProvider`, `ToastProvider`, and `BrowserRouter`.
  - `App.jsx` declares the routes from `contracts/ui-routes.md`. The app routes sit inside
    `RequirePerson` + `AppShell` and use placeholder page components for now. Unknown paths
    redirect.
- [X] T034 [P] Write tests in `frontend/src/services/apiClient.test.js` (mocked `fetch`) for:
  - base URL joining;
  - JSON body handling;
  - the encoded `X-Person-Name` header, for example "Zoë";
  - `ErrorResponse` → `ApiError` mapping;
  - network failure → `NETWORK`;
  - 204 → null.
- [X] T035 [P] Write tests in `frontend/src/components/layout/RequirePerson.test.jsx`: with no
  person it redirects to `/`; with a person it renders its children.

**Checkpoint**: The backend serves `/health` with CORS and the error shape. The frontend shell
renders the three nav items behind the person guard. User story work can begin.

---

## Phase 3: User Story 1 - Enter a name and schedule a shared meeting (Priority: P1) 🎯 MVP

**Goal**: A person enters a name, sees a monthly calendar of the meetings visible to them, creates
a meeting with attendees, and another attendee sees it from a different device (FR-001–FR-016,
FR-031–FR-036).

**Independent Test**:
1. Enter "Sheba" and create "Project Discussion" on 2026-09-10 with Rahul and John.
2. In another browser, enter "rahul". The meeting is on 10 September and opens.
3. "Priya" can't see it and gets 404 on direct access.

### Tests for User Story 1 ⚠️ (write first, confirm they fail)

- [X] T036 [P] [US1] Write API tests for `GET /api/me` in `backend/tests/api/test_me.py`:
  - 200 with `PersonOut` and a normalized key;
  - 400 `INVALID_PERSON_NAME` when the header is missing, blank, or longer than 50 chars;
  - a URI-encoded non-ASCII name round-trips correctly.
- [X] T037 [P] [US1] Write API tests for meetings in `backend/tests/api/test_meetings.py`.
  `POST /api/meetings` must return:
  - 201 with `MeetingDetail` and a `Location` header;
  - the caller as `created_by`;
  - 422 for a missing or blank title, a title over 120 chars, a missing or invalid date, a blank
    or over-long attendee, or more than 50 attendees;
  - attendees de-duplicated by key, keeping the first spelling.

  `GET /api/meetings?from&to` must:
  - return only visible meetings within the range;
  - return 422 when `from > to`.

  `GET /api/meetings/{id}` must:
  - return 200 for the creator and for attendees;
  - return 404 `MEETING_NOT_FOUND` for a non-attendee and for an unknown ID;
  - stay visible to a creator who removed themselves from the attendees.

  Every error must match the `ErrorResponse` shape.
- [X] T038 [P] [US1] Write unit tests in `backend/tests/unit/test_meeting_service.py` for create,
  the visibility rule B4, the range filter, the sort (date descending, then `created_at`
  descending), and that `task_count` starts at 0.
- [X] T039 [P] [US1] Write a multi-client integration test in
  `backend/tests/integration/test_shared_visibility.py`:
  - Sheba creates a meeting with Rahul and John.
  - Rahul's and John's calendar queries both include it.
  - Priya's does not, and her `GET` of the meeting returns 404.

  All of this runs against one app instance.
- [X] T040 [P] [US1] Write unit tests in `frontend/src/utils/calendarGrid.test.js`. The month
  grid must be 6×7 and Sunday-first, mark days outside the month with `outside: true`, and be
  correct for September 2026 (starts on a Tuesday) and for February in a leap year.
- [X] T041 [P] [US1] Write component tests in
  `frontend/src/features/name-entry/NameEntryPage.test.jsx`:
  - an empty or whitespace-only name shows a required message and doesn't navigate;
  - a valid name calls `getMe`, stores the person, and navigates to the remembered path or
    `/calendar`;
  - the "No password needed" text is present.
- [X] T042 [P] [US1] Write component tests in
  `frontend/src/features/calendar/CreateMeetingModal.test.jsx`:
  - the date is pre-filled and the current person is pre-added;
  - adding a duplicate name ignores it, regardless of case;
  - removing a tag works;
  - submitting without a title or date shows hints;
  - a 422 response's `details` appear on the matching fields;
  - success calls `createMeeting` and navigates to `/meetings/{id}`.

### Implementation for User Story 1

- [X] T043 [P] [US1] Create the meeting schemas in `backend/app/schemas/meeting.py`:
  - `MeetingCreate`, which validates `data-model.md` MeetingRecord.title,
    MeetingRecord.date, and MeetingRecord.attendees. Each attendee entry is validated per
    Person.display_name, and the model uses `extra="forbid"`.
  - `MeetingSummary` and `MeetingDetail`, following `contracts/rest-api.md`.
- [X] T044 [P] [US1] Create `TaskOut` in `backend/app/schemas/task.py`, following
  `contracts/rest-api.md`. `MeetingDetail.tasks` embeds it, and it includes
  `can_update_status`.
- [X] T045 [US1] Implement the mappers in `backend/app/schemas/mappers.py` (depends on T043,
  T044):
  - `to_meeting_summary(meeting, task_count, viewer)`;
  - `to_meeting_detail(meeting, tasks, viewer)`, which sets `is_creator` and
    `can_manage_tasks` by comparing keys;
  - `to_task_out(task, viewer)`, which sets `can_update_status`.
- [X] T046 [US1] Implement `MeetingService` in `backend/app/services/meeting_service.py`:
  - `create(person, title, date, attendees)` cleans and de-duplicates attendees by
    `data-model.md` Person.key (rule B3) and sets MeetingRecord.created_by to the caller.
  - `is_visible(meeting, person)` applies rule B4.
  - `list_visible(person, date_from, date_to)` sorts per the derived-views section of
    `data-model.md` and validates `from <= to` (raising `ValidationFailed` otherwise).
  - `get_visible(person, meeting_id)` raises `NotFound("MEETING_NOT_FOUND")` when the meeting
    is missing or hidden.
  - Every method runs inside `store.transaction()`.
- [X] T047 [US1] Add a `get_meeting_service` provider to `backend/app/api/deps.py`.
- [X] T048 [P] [US1] Implement `GET /api/me` in `backend/app/api/routes/people.py`. It returns
  `PersonOut` (create `backend/app/schemas/person.py` for it).
- [X] T049 [US1] Implement the meeting routes in `backend/app/api/routes/meetings.py`:
  - `GET /api/meetings`, with optional `from`/`to` date query parameters (use
    `alias="from"`);
  - `POST /api/meetings`, which returns 201 with a `Location` header;
  - `GET /api/meetings/{meeting_id}`.

  Handlers are sync `def` with no business logic. Include the people and meetings routers in
  `backend/app/main.py`.
- [X] T050 [P] [US1] Implement `frontend/src/services/peopleApi.js` (`getMe()`) and
  `frontend/src/services/meetingsApi.js` (`listMeetings({ from, to })`,
  `createMeeting(payload)`, `getMeeting(id)`). Add tests in
  `frontend/src/services/meetingsApi.test.js` and `frontend/src/services/peopleApi.test.js`
  that check paths, query strings, bodies, and `ApiError` propagation. Every API service module
  must be tested (Principle IX).
- [X] T051 [P] [US1] Implement `buildMonthGrid(year, month)` in
  `frontend/src/utils/calendarGrid.js` (research R11).
- [X] T052 [P] [US1] Build `NameEntryPage.jsx` and `NameEntryPage.module.css` in
  `frontend/src/features/name-entry/`, following mockup Screen 1:
  - the gradient background, logo mark, name field (`maxLength` 50), and Continue button
    (Enter submits);
  - the "No password needed…" note (FR-001);
  - quick-pick chips for Sheba, Rahul, and John;
  - Continue calls `getMe()` before calling `setPerson`.
- [X] T053 [P] [US1] Build `NameTagInput.jsx` and `NameTagInput.module.css` in
  `frontend/src/components/ui/`. They provide add-on-Enter, an Add button, removable tags with ×
  and accessible labels, and case- and space-insensitive de-duplication on the client.
- [X] T054 [US1] Build `CreateMeetingModal.jsx` and its `.module.css` in
  `frontend/src/features/calendar/`:
  - a title input (`maxLength` 120), a native `<input type="date">`, and a `NameTagInput`
    pre-seeded with the current person;
  - Cancel and Create buttons;
  - server 422 `details` mapped onto the matching fields;
  - on success, navigate to `/meetings/{id}` (FR-010, FR-014, FR-015).
- [X] T055 [US1] Build the calendar components in `frontend/src/features/calendar/`, each with a
  `.module.css`:
  - `MonthHeader.jsx`: month title, previous/next buttons, and "+ New Meeting";
  - `MonthGrid.jsx`: the SUN–SAT header and today's highlight;
  - `DayCell.jsx`: up to 2 pills plus "+N more"; clicking the empty area opens create with that
    date;
  - `MeetingPill.jsx`: colored with `personColor(created_by)`, opens the meeting;
  - `DayOverflowPopover.jsx`: lists every meeting on that day.
- [X] T056 [US1] Build `CalendarPage.jsx` in `frontend/src/features/calendar/`:
  - read `?month=YYYY-MM` (defaulting to the current month);
  - fetch `listMeetings(monthRange)` with `useApiResource` and group the meetings by ISO date;
  - render loading, error, and empty-calendar states;
  - host `CreateMeetingModal` (FR-007–FR-011).
- [X] T057 [US1] Build `MeetingDetailsPage.jsx` and `MeetingHeader.jsx` (with `.module.css`) in
  `frontend/src/features/meetings/`:
  - a back link to the Calendar;
  - the title, formatted date, task-count chip, and an `AvatarStack` with the attendee names;
  - a read-only task list placeholder, which renders `tasks` with their assignee and status
    label;
  - the "This meeting doesn't exist or isn't shared with you" state on 404 (FR-016, FR-031).
- [X] T058 [US1] Wire `NameEntryPage`, `CalendarPage`, and `MeetingDetailsPage` into the routes
  in `frontend/src/App.jsx`, replacing the placeholders.

**Checkpoint**: US1 works end to end. Meetings are created, shared, hidden from non-attendees,
and visible across two browsers.

---

## Phase 4: User Story 2 - Add and manage tasks in a meeting (Priority: P2)

**Goal**: The meeting creator adds, edits (title and assignee), and deletes tasks assigned to
attendees. Everyone else who can see the meeting gets a read-only view (FR-016–FR-022).

**Independent Test**:
1. As Sheba (the creator), add "Prepare presentation" for Rahul. It appears with status To Do.
2. Edit it, then delete it.
3. As Rahul, the meeting shows its tasks without add/edit/delete controls, and direct API calls
   return 403.

### Tests for User Story 2 ⚠️

- [X] T059 [P] [US2] Write API tests in `backend/tests/api/test_tasks_manage.py`.

  `POST /api/meetings/{id}/tasks` must return:
  - 201 with `status=todo`, a `T###` ID, and `meeting_id` set;
  - the assignee stored with the attendee's spelling ("rahul" becomes "Rahul");
  - 403 `NOT_MEETING_CREATOR` for an attendee who isn't the creator;
  - 404 for a non-attendee and for an unknown meeting;
  - 422 `ASSIGNEE_NOT_ATTENDEE`;
  - 422 for a blank or over-long title;
  - 422 when the body includes `status`.

  `PATCH /api/tasks/{id}` must return:
  - 200 when changing the title and/or the assignee;
  - 422 for an empty body or extra fields;
  - 403 for a non-creator;
  - 422 for a non-attendee assignee.

  `DELETE /api/tasks/{id}` must return 204, and a later `GET` of the meeting must no longer
  list the task. A delete by a non-creator returns 403.
- [X] T060 [P] [US2] Write unit tests in `backend/tests/unit/test_task_service_manage.py` for
  rules B5–B8, B12, and B13, and for the order of checks: 404, then 403, then 422.
- [X] T061 [P] [US2] Write component tests in `frontend/src/features/meetings/TaskForm.test.jsx`:
  - the assignee `<select>` lists only attendees;
  - a blank title shows a hint;
  - submit calls `createTask`;
  - edit mode pre-fills the fields and calls `updateTask`.

### Implementation for User Story 2

- [X] T062 [P] [US2] Add `TaskCreate` and `TaskUpdate` to `backend/app/schemas/task.py`:
  - `TaskCreate` validates `data-model.md` TaskRecord.title and TaskRecord.assignee, using
    `extra="forbid"`.
  - `TaskUpdate` has both fields optional and requires at least one of them (rule B12),
    using `extra="forbid"`.
- [X] T063 [US2] Implement `TaskService` in `backend/app/services/task_service.py`:
  - `create(person, meeting_id, title, assignee)`:
    - visibility check (404, rule B13);
    - creator check (403 `NOT_MEETING_CREATOR`, rule B5);
    - assignee must be an attendee, matched by `data-model.md` Person.key, otherwise 422
      `ASSIGNEE_NOT_ATTENDEE` (rule B7);
    - stores the attendee's display spelling for `data-model.md` TaskRecord.assignee;
    - sets `data-model.md` TaskRecord.status to `todo` (rule B8) and TaskRecord.meeting_id;
  - `update(person, task_id, title?, assignee?)`, with the same checks and an updated
    `updated_at`;
  - `delete(person, task_id)`, which also removes the task from the meeting index.

  Each use case runs in a single `store.transaction()` (research R6).
- [X] T064 [US2] Add a `get_task_service` provider to `backend/app/api/deps.py`. Make
  `MeetingService.get_visible` return the meeting's tasks, ordered by `created_at`, so the
  detail view can map them.
- [X] T065 [US2] Implement the task routes in `backend/app/api/routes/tasks.py`:
  `POST /api/meetings/{meeting_id}/tasks` (201 `TaskOut`), `PATCH /api/tasks/{task_id}`
  (200 `TaskOut`), and `DELETE /api/tasks/{task_id}` (204). Include the router in
  `backend/app/main.py`.
- [X] T066 [P] [US2] Implement `createTask(meetingId, payload)`, `updateTask(taskId, payload)`,
  and `deleteTask(taskId)` in `frontend/src/services/tasksApi.js`, with tests in
  `frontend/src/services/tasksApi.test.js`.
- [X] T067 [P] [US2] Build `TaskForm.jsx` and its `.module.css` in
  `frontend/src/features/meetings/`:
  - a title input (`maxLength` 120) and an assignee `<select>` limited to attendees;
  - add and edit modes;
  - server 422 `details` shown inline;
  - "add at least one attendee" messaging when the attendee list is empty.
- [X] T068 [US2] Build `TaskList.jsx` and `TaskRow.jsx` (with `.module.css`) in
  `frontend/src/features/meetings/`:
  - each row shows the title, "Assigned to X", and a read-only status label;
  - when `can_manage_tasks` is true, rows also show Edit (inline `TaskForm`) and Delete
    (`ConfirmDialog`) controls;
  - empty state: "No tasks yet."
- [X] T069 [US2] Integrate task management into `MeetingDetailsPage.jsx` in
  `frontend/src/features/meetings/`:
  - "+ Add Task" toggles `TaskForm`, shown only when `can_manage_tasks` is true (FR-022);
  - reload from the backend after each create, update, or delete (Principle II);
  - on 403, show the error toast;
  - on 404 `TASK_NOT_FOUND` (the task was deleted in another session), show "This task no
    longer exists" and reload the meeting;
  - on 404 `MEETING_NOT_FOUND`, switch to the not-shared state (spec Edge Cases: Stale view).

**Checkpoint**: US1 and US2 work on their own. Creators manage tasks, and the backend rejects
everyone else.

---

## Phase 5: User Story 3 - Track my own tasks on a status board (Priority: P3)

**Goal**: The My Tasks Kanban shows only the current person's tasks. Status changes work by
drag-and-drop, by a tap/keyboard control, and from Meeting Details, and are saved immediately with
rollback on failure (FR-023–FR-028).

**Independent Test**:
1. With tasks for Rahul, Sheba, and John, Rahul's My Tasks shows only his own.
2. Drag a task To Do → In Progress, then use the select to set Completed.
3. Sheba's Meeting Details shows it as Completed.
4. A status change sent as Sheba returns 403.

### Tests for User Story 3 ⚠️

- [X] T070 [P] [US3] Write API tests in `backend/tests/api/test_task_status.py` for
  `PUT /api/tasks/{id}/status`:
  - 200 for the assignee, for every transition including backwards ones;
  - setting the same status again is idempotent (200);
  - 403 `NOT_TASK_ASSIGNEE` for the meeting creator who isn't the assignee, and for another
    attendee;
  - 404 for a non-attendee;
  - 422 for `"To Do"`, `"pending"`, or a missing status.

  Also write service-layer unit tests, which don't go through HTTP (Principle IX), in
  `backend/tests/unit/test_task_service_status.py`:
  - `set_status`: rules B9 and B13, every transition, idempotency, and the check order (404,
    then 403);
  - `list_for_person`: rule B11, key-based matching, the included meeting title and date, and
    the ordering.
- [X] T071 [P] [US3] Write API tests in `backend/tests/api/test_my_tasks.py` for
  `GET /api/me/tasks`:
  - it returns only the caller's tasks across several meetings, matched regardless of case or
    surrounding spaces;
  - it includes `meeting_title` and `meeting_date`;
  - it is ordered by `meeting_date` ascending, then `created_at`;
  - it returns an empty list for a person with no tasks.
- [X] T072 [P] [US3] Write the BRD §19 end-to-end test in
  `backend/tests/e2e/test_brd_scenario.py`. It follows the exact sequence in
  `contracts/rest-api.md` "Example: BRD §19 sequence", including Sheba's 403 and Priya's 404.
  This test is a release gate.
- [X] T073 [P] [US3] Write component tests in
  `frontend/src/features/my-tasks/MyTasksPage.test.jsx`:
  - tasks render in the correct columns;
  - empty columns show "No tasks";
  - changing the `StatusSelect` calls `setTaskStatus` and moves the card;
  - a failed call moves the card back and shows the error toast;
  - a 404 shows "This task no longer exists" and reloads the board;
  - clicking a card navigates to its meeting.

### Implementation for User Story 3

- [X] T074 [P] [US3] Add `TaskStatusUpdate` (validates `data-model.md` TaskRecord.status) and
  `MyTaskItem` (following `contracts/rest-api.md`) to `backend/app/schemas/task.py`.
- [X] T075 [US3] Add two methods to `TaskService` in `backend/app/services/task_service.py`:
  - `set_status(person, task_id, status)`: visibility (404), then assignee check by
    `data-model.md` Person.key (403 `NOT_TASK_ASSIGNEE`, rule B9). Any transition is allowed,
    per the state-transitions section of `data-model.md`. It updates `updated_at`.
  - `list_for_person(person)`: rule B11, returning MyTaskItem data with the meeting title and
    date in the order above.
- [X] T076 [US3] Implement `PUT /api/tasks/{task_id}/status` in
  `backend/app/api/routes/tasks.py`, and `GET /api/me/tasks` in
  `backend/app/api/routes/my_tasks.py`. Include the `my_tasks` router in `backend/app/main.py`.
- [X] T077 [P] [US3] Add `setTaskStatus(taskId, status)` and `listMyTasks()` to
  `frontend/src/services/tasksApi.js`, and extend `frontend/src/services/tasksApi.test.js` to
  cover them.
- [X] T078 [P] [US3] Build `StatusChip.jsx` (a read-only colored chip) and `StatusSelect.jsx` (a
  native `<select>` styled as a chip, with an accessible label like "Status for <task>") in
  `frontend/src/components/ui/`, with `.module.css`. Both use the labels and colors from
  `constants/taskStatus.js`.
- [X] T079 [US3] Build `KanbanBoard.jsx`, `KanbanColumn.jsx`, and `TaskCard.jsx` (with
  `.module.css`) in `frontend/src/features/my-tasks/`:
  - three columns in `TASK_STATUSES` order, each with a header dot;
  - cards are `draggable` and show the title, the meeting title, and a `StatusSelect`;
  - columns handle `dragover`/`dragleave`/`drop`, with a drag-over highlight;
  - clicking a card body opens `/meetings/{meeting_id}` (research R12).
- [X] T080 [US3] Build `MyTasksPage.jsx` in `frontend/src/features/my-tasks/`:
  - load `listMyTasks()` with `useApiResource`;
  - make status changes optimistic: move the card and call `setTaskStatus`. On success, replace
    the card's data with the returned `TaskOut` (Principle II). On `ApiError`, restore the
    previous status and show a toast (FR-028). On 404 `TASK_NOT_FOUND`, show "This task no
    longer exists" and reload the board (spec Edge Cases: Stale view);
  - show loading and error states;
  - show the subtitle "Tasks assigned to <name>, across all meetings".
- [X] T081 [US3] Update `TaskRow.jsx` in `frontend/src/features/meetings/`:
  - render `StatusSelect` when `can_update_status` is true and `StatusChip` otherwise (FR-027);
  - status changes call `setTaskStatus` and then reload the meeting.
- [X] T082 [US3] Wire `MyTasksPage` into the `/my-tasks` route in `frontend/src/App.jsx`.

**Checkpoint**: The full BRD §19 loop works through the API (T072 passes) and in the UI.

---

## Phase 6: User Story 4 - Revisit previous meetings (Priority: P4)

**Goal**: A list of every meeting visible to the person, newest date first, with its title, date,
and task count, each opening its details (FR-029, FR-030).

**Independent Test**: Create three meetings with 0, 1, and 3 tasks on different dates. Previous
Meetings lists them newest first with the correct counts and opens each one. A person who sees no
meetings gets an empty state.

### Tests for User Story 4 ⚠️

- [X] T083 [P] [US4] Write API tests in `backend/tests/api/test_previous_meetings.py` for
  `GET /api/meetings` with no range:
  - it returns only visible meetings;
  - it sorts by date descending, then `created_at` descending;
  - `task_count` is correct after tasks are added and deleted;
  - `is_creator` is set correctly for the viewer.

  The `task_count` cases use US2's task endpoints (T065).
- [X] T084 [P] [US4] Write component tests in
  `frontend/src/features/previous-meetings/PreviousMeetingsPage.test.jsx`: rows render the
  title, formatted date, and "N tasks" (with the singular "1 task"); the empty state appears;
  clicking a row navigates to the meeting. Also, a meeting titled `<b>x</b>` must appear as
  literal text, with no `<b>` element in the DOM (FR-041).

### Implementation for User Story 4

- [X] T085 [P] [US4] Build `MeetingListItem.jsx` and its `.module.css` in
  `frontend/src/features/previous-meetings/`:
  - a day-number badge colored with `personColor(created_by)`;
  - the title, the long-format date, and the task count, using correct singular/plural;
  - the whole row is a link.
- [X] T086 [US4] Build `PreviousMeetingsPage.jsx` in `frontend/src/features/previous-meetings/`.
  It calls `listMeetings()` with no range through `useApiResource`, renders loading, empty
  ("No meetings yet."), and error states, and is wired into the `/previous` route in
  `frontend/src/App.jsx`.

**Checkpoint**: US1–US4 are complete and each can be tested on its own.

---

## Phase 7: User Story 5 - Use the application on a phone (Priority: P5)

**Goal**: Every screen is usable from 360 px with no horizontal scrolling. Navigation stays
reachable, statuses can be changed by tap, and every control works from the keyboard
(FR-039, SC-006, Principle VIII).

**Independent Test**: At 360 px and 414 px widths, complete US1–US4 by touch emulation with no
horizontal scrolling and without drag-and-drop (quickstart.md §5).

### Tests for User Story 5 ⚠️

- [X] T087 [P] [US5] Write accessibility tests in
  `frontend/src/components/layout/AppShell.test.jsx`:
  - `BottomNav` and `NavLinks` render exactly three links with accessible names;
  - the active link has `aria-current="page"`;
  - "Not you? Switch" can be activated from the keyboard.

### Implementation for User Story 5

- [X] T088 [P] [US5] Make the app shell responsive in `AppShell.module.css`,
  `TopBar.module.css`, and `BottomNav.module.css` (in `frontend/src/components/layout/`). Under
  720 px:
  - hide the top-bar nav links;
  - show a fixed `BottomNav`, with safe-area padding and bottom padding on the content;
  - shrink the top-bar padding.
- [X] T089 [P] [US5] Make the calendar responsive in `DayCell.module.css` and
  `MonthGrid.module.css` (in `frontend/src/features/calendar/`). Under 720 px:
  - compact cells show colored dots instead of pill text;
  - tapping a day with meetings opens `DayOverflowPopover`;
  - the grid never overflows horizontally.
- [X] T090 [P] [US5] Make the My Tasks board responsive in `KanbanBoard.module.css` and
  `TaskCard.module.css` (in `frontend/src/features/my-tasks/`). Under 720 px, columns stack
  vertically, cards span the full width, and `StatusSelect` tap targets are at least 44 px.
- [X] T091 [P] [US5] Update `frontend/src/components/ui/Modal.module.css`,
  `frontend/src/features/meetings/TaskForm.module.css`, and
  `frontend/src/features/meetings/TaskRow.module.css`. Under 720 px:
  - modals become full-width bottom sheets, scrollable within the viewport;
  - task rows and the add-task form wrap without overflow.
- [X] T092 [US5] Run the keyboard and focus pass across every screen in `frontend/src/`:
  - visible focus rings;
  - Enter/Space activate calendar cells, pills, cards, and rows (use `button` or `a`
    semantics);
  - `aria-label`s on icon-only controls (×, previous/next month).

  Fix any issues found.

**Checkpoint**: Every story works on phone and desktop widths.

---

## Phase 8: Polish & Cross-Cutting Concerns

**Purpose**: Seed data, contract conformance, concurrency, deployment, and the release gates

- [X] T093 [P] Implement `backend/app/store/seed.py`, which loads the mockup's three meetings and
  seven tasks through the services. Call it from `create_app()` in `backend/app/main.py` only
  when `SEED_DEMO_DATA` is true (research R16). Add a test in
  `backend/tests/unit/test_seed.py`.
- [X] T094 [P] Write a concurrency smoke test in `backend/tests/integration/test_concurrency.py`.
  50 threads create tasks in one meeting at the same time, and the test checks that there are 50
  tasks with 50 unique `T###` IDs and that `task_count` is 50 (research R6). Also time 200
  sequential `GET /api/meetings/{id}` and `GET /api/me/tasks` calls in-process, and assert that
  p95 is under 100 ms (plan Performance Goals).
- [X] T095 [P] Write a contract conformance test in
  `backend/tests/api/test_openapi_contract.py`. It asserts that `/openapi.json` exposes exactly
  the 10 method + path pairs listed in `contracts/rest-api.md`, and that every `/api/*`
  operation documents its error responses.
- [X] T096 [P] Create `render.yaml` at the repository root with:
  - one web service: `rootDir: backend`, the build and start commands from `quickstart.md` §6,
    and `healthCheckPath: /health`;
  - `numInstances: 1` and no autoscaling;
  - the environment variables `PYTHON_VERSION=3.12`, `CORS_ORIGINS` (sync: false),
    `CORS_ORIGIN_REGEX` (sync: false), and `SEED_DEMO_DATA=false`.
- [X] T097 [P] Write `README.md` at the repository root. It gives a project overview, the
  architecture in a paragraph, local run, test, and deploy steps (linking to
  `specs/001-meeting-action-tracker/quickstart.md`), the environment variable reference, and the
  statement that name-based identification is not security (Principle VII).
- [X] T098 Run the backend quality gates:
  - `ruff check .` and `ruff format --check .` in `backend/`;
  - `pytest` in `backend/`, with every test passing, including
    `tests/e2e/test_brd_scenario.py`.

  Fix any failures.
- [X] T099 Run the frontend quality gates in `frontend/`: `npm run lint`, `npm run format:check`,
  `npm test -- --run`, and `npm run build`, all green. Fix any failures.
- [ ] T100 Do the local manual validation in `quickstart.md`:
  - the §4 two-browser script (Sheba, Rahul, Priya) and the curl 403 check;
  - the §5 responsive checklist at 360, 768, and 1280 px.

  Record any defects as follow-up tasks.
- [ ] T101 Deploy the backend to Render and the frontend to Vercel following `quickstart.md` §6,
  in this order:
  1. Deploy the backend.
  2. Set `VITE_API_BASE_URL` on Vercel and deploy the frontend.
  3. Add the Vercel origin to Render's `CORS_ORIGINS`.
- [ ] T102 Run the deployment checks in `quickstart.md` §7:
  - the health check;
  - the CORS preflight allow and deny cases;
  - a deep-link refresh on `/my-tasks`;
  - a single instance in the Render dashboard;
  - the post-restart empty state;
  - the §4 script repeated on two real devices;
  - SC-007: once the server is awake, open each of the 5 screens with the DevTools Network panel
    open, and confirm data shows within 2 s on both broadband and simulated "Fast 4G".
- [ ] T103 Before the first commit or merge:
  1. A human reviews the complete AI-generated diff of `backend/`, `frontend/`, `render.yaml`,
     and `README.md`, and records the approval in the commit or PR description (constitution
     Workflow: "Code written by the AI agent MUST be reviewed by a human").
  2. Remove the temporary Sync Impact Report HTML comment from the top of
     `.specify/memory/constitution.md` (constitution governance note).

---

## Dependencies & Execution Order

### Phase Dependencies

- **Setup (Phase 1)**: no dependencies.
- **Foundational (Phase 2)**: depends on Setup and blocks every story.
- **US1 (Phase 3)**: depends on Foundational. This is the MVP.
- **US2 (Phase 4)**: depends on Foundational and on US1's meeting service, schemas, and Meeting
  Details page (T043–T049, T057), because tasks live inside meetings.
- **US3 (Phase 5)**: depends on US2, because status changes need tasks to exist (T063, T065).
  The backend tests and endpoints can be developed against tasks created directly in the store
  in fixtures.
- **US4 (Phase 6)**: its implementation depends only on US1's `GET /api/meetings` (T046,
  T049). Its API test T083 also needs US2's task endpoints (T065) for the `task_count` cases.
  It can run in
  parallel with US2 and US3.
- **US5 (Phase 7)**: depends on the screens it styles (US1–US4 components exist). Each T088–T091
  can start as soon as its screen exists.
- **Polish (Phase 8)**: T093–T097 can start after US3. T098–T103 run last.

### User Story Dependency Graph

```text
Setup → Foundational → US1 (P1, MVP) ─┬─→ US2 (P2) → US3 (P3) ─┐
                                      ├─→ US4 (P4) ─────────────┼─→ US5 (P5) → Polish
                                      └─────────────────────────┘
```

### Within Each User Story

- Test tasks first, and they must fail. Then schemas → services → deps/routes → frontend API
  service → components → page wiring.
- Backend tasks that edit the same file (`deps.py`, `main.py`, `schemas/task.py`,
  `task_service.py`, `routes/tasks.py`, `App.jsx`) run in order and are never marked [P].

### Parallel Opportunities

- Setup: T002, T003, T004, T006, T007, and T008 in parallel, after T001 and T005.
- Foundational: T009, T010, T011, T013, and T014 in parallel. Then T012 → T015 → T016 → T018.
  On the frontend, T023, T024, T026, T027, T028, T029, T030, and T031 in parallel, then T025 →
  T032 → T033. The tests T020, T021, T022, T034, and T035 in parallel.
- US1: all tests T036–T042 in parallel. T043, T044, T048, T050, T051, T052, and T053 in parallel.
- US2: T059, T060, and T061 in parallel. T062, T066, and T067 in parallel.
- US3: T070, T071, T072, and T073 in parallel. T074, T077, and T078 in parallel.
- US4 can proceed alongside US2 and US3 once US1 is done.
- US5: T088, T089, T090, and T091 in parallel.
- Polish: T093, T094, T095, T096, and T097 in parallel.

---

## Parallel Example: User Story 1

```bash
# Launch all US1 tests together (they should fail first):
Task: "API tests for GET /api/me in backend/tests/api/test_me.py"
Task: "API tests for meetings in backend/tests/api/test_meetings.py"
Task: "Unit tests for MeetingService in backend/tests/unit/test_meeting_service.py"
Task: "Multi-client visibility test in backend/tests/integration/test_shared_visibility.py"
Task: "buildMonthGrid tests in frontend/src/utils/calendarGrid.test.js"
Task: "NameEntryPage tests in frontend/src/features/name-entry/NameEntryPage.test.jsx"
Task: "CreateMeetingModal tests in frontend/src/features/calendar/CreateMeetingModal.test.jsx"

# Then launch the independent US1 building blocks together:
Task: "Meeting schemas in backend/app/schemas/meeting.py"
Task: "TaskOut schema in backend/app/schemas/task.py"
Task: "GET /api/me route in backend/app/api/routes/people.py"
Task: "peopleApi.js + meetingsApi.js in frontend/src/services/"
Task: "buildMonthGrid in frontend/src/utils/calendarGrid.js"
Task: "NameEntryPage in frontend/src/features/name-entry/"
Task: "NameTagInput in frontend/src/components/ui/"
```

## Parallel Example: User Story 3

```bash
Task: "Status API tests in backend/tests/api/test_task_status.py"
Task: "My Tasks API tests in backend/tests/api/test_my_tasks.py"
Task: "BRD §19 e2e test in backend/tests/e2e/test_brd_scenario.py"
Task: "MyTasksPage tests in frontend/src/features/my-tasks/MyTasksPage.test.jsx"
Task: "StatusChip + StatusSelect in frontend/src/components/ui/"
```

---

## Implementation Strategy

### MVP First (User Story 1 Only)

1. Phase 1, Setup: T001–T008.
2. Phase 2, Foundational: T009–T035. This blocks everything else.
3. Phase 3, US1: T036–T058.
4. **Stop and validate**: two browsers, with Sheba creating a meeting and Rahul seeing it and
   Priya not. Optionally deploy at this point (T096, T101) to prove the Render + Vercel topology
   early.

### Incremental Delivery

1. US1: shared meetings (the MVP demo).
2. US2: task management by the creator.
3. US3: My Tasks and status changes. The BRD §19 test (T072) goes green, so the core product is
   complete.
4. US4: Previous Meetings.
5. US5: mobile polish.
6. Phase 8: seed data, contract conformance, deployment, and the release gates.

### Release Gate (Constitution: Development Workflow and Quality Gates)

The feature is complete only when T098 (backend lint and tests, including BRD §19), T099
(frontend lint, tests, and build), T100 (manual mobile and desktop check), and T102 (deployed
verification) all pass, and no rule B1–B13 has been weakened.

---

## Notes

- [P] means different files and no dependency on an incomplete task.
- Business rules are implemented **only** in `backend/app/services/`. Frontend checks are hints
  (Principle VI).
- The frontend must never cache shared data or write it to browser storage. Only `mat.personName`
  goes in `sessionStorage` (Principle II).
- Commit after each task or logical group, and stop at any checkpoint to validate a story on its
  own.
