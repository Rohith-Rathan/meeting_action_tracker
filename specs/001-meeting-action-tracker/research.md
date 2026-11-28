# Phase 0 Research: Meeting Action Tracker MVP

**Feature**: [spec.md](./spec.md) | **Plan**: [plan.md](./plan.md) | **Date**: 2026-11-28

The constitution (v1.0.0) fixes the stack: React + Vite, FastAPI + Pydantic v2, in-memory store,
Vercel, and Render. The Technical Context had no open `NEEDS CLARIFICATION` items. This document
records the design decisions that the stack doesn't settle by itself.

---

## R1. How the backend learns who is acting (name-based identity)

- **Decision**: Every `/api/*` request carries the current person's name in a request header,
  `X-Person-Name`. The frontend URI-encodes the value with `encodeURIComponent`, and the backend
  decodes it, then trims and validates it. One FastAPI dependency (`get_current_person`) resolves
  the header into a `Person` value object for every route.
- **Rationale**:
  - The rule is uniform: every endpoint receives the actor the same way, and no request body has
    to repeat it.
  - Resource URLs stay clean (`/api/tasks/{id}`, not `/api/people/{name}/tasks/{id}`).
  - A single dependency is the single enforcement point for the "name is required" rule (FR-002,
    FR-035).
  - URI-encoding is required because HTTP header values are Latin-1. Without it, names like
    "Zoë" or "राहुल" would be rejected or garbled.
- **Alternatives considered**:
  - Query parameter `?as=Rahul`: leaks into logs and links, and is easy to forget on mutations.
  - `actor` field in each request body: GET requests have no body, and it duplicates the
    contract.
  - Cookie or session token: drifts toward authentication, which Principle VII prohibits.
- **Not security**: Anyone can send any name. This matches the BRD and is documented as such.

## R2. Name normalization and matching

- **Decision**: One function, `normalize_name(raw) -> key`:
  1. Trim the string.
  2. Collapse internal whitespace runs to a single space.
  3. Apply `str.casefold()`.

  The display name is the trimmed, collapsed original spelling. Names must be 1–50 characters
  after trimming.
- **Rationale**: Spec FR-005 says "rahul", "Rahul", and " Rahul " are the same person.
  `casefold()` handles non-ASCII case better than `lower()`. Principle VI requires a single shared
  function.
- **Alternatives considered**:
  - Exact match: rejected by the spec.
  - Unicode NFKC normalization as well: unnecessary for the MVP, and it could merge visually
    distinct names unexpectedly.

## R3. Task status representation

- **Decision**: The wire format uses stable codes: `todo`, `in_progress`, `completed`. These are a
  Python `StrEnum` named `TaskStatus`. Display labels (To Do, In Progress, Completed) and colors
  live in a single frontend constant module, `constants/taskStatus.js`.
- **Rationale**: Codes are stable identifiers with no spaces, and they decouple the API from UI
  wording. The mockup's `Pending` vs `To Do` mismatch is resolved: the code is `todo` and the
  label is "To Do". Each side defines the values in exactly one place (Principle VI).
- **Alternatives considered**: Sending display strings on the wire ("To Do"). This ties the API
  to copy changes and invites case/spacing bugs.

## R4. Visibility enforcement and response codes

- **Decision**:
  - A meeting is visible to a person if the person is its creator or an attendee (FR-031).
  - If a meeting doesn't exist or isn't visible, every endpoint that addresses it, or one of its
    tasks, returns **404 `MEETING_NOT_FOUND` / `TASK_NOT_FOUND`**.
  - If the meeting is visible but the action isn't permitted, the endpoint returns **403**
    (`NOT_MEETING_CREATOR`, `NOT_TASK_ASSIGNEE`).
- **Rationale**: The spec says to refuse "without revealing its contents". Returning 404 also
  avoids revealing that the meeting exists. 403 is reserved for people who can already see the
  meeting, as Principle VI requires.
- **Alternatives considered**: Always returning 403. That confirms to non-attendees that a
  meeting ID exists.

## R5. Unique ID generation

- **Decision**: The store keeps two monotonically increasing counters, one for meetings and one
  for tasks. IDs are formatted as `M001`, `M002`, … and `T001`, … Zero-padding is 3 digits, and
  the IDs grow naturally past 999 (`M1000`). Counters are incremented inside the store lock and
  are never reused, even after a task is deleted.
- **Rationale**: This matches the BRD examples (M001, T001). Counters are readable in demos and
  guaranteed unique within the process, which is all Principle III requires. After a restart,
  data and IDs reset together, so there are no collisions.
- **Alternatives considered**: UUID4. It is unique across processes, but that isn't needed with a
  single instance, and the IDs are unreadable in demos and tests.

## R6. Concurrency and consistency in the in-memory store

