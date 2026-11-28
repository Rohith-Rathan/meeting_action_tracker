# Data Model: Meeting Action Tracker MVP

**Feature**: [spec.md](./spec.md) | **Plan**: [plan.md](./plan.md) | **Research**: [research.md](./research.md)

All data lives in one `InMemoryStore` object inside the single backend process (Principle II).
Nothing is persisted, and everything is lost on restart (accepted).

## 1. Value objects and enums

### Person (value object, not stored as its own table)

| Field          | Type | Rules                                                                     |
|----------------|------|---------------------------------------------------------------------------|
| `display_name` | str  | Trimmed, internal whitespace collapsed, 1–50 chars (spec FR-005)          |
| `key`          | str  | `normalize_name(display_name)`: trim, collapse spaces, `casefold()` (R2)  |

- A Person exists only as a name. There are no accounts, roles, or registry (BRD §13,
  Principle VII). The BRD's Person "ID" is the `key`.
- Two names are the same person when their `key`s are equal.
- The current person is resolved from the `X-Person-Name` header on every request (R1).

### TaskStatus (enum, defined once in `app/models/domain.py`)

| Code          | Label       | Notes                   |
|---------------|-------------|-------------------------|
| `todo`        | To Do       | Default for new tasks   |
| `in_progress` | In Progress |                         |
| `completed`   | Completed   |                         |

Any other value is rejected with 422 (FR-023).

## 2. Stored records

### MeetingRecord

| Field        | Type           | Rules                                                              |
|--------------|----------------|--------------------------------------------------------------------|
| `id`         | str            | System-generated `M001`, `M002`, … Unique, never reused (R5)       |
| `title`      | str            | Required, trimmed, 1–120 chars (FR-013)                            |
| `date`       | `date`         | Required, valid calendar date, past dates allowed                  |
| `created_by` | Person         | The current person at creation time                                |
| `attendees`  | list[Person]   | 0–50 entries, de-duplicated by `key`, first spelling kept (FR-014) |
| `created_at` | `datetime`     | UTC timestamp, used as a sort tiebreaker                           |

- **Attendee relationship**: this is embedded as the ordered `attendees` list on the meeting.
  There is no separate join table, because attendees are only ever read through their meeting
  and are never edited after creation (spec Assumptions). Attendance checks compare `key`s.
- **Creator relationship**: `created_by` is stored separately from `attendees`. The creator is
  pre-filled as an attendee by the UI, but may remove themselves. They keep creator rights
  either way.

### TaskRecord

| Field        | Type         | Rules                                                          |
|--------------|--------------|----------------------------------------------------------------|
| `id`         | str          | System-generated `T001`, `T002`, … Unique, never reused        |
| `meeting_id` | str          | Must reference an existing `MeetingRecord` (exactly one)       |
| `title`      | str          | Required, trimmed, 1–120 chars (FR-018)                        |
| `assignee`   | Person       | Exactly one. `key` must be in the meeting's attendee keys      |
| `status`     | TaskStatus   | Defaults to `todo` (FR-020)                                    |
| `created_at` | `datetime`   | UTC timestamp, used to order tasks within a meeting            |
| `updated_at` | `datetime`   | Updated on any change                                          |

- When an assignee's name matches an attendee, it is stored with the **attendee's display
  spelling**. For example, "rahul" is stored as "Rahul" if Rahul is the attendee.

## 3. Store layout (`app/store/memory_store.py`)

```text
InMemoryStore
├── _lock: threading.RLock          # serializes every read/write (R6)
├── _meetings: dict[str, MeetingRecord]        # meeting_id → record
├── _tasks: dict[str, TaskRecord]              # task_id → record
├── _task_ids_by_meeting: dict[str, list[str]] # meeting_id → ordered task ids (index)
├── _meeting_seq: int                # last issued meeting number
├── _task_seq: int                   # last issued task number
├── transaction() -> ContextManager  # acquires _lock; services wrap whole use cases in it
├── next_meeting_id() / next_task_id()
├── add_meeting / get_meeting / list_meetings
├── add_task / get_task / update_task / delete_task / list_tasks_for_meeting / list_tasks
└── reset()                          # clears everything and resets counters (tests)
```

