<!--
SYNC IMPACT REPORT (temporary — remove before committing)
Version change: (unversioned template) → 1.0.0
Bump rationale: Initial ratification; every placeholder replaced with project-specific governance.

Principles (template slots → defined titles):
  [PRINCIPLE_1_NAME] → I. Separated Frontend and Backend
  [PRINCIPLE_2_NAME] → II. Backend Is the Single Source of Truth
  [PRINCIPLE_3_NAME] → III. Layered FastAPI Backend
  [PRINCIPLE_4_NAME] → IV. Component-Based React Frontend
  [PRINCIPLE_5_NAME] → V. RESTful Contracts with Explicit Schemas
  Added beyond the template's five slots:
    VI. Business Rules Enforced in the Backend
    VII. Name-Based Identification, No Roles
    VIII. Responsive, Lightweight Experience
    IX. Tested Critical Workflows
    X. Modular, Readable, Maintainable Code

Added sections:
  - Technology Stack and Deployment Constraints (was [SECTION_2_NAME])
  - Development Workflow and Quality Gates (was [SECTION_3_NAME])
  - Governance (filled)
Removed sections: none

Sources: user input (17 architectural principles + stack), doc/Meeting-Action-Tracker-BRD.docx
(v1.0, 2026-09-06), doc/meeting-action-tracker-mockup.html.

Follow-up items (not placeholders; to be settled in /speckit-specify or /speckit-clarify):
  - BRD conflict on meeting visibility: §2/§5.3 "shared calendar visible to everyone" vs
    §11/§15 and the mockup "attendees see meetings associated with their name". Principle VI
    requires a single backend rule; the spec must choose one.
  - Name matching rules (case sensitivity, whitespace trimming) are not defined in the BRD.
  - Mockup stores the status value "Pending" but displays "To Do"; the BRD uses "To Do".
    Principle VI requires a single canonical value set.
  - Mockup lets anyone change status from the meeting page; BRD §5.3 limits status changes to
    the assignee. The BRD rule governs.
-->

# Meeting Action Tracker (MAT) Constitution

## Core Principles

### I. Separated Frontend and Backend

- The frontend (React) and backend (FastAPI) MUST live in separate top-level directories
  (`frontend/`, `backend/`), each with its own dependencies, configuration, tests, and build.
- The frontend MUST NOT import backend code, and the backend MUST NOT serve or render the UI.
  The REST API is the only contract between them.
- Each side MUST build, test, and deploy on its own: frontend to Vercel, backend to Render.
- The frontend MUST read the backend URL from configuration (`VITE_API_BASE_URL`). It MUST NOT be
  hard-coded.

**Rationale**: When the two sides are cleanly separated, each one can be deployed, tested, and
replaced without touching the other, and the API stays an explicit, reviewable contract.

### II. Backend Is the Single Source of Truth

- All shared application data (meetings, attendees, tasks, task status) MUST be stored in the
  backend's central in-memory data store and read back from it.
- `localStorage`, `sessionStorage`, IndexedDB, cookies, and any other browser-side storage MUST
  NOT be the primary source of shared data. The frontend MAY keep transient UI state, such as the
  current person's name for this session, open modals, or form drafts.
- After any change (create a meeting, add a task, change a status), the frontend MUST show the
  state the backend returned. It MUST NOT keep a separate local copy that can drift from the
  backend. Optimistic UI updates are allowed only if they roll back when the request fails.
- Every frontend client MUST talk to the same backend instance. Exactly one backend instance
  with one worker process MUST run, because in-memory data is not shared across processes or
  instances. Horizontal scaling and multi-worker servers are prohibited.
- Losing data when the backend restarts is acceptable for this MVP. No persistent database is
  required or allowed unless this constitution is amended.

**Rationale**: The BRD (§5.1, §11, §14) says MAT only works as a collaboration tool if everyone
sees the same centrally stored data. In-memory storage keeps that guarantee only when there is one
process.

### III. Layered FastAPI Backend

- The backend MUST follow this layering, with dependencies pointing one way only:
  **API Routes → Services → Data Models/Schemas → In-Memory Data Store**.
- **Routes** handle HTTP only: parse requests, call a service, map results and errors to HTTP
  responses. Routes MUST NOT contain business logic or access the store directly.
- **Services** hold all business logic and rule enforcement (Principle VI). Services MUST NOT
  depend on FastAPI request or response objects.
- **Models/Schemas** define domain entities (Person, Meeting, Task) and the Pydantic
  request/response DTOs.
- **Data store** is a single module that owns the in-memory collections and exposes data-access
  functions behind a repository-style interface. Store access MUST be serialized, for example
  with a lock, so concurrent requests cannot corrupt state. The store MUST be resettable so tests
  can isolate their data.
- IDs MUST be generated by the backend and MUST be unique within the running instance.

