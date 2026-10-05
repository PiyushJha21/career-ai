# Career.AI

Career.AI is an AI-powered Career Intelligence Platform that analyzes resumes, skills, GitHub projects, and job requirements to provide personalized career recommendations, skill gap analysis, and adaptive learning roadmaps.

---

## Overview

Career.AI was developed as a full-stack software project to help students and early-career developers assess their job readiness. The system extracts technical skills from uploaded resumes (PDF, DOCX, TXT) or raw text, normalizes them against a canonical skill ontology, correlates project evidence from public GitHub repositories, and compares candidate profiles against industry job descriptions using lexical TF-IDF vector similarity and weighted competency scoring.

---

## Problem Statement

When preparing for software engineering roles, students and job seekers often struggle with:
1. Identifying which skills mentioned in job descriptions are hard prerequisites versus nice-to-have qualifications.
2. Inconsistent skill terminology across resumes and job postings (e.g., "NodeJS" vs "Node.js" vs "node").
3. Understanding *why* a resume matches or does not match a particular role.
4. Structuring a step-by-step learning path that respects skill prerequisites (e.g., learning JavaScript before React or TypeScript).
5. Experimenting with hypothetical skill acquisitions to see which skills provide the highest improvement in role compatibility.

Career.AI addresses these problems through deterministic NLP extraction, ontology-based normalization, explainable recommendation scoring, and a directed knowledge graph.

---

## Key Features

- **Resume & Text Parsing**: Extracts text from PDF, DOCX, and TXT files, segmenting content into technical skills, experience, and projects.
- **Skill Extraction & Canonical Normalization**: Employs multi-word n-gram scanning, regular expression boundary matching, and an ontology alias map to identify and standardize technical skills.
- **Ambiguity Disambiguation**: Context-aware heuristics differentiate ambiguous tokens (e.g., conversational "go" or "react" vs. Golang and React.js).
- **GitHub Repository Analysis**: Queries the public GitHub REST API for a candidate's username to extract language distributions, repository topics, and project evidence.
- **Weighted Job Compatibility Scoring**: Combines weighted skill match coverage (factoring in requirement status, proficiency, and heuristic confidence) with lexical TF-IDF cosine similarity.
- **Skill Knowledge Graph**: Models 40+ technologies and their relationships (prerequisites, frameworks, specializations, related tools).
- **Topological Learning Roadmaps**: Uses depth-first search (DFS) topological sorting to order missing skills by prerequisites into actionable learning milestones.
- **Explainable AI (XAI)**: Provides transparent mathematical attribution explaining positive factors, negative factors, prerequisite readiness, and score breakdowns.
- **What-If Career Simulator**: Allows users to select hypothetical skills and instantly calculate score improvements and newly unlocked jobs across tech career tracks.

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
     Resume       GitHub API     SQLite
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
- **Database**: SQLite (via `better-sqlite3` and `@prisma/client` schema)
- **Authentication**: JSON Web Tokens (JWT), `bcryptjs`
- **File Parsing**: `pdf-parse`, `mammoth`, `multer`

### NLP & Algorithms
- **NLP & Tokenization**: `natural` (WordTokenizer, stopwords, Jaro-Winkler distance, TF-IDF), `compromise`
- **Graph Processing**: Depth-First Search (DFS) Topological Sorter
- **Scoring**: Custom weighted multi-factor heuristic & cosine similarity

---

## AI/NLP Pipeline & Techniques

Career.AI uses a deterministic, rule-informed NLP pipeline:

```
Resume / Text Input
        ↓
Text Extraction (pdf-parse / mammoth)
        ↓
Preprocessing (lowercasing, punctuation stripping, stopword removal)
        ↓
Skill Extraction (multi-token n-grams, regex boundary checks, context disambiguation)
        ↓
Skill Normalization (alias map to canonical skill identifiers)
        ↓
Fuzzy Matching (Jaro-Winkler similarity for minor spelling variations)
        ↓
Job Matching (target requirements vs. candidate skills)
        ↓
TF-IDF + Cosine Similarity (lexical term-frequency document overlap)
        ↓
Weighted Compatibility Scoring (base match + proficiency + confidence + text similarity)
        ↓
Knowledge Graph (prerequisite hierarchy traversal)
        ↓
Skill Gap & Roadmap Generation (topological ordering)
        ↓
Explainable Recommendations (mathematical feature attribution)
```

