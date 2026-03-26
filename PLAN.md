# Webhook Demo App — SvelteKit + PostgreSQL LISTEN/NOTIFY + SSE

## Context

Build a demo application that demonstrates the **webhook pattern**: when an admin changes a credit application's status (approved/rejected), the change propagates in real-time to the applicant's browser — without polling. The webhook technique here uses **REST (HTTP POST)** to trigger the status change, **PostgreSQL LISTEN/NOTIFY** as the internal event bus, and **Server-Sent Events (SSE)** for real-time browser push.

**Stack:** SvelteKit (Svelte 5 runes), raw `pg` driver, PostgreSQL, Tailwind CSS v4, adapter-node.

---

## Architecture & Data Flow

```
Admin clicks Approve/Reject
       │
       ▼
POST /api/applications/:id/status  ← REST endpoint
       │
       ▼
UPDATE credit_applications SET status = ...
       │
       ▼
PostgreSQL BEFORE UPDATE trigger → pg_notify('status_change', json)
       │
       ▼
listen.js (dedicated pg.Client) receives NOTIFY
       │
       ▼
EventEmitter.emit('status_change', payload)
       │
       ▼
/api/events SSE stream → pushes to all connected browsers
       │
       ▼
Applicant's $effect(EventSource) → updates $state() → UI re-renders
```

---

## Directory Structure

```
webhook/
├── package.json
├── svelte.config.js
├── vite.config.js
├── src/
│   ├── app.css                          # @import 'tailwindcss'
│   ├── app.html
│   ├── lib/server/
│   │   ├── db.js                        # pg Pool for queries
│   │   └── listen.js                    # Dedicated LISTEN client + EventEmitter
│   └── routes/
│       ├── +layout.svelte               # Nav bar + Tailwind
│       ├── +page.server.js              # Load applications (applicant view)
│       ├── +page.svelte                 # Applicant view with SSE live updates
│       ├── admin/
│       │   ├── +page.server.js          # Load applications (admin view)
│       │   └── +page.svelte             # Admin dashboard with status controls
│       └── api/
│           ├── applications/[id]/status/
│           │   └── +server.js           # POST: update status (webhook trigger)
│           └── events/
│               └── +server.js           # GET: SSE stream
└── scripts/
    └── setup-db.sql                     # Schema + trigger + seed data
```

---

## Implementation Steps

### Phase 1: Project Scaffolding
1. Create `package.json` with deps: `@sveltejs/kit`, `@sveltejs/adapter-node`, `svelte`, `pg`, `tailwindcss`, `@tailwindcss/vite`, `vite`
2. Create `svelte.config.js` — use `adapter-node` (required for SSE streaming)
3. Create `vite.config.js` — `@tailwindcss/vite` + `sveltekit()` plugins
4. Create `src/app.html` (standard SvelteKit shell)
5. Create `src/app.css` — single line: `@import 'tailwindcss'` (Tailwind v4)

### Phase 2: Database
6. Create `scripts/setup-db.sql`:
   - Table `credit_applications` (id SERIAL, applicant_name, amount NUMERIC, status TEXT CHECK pending/approved/rejected, created_at, updated_at)
   - Trigger function `notify_status_change()` — on status change, calls `pg_notify('status_change', json_payload)` with id, name, amount, old/new status, updated_at
   - `BEFORE UPDATE` trigger (so it can set `updated_at = now()`)
   - 5 seed rows with status='pending'

### Phase 3: Server Library
7. Create `src/lib/server/db.js` — `pg.Pool` with `DATABASE_URL` env var, export `query()` helper
8. Create `src/lib/server/listen.js` — **Critical file:**
   - Dedicated `pg.Client` (not pooled — LISTEN requires persistent connection)
   - `LISTEN status_change` on connect
   - On `notification` event → parse JSON → `emitter.emit('status_change', payload)`
   - Auto-reconnect on error
   - `emitter.setMaxListeners(100)` to avoid Node warning

### Phase 4: API Routes
9. Create `src/routes/api/applications/[id]/status/+server.js`:
   - POST handler: validate status, `UPDATE ... SET status = $1 WHERE id = $2 RETURNING *`
   - This DB update fires the pg trigger → NOTIFY cascade
10. Create `src/routes/api/events/+server.js`:
    - GET handler returning `ReadableStream` with SSE headers
    - Subscribe to `emitter.on('status_change')` in `start()`
    - Remove listener in `cancel()` (client disconnect)
    - Send `: connected\n\n` comment on initial connection
    - Format: `event: status_change\ndata: ${JSON.stringify(payload)}\n\n`

### Phase 5: Pages
11. Create `src/routes/+layout.svelte` — nav with links to `/` and `/admin`, `{@render children()}`
12. Create `src/routes/+page.server.js` — load all applications via `query()`
13. Create `src/routes/+page.svelte` — Applicant view:
    - `let { data } = $props()`, `let applications = $state(data.applications)`
    - `$effect()` with `EventSource('/api/events')` listening for `status_change`
    - On event: update matching application's status in `$state` array
    - Cleanup: `es.close()` in effect return
    - Color-coded status badges (yellow=pending, green=approved, red=rejected)
14. Create `src/routes/admin/+page.server.js` — same load query
15. Create `src/routes/admin/+page.svelte` — Admin dashboard:
    - Table/cards with Approve/Reject buttons per application
    - `fetch()` POST to `/api/applications/{id}/status` on click
    - Optimistic local state update on success
    - Also subscribes to SSE for multi-admin sync

### Phase 6: Install & Run
16. `npm install`
17. Create PostgreSQL database and run `setup-db.sql`

---

## Key Technical Decisions

- **`adapter-node`** not `adapter-auto` — SSE streaming requires unbuffered responses
- **BEFORE UPDATE trigger** (not AFTER) — allows setting `updated_at` in the same transaction
- **Separate `pg.Client`** for LISTEN — pooled connections lose LISTEN on return to pool
- **EventEmitter bridge** — decouples NOTIFY reception from SSE delivery
- **Svelte 5 runes** — `$state()`, `$props()`, `$effect()`, `{@render children()}`

---

## Verification

1. Run `psql` setup script, then `npm run dev`
2. Open browser tab A at `http://localhost:5173/` (applicant view)
3. Open browser tab B at `http://localhost:5173/admin` (admin dashboard)
4. In tab B, click "Approve" on an application
5. **Expected:** Tab A updates the status badge to "Approved" in real-time without page refresh
6. Verify in DevTools Network tab that `/api/events` is an open SSE connection receiving events
7. Check PostgreSQL: `SELECT * FROM credit_applications` confirms status changed