- **Decision**:
  - Run a single Uvicorn worker.
  - Route handlers are plain `def` functions, so FastAPI runs them in its thread pool.
  - The store owns a `threading.RLock`. Services perform each whole use case inside
    `with store.transaction():` (read → validate rules → mutate), so checks and writes are
    atomic.
  - Reads also take the lock and return copies, never live references, so no response can see a
    half-applied change.
- **Rationale**: Thread-pool execution means requests can interleave. A single coarse lock is
  simple, correct, and more than fast enough at MVP scale (tens of users, operations measured in
  microseconds). Principle III requires serialized store access.
- **Alternatives considered**:
  - `async def` handlers without a lock: correct only while no handler ever awaits mid-operation,
    which is fragile.
  - Per-entity locks: premature complexity.
  - `asyncio.Lock`: would also work, but doesn't protect sync code.

## R7. Error response shape and exception handling

- **Decision**: Every error uses this body:

  ```json
  {"error": {"code": "STRING_CODE", "message": "Readable text", "details": [{"field": "...", "message": "..."}]}}
  ```

  The `details` field is optional.
  - Services raise domain exceptions: `ValidationFailed` (422), `NotFound` (404), `Forbidden`
    (403), `InvalidPerson` (400).
  - Handlers registered in `main.py` map those exceptions to HTTP responses. The handlers also
    override FastAPI's `RequestValidationError` (422) and `HTTPException` so every error has the
    same shape.
  - Unexpected exceptions become a generic 500 `INTERNAL_ERROR` without a stack trace. The detail
    is logged server-side.
- **Rationale**: Principle V requires one consistent error shape that the UI can display
  directly. Services stay free of FastAPI types, as Principle III requires.

## R8. Dates

- **Decision**: Dates travel as ISO `YYYY-MM-DD` strings and are stored as Python `date`
  objects, with no time and no time zone. The calendar uses `from`/`to` inclusive query
  parameters. The frontend formats dates for display, for example "10 September 2026", using
  `Intl.DateTimeFormat`.
- **Rationale**: The spec's Assumptions say "dates only, no time-zone conversion". ISO dates sort
  lexically and parse natively on both sides.
- **Alternatives considered**: The mockup's free-text date ("10 September 2026"). It is
  ambiguous and can't be validated, so it was replaced by a native date picker.

## R9. Frontend language, routing, and data fetching

- **Decision**:
  - JavaScript (JSX) with Vite 5 and React 18.
  - `react-router-dom` v6 for routing.
  - A small custom `useApiResource(fetcher, deps)` hook that returns
    `{data, loading, error, reload}`.
  - No global data cache: each page fetches when it mounts, as FR-033 requires.
- **Rationale**:
  - The constitution permits JS or TS. JS keeps the setup minimal for this MVP, and contract
    safety comes from the backend's Pydantic validation plus API-service tests.
  - Fetching on mount guarantees that every view shows the backend's current data
    (Principle II), with no cache-invalidation logic.
- **Alternatives considered**:
  - TypeScript: more ceremony for a five-screen app.
  - TanStack Query: a capable library, but its caching layer is unnecessary here and risks
    showing stale data, contrary to Principle II.
  - Redux: no shared client state worth centralizing.

## R10. Current-person session handling

- **Decision**: A `PersonContext` holds `{personName, setPerson, clearPerson}`. The name is
  mirrored to `sessionStorage` under one key, so a refresh keeps the current person (FR-003).
  This is the *only* browser storage use. "Not you? Switch" clears it. A `RequirePerson` route
  guard redirects to `/` when no name is set.
- **Rationale**: Principle II explicitly allows transient UI state such as the current name.
  Using `sessionStorage` scopes the name to the browser tab and session, matching the spec's
  assumption.

## R11. Calendar implementation

- **Decision**: A custom month grid. A pure utility, `buildMonthGrid(year, month)`, returns
  6×7 cells (Sunday-first, as in the mockup), with leading and trailing days marked
  `outside: true`.
  - The page fetches `GET /api/meetings?from=<first>&to=<last>` for the displayed month and
    groups meetings by date.
  - Each cell shows up to 2 meeting pills plus a "+N more" button. That button opens a small
    day popover listing every meeting, which keeps every meeting reachable as the spec's edge
    case requires.
  - Clicking empty space in a cell opens the Create Meeting modal with the date pre-filled.
- **Rationale**: Month-grid math is ~30 lines. A calendar library (FullCalendar,
  react-big-calendar) would add a large bundle and styling conflicts with the mockup's look
  (Principle X, YAGNI).
- **Alternatives considered**: `react-big-calendar`, which is heavyweight and has its own visual
  language.

## R12. Drag-and-drop and touch/keyboard status changes