### Distinction of Techniques Used

1. **Multi-Word Skill Detection**: Uses n-gram scanning (1 to 4 tokens) and boundary regular expressions to capture compound skill phrases (e.g., "Machine Learning", "Tailwind CSS", "REST API").
2. **Skill Normalization**: Maps aliases to canonical names via a structured ontology (e.g., `"nodejs"`, `"node.js"`, `"node"` $\to$ `"Node.js"`).
3. **Fuzzy Matching**: Uses Jaro-Winkler string distance ($> 0.82$) to recognize partial matches and close spelling variants without false positives.
4. **TF-IDF & Cosine Similarity**: Measures lexical term frequency and inverse document frequency overlap between candidate background and job descriptions in vector space. *Note: This measures lexical/term overlap rather than deep neural contextual embeddings.*
5. **Knowledge Graph & Prerequisite Ordering**: Represents dependencies between technologies as a directed graph. Uses DFS-based topological sorting to ensure foundational skills are scheduled before dependent frameworks in generated learning roadmaps.

---

## GitHub Analysis

Career.AI includes an integration with the public GitHub REST API:

```
User enters GitHub ID
        ↓
Next.js Frontend
        ↓
Node.js + Express Backend
        ↓
GitHub REST API (/users/{username} and /users/{username}/repos)
        ↓
Repository metadata returned as JSON
        ↓
Backend analyzes languages, repository count, star counts, and topic tags
        ↓
Technology / Project Evidence recorded
        ↓
SQLite Database (github_profiles & github_evidences)
        ↓
Career intelligence results & confidence calibration
        ↓
Frontend Dashboard
```

> **Note on GitHub Evidence**: GitHub repository metrics provide supporting evidence of hands-on project and language experience. They do not constitute a complete or standalone measurement of professional engineering competence. If the GitHub API returns an error (such as rate limits or user not found), the backend reports the error cleanly and does not fabricate repository data.

---

## Database Schema

Career.AI uses a relational SQLite database (`dev.db`) initialized with foreign keys and indexes:

- `users`: User authentication, profile info, target role.
- `skills`: Canonical skill definitions, categories, difficulty, aliases.
- `user_skills`: Candidate acquired skills, proficiency level (1-5), confidence score, evidence source (`resume`, `github`, `manual`).
- `skill_relationships`: Directed graph edges with relationship types (`prerequisite`, `framework_of`, `specialization`, `commonly_used_with`, `related`).
- `jobs`: Job roles, companies, descriptions, experience levels, domains.
- `job_skills`: Required and preferred skills per job, importance weights.
- `careers`: Broad career tracks, salary estimates, descriptions.
- `career_skills`: Target competencies for career tracks.
- `learning_resources`: Curated resources (courses, docs, tutorials) mapped to skills.
- `github_profiles` & `github_evidences`: Cached GitHub analysis and verified evidence.

---

## Project Structure

```
.
├── backend/
│   ├── src/
│   │   ├── ai/                  # AI, NLP, and graph algorithm implementations
│   │   │   ├── normalizer.ts    # Ontology loading and alias normalization
│   │   │   ├── skillExtractor.ts# N-gram and regex skill extraction
│   │   │   ├── vectorMatcher.ts # TF-IDF, cosine similarity, and weighted scoring
│   │   │   ├── knowledgeGraph.ts# Graph data structure & topological sorting
│   │   │   ├── careerMatcher.ts # Career path alignment calculations
│   │   │   ├── roadmapGenerator.ts # Milestone and prerequisite scheduling
│   │   │   ├── explainableAI.ts # XAI attribution and transparency formula
│   │   │   ├── whatIfSimulator.ts # What-if scenario recalculation
│   │   │   ├── resumeParser.ts  # PDF/DOCX text parsing and segmentation
│   │   │   └── githubAnalyzer.ts# GitHub REST API client & evidence miner
│   │   ├── controllers/         # Express request handlers
│   │   ├── routes/              # Express API route declarations
│   │   ├── middleware/          # JWT authentication middleware
│   │   ├── db/                  # SQLite connection and database seeding
│   │   ├── test/                # Automated verification and test suite
│   │   └── server.ts            # Express server entry point
│   ├── prisma/                  # Prisma schema and seed scripts
│   ├── .env.example             # Backend environment template
│   ├── package.json
│   └── tsconfig.json
├── frontend/
│   ├── app/                     # Next.js App Router pages
│   │   ├── dashboard/           # Main career intelligence overview
│   │   ├── resume/              # Resume upload and parsing interface
│   │   ├── jobs/                # Job matching and requirement breakdown
│   │   ├── graph/               # Interactive SVG Knowledge Graph viewer
│   │   ├── roadmap/             # Milestone-based learning roadmap
│   │   ├── simulator/           # What-If Career Simulator
│   │   ├── github/              # GitHub repository analysis interface
│   │   ├── careers/             # Career trajectories and XAI modal
│   │   ├── login/ & register/   # Authentication pages
│   │   └── layout.tsx           # Global layout with theme provider
│   ├── components/              # Shared UI components (XAIModal, Sidebar, etc.)
│   ├── lib/                     # API client utilities
│   ├── .env.example             # Frontend environment template
│   ├── package.json
│   └── tsconfig.json
├── dataset/                     # Seed datasets for skills, jobs, and graphs
├── .gitignore                   # Git ignore rules for clean repository
├── package.json                 # Monorepo convenience scripts
└── README.md
```

