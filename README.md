# Career.AI

Career.AI is a full-stack project designed to help students and early-career developers understand their skills and job readiness. The system extracts technical skills from uploaded resumes, normalizes different skill names, analyzes public GitHub repositories as supporting project evidence, and compares the user's profile with job requirements.

The project uses NLP-based skill extraction, Jaro-Winkler fuzzy matching, TF-IDF with cosine similarity, weighted scoring, and a skill knowledge graph.

---

## Overview

When applying for software engineering internships and entry-level positions, it can be difficult to know how well your resume matches a job description or what skills you should learn next. Career.AI was built to make this process clearer.

A user can upload a resume (PDF, DOCX, or TXT) or paste raw text. The backend extracts technical skills, resolves name variations (such as "NodeJS" vs "Node.js"), and calculates compatibility scores against curated software job roles. It also generates a learning roadmap based on skill prerequisites, such as learning JavaScript before React.

---

## Problem Statement

This project was built to address a few common issues students face during job preparation:

1. **Required vs. Preferred Skills**: Job postings often list many skills without clearly separating mandatory requirements from nice-to-have technologies.
2. **Inconsistent Skill Terminology**: Resumes and job listings use different variations for the same tool (e.g., "Postgres", "PostgreSQL", "psql").
3. **Lack of Transparent Feedback**: Most screening tools return a single percentage without explaining *why* a candidate matched or what specific gaps lowered the score.
4. **Unstructured Learning Order**: Self-taught learners often pick up advanced frameworks before mastering foundational concepts.
5. **Evaluating Skill Impact**: It is helpful to know which skill would give the highest boost to job readiness before spending weeks learning it.

---

## Key Features

- **Resume and Text Parsing**: Extracts text from PDF, DOCX, and TXT files and splits content into basic sections (skills, experience, projects).
- **Skill Extraction and Normalization**: Scans text for single and multi-word skills, handles aliases, and disambiguates terms like "go" or "react" using context clues.
- **Job Requirement Matching**: Compares user skills against target roles, separating required skills from optional skills.
- **Lexical Text Similarity**: Uses TF-IDF and cosine similarity to measure keyword and description overlap between the resume and job description.
- **Skill Knowledge Graph**: Represents skills and their relationships (prerequisites, frameworks, specializations, related tools) as a directed graph.
- **Prerequisite-Aware Roadmaps**: Generates step-by-step learning roadmaps ordered by prerequisites using topological sorting.
- **Explainable Scoring (XAI)**: Shows a breakdown of positive factors, missing skills, prerequisite readiness, and the mathematical formula behind each score.
- **What-If Career Simulator**: Lets users select hypothetical skills to see how their match percentage and unlocked job count would change.
- **GitHub Repository Analysis**: Queries the public GitHub REST API for a given username to extract languages, star counts, and repository topics as supporting project evidence.

---

## System Architecture

```
                    USER
                      |
                      v
              Next.js Frontend
                      |
                 REST API
                      |
                      v
            Node.js + Express
                      |
        +-------------+-------------+
        |             |             |
        v             v             v
     Resume       GitHub API    PostgreSQL
    Processing      Analysis     Database
        |             |
        v             v
 Skill Extraction   Repository
        |            Evidence
        +-------------+
              |
              v
      Career Intelligence
              |
      +-------+--------+---------+
      |                |         |
      v                v         v
   TF-IDF          Knowledge   Explainable
   + Cosine          Graph         AI
   Similarity
      |                |         |
      +----------------+---------+
                       |
                       v
             Job Matching / Skill Gap
                       |
                       v
                Career Roadmap
                       |
                       v
                  Dashboard
```

---

## Tech Stack

### Frontend
- **Framework**: Next.js (App Router)
- **Language**: TypeScript
- **Styling**: Tailwind CSS
- **Charts / Visuals**: Recharts, SVG Graph Rendering
- **Icons**: Lucide React

### Backend
- **Runtime**: Node.js
- **Framework**: Express.js
- **Language**: TypeScript
- **Database**: PostgreSQL (via `pg` connection pool and `@prisma/client` schema/seed tooling)
- **Authentication**: JSON Web Tokens (JWT) and `bcryptjs`
- **File Parsing**: `pdf-parse`, `mammoth`, `multer`

### NLP & Algorithms
- **NLP / Text Processing**: `natural` (WordTokenizer, TF-IDF, Jaro-Winkler, stopwords), `compromise`
- **Graph Processing**: Custom Depth-First Search (DFS) topological sorter
- **Scoring**: Multi-factor weighted formula combining skill coverage, proficiency, confidence, and TF-IDF similarity

---

## AI/NLP Techniques

Career.AI uses a rule-informed, deterministic NLP pipeline rather than a large neural network:

```
Resume / Text Input
        ↓
Text Extraction (pdf-parse / mammoth)
        ↓
Preprocessing (lowercasing, punctuation cleanup, stopword removal)
        ↓
Skill Extraction (n-gram phrase scanning + regex boundary matching + context checks)
        ↓
Skill Normalization (alias dictionary mapping to canonical skill names)
        ↓
Fuzzy Matching (Jaro-Winkler similarity for minor spelling variants)
        ↓
Job Matching (comparing user skills against job requirements)
        ↓
TF-IDF + Cosine Similarity (lexical term-frequency overlap)
        ↓
Weighted Compatibility Scoring (formula combining skill match + text similarity)
        ↓
Knowledge Graph (directed graph of prerequisites and related tools)
        ↓
Skill Gap & Roadmap Generation (DFS topological sort)
        ↓
Explainable Recommendations (score breakdown and missing prerequisite advice)
```

### Specific Techniques Used

- **Multi-Word Skill Detection**: Uses 1-to-4 token n-gram scanning and regex pattern matching to detect compound phrases (e.g., "Machine Learning", "REST API", "Tailwind CSS").
- **Skill Normalization**: Uses an ontology alias dictionary to map different spellings to a single canonical name (e.g., `"nodejs"`, `"node.js"`, `"node"` $\to$ `"Node.js"`).
- **Context Disambiguation**: Applies rule-based checks to avoid misidentifying common conversational words (e.g., "to react quickly" vs "React.js", or "go to" vs "Golang").
- **Fuzzy Matching**: Uses Jaro-Winkler string distance ($> 0.82$) to detect close variations or typos without creating false matches.
- **TF-IDF & Cosine Similarity**: Converts resume and job texts into term-frequency vectors and computes cosine similarity. *This measures lexical word overlap, not deep semantic understanding.*
- **Knowledge Graph & Prerequisite Ordering**: Dependencies between skills are stored as directed edges in PostgreSQL. Missing skills are sorted using a topological sort so foundational topics come first.

---

## Algorithms Used

1. **N-Gram Phrase Matching**: Sliding window over token sequences (length 1 to 4) to catch multi-word technologies.
2. **Jaro-Winkler Distance**: String distance algorithm giving higher weight to prefix matches, used for fuzzy skill matching.
3. **TF-IDF Vectorization & Cosine Similarity**:
   $$\text{Cosine Similarity} = \frac{\vec{A} \cdot \vec{B}}{\|\vec{A}\| \|\vec{B}\|}$$
4. **Weighted Compatibility Scoring**:
   - Required skills receive a $1.25\times$ weight multiplier over optional skills.
   - Matched skills contribute based on base match, self-rated proficiency, and extraction confidence.
   - Composite score blends $85\%$ structured skill match weight with $15\%$ TF-IDF text similarity.
5. **DFS Topological Sorting**: Cycle-protected graph traversal that orders missing skills so that all prerequisites appear before dependent skills in generated roadmaps.

---

## GitHub Analysis

Users can optionally provide a GitHub username to include public project activity as supporting evidence.

The workflow is:

```
User enters GitHub username
        ↓
Next.js Frontend
        ↓
Express Backend
        ↓
GitHub REST API (/users/{username} and /users/{username}/repos)
        ↓
Backend analyzes public repositories, primary languages, and topic tags
        ↓
Evidence stored in PostgreSQL (github_profiles & github_evidences tables)
        ↓
User profile receives supporting skill evidence badges
```

> **Note**: GitHub activity is treated as supporting evidence of hands-on project work. It does not prove professional-level proficiency. If the GitHub API request fails (e.g., user not found or rate limit reached), the system reports the error clearly and never fabricates repository data.

---

## Database

The project uses **PostgreSQL** (`career_ai`) as its primary relational database across local development and production, initialized with foreign keys, unique constraints, and indexes.

### Core Tables

- `users`: User credentials, profile details, and target career track.
- `skills`: Canonical skill names, categories, difficulty levels, and JSON aliases.
- `user_skills`: Skills associated with a user, proficiency ratings (1–5), confidence scores, and evidence sources (`resume`, `github`, `manual`).
- `skill_relationships`: Directed graph edges with relationship types (`prerequisite`, `framework_of`, `specialization`, `commonly_used_with`, `related`).
- `jobs`: Job roles, companies, descriptions, experience levels, and domains.
- `job_skills`: Required and preferred skills for each job with importance weights.
- `careers`: Broad career paths with estimated salary ranges.
- `career_skills`: Target competencies for career tracks.
- `learning_resources`: Curated learning links and courses mapped to skills.
- `github_profiles` & `github_evidences`: Cached GitHub analysis data and repository evidence.

---

## Project Structure

