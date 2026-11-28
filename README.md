# Meeting Action Tracker (MAT)

A lightweight, shared meeting and task workspace. People type their name, which is the only
identification. With it they can:

- schedule meetings with attendees;
- assign action items to attendees;
- track each task through **To Do → In Progress → Completed**.

> **Name-based identification is not security.** Anyone can type any name, and the app trusts
> it. That is intentional for this MVP. There are no logins, passwords, or Admin/User roles.

## Architecture

The frontend and backend are two independent apps that communicate only over a REST/JSON API.

- **`frontend/`** is a React 18 + Vite single-page app, deployed to **Vercel**.
  - Its parts are feature folders, shared UI components, and a single API client
    (`src/services/apiClient.js`).
  - It sends the current person's name on every request in the URI-encoded `X-Person-Name`
    header.
  - The only thing it keeps in browser storage is that name, in `sessionStorage`.
- **`backend/`** is a FastAPI service, deployed to **Render**.
  - It is layered as routes → services → models/schemas → a lock-guarded **in-memory store**.
  - The backend is the single source of truth, and every business rule is enforced in its
    service layer:
    - only a meeting's creator manages its tasks;
    - only a task's assignee changes its status;
    - assignees must be attendees;
    - only attendees and the creator can see a meeting.

**Constraint:** the backend must run as **exactly one instance with one worker**. Data lives in
that process's memory, so it is lost whenever the process restarts. That is accepted for this
demo.

The design documents are in [`specs/001-meeting-action-tracker/`](specs/001-meeting-action-tracker/):
- spec, plan, and data model;
- [REST contract](specs/001-meeting-action-tracker/contracts/rest-api.md);
- [UI routes](specs/001-meeting-action-tracker/contracts/ui-routes.md).

Project rules are in [`.specify/memory/constitution.md`](.specify/memory/constitution.md).

## Run locally

Prerequisites: Python 3.11+ (3.12 recommended) and Node.js 20+.

```bash
# Backend: http://localhost:8000 (API docs at /docs)
cd backend
python -m venv .venv
source .venv/bin/activate          # Windows: .venv\Scripts\activate
pip install -r requirements-dev.txt
cp .env.example .env               # optional; defaults allow http://localhost:5173
uvicorn app.main:app --reload --port 8000 --env-file .env   # drop --env-file if you skipped .env

# Frontend: http://localhost:5173
cd frontend
npm install
cp .env.example .env.local         # VITE_API_BASE_URL=http://localhost:8000
npm run dev
```

To try the app with the mockup's demo meetings, start the backend with `SEED_DEMO_DATA=true`,
then enter the name Sheba, Rahul, or John.

## Test and quality gates

```bash
cd backend  && ruff check . && ruff format --check . && pytest
cd frontend && npm run lint && npm run format:check && npm test -- --run && npm run build
```

`backend/tests/e2e/test_brd_scenario.py` runs the BRD's end-to-end Sheba/Rahul/John scenario. It
is a release gate and must pass before every release.

## Deploy

The full checklist, including the verification commands, is in
[`quickstart.md`](specs/001-meeting-action-tracker/quickstart.md) §6–§7.

1. **Backend on Render.** Create the service from `render.yaml`, or manually with:
   - Root directory: `backend`
   - Build command: `pip install -r requirements.txt`
   - Start command: `uvicorn app.main:app --host 0.0.0.0 --port $PORT`
   - Health check path: `/health`
   - Instances: **1**
2. **Frontend on Vercel.** Import the repository with:
   - Root directory: `frontend`
   - Framework preset: Vite
   - Environment variable: `VITE_API_BASE_URL=https://<your-service>.onrender.com`

   `frontend/vercel.json` rewrites every route to `index.html`, so deep links work.
3. **Connect them.** Set Render's `CORS_ORIGINS` to your Vercel URL. Render restarts the service
   when you save environment variables.

## Configuration

| Variable | Where | Purpose |
|---|---|---|
| `VITE_API_BASE_URL` | Vercel / `frontend/.env.local` | Backend base URL. Baked in at build time, so redeploy after changing it. |
| `CORS_ORIGINS` | Render / `backend/.env` | Comma-separated exact origins allowed to call the API. `*` is ignored. Defaults to `http://localhost:5173`. |
| `CORS_ORIGIN_REGEX` | Render (optional) | Regex for extra origins, such as Vercel preview URLs. |
| `SEED_DEMO_DATA` | Render (optional) | `true` loads the mockup's demo meetings at startup. Default `false`. |
| `PYTHON_VERSION` | Render | `3.12.7` |

On Render's free tier, the service sleeps when idle. The first request afterwards can take up to
about a minute, and the app shows "Waking up the server…" while it waits. A restart wipes all
data.