---

## Installation & Setup

### Prerequisites
- Node.js (v18 or higher recommended)
- npm (v9 or higher)

### 1. Clone the Repository
```bash
git clone https://github.com/PiyushJha21/career-ai.git
cd career-ai
```

### 2. Install Dependencies
Install dependencies for both backend and frontend:
```bash
# Install backend dependencies
cd backend
npm install

# Install frontend dependencies
cd ../frontend
npm install

# Return to root
cd ..
```

---

## Environment Setup

### Backend Configuration
Create a `.env` file inside the `backend/` directory based on `backend/.env.example`:

```bash
cp backend/.env.example backend/.env
```

Set the values:
```env
PORT=5001
NODE_ENV=development
DATABASE_URL="file:./dev.db"
JWT_SECRET="your-development-jwt-secret"
CORS_ORIGIN="http://localhost:3000"
```

### Frontend Configuration
Create a `.env.local` file inside the `frontend/` directory based on `frontend/.env.example`:

```bash
cp frontend/.env.example frontend/.env.local
```

Set the values:
```env
NEXT_PUBLIC_API_URL="http://localhost:5001/api"
```

---

## Running the Application

### Running the Backend Server
```bash
cd backend
npm run dev
```
The backend API server will start at `http://localhost:5001`.

### Running the Frontend Application
In a separate terminal:
```bash
cd frontend
npm run dev
```
The Next.js application will start at `http://localhost:3000`.

---

## Testing & Verification

The backend includes an automated test suite verifying NLP extraction, edge cases, vector math, knowledge graph topological sorting, and error handling:

```bash
cd backend
npm run test:ai
```

> **Evaluation Methodology Note**: The automated test suite evaluates the pipeline against a set of curated synthetic test cases designed to verify disambiguation logic, boundary handling, and mathematical consistency. It serves as an automated verification check rather than a large-scale real-world benchmark.

To build both services for production:

```bash
# Backend build
cd backend && npm run build

# Frontend build
cd ../frontend && npm run build
```

---

## Limitations

- **Lexical Matching**: Skill extraction relies on dictionary, n-gram, and regex heuristic rules. While fast and deterministic, it may miss highly informal phrasing not present in the alias ontology.
- **TF-IDF vs. Deep Embeddings**: Text similarity uses TF-IDF vector space with cosine distance. It measures word frequency overlap rather than deep contextual semantic similarity.
- **GitHub API Rate Limits**: Unauthenticated calls to the public GitHub API are subject to GitHub's rate limits (60 requests/hour per IP).
- **SQLite Concurrency**: SQLite is suitable for single-instance or local deployment, but not designed for high-concurrency multi-region deployments.

---

## Future Improvements

- Add support for transformer-based embedding models (e.g., Sentence-BERT) for contextual semantic matching.
- Implement OAuth-based GitHub login to enable authenticated GitHub API queries with higher rate limits and private repository analysis permissions (with user consent).
- Add support for exporting personalized PDF learning roadmaps.
- Expand the skill ontology with domain-specific subcategories (e.g., Cybersecurity, Embedded Systems).

---

## License

This project is licensed under the MIT License.