- Getters return copies (`model_copy` / `dataclasses.replace`), so callers can't mutate the store
  outside the lock.
- Lookups use linear scans over a few hundred records. This is acceptable at the MVP's scale and
  avoids index-maintenance bugs (Principle X). `_task_ids_by_meeting` is the only index, because
  every meeting view needs it.

## 4. Relationships

```text
Person (name) ──creates──▶ Meeting  (1 creator per meeting)
Person (name) ◀─attends──▶ Meeting  (0..50 attendees per meeting, many meetings per person)
Meeting 1 ──contains──▶ 0..* Task
Task * ──assigned to──▶ 1 Person, who MUST be an attendee of the task's meeting
```

## 5. Validation and business rules (enforced in services, Principle VI)

| #  | Rule                                                                  | Where              | Failure                                |
|----|-----------------------------------------------------------------------|--------------------|----------------------------------------|
| B1 | Acting name present, 1–50 chars after trim                             | `get_current_person` dependency | 400 `INVALID_PERSON_NAME` |
| B2 | Meeting title 1–120 chars; date valid                                  | schema + service   | 422 `VALIDATION_ERROR`                 |
| B3 | Attendee names 1–50 chars each, ≤ 50 attendees, de-duplicated by key   | schema + service   | 422 `VALIDATION_ERROR`                 |
| B4 | Meeting visible only to its creator or attendees                       | `MeetingService`   | 404 `MEETING_NOT_FOUND`                |
| B5 | Only the meeting creator can add, edit, or delete its tasks            | `TaskService`      | 403 `NOT_MEETING_CREATOR`              |
| B6 | Task title 1–120 chars                                                 | schema + service   | 422 `VALIDATION_ERROR`                 |
| B7 | Assignee is exactly one current attendee of the task's meeting         | `TaskService`      | 422 `ASSIGNEE_NOT_ATTENDEE`            |
| B8 | New task status = `todo`                                               | `TaskService`      | n/a (not client-settable on create)    |
| B9 | Only the task's assignee can change its status                         | `TaskService`      | 403 `NOT_TASK_ASSIGNEE`                |
| B10| Status ∈ {`todo`, `in_progress`, `completed`}                          | schema (enum)      | 422 `VALIDATION_ERROR`                 |
| B11| My Tasks returns only tasks whose assignee key = current person's key  | `TaskService`      | n/a (filtering)                        |
| B12| Task edit request must change at least one of `title`, `assignee`      | schema             | 422 `VALIDATION_ERROR`                 |
| B13| A task in a meeting the person can't see behaves as nonexistent        | `TaskService`      | 404 `TASK_NOT_FOUND`                   |

Check order inside a service:

1. Resolve the target and check visibility (404).
2. Check permission (403).
3. Apply the business validation (422).
4. Mutate.

All four steps run in one `store.transaction()`. Malformed request bodies are rejected with 422
by Pydantic before the service runs.

## 6. State transitions: Task.status

```text
        ┌──────────── any → any (assignee only) ────────────┐
        ▼                                                    │
   [todo] ◀──────▶ [in_progress] ◀──────▶ [completed] ◀──────┘
     ▲ created here
```

Every transition between the three statuses is allowed, including backwards ones such as
`completed` → `in_progress` (spec Assumptions). Setting the same status again is a no-op that
returns 200.

## 7. Derived views

These are computed by services, not stored:

- **MeetingSummary**: meeting fields plus `task_count`, plus `is_creator` for the viewer.
- **MeetingDetail**: meeting fields plus the ordered tasks, `can_manage_tasks` for the viewer,
  and `can_update_status` on each task for the viewer.
- **MyTaskItem**: task fields plus `meeting_title` and `meeting_date`, for the current person's
  tasks only.
- **Previous Meetings**: the visible MeetingSummaries sorted by `date` descending, then
  `created_at` descending.
