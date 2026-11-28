# Feature Specification: Meeting Action Tracker MVP

**Feature Branch**: `001-meeting-action-tracker`

**Created**: 2026-11-28

**Status**: Draft

**Input**: User description: "Build the complete Meeting Action Tracker (MAT) application based on
the provided BRD (doc/Meeting-Action-Tracker-BRD.docx) and interactive mockup
(doc/meeting-action-tracker-mockup.html): name entry, shared calendar, create meeting, meeting
details with tasks, My Tasks board, Previous Meetings, a shared central workspace, three-item
navigation, responsive design, backend-enforced business rules, and deployment as a separately
hosted frontend and a single shared backend."

**Sources**: Meeting Action Tracker BRD v1.0 (2026-09-06), the interactive mockup, and the project
constitution v1.0.0. Where the BRD and the mockup disagree, the BRD governs.

## User Scenarios & Testing *(mandatory)*

### User Story 1 - Enter a name and schedule a shared meeting (Priority: P1)

Sheba opens Meeting Action Tracker and types her name. She doesn't need a password or a role. She
lands on a monthly calendar, picks 10 September 2026, and creates "Project Discussion" with
attendees Sheba, Rahul, and John. The meeting appears on that date. When Rahul later opens the
application on a different device and enters his name, he sees the same meeting on the same date.

**Why this priority**: The product is only useful as a shared workspace. Being identified by name
and creating a meeting that someone else can see is the smallest slice that proves this.

**Independent Test**: Enter a name, create a meeting with several attendees, then enter an
attendee's name in a separate browser or device. The meeting appears on its date.

**Acceptance Scenarios**:

1. **Given** the landing screen, **When** a person submits an empty or whitespace-only name,
   **Then** they stay on the landing screen and are asked to enter a name.
2. **Given** the landing screen, **When** a person enters "Sheba" and continues, **Then** the
   calendar for the current month opens and "Sheba" is shown as the current person.
3. **Given** the calendar, **When** the person uses previous/next month navigation, **Then** the
   matching month is shown with its meetings on their dates.
4. **Given** the calendar, **When** the person selects a date, **Then** a Create Meeting form
   opens with that date pre-filled and the current person pre-added as an attendee.
5. **Given** the Create Meeting form, **When** the title or date is missing, **Then** the meeting
   is not created and the person is told which field is required.
6. **Given** a completed form with title "Project Discussion", date 10 September 2026, and
   attendees Sheba, Rahul, and John, **When** the person creates the meeting, **Then** it is saved
   to the shared workspace with an ID, title, date, creator "Sheba", and the three attendees,
   and it appears on 10 September 2026.
7. **Given** Sheba created the meeting, **When** Rahul enters his name on another device,
   **Then** "Project Discussion" appears on 10 September 2026 on his calendar.
8. **Given** a meeting on the calendar, **When** a person selects it, **Then** its Meeting
   Details open.
9. **Given** Sheba created "Project Discussion" with Rahul and John, **When** Priya (neither
   creator nor attendee) enters her name, **Then** the meeting does not appear on her calendar
   or in her Previous Meetings, and she can't open its details.

---

### User Story 2 - Add and manage tasks in a meeting (Priority: P2)

In "Project Discussion", Sheba (the creator) adds three tasks and assigns each one to an attendee:
"Prepare presentation" to Rahul, "Design document" to herself, and "Review presentation" to John.
She can later rename a task, reassign it to another attendee, or delete it. Other people can see
the tasks but can't change them.

**Why this priority**: Tasks are what the product tracks. They depend on a meeting existing
(Story 1).

**Independent Test**: As a meeting's creator, add a task assigned to an attendee, edit it, and
delete it. Then open the same meeting as a non-creator and confirm you can see the tasks but
can't add, edit, or delete them.

**Acceptance Scenarios**:

1. **Given** the creator is viewing their meeting, **When** they add task "Prepare presentation"
   assigned to Rahul, **Then** the task is saved with an ID, the meeting's ID, assignee Rahul, and
   status To Do, and it appears in the meeting's task list.
2. **Given** the add-task form, **When** the creator chooses an assignee, **Then** they can only
   choose from that meeting's attendees, and they must choose exactly one.
