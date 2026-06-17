# Relay — Support & Ops Console

A small but real full-stack product, built to demonstrate one thing well: **how state is
managed in a React app**, across the exact stack this role uses — **Next.js + Redux
(RTK Query, Thunk, Saga) over a Django REST core and a FastAPI async edge service.**

The architecture is the point. Django and FastAPI both ship here, each doing what it's
genuinely best at, so the codebase shows I can support the stack whichever way it's
deployed (Next.js/Django *or* Next.js/FastAPI).

---

## Architecture

```
                 ┌──────────────────────────── Next.js (App Router) ───────────────────────────┐
   Browser ◀────▶│  Redux Toolkit store                                                         │
                 │   • RTK Query   → tickets CRUD, cache tags, optimistic updates  ─────────────┼──▶ Django REST  (system of record)
                 │   • createAsyncThunk → auth (token) + session bootstrap        ─────────────┼──▶   ORM · Admin · Token auth
                 │   • redux-saga  → live SSE metrics stream + AI-triage workflow ─────────────┼──▶ FastAPI      (async edge)
                 └──────────────────────────────────────────────────────────────────────────────┘   SSE metrics · AI triage
```

- **Django (DRF)** — the relational system of record: tickets, comments, tags, users,
  token auth, and a populated **Django Admin** at `/admin`. CRUD that benefits from the ORM.
- **FastAPI** — the async edge: a Server-Sent-Events **live metrics stream** and an
  **AI triage** endpoint. Async-native work that doesn't belong in the request/response CRUD app.
- **Next.js + Redux** — one store, three async patterns on purpose (below).

## How this maps to the role

| Requirement | Where it lives |
| --- | --- |
| Redux + **RTK** | `web/src/store/api.ts` — RTK Query: caching, tag invalidation, optimistic `updateTicket` |
| Redux + **Thunk** | `web/src/store/authSlice.ts` — `createAsyncThunk` login + session bootstrap |
| Redux + **Saga** | `web/src/store/sagas.ts` — SSE subscription (`eventChannel`) + multi-step triage workflow |
| Local UI state | `web/src/store/filtersSlice.ts` — drives RTK Query args |
| **Next.js** | App Router (`web/src/app`), client store via `providers.tsx` |
| **Django** | `django-api/` — DRF viewsets, serializers with read-nested/write-by-id, Admin, seed |
| **FastAPI** | `fastapi-svc/app/main.py` — SSE stream + triage, calls Django over REST |
| **Python / REST** | both backends; FastAPI ↔ Django is itself a REST integration |
| Cloud (nice-to-have) | Dockerized; `docker compose up` brings the whole stack up |

## Why three async patterns (not just one)

They each model a different shape of side effect, and using the right one is the skill:

- **RTK Query** for server cache — declarative data fetching, automatic re-fetch on
  invalidation, and an optimistic update that rolls back on failure. This is the modern
  default and should carry most data flows.
- **Thunk** for simple imperative async — the login handshake (POST token → fetch profile)
  is a linear promise chain; a thunk is the least-ceremony fit.
- **Saga** for long-lived / multi-step effects — a persistent SSE subscription and the
  triage workflow (call FastAPI → store result → patch Django) are exactly what sagas are
  good at, and awkward in a thunk.

## Run it

```bash
docker compose up --build
```

- Web app → http://localhost:3000
- Django API + Admin → http://localhost:8000/admin  (admin / admin12345)
- FastAPI docs → http://localhost:8100/docs

The Django container migrates + seeds on boot. Log into the web app as **`agent / relay12345`**
to edit tickets and run AI triage; logged-out visitors get a read-only view.

### Local dev (without Docker)

```bash
# 1. Django
cd django-api && python -m venv .venv && source .venv/bin/activate
pip install -r requirements.txt
python manage.py migrate && python manage.py seed
python manage.py runserver 8000

# 2. FastAPI (new shell)
cd fastapi-svc && python -m venv .venv && source .venv/bin/activate
pip install -r requirements.txt
uvicorn app.main:app --reload --port 8100

# 3. Web (new shell)
cd web && npm install && npm run dev
```

## AI triage — mocked, swappable

`POST /triage` on the FastAPI service classifies a ticket's category + priority. By default
it uses a deterministic keyword heuristic so the demo runs anywhere with no GPU. Set
`LLM_BASE_URL` (any OpenAI-compatible endpoint, e.g. a self-hosted model) and it calls the
real model instead — no code change, with graceful fallback to the mock if the LLM is down.

## Layout

```
relay/
├── django-api/     # DRF system of record (tickets, auth, admin, seed)
├── fastapi-svc/    # async edge: SSE metrics + AI triage
├── web/            # Next.js + Redux (RTK Query / thunk / saga)
└── docker-compose.yml
```