**Rationale**: When the layers are kept separate, business rules can be tested without HTTP, and
in-memory storage can be swapped for a database later without rewriting routes or services.

### IV. Component-Based React Frontend

- The UI MUST be built from focused, reusable React function components, organized by feature
  or page (Name Entry, Calendar, Meeting Details, My Tasks, Previous Meetings).
- All HTTP calls MUST go through dedicated API service modules (for example
  `src/services/meetingsApi.js`). Components MUST NOT call `fetch` or `axios` directly.
- Request, loading, and error handling MUST be consistent: every data-fetching view MUST show a
  loading state, an empty state, and a readable error state.
- User-supplied text MUST be rendered through React's escaped output. `dangerouslySetInnerHTML`
  MUST NOT be used for user content.

**Rationale**: Keeping network access out of components makes them easy to test and lets the API
layer change in one place.

### V. RESTful Contracts with Explicit Schemas

- APIs MUST be resource-oriented REST over JSON (for example `/meetings`,
  `/meetings/{id}/tasks`, `/tasks/{id}`), using the correct HTTP methods and status codes
  (`200`, `201`, `204`, `400`/`422`, `403`, `404`).
- Every request body and response MUST be defined by a Pydantic schema. Untyped dicts MUST NOT be
  returned from routes.
- Errors MUST use one consistent JSON error shape that the frontend can show to the user.
- The OpenAPI document that FastAPI generates is the authoritative API contract. Changes that
  break the contract MUST be reflected in the frontend API services in the same change.
- CORS MUST allow only the configured frontend origins (the Vercel URL and local dev), set
  through environment variables. A wildcard origin MUST NOT be used in production.

**Rationale**: Explicit schemas validate input at the boundary and give the frontend and backend a
contract that the build can check.

### VI. Business Rules Enforced in the Backend

The backend MUST enforce every BRD business rule. Frontend checks are only a usability aid and
MUST NOT be the only enforcement. The binding rules are:

- A name is required for every operation that acts on behalf of a person.
- Anyone can create a meeting. A meeting requires a non-empty title and a valid date, and stores
  its creator's name and its list of attendee names.
- Every task belongs to exactly one existing meeting and has exactly one assignee. The assignee
  MUST be one of that meeting's attendee names.
- Task status MUST be exactly one of three canonical values: To Do, In Progress, or Completed. A
  new task defaults to To Do. The canonical values MUST be defined in one place in the backend
  and reused everywhere.
- Only the meeting creator can add, edit, or delete tasks in that meeting. Only the task's
  assignee can change its status. Requests that break these rules MUST be rejected with `403`.
- My Tasks MUST return only tasks assigned to the requesting name, across all meetings.
- Meeting visibility, including Previous Meetings, MUST follow one rule implemented in the
  backend and defined in the feature spec.
- Name comparison (case and whitespace handling) MUST use one shared normalization function.
- A new feature MUST NOT break any rule above. Changing a rule requires amending this
  constitution and the BRD.

**Rationale**: Any client can call the API directly, so rules enforced only in the UI do not
protect the shared data.

### VII. Name-Based Identification, No Roles

- A person is identified only by the name they type. There MUST be no login, password, token-based
  authentication, session accounts, user-management screens, or Admin/User roles anywhere in the
  product.
- The only distinctions in permissions are *meeting creator* and *task assignee* (Principle VI).
  Both are determined by comparing names.
- The UI MUST state that no password is needed. Code and documentation MUST NOT present
  name-based identification as security.
- Navigation is limited to Calendar, My Tasks, and Previous Meetings. Admin dashboards, reports,
  and analytics MUST NOT be added.

**Rationale**: The BRD deliberately scopes the MVP to frictionless, name-based collaboration.
Adding authentication or roles would go beyond that scope.

### VIII. Responsive, Lightweight Experience

- Every screen MUST be usable from 360 px mobile widths up to desktop, with no horizontal page
  scrolling. My Tasks MUST stack its three columns on narrow screens, and navigation MUST stay
  reachable on mobile.
- The visual design MUST follow the BRD §16 and the mockup: light background, calm blue-teal
  primary accent (`#2C6E8E`), rounded cards with subtle shadows, a consistent type scale, and
  generous spacing. Design tokens MUST be defined once, as CSS variables or a theme module.
- Changing a task's status MUST work by drag-and-drop between columns and by a tap-friendly
  control, such as a status chip, because drag-and-drop is unreliable on touch devices.
- Interactive elements MUST be keyboard-accessible and have accessible labels.

**Rationale**: The product has to feel approachable to someone using it for the first time, on
whatever device they have.

### IX. Tested Critical Workflows

- Backend tests (pytest with FastAPI `TestClient`) MUST cover:
  - every API endpoint's success and failure paths, including validation (`422`), not-found
    (`404`), and permission (`403`) cases;
  - every business rule in Principle VI.