3. **Given** the add-task form, **When** the task title is empty, **Then** the task is not
   created and the creator is told a title is required.
4. **Given** an existing task, **When** the creator edits its title or reassigns it to another
   attendee, **Then** the change is saved and shown.
5. **Given** an existing task, **When** the creator deletes it and confirms, **Then** the task is
   removed from the meeting and from the former assignee's My Tasks.
6. **Given** an attendee who is not the meeting's creator, **When** they view the meeting,
   **Then** they see its title, date, attendees, and every task with assignee and status, but no
   add/edit/delete controls.
7. **Given** a non-creator, **When** they try to add, edit, or delete a task in that meeting by
   any means, including directly against the shared service, **Then** the request is rejected and
   no data changes.
8. **Given** a task assignment request naming someone who is not an attendee, **When** it is
   submitted, **Then** it is rejected.

---

### User Story 3 - Track my own tasks on a status board (Priority: P3)

Rahul opens My Tasks and sees only the tasks assigned to him, from every meeting, in three
columns: To Do, In Progress, and Completed. He drags "Prepare presentation" from To Do to In
Progress, and later moves it to Completed with a tap on his phone. When Sheba opens "Project
Discussion", she sees Rahul's task as Completed.

**Why this priority**: This is how assignees close the loop. It depends on tasks existing
(Story 2).

**Independent Test**: With tasks assigned to several people, enter one assignee's name, open My
Tasks, confirm only their tasks appear, change a status by drag-and-drop and by a direct control,
then confirm another person sees the new status in Meeting Details.

**Acceptance Scenarios**:

1. **Given** tasks assigned to Rahul, Sheba, and John, **When** Rahul opens My Tasks, **Then**
   only Rahul's tasks appear, each in the column for its status, each showing its meeting's title.
2. **Given** Rahul's task in To Do, **When** he drags it onto In Progress, **Then** its status
   becomes In Progress and is saved to the shared workspace immediately.
3. **Given** Rahul's task, **When** he changes its status with the direct status control instead
   of dragging, **Then** the status changes the same way.
4. **Given** Rahul is viewing a meeting containing his task, **When** he uses that task's status
   control, **Then** he can change its status. Status controls on other people's tasks are
   read-only for him.
5. **Given** a task assigned to Rahul, **When** anyone other than Rahul tries to change its
   status by any means, **Then** the request is rejected and the status is unchanged.
6. **Given** any status change request, **When** the requested status is not exactly To Do, In
   Progress, or Completed, **Then** it is rejected.
7. **Given** Rahul completed his task, **When** Sheba opens or refreshes "Project Discussion",
   **Then** the task shows as Completed.
8. **Given** a status change fails (for example, the service is unreachable), **When** the
   failure occurs, **Then** the card returns to its previous column and the person sees an error
   message.
9. **Given** a person with no assigned tasks, **When** they open My Tasks, **Then** each column
   shows an empty-state message.
10. **Given** a task card in My Tasks, **When** the person selects it, **Then** its meeting's
    details open.

---

### User Story 4 - Revisit previous meetings (Priority: P4)

Sheba opens Previous Meetings and sees a list of her meetings, each with its title, date, and
number of tasks. She opens one to review its tasks and their current statuses.

**Why this priority**: This makes past meetings easy to find without browsing month by month. It
is useful, but the core loop works without it.

**Independent Test**: Create several meetings with different task counts, open Previous Meetings,
check each entry's title, date, and task count, and open one.

**Acceptance Scenarios**:

1. **Given** meetings visible to the current person, **When** they open Previous Meetings,
   **Then** each meeting is listed with its title, date, and current task count, newest date
   first.
2. **Given** the list, **When** the person selects a meeting, **Then** its Meeting Details open.
3. **Given** no meetings are visible to the person, **When** they open Previous Meetings,
   **Then** an empty-state message is shown.

---

### User Story 5 - Use the application on a phone (Priority: P5)

John checks his tasks on his phone between meetings. Every screen fits the narrow screen, the
three navigation destinations stay reachable, and he can change a task's status with a tap.

**Why this priority**: The BRD requires mobile support. It applies to stories 1–4 rather than
adding new capability.