- **Decision**:
  - Native HTML5 drag-and-drop on desktop. Cards are `draggable` and columns handle
    `dragover`/`drop`, as in the mockup.
  - Every task card also has a `StatusSelect`, a native `<select>` styled like a chip. It serves
    touch and keyboard users (FR-026, Principle VIII).
  - Status changes are optimistic: the card moves immediately, then rolls back with an error
    toast if `PUT /api/tasks/{id}/status` fails (FR-028).
- **Rationale**: Native DnD needs no dependency, and the spec explicitly doesn't require
  drag-and-drop on touch. A native `<select>` is accessible and mobile-friendly by default.
- **Alternatives considered**: `@dnd-kit`. It has excellent touch and keyboard DnD, but adds a
  dependency to solve a problem the select control already solves.

## R13. Styling and responsiveness

- **Decision**:
  - Plain CSS. Design tokens copied from the mockup's `:root` variables live in
    `styles/tokens.css`. Components use co-located CSS Modules (`*.module.css`).
  - One breakpoint at 720 px, matching the mockup.
  - Below the breakpoint: the top-bar navigation is replaced by a fixed bottom navigation bar
    (BRD Screen 8), the Kanban columns stack, and modals become full-width sheets.
  - Calendar cells shrink to show dots instead of pill text, and tapping a day lists its
    meetings.
- **Rationale**: This matches the mockup one to one, adds no CSS framework to learn or fight,
  and CSS Modules prevent class collisions.
- **Alternatives considered**: Tailwind or a component library (MUI). The mockup's look is
  already fully specified as CSS variables, so these would add weight without value.

## R14. Deployment topology

- **Decision**:
  - **Backend**: one Render Web Service.
    - Root directory: `backend/`.
    - Build: `pip install -r requirements.txt`.
    - Start: `uvicorn app.main:app --host 0.0.0.0 --port $PORT`, which uses a single worker by
      default.
    - Health check path: `/health`. Instance count is fixed at 1, with no autoscaling.
    - Environment: `CORS_ORIGINS` (comma-separated exact origins), optional `CORS_ORIGIN_REGEX`
      for Vercel preview URLs, `SEED_DEMO_DATA` (default `false`), and `PYTHON_VERSION=3.12`.
    - Captured in `render.yaml` at the repository root.
  - **Frontend**: one Vercel project.
    - Root directory: `frontend/`, framework preset Vite.
    - Build: `npm run build`, output `dist/`.
    - Environment: `VITE_API_BASE_URL` set to the Render URL.
    - `vercel.json` rewrites all non-file paths to `/index.html` so client-side routing works.
- **Rationale**: This satisfies the constitution's Technology Stack section and FR-042–FR-045.
  Vite inlines `VITE_*` variables at build time, so changing the API URL requires a redeploy,
  which is documented in the quickstart.
- **Cold starts**: Render's free tier sleeps after idling, so the first request can take
  30–60 s. The frontend's loading state switches to a "Waking up the server…" message after 5 s
  and keeps a Retry button. Data loss on sleep or restart is accepted (spec Assumptions).

## R15. Testing strategy and tooling

- **Decision**:
  - **Backend unit tests** use pytest and call services directly against a fresh
    `InMemoryStore`. They cover business rules, name normalization, ID generation, and
    visibility.
  - **Backend API tests** use pytest with FastAPI `TestClient` (via `httpx`). Each test gets a
    fresh app and store through a fixture. They cover every endpoint's success, 400, 403, 404,
    and 422 paths and the error shape.
  - **Multi-client test**: two `TestClient` calls with different `X-Person-Name` headers against
    the same app instance prove shared visibility.
  - **BRD end-to-end test**: `tests/e2e/test_brd_scenario.py` scripts BRD §19 exactly.
  - **Frontend tests** use Vitest, React Testing Library, and jsdom. API service modules are
    tested with a mocked `fetch`. Component tests cover NameEntry, CreateMeetingModal, TaskForm,
    the My Tasks status change including rollback, and `buildMonthGrid`.
  - **Integration and deployment checks** are manual steps in the quickstart: local frontend
    against local backend, then deployed Vercel against Render with two browsers, plus curl
    checks of `/health` and CORS preflight.
  - **Responsive behavior**: a manual checklist at 360, 768, and 1280 px, which is a
    constitution gate.
- **Rationale**: This meets Principle IX in full. Browser end-to-end automation (Playwright) is
  deferred because the constitution doesn't require it, and the API-level BRD scenario plus the
  manual two-browser check cover cross-client behavior.
- **Linting**: `ruff check` and `ruff format` for the backend; ESLint (flat config,
  `eslint-plugin-react-hooks`) and Prettier for the frontend.

## R16. Demo seed data

- **Decision**: `app/store/seed.py` loads the mockup's three meetings (Project Discussion, Sprint
  Planning, Design Review) and their tasks, but only when `SEED_DEMO_DATA=true`. Tests never set
  it.
- **Rationale**: Render restarts wipe data, and the constitution allows seed data behind an
  explicit flag. It makes demos possible immediately after a cold start.