- Service-layer logic MUST have unit tests that do not go through HTTP.
- The BRD §19 end-to-end scenario MUST be an automated API-level test: Sheba creates "Project
  Discussion" with Rahul and John and assigns tasks; Rahul sees only his task, moves it from To
  Do to In Progress to Completed; Sheba then sees it as Completed. This test MUST pass before any
  release.
- Frontend tests (Vitest and React Testing Library) MUST cover the API service modules and the
  critical components: name entry, create meeting, add task, My Tasks status change.
- Each test MUST start from a reset in-memory store. Tests MUST NOT depend on execution order.
- A bug fix MUST include a test that fails without the fix.

**Rationale**: These workflows are what the product does. Testing them guards against regressions
that review alone would miss.

### X. Modular, Readable, Maintainable Code

- Modules, functions, and components MUST each have one clear responsibility and descriptive
  names. Business logic MUST NOT be duplicated across layers.
- Backend code MUST pass `ruff` linting and formatting, and MUST use type hints on all public
  functions. Frontend code MUST pass ESLint and Prettier.
- Configuration (API URL, CORS origins, port) MUST come from environment variables. Secrets MUST
  NOT be committed.
- Prefer the simplest solution that meets the spec (YAGNI). Abstractions, libraries, or
  infrastructure beyond what a feature needs MUST be justified in that feature's plan.

**Rationale**: AI-assisted code stays maintainable only when it is held to explicit, mechanically
checkable standards.

## Technology Stack and Deployment Constraints

| Concern          | Mandated choice                                                      |
|------------------|----------------------------------------------------------------------|
| Frontend         | React with Vite, JavaScript or TypeScript                            |
| Backend          | Python 3.11+ with FastAPI and Pydantic v2                            |
| Data storage     | In-memory store inside the single backend process                    |
| Communication    | REST over HTTPS, JSON request/response bodies                        |
| Frontend hosting | Vercel                                                               |
| Backend hosting  | Render (one web service, one instance, one Uvicorn worker)           |
| Process          | Spec Kit (spec → plan → tasks → implement) with an AI coding agent   |

- Changing any mandated choice requires a constitution amendment.
- Render's start command MUST run a single worker, for example
  `uvicorn app.main:app --host 0.0.0.0 --port $PORT`. Gunicorn with multiple workers and Render
  auto-scaling MUST NOT be enabled.
- The backend MUST expose a lightweight health endpoint (`GET /health`) for Render health checks.
- Render free-tier sleep and restarts wipe all data. This is accepted behavior. Demo seed data
  MAY be loaded at startup only behind an explicit configuration flag, and MUST be kept separate
  from production logic.
- The Vercel build MUST be configured with the production `VITE_API_BASE_URL`, and the Render
  service MUST list the Vercel origin in its CORS configuration.

## Development Workflow and Quality Gates

- Every feature MUST go through the Spec Kit flow: `/speckit-specify` → `/speckit-clarify` (when
  ambiguities exist) → `/speckit-plan` → `/speckit-tasks` → `/speckit-implement`.
- Each plan MUST include a Constitution Check that confirms compliance with Principles I–X.
  Every exception MUST be recorded in the plan's Complexity Tracking table with a justification.
- Specs MUST trace their requirements to BRD sections or functional requirements (for example
  FR-02, §15). Where the BRD and the mockup disagree, the BRD wins.
- Code written by the AI agent MUST be reviewed by a human before it is merged.
- A change is complete only when all of the following are true:
  1. Backend and frontend lint checks pass.
  2. All tests pass, including the BRD §19 end-to-end test.
  3. Both apps build successfully.
  4. The feature has been checked manually at mobile and desktop widths.
  5. No business rule from Principle VI has been weakened.

## Governance

- This constitution overrides all other project practices, templates, and agent instructions.
  Where guidance conflicts, this document wins, followed by the BRD, then feature specs.
- **Amendments**: Propose amendments through `/speckit-constitution` with a stated rationale. An
  amendment MUST update the version and Last Amended date, and MUST note what follow-up is needed
  in dependent specs, plans, and templates.
- **Versioning** follows semantic versioning:
  - MAJOR: a principle or mandated technology is removed or redefined in a way that breaks
    compatibility.
  - MINOR: a new principle or section is added, or existing guidance is materially expanded.
  - PATCH: clarifications and wording changes that do not change meaning.
- **Compliance review**: Every plan's Constitution Check and every code review MUST verify
  compliance. `/speckit-analyze` SHOULD be run before implementation to catch drift between
  specs, plans, and tasks. Violations found after merge MUST be fixed or formally recorded as
  exceptions.

**Version**: 1.0.0 | **Ratified**: 2026-11-28 | **Last Amended**: 2026-11-28
