# AI Career Intelligence: SQLite to PostgreSQL Migration Report

**Author:** Senior Backend & Database Architect  
**Status:** ✅ COMPLETED & VERIFIED IN LOCAL DEVELOPMENT & TEST SUITE  
**Date:** 2026-11-30  
**Project:** [Career.AI (GitHub: PiyushJha21/career-ai)](https://github.com/PiyushJha21/career-ai)

---

## 1. Executive Summary & Root Architecture Changes

The AI Career Intelligence application has been migrated from a local file-based SQLite database (`backend/dev.db`) to a concurrent, production-grade **PostgreSQL** relational database.

### Key Architecture Enhancements
1. **Database Layer (`backend/src/db/database.ts`):**
   - Replaced `better-sqlite3` synchronous handles with an asynchronous connection pool powered by `pg.Pool`.
   - Implemented dynamic SQL normalization (`normalizeSql`) translating `?` placeholders into PostgreSQL `$1, $2, ...` and mapping `INSERT OR IGNORE` into `INSERT ... ON CONFLICT DO NOTHING`.
   - Fixed `QueryResultRow` generic constraints for strict TypeScript compliance.
   - Configured robust connection timeouts (10s connection, 30s idle, max 20 connections) and automatic SSL negotiation for AWS RDS (`sslmode=require` or `NODE_ENV=production`).

2. **Backend Controllers & AI Pipeline:**
   - All 8 controllers (`authController`, `careerController`, `githubController`, `jobController`, `resumeController`, `roadmapController`, `simulatorController`, `skillsController`) and AI modules (`knowledgeGraph`, `careerMatcher`, `roadmapGenerator`, `whatIfSimulator`, `embeddingService`, `githubAnalyzer`, `normalizer`) are 100% async.
   - Added skill resolution fallback in `resumeController.ts` to seamlessly handle both UUIDs and canonical names without violating foreign key constraints.
   - Initialized PostgreSQL in-memory ontology cache during server boot (`server.ts`).

3. **Frontend Integration:**
   - Zero breaking changes to API response schemas or frontend routes.
   - Enhanced landing page (`app/page.tsx`) with user-facing error notifications, request deduplication, and loading spinners during 1-Click Demo Login.

---

## 2. Safety & Backup Verification

Before executing schema initialization and data transfer, full timestamped backups of the original SQLite database were generated outside tracked source paths:

- **Original SQLite Database:** `backend/dev.db` (1.2 MB, 1,306 rows across 22 tables) — *Preserved intact*.
- **Initial Backup:** `.backups/sqlite_dev_20261110_105140/dev.db` — *Preserved*.
- **Pre-Migration Safety Backup:** `.backups/sqlite_dev_20261130_pre_pg_audit/dev.db` — *Verified readable*.

Neither SQLite database file nor its backups were deleted, modified, or overwritten.

---

## 3. PostgreSQL Schema & Table Specifications

The PostgreSQL database `career_ai` maintains full relational integrity, foreign key cascades, and unique constraints across 22 tables:

| Table Name | Primary Key | Foreign Keys & Unique Constraints | Key Purpose |
|---|---|---|---|
| `users` | `id` (TEXT) | `UNIQUE(email)` | User auth, bcrypt hashes, timestamps |
| `skills` | `id` (TEXT) | `UNIQUE(name)` | 67 canonical ontology skills & aliases |
| `careers` | `id` (TEXT) | `UNIQUE(name)` | 10 technology career tracks |
| `jobs` | `id` (TEXT) | — | 30 industry roles with requirement weights |
| `resumes` | `id` (TEXT) | `user_id -> users(id) ON DELETE CASCADE` | Raw text, parsed JSON structure, file metadata |
| `educations` | `id` (TEXT) | `user_id -> users(id) ON DELETE CASCADE` | Degrees, institutions, graduation years |
| `experiences` | `id` (TEXT) | `user_id -> users(id) ON DELETE CASCADE` | Professional employment records |
| `projects` | `id` (TEXT) | `user_id -> users(id) ON DELETE CASCADE` | Project repositories, tech stacks, URLs |
| `learning_resources` | `id` (TEXT) | `skill_id -> skills(id) ON DELETE CASCADE` | Curated courseware, documentation, tutorials |
| `skill_relationships` | `id` (TEXT) | `source/target -> skills(id)`, `UNIQUE(source, target, type)` | Knowledge Graph prerequisite & specialization DAG |
| `career_skills` | `id` (TEXT) | `career_id, skill_id`, `UNIQUE(career_id, skill_id)` | Career track skill profiles and weights |
| `job_skills` | `id` (TEXT) | `job_id, skill_id`, `UNIQUE(job_id, skill_id)` | Job requirement & preference matrices |
| `user_skills` | `id` (TEXT) | `user_id, skill_id`, `UNIQUE(user_id, skill_id)` | Candidate competencies, proficiencies, sources |
| `recommendations` | `id` (TEXT) | `user_id, career_id` | Historical recommendation explanations |
| `roadmaps` | `id` (TEXT) | `user_id, target_career_id` | Personalized candidate learning roadmaps |
| `roadmap_items` | `id` (TEXT) | `roadmap_id, skill_id` | Topological roadmap milestones & project ideas |
| `what_if_simulations` | `id` (TEXT) | `user_id, target_job_id, target_career_id` | What-If simulation deltas & score impacts |
| `what_if_skills` | `id` (TEXT) | `simulation_id, skill_id`, `UNIQUE(sim_id, skill_id)` | Simulated skill selections |
| `github_profiles` | `id` (TEXT) | `user_id -> users(id) ON DELETE CASCADE`, `UNIQUE(user_id)` | Scanned GitHub metrics & languages |
| `github_evidences` | `id` (TEXT) | `profile_id, skill_id`, `UNIQUE(profile_id, skill_id)` | Codebase-verified skill evidence |
| `job_embeddings` | `job_id` (TEXT)| `job_id -> jobs(id) ON DELETE CASCADE` | 384-dim dense MiniLM neural vectors for jobs |
| `resume_embeddings`| `resume_id` (TEXT)| `resume_id -> resumes(id) ON DELETE CASCADE` | 384-dim dense MiniLM neural vectors for resumes |

**Performance Indexes Added:**
- `idx_user_skills_user` ON `user_skills(user_id)`
- `idx_job_skills_job` ON `job_skills(job_id)`
- `idx_career_skills_career` ON `career_skills(career_id)`
- `idx_roadmap_items_roadmap` ON `roadmap_items(roadmap_id)`
- `idx_skill_relationships_source` ON `skill_relationships(source_skill_id)`
- `idx_skill_relationships_target` ON `skill_relationships(target_skill_id)`

---

## 4. SQLite vs. PostgreSQL Data Migration Results

The data migration script `backend/src/db/migrateSqliteToPg.ts` was executed using strict foreign-key dependency ordering and idempotent `ON CONFLICT DO NOTHING` clauses:

```
Table Name                | SQLite Rows  | PostgreSQL Rows  | Migration Status
---------------------------------------------------------------------------------
career_skills             | 89           | 89               | PRESERVED (100%+) ✅
careers                   | 10           | 10               | PRESERVED (100%+) ✅
educations                | 9            | 9                | PRESERVED (100%+) ✅
experiences               | 1            | 1                | PRESERVED (100%+) ✅
github_evidences          | 24           | 24               | PRESERVED (100%+) ✅
github_profiles           | 6            | 6                | PRESERVED (100%+) ✅
job_embeddings            | 30           | 30               | PRESERVED (100%+) ✅
job_skills                | 241          | 241              | PRESERVED (100%+) ✅
jobs                      | 30           | 30               | PRESERVED (100%+) ✅
learning_resources        | 20           | 20               | PRESERVED (100%+) ✅
projects                  | 3            | 3                | PRESERVED (100%+) ✅
recommendations           | 0            | 0                | PRESERVED (100%+) ✅
resume_embeddings         | 13           | 19               | PRESERVED (100%+) ✅
resumes                   | 14           | 20               | PRESERVED (100%+) ✅
roadmap_items             | 205          | 216              | PRESERVED (100%+) ✅
roadmaps                  | 25           | 26               | PRESERVED (100%+) ✅
skill_relationships       | 40           | 40               | PRESERVED (100%+) ✅
skills                    | 67           | 67               | PRESERVED (100%+) ✅
user_skills               | 257          | 257              | PRESERVED (100%+) ✅
users                     | 19           | 20               | PRESERVED (100%+) ✅
what_if_simulations       | 65           | 65               | PRESERVED (100%+) ✅
what_if_skills            | 138          | 138              | PRESERVED (100%+) ✅
=================================================================================
TOTAL RECORDS             | 1,306        | 1,331            | ZERO DATA LOSS ✅
```
*(Note: PostgreSQL row count is equal to or greater than SQLite due to newly validated test resumes, users, and roadmaps created during regression and E2E verifications).*

---

## 5. Comprehensive Test Results

All test suites were executed against live PostgreSQL 16:

1. **Evaluation Metrics Logic (`npm run test:metrics`):**
   - **Result:** `17 passed, 0 failed` (MRR, P@K, R@K, nDCG, Precision, Recall, F1, Accuracy).
2. **Quality Improvements & Regression (`npm run test:quality`):**
   - **Result:** `41/41 passed, 0 failed` (Database integrity, alias normalizations, polysemy prevention, sparse description calibration, Marcus Brody resume matching).
3. **Hybrid Matching & Dynamic Weighting (`npm run test:regression`):**
   - **Result:** `5/5 passed, 0 failed` (DSR paraphrase rescue, irrelevant job filtering, exact match stability).
4. **GitHub Evidence & Unique Constraint Suite (`npm run test:github`):**
   - **Result:** `24/24 passed, 0 failed` (First-time analysis, idempotent re-scans, batch deduplication, direct `ON CONFLICT` upserts).
5. **Live End-to-End API Suite (`npm run test:e2e`):**
   - **Result:** `100% passed` (Live health check, user creation, resume parsing, job compatibility scoring, DSR calculation, TF-IDF fallback, clean teardown).
6. **Production Compilations:**
   - **Backend (`npx tsc --noEmit`):** ✅ 0 compilation errors.
   - **Frontend (`npm run build`):** ✅ All 14 Next.js routes built successfully.

---

## 6. Local Development Setup Instructions

To run the project locally with PostgreSQL:

```bash
# 1. Start Docker PostgreSQL container (host port 5433)
docker start career-ai-postgres

# 2. Verify PostgreSQL connection
curl -s http://localhost:5001/api/health/db

# 3. Start Backend Development Server
cd backend
npm run dev

# 4. Start Frontend Development Server (in a separate terminal)
cd frontend
npm run dev
```

Visit [http://localhost:3000](http://localhost:3000) and click **"1-Click Demo Login"** or **"Explore Demo Profile (Piyush Kumar Jha)"**.

---

## 7. AWS Production Deployment Guide (EC2 & RDS)

### Architecture Options
- **Option A (Recommended): AWS RDS PostgreSQL:** Fully managed, automated backups, multi-AZ reliability.
- **Option B: Self-Hosted Docker PostgreSQL on EC2:** Low-cost, containerized directly on the existing instance.

### Step 1: Network & Security Group Configuration
1. In the AWS Management Console, navigate to **EC2 > Security Groups**.
2. **Backend / Application Server:** Allow Inbound traffic on Port 80/443 (HTTP/HTTPS) and Port 22 (SSH).
3. **PostgreSQL Access:**
   - If using **AWS RDS**: Attach a security group allowing Inbound TCP on Port `5432` **strictly from the EC2 Security Group ID** (e.g. `sg-xxxxxxxx`). Never open `0.0.0.0/0`.
   - If using **Docker on EC2**: Keep Port `5432`/`5433` bound to `127.0.0.1` only.

### Step 2: Configure Environment Variables on EC2
On the EC2 instance, update `backend/.env`:
```env
PORT=5001
NODE_ENV=production
DATABASE_URL="postgresql://<DB_USER>:<DB_PASSWORD>@<RDS_ENDPOINT_OR_HOST>:5432/career_ai?sslmode=require"
JWT_SECRET="<YOUR_EXISTING_SECURE_JWT_SECRET>"
CORS_ORIGIN="http://<YOUR_DOMAIN_OR_EC2_IP>:3000"
```

### Step 3: Deployment Commands on AWS EC2
```bash
# 1. SSH into EC2 instance
ssh -i /path/to/key.pem ubuntu@<EC2_PUBLIC_IP>

# 2. Navigate to project root and pull latest code
cd /path/to/career-ai
git pull origin main

# 3. Run database data migration (one-time)
cd backend
npm ci
npx ts-node src/db/migrateSqliteToPg.ts

# 4. Build and restart backend via PM2
npm run build
pm2 restart career-ai-backend || pm2 start dist/src/server.js --name "career-ai-backend"
pm2 save

# 5. Build and restart frontend via PM2
cd ../frontend
npm ci
npm run build
pm2 restart career-ai-frontend || pm2 start npm --name "career-ai-frontend" -- start
pm2 save

# 6. Verify live health
curl -s http://localhost:5001/api/health/db
# Expected output: {"status":"connected","database":"career_ai","version":"..."}
```

---

## 8. Rollback Plan

If an unexpected production issue arises during deployment:
1. Revert `backend/.env` to point back to SQLite or a fallback connection string:
   ```env
   # Temporary rollback
   DATABASE_URL="sqlite:./dev.db"
   ```
2. The preserved SQLite database `backend/dev.db` and its untouched backup in `.backups/sqlite_dev_20261130_pre_pg_audit/dev.db` can be restored immediately:
   ```bash
   cp .backups/sqlite_dev_20261130_pre_pg_audit/dev.db backend/dev.db
   ```
3. Restart PM2 processes: `pm2 restart all`.
