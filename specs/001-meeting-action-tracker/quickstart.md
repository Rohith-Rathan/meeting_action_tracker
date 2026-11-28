# Quickstart and Validation Guide: Meeting Action Tracker MVP

This guide covers how to run, test, and verify the feature end to end, locally and when deployed.
- Endpoint details: [contracts/rest-api.md](./contracts/rest-api.md)
- Screen routes: [contracts/ui-routes.md](./contracts/ui-routes.md)
- Rules: [data-model.md](./data-model.md)

## Prerequisites

- Python 3.12 (3.11+ is acceptable), Node.js 20 LTS, npm, and git.
- A Render account and a Vercel account, for deployment only.

## 1. Run the backend locally

```bash
cd backend
python -m venv .venv && source .venv/bin/activate   # Windows: .venv\Scripts\activate
pip install -r requirements-dev.txt                 # runtime + pytest, httpx, ruff
cp .env.example .env                                # CORS_ORIGINS=http://localhost:5173, SEED_DEMO_DATA=false
uvicorn app.main:app --reload --port 8000 --env-file .env   # single worker; loads .env
```

Check that it is running:

- `curl http://localhost:8000/health` returns `{"status":"ok"}`.
- http://localhost:8000/docs shows every endpoint in the REST contract.

## 2. Run the frontend locally

```bash
cd frontend
npm install
cp .env.example .env.local          # VITE_API_BASE_URL=http://localhost:8000
npm run dev                         # http://localhost:5173
```

## 3. Automated checks (all must pass, per the constitution's quality gates)

```bash
# backend
cd backend
ruff check . && ruff format --check .
pytest                              # unit + API + multi-client + BRD end-to-end
pytest tests/e2e/test_brd_scenario.py -v   # must pass before any release

# frontend
cd frontend
npm run lint && npm run format:check
npm test -- --run                   # Vitest + React Testing Library
npm run build                       # production build succeeds
```

### What the backend test suite must cover

| Area                              | Expected outcome                                                              |
|-----------------------------------|-------------------------------------------------------------------------------|
| Meeting create/retrieve           | 201 with `M###` ID; detail returns title/date/creator/attendees               |
| Calendar range                    | `from`/`to` returns only meetings in range and visible to the caller          |
| Attendee validation               | Blank or over-long names → 422; duplicates merged by key                      |
| Task create/edit/delete           | 201/200/204 for the creator; status starts `todo`                             |
| Assignment validation             | Non-attendee assignee → 422 `ASSIGNEE_NOT_ATTENDEE`                           |
| Creator permission                | A non-creator attendee managing tasks → 403 `NOT_MEETING_CREATOR`             |
| Ownership                         | A non-assignee (even the creator) changing status → 403 `NOT_TASK_ASSIGNEE`   |
| Status values                     | Any value outside `todo/in_progress/completed` → 422                          |
| My Tasks filtering                | Only the caller's tasks, across meetings; case/space-insensitive name match   |
| Previous Meetings                 | Visible meetings only, date descending, correct `task_count`                  |
| Visibility                        | A non-attendee gets 404 for the meeting and its tasks                         |
| Identity header                   | Missing or blank `X-Person-Name` → 400; non-ASCII names round-trip            |
| Error shape                       | Every non-2xx response matches `{"error":{code,message,details?}}`            |
| Multi-client                      | A change by person A is visible to person B on the next request               |
| Concurrency smoke                 | 50 parallel task creations → 50 unique IDs, none lost                         |

## 4. Manual end-to-end validation (local, two browsers)

Use two different browsers, or one normal window and one private window, so the sessions are
separate.

1. **Browser A**:
   1. Enter `Sheba` and confirm the Calendar opens on the current month with today highlighted.
   2. Navigate to September 2026 and click the 10th. The Create Meeting form opens with the date
      filled in and Sheba already added as an attendee.
   3. Create "Project Discussion" with attendees Rahul and John added. Meeting Details opens.
   4. Add three tasks: "Prepare presentation" → Rahul, "Design document" → Sheba, and "Review
      presentation" → John. All show **To Do**.
