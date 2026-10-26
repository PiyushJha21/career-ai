# Career.AI — Technical AI / NLP / ML Audit Report

**Date of Audit:** October 2026  
**Audited Repository:** [Career.AI (PiyushJha21/career-ai)](file:///Users/piyushkumarjha/Documents/AI_LAB_Project)  
**Lead Auditor / Software Architect:** Antigravity AI  
**Scope:** Full-stack inspection across [backend/](file:///Users/piyushkumarjha/Documents/AI_LAB_Project/backend), [frontend/](file:///Users/piyushkumarjha/Documents/AI_LAB_Project/frontend), [dataset/](file:///Users/piyushkumarjha/Documents/AI_LAB_Project/dataset), database schema ([schema.prisma](file:///Users/piyushkumarjha/Documents/AI_LAB_Project/backend/prisma/schema.prisma) & [database.ts](file:///Users/piyushkumarjha/Documents/AI_LAB_Project/backend/src/db/database.ts)), automated tests ([aiEvaluation.ts](file:///Users/piyushkumarjha/Documents/AI_LAB_Project/backend/src/test/aiEvaluation.ts)), dependencies, and API integrations.

---

## Executive Summary

Career.AI is a **deterministic, rule-based, statistical NLP and graph-based career intelligence platform**. It integrates document text parsing, multi-token lexical n-gram phrase matching, ontology alias mapping, context-disambiguation heuristics, Jaro-Winkler string similarity, vector-space TF-IDF term weighting with Cosine Similarity, and Directed Acyclic Graph (DAG) topological sorting.

**Conclusive Architectural Findings:**
1. **No Transformer Model:** Career.AI **does not** load, execute, or query any transformer models (e.g., BERT, RoBERTa, DistilBERT, GPT, Sentence-BERT, or Hugging Face pipelines).
2. **No Custom Trained ML Model:** Career.AI **does not** train machine learning models via gradient descent, backpropagation, PyTorch, TensorFlow, or scikit-learn. No model weights or checkpoints (`.pt`, `.bin`, `.onnx`, `.pkl`) exist in the repository.
3. **Deterministic & Explainable:** All matching, parsing, scoring, and graph traversal algorithms run locally in Node.js/TypeScript using deterministic mathematical formulas, structured JSON taxonomies, and SQLite relational queries.

---

## Part 1 & 2: Exact AI / ML / NLP Technology Inventory

| Component | Technology / Method | Actual Library / Tool | Source File | Purpose | Trained Model? |
|---|---|---|---|---|---|
| **Document Text Extraction** | Stream buffer binary parsing | `pdf-parse` (v1.1.1) | [resumeParser.ts](file:///Users/piyushkumarjha/Documents/AI_LAB_Project/backend/src/ai/resumeParser.ts#L31-L68) | Extracts text streams from uploaded PDF resumes | **No** (Format parser) |
| **DOCX Text Extraction** | XML document body parsing | `mammoth` (v1.8.0) | [resumeParser.ts](file:///Users/piyushkumarjha/Documents/AI_LAB_Project/backend/src/ai/resumeParser.ts#L52-L61) | Converts raw `.docx` Office Open XML to plain text | **No** (Format parser) |
| **Section Segmentation** | Regex boundary heuristics | Built-in JavaScript RegExp | [resumeParser.ts](file:///Users/piyushkumarjha/Documents/AI_LAB_Project/backend/src/ai/resumeParser.ts#L126-L150) | Classifies document text into Skills, Projects, Experience, and Education sections | **No** (Regex rule) |
| **Ontology Normalization** | Hash-map alias lookup | Native TypeScript `Map` + SQLite | [normalizer.ts](file:///Users/piyushkumarjha/Documents/AI_LAB_Project/backend/src/ai/normalizer.ts#L13-L58) | Maps colloquial variations (e.g., "nodejs", "node js") to canonical "Node.js" | **No** (Exact mapping) |
| **Multi-Word Skill Extraction** | Regex boundary scanning + Multi-token N-Grams (1-4) | `natural` (v8.0.1 `WordTokenizer`), RegExp | [skillExtractor.ts](file:///Users/piyushkumarjha/Documents/AI_LAB_Project/backend/src/ai/skillExtractor.ts#L132-L229) | Extracts compound technical terms (e.g., "Machine Learning", "Natural Language Processing") | **No** (Rule/N-gram) |
| **Context Disambiguation** | Rule-based lexical context checks | Built-in RegExp + `compromise` / `natural` | [skillExtractor.ts](file:///Users/piyushkumarjha/Documents/AI_LAB_Project/backend/src/ai/skillExtractor.ts#L21-L125) | Disambiguates polysemous terms ("go", "react", "git", "rest", "c", "next") from conversational verbs | **No** (Rule heuristics) |
| **Fuzzy Skill Matching** | Jaro-Winkler string similarity distance | `natural` (v8.0.1 `JaroWinklerDistance`) | [vectorMatcher.ts](file:///Users/piyushkumarjha/Documents/AI_LAB_Project/backend/src/ai/vectorMatcher.ts#L168-L188) | Identifies misspelled or near-match skills when distance > 0.82 | **No** (Statistical metric) |
| **Lexical Vector Modeling** | TF-IDF (Term Frequency-Inverse Document Frequency) | `natural` (v8.0.1 `TfIdf`, `stopwords`) | [vectorMatcher.ts](file:///Users/piyushkumarjha/Documents/AI_LAB_Project/backend/src/ai/vectorMatcher.ts#L67-L97) | Builds lexical frequency vector representations for resume and job description narratives | **No** (Statistical vectorizer) |
| **Vector Space Similarity** | Cosine Similarity metric | Native Vector Dot Product / L2 Norm | [vectorMatcher.ts](file:///Users/piyushkumarjha/Documents/AI_LAB_Project/backend/src/ai/vectorMatcher.ts#L34-L49) | Calculates angle $\cos(\theta) = \frac{\mathbf{A} \cdot \mathbf{B}}{\|\mathbf{A}\|_2 \|\mathbf{B}\|_2}$ between TF-IDF term vectors | **No** (Linear algebra) |
| **Compatibility Scoring** | Multi-factor weighted composite scoring | Deterministic formula | [vectorMatcher.ts](file:///Users/piyushkumarjha/Documents/AI_LAB_Project/backend/src/ai/vectorMatcher.ts#L132-L224) | Blends structured skill coverage (85%) with TF-IDF text similarity (15%) | **No** (Mathematical formula) |
| **Explainable AI (XAI)** | Deterministic feature attribution | Custom attribution logic | [explainableAI.ts](file:///Users/piyushkumarjha/Documents/AI_LAB_Project/backend/src/ai/explainableAI.ts#L28-L124) | Computes positive and negative percentage point contributions and prerequisite status | **No** (Attribution logic) |
| **Skill Knowledge Graph** | Directed Graph (DAG) | SQLite `skill_relationships` | [knowledgeGraph.ts](file:///Users/piyushkumarjha/Documents/AI_LAB_Project/backend/src/ai/knowledgeGraph.ts#L30-L73) | Models 43 skills and 40 directed relationships (prerequisites, frameworks, specializations) | **No** (Relational Graph) |
| **Roadmap Generation** | Topological Sorting (DFS with cycle prevention) | Custom DAG traversal algorithm | [knowledgeGraph.ts](file:///Users/piyushkumarjha/Documents/AI_LAB_Project/backend/src/ai/knowledgeGraph.ts#L93-L132) | Orders missing target skills so prerequisites precede dependent frameworks | **No** (Graph algorithm) |
| **GitHub Profile Analysis** | External REST API ingestion & heuristic language profiling | GitHub REST API v3 (`fetch`) | [githubAnalyzer.ts](file:///Users/piyushkumarjha/Documents/AI_LAB_Project/backend/src/ai/githubAnalyzer.ts#L23-L162) | Analyzes public repository language percentages and topics to generate empirical evidence | **No** (API aggregator) |
| **What-If Simulation** | Profile delta recalculation | Vector Matcher + Career Engine | [whatIfSimulator.ts](file:///Users/piyushkumarjha/Documents/AI_LAB_Project/backend/src/ai/whatIfSimulator.ts#L49-L257) | Simulates hypothetical skill acquisitions and measures ROI across careers and jobs | **No** (Deterministic engine) |

---

## Part 3: Conclusive Transformer Audit

**Conclusive Determination: B. NO**

> **Official Audit Statement:**  
> "Career.AI does not currently use a transformer-based model. Its NLP pipeline is based on rule-based/statistical techniques such as skill taxonomy/phrase matching, fuzzy matching, TF-IDF, and cosine similarity."

### Evidence from Codebase:
1. **No Transformer Packages:** Grep inspection of [package.json](file:///Users/piyushkumarjha/Documents/AI_LAB_Project/backend/package.json) confirms 0 transformer dependencies (no `@huggingface/inference`, `@xenova/transformers`, `transformers`, `torch`, `@tensorflow/tfjs`, or `onnxruntime-node`).
2. **No LLM API SDKs:** No OpenAI, Google Gemini, Anthropic Claude, LangChain, or LlamaIndex clients exist in the backend.
3. **Keyword Search Analysis:** Occurrences of the word "transformer" in the repository appear strictly as:
   - Descriptive text in the [README.md](file:///Users/piyushkumarjha/Documents/AI_LAB_Project/README.md#L380) under future roadmap ideas.
   - Skill aliases or job descriptions in static JSON seed data (e.g. `aliases: ["nlp", "transformers"]`).
   - Synthetic text in test cases (`"Neural Language Modeling with PyTorch and Transformers"`).

---

## Part 4: Model Training Audit

**Does Career.AI train its own ML model?**  
**Answer: NO**

> **Official Statement:**  
> "No custom ML model is trained by Career.AI."

### Detailed Technical Verification:
- **No Training Loops:** Codebase contains zero training loops, epochs, batching, loss functions (MSE, Cross-Entropy), optimizers (Adam, SGD), gradient descent calculations, or backpropagation steps.
- **No Model Fitting:** No calls to `model.fit()`, `model.train()`, `sklearn.fit()`, or `torch.optim`.
- **No Stored Weights:** There are no binary checkpoint files (`.weights`, `.bin`, `.pt`, `.onnx`, `.safetensors`, `.joblib`).
- **Inference Mode:** All matching and extraction algorithms are deterministic functions executing directly on the CPU via standard algorithmic operations.

---

## Part 5: Dataset & Data Source Audit

| Data Source | File / Endpoint | Purpose | Number of Records | Manually Created / External | Used for Training? |
|---|---|---|---|---|---|
| **Skill Taxonomy** | [skills.json](file:///Users/piyushkumarjha/Documents/AI_LAB_Project/dataset/skills.json) | Canonical skills, alias definitions, categories, and difficulty ratings | **43 skills** (130+ aliases across 7 categories) | Manually curated structured taxonomy | **No** |
| **Skill Relationships** | [skill_relationships.json](file:///Users/piyushkumarjha/Documents/AI_LAB_Project/dataset/skill_relationships.json) | Graph edge connections (prerequisites, frameworks, specializations) | **40 relationship edges** (14 prerequisites, 7 framework_of, 14 commonly_used_with, 3 specialization, 2 related) | Manually curated graph structure | **No** |
| **Career Tracks** | [careers.json](file:///Users/piyushkumarjha/Documents/AI_LAB_Project/dataset/careers.json) | Career definitions, salary benchmarks, and weighted skill requirements | **10 career paths** (e.g., Full Stack, Backend, Frontend, DevOps, AI/ML, Data Engineer) | Manually curated industry profiles | **No** |
| **Job Postings** | [jobs.json](file:///Users/piyushkumarjha/Documents/AI_LAB_Project/dataset/jobs.json) | Real-world style job descriptions with required/preferred skills | **30 job listings** | Curated real-world industry benchmarks | **No** |
| **Learning Resources** | [learning_resources.json](file:///Users/piyushkumarjha/Documents/AI_LAB_Project/dataset/learning_resources.json) | Curated links, courses, and estimated study hours per skill | **20 learning resources** | Curated educational resources | **No** |
| **Sanity / QA Test Dataset** | [aiEvaluation.ts](file:///Users/piyushkumarjha/Documents/AI_LAB_Project/backend/src/test/aiEvaluation.ts#L20-L91) | 4 curated test profiles (Backend, Frontend, AI/ML, Adversarial) with ground truth | **4 test cases** (25 ground-truth skill annotations) | Synthetic test dataset for unit & metric QA | **No** (Test only) |
| **GitHub REST API** | `api.github.com/users/{u}` & `/users/{u}/repos` | Live user repository language breakdown and topics | Dynamic (up to 30 public repos per query) | External GitHub REST API v3 | **No** |
| **User Resume / Text** | Uploaded via `/api/resumes/upload` | Raw resume buffer supplied by user | Dynamic per user session | User-provided input | **No** |
| **Database Seed** | [seed.ts](file:///Users/piyushkumarjha/Documents/AI_LAB_Project/backend/prisma/seed.ts) | Seeds demo user (Piyush Kumar Jha) with sample education, projects, skills, and resume | 1 demo user, 1 education, 1 experience, 3 projects, 12 user skills, 1 GitHub profile | Developer seed dataset | **No** |

---

## Part 6: Training Data vs Application Data Taxonomy

```
┌────────────────────────────────────────────────────────────────────────┐
│                        CAREER.AI DATA TAXONOMY                         │
├────────────────────────────────────────────────────────────────────────┤
│  1. TRAINING DATASET:       None (0 records) — No ML model trained     │
│  2. VALIDATION DATASET:     None (0 records) — No hyperparameter tuning│
│  3. TEST / QA DATASET:      4 synthetic test cases (aiEvaluation.ts)   │
│  4. DOMAIN ONTOLOGY:        43 Canonical Skills + 40 Graph Edges       │
│  5. APPLICATION DATA:       10 Career Tracks + 30 Job Postings         │
│  6. RUNTIME USER INPUT:     Uploaded PDFs / DOCXs / Plaintext resumes  │
│  7. EXTERNAL API DATA:      GitHub REST API v3 public repository JSON  │
│  8. DATABASE SEED DATA:     1 Demo user, 12 skills, 3 projects         │
└────────────────────────────────────────────────────────────────────────┘
```

> **Crucial Interview Distinction:**  
> "No training dataset is used because the current system does not train a machine learning model. The JSON files constitute a domain knowledge ontology and application catalog, not ML training corpora."

---

## Part 7: Resume Processing Pipeline

```
User Uploads File (.pdf, .docx, .txt, or raw text)
                 │
                 ▼
  [Multer MemoryStorage Buffer]
                 │
                 ▼
   Format-Specific Raw Text Extraction
   ├── PDF:   pdf-parse (Extracts text stream)
   ├── DOCX:  mammoth (Extracts raw XML document text)
   └── TXT:   buffer.toString('utf-8')
                 │
                 ▼
     Text Segmentation & Contact Parsing
     ├── Regex extraction for Email, Phone, GitHub, LinkedIn URLs
     └── Section segmentation (Skills, Education, Experience, Projects)
                 │
                 ▼
      Two-Tier Skill Extraction Engine
     ├── 1. Regex Exact & Boundary Match on Ontology Alias Map
     ├── 2. Multi-Token Sliding N-Grams (1 to 4 tokens)
     └── 3. Contextual Disambiguation Heuristics (e.g., "react", "go")
                 │
                 ▼
      Confidence Calibration & Merging
     ├── Skills Section: Base 0.95 confidence
     ├── Projects Section: Base 0.90 confidence
     ├── Experience Section: Base 0.88 confidence
     └── General Text: Base 0.82 confidence
                 │
                 ▼
      Persistence & Downstream Matching
     ├── Save structured JSON to SQLite `resumes` table
     ├── Upsert extracted skills into `user_skills` (proficiency 4, evidence 'resume')
     └── Feed into Vector Matcher & Knowledge Graph Engines
```

---

## Part 8: Multi-Word Skill Extraction Mechanics

Multi-word skills such as **"Machine Learning"**, **"Natural Language Processing"**, **"React Native"**, and **"Spring Boot"** are extracted through a two-phase strategy in [skillExtractor.ts](file:///Users/piyushkumarjha/Documents/AI_LAB_Project/backend/src/ai/skillExtractor.ts#L150-L227):

1. **Ontology Phrase Regex Boundary Scanning:**
   Every canonical skill and alias in `skills.json` is registered in an in-memory `aliasMap`. The extractor constructs a boundary-aware regex:
   ```typescript
   const escaped = alias.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
   const regex = new RegExp(`(^|[^a-zA-Z0-9_#+])${escaped}(?=[^a-zA-Z0-9_#+]|$)`, 'gi');
   ```
   This prevents substring collisions (e.g., matching "Java" inside "JavaScript" or "C" inside "CSS").

2. **Multi-Token Sliding N-Gram Scanning ($N \in [1, 4]$):**
   Text is tokenized using `natural.WordTokenizer`. A sliding window of lengths 1, 2, 3, and 4 scans sequential tokens:
   ```typescript
   const tokens = tokenizer.tokenize(lowerText) || [];
   for (let n = 1; n <= 4; n++) {
     for (let i = 0; i <= tokens.length - n; i++) {
       const phrase = tokens.slice(i, i + n).join(' ');
       const matched = aliasMap.get(phrase);
       if (matched && !extractedMap.has(matched.name)) {
         extractedMap.set(matched.name, { skill: matched, confidence: 0.87, occurrences: 1 });
       }
     }
   }
   ```

---

## Part 9: Fuzzy Matching Architecture

Fuzzy matching is implemented in [vectorMatcher.ts](file:///Users/piyushkumarjha/Documents/AI_LAB_Project/backend/src/ai/vectorMatcher.ts#L166-L188) using the **Jaro-Winkler string distance metric** from the `natural` library (`natural.JaroWinklerDistance(targetKey, userSkillKey)`).

### Parameters & Thresholds:
- **Algorithm:** Jaro-Winkler Distance (boosts score for matching prefixes).
- **Threshold:** `sim > 0.82` (82% similarity).
- **Partial Credit:** Target skill earns `weight * 0.5 * sim` points.
- **Example Verified in Code:**
  - Target requirement: `"Node.js"`
  - User profile candidate: `"NodeJS"` or `"Node-JS"`
  - Distance: $\approx 0.96 > 0.82 \implies$ **Partial/Fuzzy Match Accepted**.

---

## Part 10: TF-IDF & Vector Space Cosine Similarity

Located in [vectorMatcher.ts](file:///Users/piyushkumarjha/Documents/AI_LAB_Project/backend/src/ai/vectorMatcher.ts#L34-L97):

1. **Document Inputs:** Candidate resume narrative text ($D_1$) and Target Job description ($D_2$).
2. **Preprocessing:** Lowercasing, tokenization via `natural.WordTokenizer`, stopword removal via `natural.stopwords`, and single-character token pruning.
3. **TF-IDF Matrix:** Instantiates `natural.TfIdf()`, adds $D_1$ and $D_2$, and extracts the combined term vocabulary $V = \text{Terms}(D_1) \cup \text{Terms}(D_2)$.
4. **Vector Construction:** Generates two dense vector representations $\mathbf{v}_1, \mathbf{v}_2 \in \mathbb{R}^{|V|}$ where $v_{d, t} = \text{TF-IDF}(t, D_d)$.
5. **Cosine Similarity Formula:**
   $$\text{Cosine Similarity}(\mathbf{v}_1, \mathbf{v}_2) = \frac{\mathbf{v}_1 \cdot \mathbf{v}_2}{\|\mathbf{v}_1\|_2 \|\mathbf{v}_2\|_2} = \frac{\sum_{i=1}^{|V|} v_{1,i} v_{2,i}}{\sqrt{\sum_{i=1}^{|V|} v_{1,i}^2} \sqrt{\sum_{i=1}^{|V|} v_{2,i}^2}}$$

> **Important Technical Distinction:**  
> TF-IDF is a **lexical bag-of-words vector space model** measuring term frequency distributions. It is **not** a dense semantic neural embedding (such as BERT or Ada-002).

---

## Part 11: Final Job Compatibility Score Formula

Verified in [vectorMatcher.ts](file:///Users/piyushkumarjha/Documents/AI_LAB_Project/backend/src/ai/vectorMatcher.ts#L132-L224):

$$\text{Skill Score} = \frac{\sum_{s \in \text{Matched}} W_s \cdot \left(0.50 + 0.30 \cdot \frac{\text{Proficiency}_s}{5} + 0.20 \cdot \text{Confidence}_s\right) + \sum_{p \in \text{Partial}} W_p \cdot 0.50 \cdot \text{Sim}_p}{\sum_{t \in \text{All Target}} W_t} \times 100$$

Where:
- **Required Skill Multiplier:** $W_{\text{required}} = \text{ImportanceWeight} \times 1.25$ (25% penalty/boost for required skills).
- **Preferred Skill Multiplier:** $W_{\text{preferred}} = \text{ImportanceWeight} \times 1.00$.

### Composite Overall Score:
When narrative text is available:
$$\text{Overall Score} = \text{round}\Big(0.85 \times \text{Skill Score} + 0.15 \times (\text{TF-IDF Cosine Similarity} \times 100)\Big)$$
When narrative text is absent: $\text{Overall Score} = \text{Skill Score}$.

---

## Part 12: Knowledge Graph Architecture & Graph Traversal

Implemented in [knowledgeGraph.ts](file:///Users/piyushkumarjha/Documents/AI_LAB_Project/backend/src/ai/knowledgeGraph.ts) and [roadmapGenerator.ts](file:///Users/piyushkumarjha/Documents/AI_LAB_Project/backend/src/ai/roadmapGenerator.ts):

- **Graph Structure:** Directed Graph (DAG) persisted in SQLite tables `skills` (Nodes) and `skill_relationships` (Edges).
- **Relationship Types:** `prerequisite`, `framework_of`, `commonly_used_with`, `specialization`, `related`.
- **Topological Sorting Algorithm:** Depth-First Search (DFS) with two tracking sets (`visited` and `visiting`) to provide cycle protection:
  ```typescript
  function visit(node: string) {
    if (visited.has(node)) return;
    if (visiting.has(node)) return; // Cycle protection
    visiting.add(node);
    for (const p of prereqMap.get(node) || []) {
      visit(p);
    }
    visiting.delete(node);
    visited.add(node);
    sorted.push(node);
  }
  ```
- **Real Example in System:**
  - Target Missing Skills: `["Next.js", "React", "TypeScript", "JavaScript"]`
  - Knowledge Graph Relationships: `JavaScript → React`, `React → Next.js`, `JavaScript → TypeScript`
  - Output Ordered Roadmap: `["JavaScript", "TypeScript", "React", "Next.js"]` (Prerequisites strictly precede dependent technologies).

---

## Part 13: GitHub Analysis Engine

Implemented in [githubAnalyzer.ts](file:///Users/piyushkumarjha/Documents/AI_LAB_Project/backend/src/ai/githubAnalyzer.ts):

1. **Endpoints Invoked:**
   - User Profile: `GET https://api.github.com/users/{username}`
   - User Repositories: `GET https://api.github.com/users/{username}/repos?per_page=30&sort=updated`
2. **Headers:** `User-Agent: AICareerIntelligence/1.0`
3. **Data Parsed:**
   - `repo.language` $\implies$ aggregated into percentage distribution map.
   - `repo.topics` and `repo.description` $\implies$ scanned for framework mentions.
4. **Evidence Confidence Scoring:**
   $$\text{Confidence} = \min(0.98, 0.75 + \text{RepoCount} \times 0.03)$$
5. **No-Fabrication Policy:** If GitHub returns HTTP 404, 403, or 429, the system throws an explicit descriptive error and does **not** persist fake or simulated data to SQLite.

---

## Part 14: SQLite Database Schema Audit

Database: SQLite 3 via `better-sqlite3` and `Prisma 5.19.0` ([schema.prisma](file:///Users/piyushkumarjha/Documents/AI_LAB_Project/backend/prisma/schema.prisma) & [database.ts](file:///Users/piyushkumarjha/Documents/AI_LAB_Project/backend/src/db/database.ts)):

1. `users` — Primary user accounts and authentication credentials.
2. `resumes` — Raw text, metadata, and extracted structured JSON per uploaded resume.
3. `educations` — Academic qualifications (degree, institution, CGPA).
4. `experiences` — Work experience records and roles.
5. `projects` — Portfolio projects, technologies, and GitHub URLs.
6. `skills` — Canonical ontology of 43 skills, categories, difficulty, and aliases.
7. `user_skills` — User-acquired skills with proficiency (1–5), confidence (0–1), and evidence source (`resume`, `github`, `manual`).
8. `jobs` — 30 industry job postings with domain, salary, and experience levels.
9. `job_skills` — Required and preferred skills per job with importance weights.
10. `careers` — 10 high-level career tracks (Full Stack, Backend, AI/ML, etc.).
11. `career_skills` — Required and preferred skill mappings per career track.
12. `skill_relationships` — 40 directed edges connecting skills in the Knowledge Graph.
13. `recommendations` — Persisted compatibility scores and XAI explanations.
14. `roadmaps` — Active career learning roadmaps.
15. `roadmap_items` — Sequenced, topologically sorted learning steps with resources.
16. `learning_resources` — 20 curated courses, docs, and estimated study hours.
17. `what_if_simulations` — Historical What-If simulation runs and score deltas.
18. `what_if_skills` — Hypothetical skills evaluated in simulations.
19. `github_profiles` — Connected GitHub accounts, repo counts, and top languages.
20. `github_evidences` — Empirical evidence records linking GitHub repos to skills.

---

## Part 15: Dependency & Library Audit

| Package | Version | Layer | Verified Purpose in Code |
|---|---|---|---|
| `natural` | `^8.0.1` | Backend AI | WordTokenizer, JaroWinklerDistance, TfIdf, stopwords |
| `compromise` | `^14.14.0` | Backend AI | NLP text utility library |
| `pdf-parse` | `^1.1.1` | Backend AI | PDF stream text extraction |
| `mammoth` | `^1.8.0` | Backend AI | `.docx` XML document text extraction |
| `better-sqlite3`| `^13.0.3` | Backend DB | High-performance synchronous SQLite driver with WAL mode |
| `@prisma/client`| `^5.19.0` | Backend DB | ORM client and database migration management |
| `express` | `^4.19.2` | Backend API | REST API routing and middleware pipeline |
| `multer` | `^1.4.5-lts.1`| Backend API | Multipart form-data / resume file upload handling |
| `jsonwebtoken` | `^9.0.2` | Backend Auth | JWT authentication token creation and verification |
| `bcryptjs` | `^2.4.3` | Backend Auth | Password hashing (salt rounds: 10) |
| `zod` | `^3.23.8` | Backend Data | Input validation and type schemas |
| `next` | `16.3.5` | Frontend UI | React full-stack application framework (App Router) |
| `react` | `19.2.8` | Frontend UI | Component architecture |
| `recharts` | `^3.10.1` | Frontend UI | Interactive radar, bar, and progress analytics charts |
| `lucide-react` | `^1.46.0` | Frontend UI | SVG iconography |
| `tailwindcss` | `^4.0.0` | Frontend UI | CSS utility framework |

---

## Part 16: Verification & QA Suite Audit

Results from executing `npm run test:ai` ([aiEvaluation.ts](file:///Users/piyushkumarjha/Documents/AI_LAB_Project/backend/src/test/aiEvaluation.ts)):

- **Test Samples:** 4 curated synthetic samples (Backend, Frontend, AI/ML Research, Adversarial Conversational).
- **Total Assertions Executed:** 20 test assertions across 5 verification categories.
- **Pass Rate:** **100% (20 / 20 passed, 0 failed)**.
- **Micro Metrics:**
  - Micro Precision: **92.59%**
  - Micro Recall: **100.00%**
  - Micro F1-Score: **96.15%**
- **Macro Metrics:**
  - Macro Precision: **95.83%**
  - Macro Recall: **100.00%**
  - Macro F1-Score: **97.73%**
- **Adversarial Precision:** **100%** (Zero false-positive skills extracted from conversational verbs like "react", "go", "git", "rest", "next").

> **Evaluation Scope Notice:**  
> These metrics represent unit testing and sanity verification across a curated test suite. They are not benchmarked across a massive public dataset (like Resume-Entities or CoNLL-2003).

---

## Part 17: Resume-Safe Technical Claims

When writing your resume or preparing for SDE interviews, use these **100% verified claims**:

1. **NLP Resume Parsing Pipeline:** "Engineered a multi-format (PDF/DOCX/TXT) resume parser and information extraction pipeline using `pdf-parse`, `mammoth`, and rule-based token segmenters in TypeScript."
2. **Multi-Token Phrase & N-Gram Extraction:** "Developed a multi-token sliding n-gram ($N \in [1, 4]$) and regex boundary extraction engine that maps technical skills to a canonical 43-skill ontology with 130+ aliases."
3. **Fuzzy String Matching & Disambiguation:** "Implemented Jaro-Winkler string similarity distance ($\text{threshold} = 0.82$) to catch spelling variations, alongside lexical context disambiguation to filter non-technical conversational verbs."
4. **Lexical Vector Matching & Cosine Similarity:** "Built a job compatibility engine utilizing TF-IDF term weighting and Cosine Similarity to compute vector-space similarity between candidate profiles and job descriptions."
5. **Skill Knowledge Graph & DAG Roadmaps:** "Designed a directed Skill Knowledge Graph in SQLite (43 nodes, 40 edges) and implemented DFS topological sorting with cycle detection to generate prerequisite-aware adaptive learning roadmaps."
6. **Explainable AI (XAI) Scoring:** "Implemented transparent feature attribution scoring that provides mathematical breakdowns of positive skill contributions, missing prerequisite penalties, and roadmap time estimates."
7. **Empirical GitHub Codebase Analysis:** "Integrated GitHub REST API v3 to inspect public repository language distributions and topics, dynamically computing empirical evidence confidence scores without third-party fabrication."
8. **Full-Stack Architecture:** "Developed a modern, responsive web application using Next.js 16, React 19, Recharts, Express.js, Prisma ORM, and SQLite with WAL mode."

---

## Part 18: Claims to Strictly Avoid

Do **NOT** make the following claims, as they are not supported by the codebase:

- ❌ *"Trained a custom BERT/transformer model on thousands of resumes."*
- ❌ *"Uses OpenAI GPT-4 / LLMs for resume summarization and scoring."*
- ❌ *"Fine-tuned a PyTorch deep neural network with backpropagation."*
- ❌ *"Utilizes vector database embeddings (Pinecone, Milvus, ChromaDB)."*
- ❌ *"Achieved 99% accuracy on a multi-thousand resume benchmark dataset."*

---

## Final Technical Audit Verdict

```
PROJECT NAME:           Career.AI
AI / NLP APPROACH:      Deterministic Rule-Based NLP, Ontology Matching,
                        Jaro-Winkler Fuzzy Distance, Lexical TF-IDF,
                        Cosine Similarity, DAG Topological Sorting
CUSTOM TRAINED MODEL:   NO (0 trained models)
TRANSFORMER MODEL:      NO (0 transformer models)
PRETRAINED ML WEIGHTS:  NO (0 neural weights)
TRAINING DATASET:       None (No model training performed)
ONTOLOGY TAXONOMY:      43 Skills, 130+ Aliases, 40 Graph Edges
DATABASE:               SQLite (WAL mode) with Prisma ORM
TEST SUITE:             20 Automated Unit/QA Assertions (100% Pass)
BACKEND ENGINE:         Node.js + Express.js + TypeScript
FRONTEND APPLICATION:   Next.js 16 + React 19 + TypeScript + Tailwind CSS
```