```
.
├── backend/
│   ├── src/
│   │   ├── ai/                  # NLP, matching, graph, and scoring logic
│   │   │   ├── normalizer.ts    # Alias dictionary and canonical mapping
│   │   │   ├── skillExtractor.ts# Regex and n-gram skill extraction
│   │   │   ├── vectorMatcher.ts # TF-IDF and weighted scoring formula
│   │   │   ├── knowledgeGraph.ts# Graph traversal & topological sorting
│   │   │   ├── careerMatcher.ts # Career path alignment calculations
│   │   │   ├── roadmapGenerator.ts # Milestone and learning roadmap creation
│   │   │   ├── explainableAI.ts # Score attribution and XAI explanations
│   │   │   ├── whatIfSimulator.ts # What-if scenario recalculation
│   │   │   ├── resumeParser.ts  # File text extraction (PDF / DOCX / TXT)
│   │   │   └── githubAnalyzer.ts# GitHub REST API client & evidence miner
│   │   ├── controllers/         # API request handlers
│   │   ├── routes/              # Express route declarations
│   │   ├── middleware/          # JWT authentication middleware
│   │   ├── db/                  # PostgreSQL setup, migrations, and seed data
│   │   ├── test/                # Automated verification test suite
│   │   └── server.ts            # Express server entry point
│   ├── prisma/                  # Prisma schema and seed script
│   ├── .env.example             # Backend environment template
│   ├── package.json
│   └── tsconfig.json
├── frontend/
│   ├── app/                     # Next.js App Router pages
│   │   ├── dashboard/           # Main dashboard
│   │   ├── resume/              # Resume upload and parsing page
│   │   ├── jobs/                # Job compatibility and details
│   │   ├── graph/               # Interactive SVG Knowledge Graph viewer
│   │   ├── roadmap/             # Step-by-step learning roadmap
│   │   ├── simulator/           # What-If Career Simulator
│   │   ├── github/              # GitHub repository analysis page
│   │   ├── careers/             # Career tracks and XAI modal
│   │   ├── login/ & register/   # User authentication
│   │   └── layout.tsx           # Main application layout
│   ├── components/              # Reusable UI components
│   ├── lib/                     # API client utilities
│   ├── .env.example             # Frontend environment template
│   ├── package.json
│   └── tsconfig.json
├── dataset/                     # Seed JSON files (skills, jobs, relationships)
├── .gitignore                   # Git ignore configuration
├── package.json                 # Monorepo scripts
└── README.md
```

---

## Installation

### Prerequisites
- Node.js (v18 or higher recommended)
- npm (v9 or higher)

### 1. Clone the Repository
```bash
git clone https://github.com/PiyushJha21/career-ai.git
cd career-ai
```

### 2. Install Dependencies
```bash
# Install backend packages
cd backend
npm install

# Install frontend packages
cd ../frontend
npm install

# Return to root
cd ..
```

---

## Environment Variables

### Backend Setup
Create a `.env` file inside `backend/` based on `backend/.env.example`:

```bash
cp backend/.env.example backend/.env
```

Set the values in `backend/.env`:
```env
PORT=5001
NODE_ENV=development
DATABASE_URL="postgresql://postgres:postgres@localhost:5433/career_ai"
JWT_SECRET="your-development-jwt-secret"
CORS_ORIGIN="http://localhost:3000"
```

### Frontend Setup
Create a `.env.local` file inside `frontend/` based on `frontend/.env.example`:

```bash
cp frontend/.env.example frontend/.env.local
```

Set the value in `frontend/.env.local`:
```env
NEXT_PUBLIC_API_URL="http://localhost:5001/api"
```

---

## Running the Project

### 1. Start the Backend Server
```bash
cd backend
npm run dev
```
The backend will run on `http://localhost:5001`.

### 2. Start the Frontend Application
In a separate terminal:
```bash
cd frontend
npm run dev
```
The frontend will run on `http://localhost:3000`.

---

## Testing

The project includes an automated verification suite that tests skill extraction, disambiguation edge cases, vector math, knowledge graph topological sorting, and GitHub API error handling:

```bash
cd backend
npm run test:ai
```

> **Note on Testing**: This test suite runs against a curated set of synthetic test cases to verify that extraction rules, math formulas, and graph algorithms behave as expected. It is an internal sanity-check suite rather than a large-scale real-world benchmark.

To build both services for production:

```bash
# Build backend
cd backend && npm run build

# Build frontend
cd ../frontend && npm run build
```

---

## Limitations

- **Dictionary-Based Extraction**: Skill extraction depends on a predefined ontology and phrase rules. Phrasings that are not in the alias dictionary or that use unusual wording may not be recognized.
- **Lexical vs. Semantic Matching**: TF-IDF measures term frequency overlap rather than deep contextual semantics. It does not understand synonyms unless they are explicitly mapped in the ontology.
- **GitHub API Rate Limits**: Unauthenticated calls to the public GitHub API are limited to 60 requests per hour per IP (configure `GITHUB_TOKEN` for up to 5,000 requests/hour).
- **Render Free Tier Limits**: Free Render PostgreSQL databases expire after 30 days without backups, and free web services have 512 MB RAM and spin down on inactivity; use paid plans for persistent production workloads.

---

## Future Improvements

- Add support for transformer-based sentence embeddings (e.g., Sentence-BERT) for deeper contextual matching between resumes and job descriptions.
- Add GitHub OAuth authentication to allow higher API rate limits and optional private repository analysis with user permission.
- Support exporting personalized learning roadmaps as PDF files.
- Expand the skill ontology and relationship graph to cover more specialized domains (such as Embedded Systems, Mobile Development, and Cloud Infrastructure).

---

## License

This project is licensed under the MIT License.
