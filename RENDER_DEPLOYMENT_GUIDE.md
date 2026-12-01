# Render Deployment & Production Migration Guide
**AI Career Intelligence Platform** | GitHub: `https://github.com/PiyushJha21/career-ai`

---

## 1. Overview of Deployment Architecture

The application is deployed across **three connected Render services** configured via the Blueprint file `render.yaml`:

```
┌────────────────────────────────┐         ┌────────────────────────────────┐
│   Render PostgreSQL Database   │         │   Next.js Frontend Service     │
│   (Name: career-ai-db)         │         │   (Name: career-ai-frontend)   │
└───────────────▲────────────────┘         └───────────────┬────────────────┘
                │ Internal connection                      │ Browser HTTP API calls
                │ (via DATABASE_URL)                       │ (via NEXT_PUBLIC_API_URL)
┌───────────────┴────────────────┐                         │
│  Express Backend Web Service   │◄────────────────────────┘
│  (Name: career-ai-backend)     │
└────────────────────────────────┘
```

---

## 2. Render Blueprint Specification (`render.yaml`)

The repository root contains `render.yaml` defining all three services:

1. **PostgreSQL Database (`career-ai-db`):**
   - Plan: Free (or Starter/Basic for persistent storage; **note:** Render Free PostgreSQL databases expire and are deleted after 30 days and are not suitable for long-term production data)
   - Database Name: `career_ai`
   - User: `career_ai_user`
   - IP Allow List: `[]` (restricts access to internal Render services only)
2. **Backend Web Service (`career-ai-backend`):**
   - Environment: Node.js
   - Root Directory: `backend`
   - Build Command: `npm install --include=dev && npx prisma generate && npm run build`
   - Start Command: `npm start` (runs `node dist/src/server.js`)
   - Health Check Path: `/api/health`
   - Auto-injected DB URL: `DATABASE_URL` linked to `career-ai-db`
3. **Frontend Web Service (`career-ai-frontend`):**
   - Environment: Node.js
   - Root Directory: `frontend`
   - Build Command: `npm install --include=dev && npm run build`
   - Start Command: `npm start` (runs `next start`)
   - Public API Target: `NEXT_PUBLIC_API_URL=https://career-ai-backend.onrender.com/api` (must match the live backend service URL)

---

## 3. Required Environment Variables

### Backend Service (`career-ai-backend`)
| Variable | Value / Source | Description |
|---|---|---|
| `NODE_ENV` | `production` | Enables production optimizations & secure cookie/session flags |
| `PORT` | `10000` (Render default) | Render binds web services to this port |
| `HOST` | `0.0.0.0` | Required for listening on external network interfaces |
| `DATABASE_URL` | Auto-populated by Render Blueprint | Points to the `career-ai-db` PostgreSQL connection string |
| `JWT_SECRET` | Render Blueprint auto-generates | 64+ char random token for signing JWT auth tokens |
| `CORS_ORIGIN` | Dashboard-managed (`sync: false`) | Must be set in Render Dashboard to your exact live frontend origin (e.g. `https://career-ai-frontend.onrender.com`); never use `*` in production |
| `GITHUB_TOKEN` | Optional, Dashboard-managed (`sync: false`) | Optional GitHub PAT set in Render Dashboard to raise API rate limit from 60 to 5,000 requests/hour |

### Frontend Service (`career-ai-frontend`)
| Variable | Value | Description |
|---|---|---|
| `NODE_ENV` | `production` | Optimized React/Next.js runtime |
| `NEXT_PUBLIC_API_URL` | `https://career-ai-backend.onrender.com/api` | Public backend URL accessible from end-user browsers |

---

## 4. Step-by-Step Render Deployment Workflow

### Step 1: Push Repository to GitHub
Make sure your latest code is committed and pushed to your GitHub repository:
```bash
git add .
git commit -m "feat(render): add render.yaml blueprint, production CORS, and Render data migration"
git push origin main
```

### Step 2: Deploy Using Render Blueprints
> **Important Warnings Before Syncing:**
> - **Duplicate Services Risk:** If `career-ai-db`, `career-ai-backend`, or `career-ai-frontend` were originally created manually in the Render Dashboard rather than through this Blueprint, syncing `render.yaml` will create **duplicate** services and a new empty database instead of adopting the existing ones.
> - **Free PostgreSQL Expiry:** Render's `free` PostgreSQL plan expires after 30 days without backups. Upgrade to a paid PostgreSQL plan for persistent production data.
> - **Dashboard-Managed Secrets:** After Blueprint creation/sync, set `CORS_ORIGIN` (exact live frontend URL) and optionally `GITHUB_TOKEN` in the `career-ai-backend` Render Dashboard (`sync: false` prevents Blueprint syncs from overwriting them).

1. Log in to [Render Dashboard](https://dashboard.render.com).
2. Click **New +** > **Blueprint**.
3. Connect your GitHub repository: `PiyushJha21/career-ai`.
4. Render will parse `render.yaml` and display the 3 services (`career-ai-db`, `career-ai-backend`, and `career-ai-frontend`).
5. Click **Apply**.
6. Render will provision the PostgreSQL database first, then build and start both the backend and frontend web services.

### Step 3: Populate PostgreSQL with Existing Data (One-Time)
Once `career-ai-db` is provisioned on Render:
> **Network Access Note:** `render.yaml` sets `ipAllowList: []` on `career-ai-db`, which blocks all external connections. To run the migration from your local terminal, temporarily add your operator IP to the database's **Access Control / IP Allow List** in the Render Dashboard (and remove it afterward), or run `npm run migrate:render` from an authorized Render environment (such as a Render Shell or one-off job).

1. In the Render Dashboard, open `career-ai-db` and copy the **External Connection String** (or Internal Connection String if running inside Render).
2. Run the `migrate:render` script (`ts-node src/db/migrateToRender.ts`):
   ```bash
   cd backend
   TARGET_DATABASE_URL="postgresql://career_ai_user:PASSWORD@dpg-xxxxx.oregon-postgres.render.com/career_ai" npm run migrate:render
   ```
3. This script transfers application records (users, skills, careers, jobs, resumes, roadmap milestones, and GitHub evidences) safely using `ON CONFLICT DO NOTHING`.

---

## 5. Pre-Push Safety Checklist

- [x] `.env` files are in `.gitignore` (verified: `git check-ignore backend/.env frontend/.env` passed).
- [x] No database credentials, passwords, or JWT secrets committed.
- [x] SQLite runtime and backup files (`backend/dev.db`, `.backups/`) excluded from Git.
- [x] Backend TypeScript compilation (`npm run build`) succeeds with 0 errors.
- [x] Frontend Next.js production build (`npm run build`) builds all 14 routes cleanly.
- [x] All 24 GitHub evidence tests and 41 regression tests pass against PostgreSQL.
- [x] Full live end-to-end API test (`npm run test:e2e`) passed (100%).