2. **Browser B**:
   1. Enter `rahul` in lowercase. "Project Discussion" appears on 10 September 2026.
   2. Open the meeting. Rahul sees all three tasks and no add/edit/delete controls. Only his own
      task's status is changeable.
   3. Open **My Tasks**. Only "Prepare presentation" appears, under To Do.
   4. Drag it to **In Progress**, then use the status control to set **Completed**.
3. **Browser A**: refresh Meeting Details. Rahul's task shows **Completed**. Previous Meetings
   lists the meeting with "3 tasks".
4. **Browser B**: switch person to `Priya`. The meeting is absent from the Calendar and Previous
   Meetings. Opening `/meetings/M001` directly shows the "not shared with you" message.
5. **Negative check with curl**: run
   `curl -X PUT localhost:8000/api/tasks/T001/status -H "X-Person-Name: Sheba" -H "Content-Type: application/json" -d '{"status":"todo"}'`.
   It returns 403 `NOT_TASK_ASSIGNEE`.

## 5. Responsive checklist (manual gate)

Use browser dev tools at **360 px**, **768 px**, and **1280 px** widths:

- [ ] No horizontal page scroll on any screen.
- [ ] Under 720 px, a bottom navigation bar shows Calendar, My Tasks, and Previous Meetings.
- [ ] The My Tasks columns stack vertically, and the status can be changed with a tap (no
      dragging).
- [ ] On a busy day, calendar cells show "+N more", and every meeting is still reachable.
- [ ] The Create Meeting modal fits the screen and every control can be tapped.
- [ ] All interactive controls can be reached with the keyboard (Tab, Enter, Space).

## 6. Deploy

### Backend on Render

1. Create a Web Service from the repository, using `render.yaml` or these settings:
   - Root directory: `backend`
   - Build command: `pip install -r requirements.txt`
   - Start command: `uvicorn app.main:app --host 0.0.0.0 --port $PORT`
   - Health check path: `/health`
   - Instances: **1** (no autoscaling)
2. Set these environment variables:
   - `PYTHON_VERSION=3.12`
   - `CORS_ORIGINS=https://<your-app>.vercel.app,http://localhost:5173`
   - `SEED_DEMO_DATA=false` (or `true` for a demo)
   - Optionally, `CORS_ORIGIN_REGEX=^https://<your-app>-[a-z0-9-]+\.vercel\.app$` to allow Vercel
     preview URLs.

### Frontend on Vercel

1. Import the repository and set:
   - Root directory: `frontend`
   - Framework preset: Vite
   - Build: `npm run build`
   - Output: `dist`
2. Set `VITE_API_BASE_URL=https://<your-service>.onrender.com` for Production and for Preview.
3. `frontend/vercel.json` rewrites routes to `/index.html` so deep links work.
4. `VITE_*` values are baked in at build time. Redeploy after changing them.
5. After the first Vercel deploy, add the final Vercel URL to Render's `CORS_ORIGINS`. Render
   restarts the service when environment variables change.

## 7. Deployment verification

```bash
curl https://<svc>.onrender.com/health                       # → {"status":"ok"} (first call may take ~60 s on free tier)
curl -i -X OPTIONS https://<svc>.onrender.com/api/meetings \
  -H "Origin: https://<your-app>.vercel.app" \
  -H "Access-Control-Request-Method: POST" \
  -H "Access-Control-Request-Headers: content-type,x-person-name"
# → 200 with Access-Control-Allow-Origin: https://<your-app>.vercel.app
curl -i -X OPTIONS https://<svc>.onrender.com/api/meetings -H "Origin: https://evil.example" \
  -H "Access-Control-Request-Method: GET"
# → no Access-Control-Allow-Origin header
```

Then repeat **section 4** against the Vercel URL on two different devices, for example a laptop
and a phone. Also:
- Deep-link refresh on `/my-tasks` works, with no 404 from Vercel.
- The Render dashboard shows exactly **1** instance.
- After a manual restart on Render, the app loads with empty states and no errors. Data loss on
  restart is accepted.
