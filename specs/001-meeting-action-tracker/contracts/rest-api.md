# REST API Contract: Meeting Action Tracker MVP

**Base URL**: `${VITE_API_BASE_URL}`. Locally this is `http://localhost:8000`. In production it is
the Render service URL.
**Format**: JSON (`Content-Type: application/json`), UTF-8.
**Authoritative source at runtime**: FastAPI's generated OpenAPI (`/openapi.json`, `/docs`),
which MUST match this document (Principle V).

## Conventions

- **Acting person**: every `/api/*` request MUST send `X-Person-Name: <encodeURIComponent(name)>`
  (research R1). If it is missing, empty, or longer than 50 chars after decoding and trimming,
  the API responds with **400 `INVALID_PERSON_NAME`**. `/health` doesn't need it.
- **Dates**: ISO `YYYY-MM-DD`. **Timestamps**: ISO 8601 UTC.
- **Status codes**: `todo` | `in_progress` | `completed`.
- **Visibility**: a meeting the person neither created nor attends, and its tasks, return
  **404**. A visible meeting with a disallowed action returns **403** (research R4).
- **Validation order**:
  1. Input-shape problems are rejected before any data is read: an invalid header returns 400,
     and a malformed body or query returns 422. The order between these two is not guaranteed.
  2. Not found or not visible → 404.
  3. Not permitted → 403.
  4. Business validation → 422.

### Error body (all non-2xx responses)

```json
{
  "error": {
    "code": "ASSIGNEE_NOT_ATTENDEE",
    "message": "Priya is not an attendee of this meeting.",
    "details": [{ "field": "assignee", "message": "Must be one of: Sheba, Rahul, John" }]
  }
}
```

| Code                    | HTTP | Meaning                                          |
|-------------------------|------|--------------------------------------------------|
| `INVALID_PERSON_NAME`   | 400  | Missing or invalid `X-Person-Name`               |
| `VALIDATION_ERROR`      | 422  | Body or query failed schema validation           |
| `ASSIGNEE_NOT_ATTENDEE` | 422  | Assignee isn't an attendee of the meeting        |
| `MEETING_NOT_FOUND`     | 404  | Meeting doesn't exist or isn't visible           |
| `TASK_NOT_FOUND`        | 404  | Task doesn't exist or isn't visible              |
| `NOT_MEETING_CREATOR`   | 403  | Only the meeting creator can manage its tasks    |
| `NOT_TASK_ASSIGNEE`     | 403  | Only the assignee can change the task's status   |
| `INTERNAL_ERROR`        | 500  | Unexpected failure (no internals leaked)         |

## Schemas (Pydantic v2)

```text
PersonOut         { name: str, key: str }

MeetingCreate     { title: str[1..120, trimmed],
                    date: date,
                    attendees: list[str[1..50, trimmed]] (0..50 items; duplicates by key merged) }

MeetingSummary    { id: str, title: str, date: date, created_by: str,
                    attendees: list[str], task_count: int, is_creator: bool }

TaskOut           { id: str, meeting_id: str, title: str, assignee: str,
                    status: TaskStatus, created_at: datetime, updated_at: datetime,
                    can_update_status: bool }              # true iff viewer is the assignee

MeetingDetail     { id, title, date, created_by, attendees, task_count,
                    is_creator: bool, can_manage_tasks: bool,  # true iff viewer is the creator
                    tasks: list[TaskOut] }                     # ordered by created_at

TaskCreate        { title: str[1..120, trimmed], assignee: str[1..50] }

TaskUpdate        { title?: str[1..120, trimmed], assignee?: str[1..50] }   # ≥1 field required

TaskStatusUpdate  { status: TaskStatus }

MyTaskItem        { id: str, title: str, status: TaskStatus, meeting_id: str,
                    meeting_title: str, meeting_date: date }

HealthOut         { status: "ok" }

ErrorResponse     { error: { code: str, message: str, details?: list[{ field: str, message: str }] } }
```

## Endpoints

### Health

| Method | Path      | Request | Response 200            | Errors |
|--------|-----------|---------|-------------------------|--------|
| GET    | `/health` | —       | `HealthOut` `{"status":"ok"}` | —   |

Used by Render's health check (FR-045). It has no header requirement and never touches the store
lock.

### Person (name handling)

| Method | Path      | Request          | Success                | Errors |
|--------|-----------|------------------|------------------------|--------|
| GET    | `/api/me` | header only     | **200** `PersonOut`    | 400    |

Called by the Name Entry screen when the person clicks Continue. It validates and normalizes the
name on the server, so FR-002 is enforced there too. Nothing is stored: a person exists only
through the meetings and tasks that mention their name.

### Meetings (calendar, Previous Meetings, create, details)

| Method | Path                         | Request                                   | Success                                  | Errors            |
|--------|------------------------------|-------------------------------------------|------------------------------------------|-------------------|
| GET    | `/api/meetings`              | query: `from?: date`, `to?: date` (inclusive) | **200** `list[MeetingSummary]`       | 400, 422          |
| POST   | `/api/meetings`              | body `MeetingCreate`                      | **201** `MeetingDetail` + `Location: /api/meetings/{id}` | 400, 422 |
| GET    | `/api/meetings/{meeting_id}` | —                                         | **200** `MeetingDetail`                  | 400, 404          |