**Independent Test**: At a typical phone width (360–414 px), complete stories 1–4 without
horizontal scrolling and without needing drag-and-drop.

**Acceptance Scenarios**:

1. **Given** a phone-width screen, **When** any screen is shown, **Then** the content fits with
   no horizontal page scrolling and all controls can be tapped.
2. **Given** a phone-width screen, **When** My Tasks is open, **Then** the three status columns
   stack vertically and statuses can be changed with a tap.
3. **Given** a phone-width screen, **When** the person wants to navigate, **Then** Calendar, My
   Tasks, and Previous Meetings are always reachable.

---

### Edge Cases

- **Name variations**: "rahul", "Rahul", and " Rahul " identify the same person. Names are
  matched ignoring leading/trailing spaces, repeated spaces between words, and letter case. They
  are shown as typed, except that extra spaces are tidied ("Mary   Ann" is shown as "Mary
  Ann").
- **Duplicate attendees**: Adding the same name twice to a meeting (ignoring case and spaces)
  keeps a single attendee.
- **Creator not in attendee list**: The creator can remove themselves from the attendee list.
  They still see and manage the meeting as its creator, but can't be assigned its tasks.
- **Meeting with no attendees**: Creating it is allowed. Tasks can't be added until it has at
  least one attendee. (Editing a meeting's attendees after creation is out of scope, so such a
  meeting stays task-less.)
- **Several meetings on one day**: All are shown on that date. If they don't fit the cell, the
  overflow is indicated and every meeting stays reachable.
- **Past dates**: Meetings can be created on past dates, for example to record a meeting after
  it happened.
- **Overly long input**: Titles and names longer than the allowed length are rejected with a
  clear message rather than silently cut short.
- **Stale view**: If a person acts on a task or meeting that no longer exists (for example,
  deleted by its creator in another session), they get a "no longer exists" message and the view
  refreshes.
- **Service restart**: If the shared service restarts, all meetings and tasks are lost. This is
  accepted for the MVP. The application keeps working and shows empty states.
- **Service unreachable**: Views show a readable error with a retry option instead of a blank
  screen or stale data presented as current.
- **Switching person**: "Not you? Switch" returns to name entry. The next name entered becomes
  the current person, and their own meetings and tasks are shown.

## Requirements *(mandatory)*

### Functional Requirements

**Name entry and identity**

- **FR-001**: The system MUST show a landing screen with the product name/logo, a single name
  field, a Continue action, and a note that no password is needed.
- **FR-002**: The system MUST require a non-empty name (after trimming spaces) of at most 50
  characters before granting access.
- **FR-003**: The entered name MUST act as the current person's identity until they switch
  person or close the browser session. Refreshing the page MUST keep the current person.
- **FR-004**: The system MUST NOT provide login, passwords, accounts, role selection, or any
  Admin/User distinction.
- **FR-005**: The system MUST match names ignoring leading/trailing spaces, repeated spaces
  between words, and letter case, the same way everywhere (attendance, assignment, creator
  checks, My Tasks).
- **FR-006**: The system MUST provide a way to switch the current person ("Not you? Switch").

**Shared calendar**

- **FR-007**: After name entry, the system MUST show a monthly calendar that opens on the current
  month and highlights today.
- **FR-008**: The calendar MUST support previous-month and next-month navigation.
- **FR-009**: The calendar MUST show each meeting visible to the current person (see FR-031) on
  its scheduled date, labelled with its title.
- **FR-010**: Selecting a date MUST open the Create Meeting form with that date pre-filled. A
  "New Meeting" action MUST open the form without a date.
- **FR-011**: Selecting a meeting on the calendar MUST open its Meeting Details.

**Create meeting**

- **FR-012**: Any person MUST be able to create a meeting.
- **FR-013**: A meeting MUST have a non-empty title (at most 120 characters) and a valid calendar
  date. Both are required.
- **FR-014**: Attendees MUST be added one name at a time as removable name tags. The current
  person MUST be pre-added as an attendee. Duplicate names MUST be merged.
- **FR-015**: On creation, the system MUST store a system-generated unique meeting ID, the title,
  the date, the creator's name, and the attendee names. It MUST then open the new meeting's
  details.

**Meeting details and tasks**

- **FR-016**: Meeting Details MUST show the title, date, attendees, number of tasks, and every
  task in the meeting with its title, assignee, and status.
- **FR-017**: Only the meeting's creator MUST be able to add tasks to it.
- **FR-018**: A task MUST have a system-generated unique ID, a non-empty title (at most 120
  characters), the ID of exactly one meeting, exactly one assignee, and a status.
- **FR-019**: A task's assignee MUST be one of its meeting's attendees.
- **FR-020**: New tasks MUST start with status To Do.
- **FR-021**: Only the meeting's creator MUST be able to edit a task's title, reassign it to
  another attendee, or delete it. Deletion MUST ask for confirmation.
- **FR-022**: Add/edit/delete task controls MUST be shown only to the meeting's creator.

**Task status and My Tasks**

- **FR-023**: Task status MUST be exactly one of: To Do, In Progress, Completed.
- **FR-024**: Only a task's assignee MUST be able to change its status. Any status may be set to
  any other status.
- **FR-025**: My Tasks MUST show only tasks assigned to the current person, across all meetings,
  in three columns: To Do, In Progress, Completed. Each card shows the task title and its
  meeting's title.
- **FR-026**: In My Tasks, the assignee MUST be able to change status by dragging a card to
  another column and by a direct tap/click control that does not require dragging.
- **FR-027**: In Meeting Details, the assignee MUST be able to change their own task's status
  with a direct control. Other people see that status as read-only.
- **FR-028**: Status changes MUST be saved to the shared workspace when made. If saving fails,
  the display MUST revert and show an error.

**Previous meetings**

- **FR-029**: Previous Meetings MUST list every meeting visible to the current person (FR-031)
  with title, date, and task count, ordered by meeting date, newest first.
- **FR-030**: Selecting a listed meeting MUST open its Meeting Details.

**Visibility**

- **FR-031**: The calendar, Previous Meetings, and Meeting Details MUST show the current person
  only meetings where they are the creator or an attendee (per BRD §11 and §15, and the mockup).
  A request for the details of any other meeting MUST be refused, without revealing its
  contents.

**Shared workspace and business-rule enforcement**

- **FR-032**: All meetings, attendees, tasks, and statuses MUST be stored in one central shared
  workspace that every person's device uses. No person keeps a private copy of shared data.
- **FR-033**: Every view MUST load current data from the shared workspace when it is opened, and
  a page refresh MUST show the latest data. Live push updates to already-open screens are not
  required.
- **FR-034**: The browser MUST NOT be the primary store of shared data. It may remember only the
  current person's name and temporary screen state.
- **FR-035**: Every rule in FR-002, FR-005, FR-013, FR-017–FR-021, FR-023, FR-024, and FR-031 MUST
  be enforced by the shared service itself. Requests that break a rule MUST be rejected with a
  clear reason, even when they bypass the user interface.
- **FR-036**: Data MUST remain available for as long as the shared service keeps running. Losing
  data when the service restarts is acceptable.

**Navigation, design, and responsiveness**

- **FR-037**: Navigation MUST offer exactly three destinations: Calendar, My Tasks, and Previous
  Meetings. Admin, User Management, Reports, Analytics, and Dashboard pages MUST NOT exist.
- **FR-038**: The visual design MUST follow the mockup: light background, calm blue-teal primary
  accent, rounded cards with subtle shadows, status colors (To Do amber, In Progress blue-teal,
  Completed green), and generous spacing.
- **FR-039**: Every screen MUST work at phone widths (from 360 px) and desktop widths without
  horizontal page scrolling. On narrow screens, the My Tasks columns MUST stack vertically.
- **FR-040**: Every data view MUST show a loading state, an empty state, and a readable error
  state.
- **FR-041**: Names and titles entered by people MUST be displayed as plain text. They must never
  be interpreted as markup or script.

**Deployment and operations**

- **FR-042**: The user interface and the shared service MUST be deployed and hosted separately.
  The address the interface uses to reach the service MUST be configurable per environment, not
  fixed in code.
- **FR-043**: The shared service MUST accept browser requests only from the configured interface
  addresses (the deployed site and local development).
- **FR-044**: Exactly one shared service instance MUST serve all people, so everyone sees the
  same data.
- **FR-045**: The shared service MUST expose a health check that hosting can use to confirm it is
  running.

### Key Entities

- **Person**: Someone using the application, identified only by the name they type. A person
  has no stored account. "Person" is the name that appears as a meeting creator, an attendee, or
  a task assignee. Names are compared ignoring case and surrounding spaces.
- **Meeting**: A scheduled discussion. Attributes: unique ID (for example M001), title, date,
  creator's name, and list of attendee names. A meeting has zero or more tasks.
- **Task**: An action item from a meeting. Attributes: unique ID (for example T001), title,
  meeting ID, assignee name, and status (To Do, In Progress, or Completed). A task belongs to
  exactly one meeting and has exactly one assignee, who is an attendee of that meeting.

## Success Criteria *(mandatory)*

### Measurable Outcomes

- **SC-001**: A first-time person can go from the landing screen to a created meeting with three
  attendees in under 1 minute without instructions.
- **SC-002**: The full BRD end-to-end scenario passes using two different devices or browsers:
  1. Sheba creates "Project Discussion" on 10 September 2026 with Sheba, Rahul, and John.
  2. She assigns three tasks.
  3. Rahul sees only his task in My Tasks and moves it To Do → In Progress → Completed.
  4. Sheba sees it as Completed.
  5. The meeting appears in Previous Meetings.
- **SC-003**: A change made by one person (new meeting, new task, status change) appears for
  another person within 5 seconds of that person opening or refreshing the relevant view.
- **SC-004**: 100% of rule-breaking requests are rejected and leave data unchanged. This covers
  a non-creator managing tasks, a non-assignee changing a status, an invalid status, an assignee
  who isn't an attendee, a missing title or date, and an empty name. It is verified for requests
  sent through the interface and directly to the service.
- **SC-005**: My Tasks never shows a task assigned to anyone other than the current person, and
  no person sees a meeting they neither created nor attend (0 leaks across all test scenarios).
- **SC-006**: Every screen can be fully used at 360 px and 1280 px widths with no horizontal page
  scrolling. A task status can be changed on a touch device without drag-and-drop.
- **SC-007**: Screens show their data within 2 seconds on a typical broadband or 4G connection
  once the shared service is awake.
- **SC-008**: The application has no login, password, role, admin, report, analytics, or
  dashboard screens (verified by review of all screens).

## Assumptions

- **Fixed technology**: The project constitution fixes the technology stack, hosting providers,
  and the in-memory storage model. The implementation plan covers them. This spec stays
  technology-neutral.
- **Small groups**: Users are small informal groups (tens of people, hundreds of meetings), so
  scale beyond one shared service instance is not required.
- **Trusted names**: Name-based identification is for MVP demonstration only. Anyone can type
  any name, and the system trusts it. This is not secure identity verification, and the product
  must not describe it as such.
- **Remembering the person**: The current person's name is remembered for the browser tab
  session so a refresh doesn't log them out. This is temporary screen state, not shared data.
- **Meetings are fixed after creation**: Editing or deleting a meeting itself (title, date,
  attendees) is not in the requirements and is out of scope for this MVP. Only task management
  within a meeting is.
- **Who can be assigned tasks**: The creator can assign tasks to any attendee, including
  themselves if they are an attendee.
- **Free status movement**: Status may move between any of the three statuses, including
  backwards (for example, Completed → In Progress), as the BRD places no ordering constraint.
- **Previous Meetings scope**: "Previous Meetings" lists every visible meeting regardless of
  whether its date is in the past, matching the mockup ("every meeting stored in the shared
  workspace").
- **Dates only**: A meeting has a date but no time or duration. Dates are calendar dates with no
  time-zone conversion.
- **Free-tier restarts**: The hosting free tier may sleep or restart the shared service. The
  first request after idling may be slow, and data is lost on restart. Both are accepted for this
  demo.
- **Out of scope (per BRD §4.2)**: comments, attachments, notifications, email or calendar
  integration, recurring meetings, analytics/reports, AI features, multiple organizations, and
  permission systems beyond creator/assignee.