- `GET /api/meetings` returns only meetings visible to the caller, meaning they are the creator
  or an attendee (FR-031).
  - It is sorted by `date` descending, then `created_at` descending.
  - The **Calendar** calls it with `from`/`to` set to the first and last day of the displayed
    month.
  - **Previous Meetings** calls it with no range.
  - If `from` is later than `to`, it returns 422.
- `POST /api/meetings` sets `created_by` to the caller. The attendee list is stored as sent,
  after trimming and de-duplication. The UI pre-adds the caller, but the server does not force
  it (spec Edge Cases).

**Attendees**: these are created only as part of `POST /api/meetings` and returned in
`MeetingSummary` and `MeetingDetail`. There are no attendee mutation endpoints, because editing a
meeting after creation is out of scope (spec Assumptions).

### Tasks (creator management)

| Method | Path                               | Request            | Success               | Errors                 |
|--------|------------------------------------|--------------------|-----------------------|------------------------|
| POST   | `/api/meetings/{meeting_id}/tasks` | body `TaskCreate`  | **201** `TaskOut`     | 400, 403, 404, 422     |
| PATCH  | `/api/tasks/{task_id}`             | body `TaskUpdate`  | **200** `TaskOut`     | 400, 403, 404, 422     |
| DELETE | `/api/tasks/{task_id}`             | —                  | **204** (no body)     | 400, 403, 404          |

- All three require the caller to be the meeting's creator (403 `NOT_MEETING_CREATOR`).
- `assignee` must match an attendee by key (422 `ASSIGNEE_NOT_ATTENDEE`). The stored spelling is
  the attendee's.
- A new task's `status` is always `todo`. Clients cannot set it on create.
- `PATCH` can't change `status` or `meeting_id`. Unknown fields are rejected with 422
  (`extra="forbid"`).

### Task status (assignee)

| Method | Path                          | Request                  | Success            | Errors              |
|--------|-------------------------------|--------------------------|--------------------|---------------------|
| PUT    | `/api/tasks/{task_id}/status` | body `TaskStatusUpdate`  | **200** `TaskOut`  | 400, 403, 404, 422  |

- The caller must be the task's assignee (403 `NOT_TASK_ASSIGNEE`), even if they are the meeting
  creator.
- The endpoint is idempotent: setting the current status again returns 200 unchanged.

### My Tasks

| Method | Path            | Request      | Success                     | Errors |
|--------|-----------------|--------------|-----------------------------|--------|
| GET    | `/api/me/tasks` | header only  | **200** `list[MyTaskItem]`  | 400    |

- This returns only tasks whose assignee key equals the caller's key, across all meetings
  (FR-025, B11).
- Results are ordered by `meeting_date` ascending, then task `created_at`. The client groups
  them into the three columns.

## CORS (FR-043)

- **Allowed origins**: the comma-separated `CORS_ORIGINS` environment variable, plus the optional
  `CORS_ORIGIN_REGEX` for Vercel preview URLs. A wildcard is never used.
- **Allowed methods**: `GET, POST, PATCH, PUT, DELETE, OPTIONS`.
- **Allowed headers**: `Content-Type, X-Person-Name`.
- **Credentials**: not used.

## Example: BRD §19 sequence

```text
GET  /api/me                         X-Person-Name: Sheba   → 200 {"name":"Sheba","key":"sheba"}
POST /api/meetings                   X-Person-Name: Sheba
     {"title":"Project Discussion","date":"2026-09-10","attendees":["Sheba","Rahul","John"]}
                                                            → 201 {"id":"M001",...,"can_manage_tasks":true}
POST /api/meetings/M001/tasks        X-Person-Name: Sheba   {"title":"Prepare presentation","assignee":"Rahul"} → 201 T001 (todo)
POST /api/meetings/M001/tasks        X-Person-Name: Sheba   {"title":"Design document","assignee":"Sheba"}      → 201 T002
POST /api/meetings/M001/tasks        X-Person-Name: Sheba   {"title":"Review presentation","assignee":"John"}   → 201 T003
GET  /api/meetings?from=2026-09-01&to=2026-09-30  X-Person-Name: Rahul → 200 [M001 summary]
GET  /api/me/tasks                   X-Person-Name: Rahul   → 200 [T001 only]
PUT  /api/tasks/T001/status          X-Person-Name: Rahul   {"status":"in_progress"} → 200
PUT  /api/tasks/T001/status          X-Person-Name: Rahul   {"status":"completed"}   → 200
PUT  /api/tasks/T001/status          X-Person-Name: Sheba   {"status":"todo"}        → 403 NOT_TASK_ASSIGNEE
GET  /api/meetings/M001              X-Person-Name: Sheba   → 200, T001.status == "completed"
GET  /api/meetings/M001              X-Person-Name: Priya   → 404 MEETING_NOT_FOUND
GET  /api/meetings                   X-Person-Name: Sheba   → 200 [M001]  (Previous Meetings)
```
