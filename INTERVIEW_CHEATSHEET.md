# Career.AI — Interview & Viva Master Cheatsheet

This cheatsheet provides exact, interview-ready answers and technical explanations for your SDE interviews and college viva. All answers are 100% faithful to the actual source code.

---

## 1. Quick Project Summary (Elevator Pitch)

> "Career.AI is a full-stack career intelligence and simulation platform built with Next.js, Express, TypeScript, and SQLite. It parses unstructured resumes across PDF/DOCX/TXT formats using a rule-based NLP extraction pipeline, matches candidate profiles to job and career requirements using a hybrid scoring model (weighted ontology coverage + lexical TF-IDF with Cosine Similarity), visualizes prerequisite skill dependencies via a Directed Acyclic Knowledge Graph with DFS topological sorting, and validates empirical coding competency by analyzing public repositories through the GitHub REST API."

---

## 2. High-Level System Architecture

```
┌────────────────────────────────────────────────────────────────────────┐
│                        FRONTEND (Next.js 16 App Router)                │
│  - React 19 + TypeScript + Tailwind CSS                                │
│  - Recharts for Radar Charts, Match Analytics & Roadmaps               │
│  - Dynamic What-If Interactive Career Simulator                        │
└───────────────────────────────────┬────────────────────────────────────┘
                                    │ HTTP REST API (JWT Auth)
                                    ▼
┌────────────────────────────────────────────────────────────────────────┐
│                        BACKEND (Express.js + TypeScript)               │
├────────────────────────────────────────────────────────────────────────┤
│  AI / NLP PIPELINE:                                                    │
│  ├── Document Parsers: pdf-parse & mammoth                             │
│  ├── Skill Extractor: Regex Boundary + Multi-Token N-Grams (1-4)       │
│  ├── Context Disambiguator: Heuristic conversational filtering         │
│  ├── Fuzzy Matcher: Jaro-Winkler distance (> 0.82 threshold)           │
│  ├── Vector Matcher: TF-IDF term matrix + Cosine Similarity            │
│  ├── Knowledge Graph: 43 Nodes, 40 Edges, DFS Topological Sort         │
│  ├── Explainable AI: Positive/negative feature attribution math        │
│  └── GitHub Analyzer: Live REST API ingestion & language distribution  │
└───────────────────────────────────┬────────────────────────────────────┘
                                    │ SQLite Driver (WAL Mode)
                                    ▼
┌────────────────────────────────────────────────────────────────────────┐
│                        DATABASE (SQLite + Prisma ORM)                  │
│  - 20 Relational tables (users, skills, user_skills, careers, jobs,   │
│    skill_relationships, roadmaps, what_if_simulations, etc.)           │
└────────────────────────────────────────────────────────────────────────┘
```

---

## 3. Resume-Safe Technical Bullets for Your Resume

- **NLP Resume Parser:** Built a multi-format (PDF/DOCX/TXT) resume parsing engine in Node.js/TypeScript using `pdf-parse`, `mammoth`, and regex section segmentation.
- **Skill Extraction Pipeline:** Designed a multi-token sliding n-gram ($N \in [1, 4]$) and regex boundary extraction engine mapping terms to a 43-skill canonical ontology with 130+ aliases.
- **Context Disambiguation:** Implemented lexical boundary heuristics to eliminate false positives for polysemous technical keywords (e.g., distinguishing "react" the verb from React.js, and "go" from Golang).
- **Fuzzy String Similarity:** Integrated Jaro-Winkler string similarity distance ($\text{threshold} > 0.82$) to handle typos and spelling variations.
- **Vector Space Matching:** Developed a dual-vector compatibility scoring algorithm combining weighted domain coverage with TF-IDF and Cosine Similarity.
- **DAG Knowledge Graph & Roadmaps:** Modeled a directed skill dependency graph in SQLite and implemented DFS topological sorting with cycle protection to generate sequential learning roadmaps.
- **Explainable AI (XAI):** Engineered a transparent feature attribution engine breaking down candidate compatibility scores into positive skill contributions and missing prerequisite penalties.
- **GitHub REST Integration:** Integrated GitHub REST API v3 to dynamically extract language distributions and repository metadata, establishing empirical coding evidence.

---

## 4. 20+ Viva / Interview Questions & Direct Answers

### Q1: What AI / NLP model did you use in Career.AI?
**Answer:** Career.AI uses a **deterministic, rule-based and statistical NLP pipeline**. It combines an ontology dictionary with alias mappings, multi-token sliding n-grams (1–4 tokens), regex boundary extraction, Jaro-Winkler fuzzy string distance, and TF-IDF term weighting with Cosine Similarity. It does not use a black-box deep learning model.

---

### Q2: Did you train your own Machine Learning model?
**Answer:** No. We do not train a custom ML model with backpropagation or gradient descent. The system operates on structured domain taxonomies, graph algorithms, and statistical vector space formulas, ensuring 100% deterministic, predictable, and explainable results with zero inference latency or GPU costs.

---

### Q3: Does Career.AI use a Transformer model (like BERT or GPT)?
**Answer:** No. Career.AI does not currently use a transformer-based model. Its NLP pipeline is based on rule-based/statistical techniques such as skill taxonomy/phrase matching, fuzzy matching, TF-IDF, and cosine similarity.

---

### Q4: What dataset did you use to build and test the system?
**Answer:** The system uses a curated **domain ontology dataset** containing:
- 43 canonical skills with 130+ aliases across 7 technical categories.
- 40 directed skill relationships (prerequisites, frameworks, specializations).
- 10 career tracks and 30 industry job descriptions.
- A 4-sample synthetic test suite with 25 ground-truth annotations used in automated QA testing.

---

### Q5: How do you extract skills from unstructured resume text?
**Answer:**
1. Text is extracted from uploaded PDF (via `pdf-parse`), DOCX (via `mammoth`), or TXT buffers.
2. The text is segmented into sections (Skills, Projects, Experience, Education) using regex heuristics.
3. A two-phase extraction runs: first, regex boundary matching against canonical aliases; second, a sliding multi-token n-gram scanner ($N=1\text{ to }4$).
4. Context disambiguation rules check ambiguous words.
5. Scores are assigned section-aware confidence ratings (Skills section: 0.95, Projects: 0.90, Experience: 0.88, General: 0.82) and persisted.

---

### Q6: How does the system handle multi-word skills (e.g., "Machine Learning", "React Native")?
**Answer:** Multi-word skills are captured via two complementary mechanisms:
1. Exact phrase regex with word boundaries: `\bMachine Learning\b` matches regardless of case.
2. Token n-gram scanning: The text is tokenized into word sequences, and sequential tuples of length 2, 3, and 4 are looked up in the in-memory ontology alias hash map.

---

### Q7: What is fuzzy matching and why did you choose Jaro-Winkler?
**Answer:** Fuzzy matching identifies strings that are approximate rather than exact matches. We use the **Jaro-Winkler metric** because it assigns higher similarity scores to strings that share common prefixes (e.g., "NodeJS" vs "Node.js" or "Postgres" vs "PostgreSQL"), which is typical for technical term abbreviations. We enforce a threshold of `0.82`.

---

### Q8: How does the TF-IDF calculation work in your project?
**Answer:** TF-IDF (Term Frequency-Inverse Document Frequency) measures term importance across documents:
- **TF (Term Frequency):** Frequency of a token within a resume or job description.
- **IDF (Inverse Document Frequency):** Logarithmically scaled inverse fraction of documents containing the term.
- Documents are tokenized, stripped of English stopwords via `natural.stopwords`, and converted into numerical vectors $\mathbf{v}_1, \mathbf{v}_2 \in \mathbb{R}^{|V|}$ where each element is the term's TF-IDF weight.

---

### Q9: How is Cosine Similarity computed between vectors?
**Answer:** Cosine similarity computes the cosine of the angle between two multi-dimensional TF-IDF vectors:
$$\text{Cosine Similarity}(\mathbf{A}, \mathbf{B}) = \frac{\mathbf{A} \cdot \mathbf{B}}{\|\mathbf{A}\|_2 \|\mathbf{B}\|_2} = \frac{\sum A_i B_i}{\sqrt{\sum A_i^2} \sqrt{\sum B_i^2}}$$
It returns a normalized score between `0.0` (completely orthogonal/disjoint) and `1.0` (identical term distribution), independent of document length.

---

### Q10: How is the final Job Compatibility Score calculated?
**Answer:** It uses a multi-factor formula:
1. **Skill Coverage (85%):** Required skills receive a $1.25\times$ weight multiplier. Each matched skill earns points based on:
   $$\text{Earned} = \text{Weight} \times \left(0.50 + 0.30 \times \frac{\text{Proficiency}}{5} + 0.20 \times \text{Confidence}\right)$$
   Fuzzy matches earn $\text{Weight} \times 0.50 \times \text{Similarity}$.
2. **Narrative Text Overlap (15%):** TF-IDF cosine similarity between resume text and job description text.
3. The composite score is normalized on a 0–100 scale:
   $$\text{Overall Score} = \text{round}(0.85 \times \text{Skill Score} + 0.15 \times \text{TF-IDF Similarity} \times 100)$$

---

### Q11: How does the Skill Knowledge Graph work?
**Answer:** It is a **Directed Graph (DAG)** stored in SQLite across `skills` (Nodes) and `skill_relationships` (Edges with types like `prerequisite`, `framework_of`, `specialization`). It allows the engine to query prerequisite chains (e.g., discovering that mastering React requires JavaScript first).

---

### Q12: How does the system generate adaptive learning roadmaps?
**Answer:** When a user targets a career, the engine identifies all missing required and preferred skills. It performs a **Depth-First Search (DFS) Topological Sort** on the prerequisite graph with cycle prevention. This guarantees that foundational prerequisite skills appear in Level 1 before dependent frameworks appear in Level 2 or 3.

---

### Q13: What happens during a What-If Career Simulation?
**Answer:** The user selects hypothetical skills to add. The system clones the user's skill profile, injects the new skills with a baseline proficiency (4/5) and confidence (0.9), recalculates compatibility vectors across all 10 career paths and 30 jobs in parallel, and computes the exact score delta ($\Delta$) and unlocked roles.

---

### Q14: How does the GitHub Analysis integration work?
**Answer:** The backend queries the public GitHub REST API v3 (`/users/{u}` and `/users/{u}/repos`). It aggregates byte counts and primary languages across up to 30 repositories, calculates percentage distributions, scans descriptions/topics for framework mentions, and saves empirical evidence to the database.

---

### Q15: What happens if GitHub API rate limits or invalid usernames occur?
**Answer:** The system catches the HTTP 403, 404, or 429 status code and throws an explicit error message to the user. Crucially, **it never fabricates fake fallback repositories or simulated evidence**.

---

### Q16: Why did you choose SQLite with `better-sqlite3` instead of MongoDB or PostgreSQL?
**Answer:** SQLite is serverless, zero-configuration, and has negligible memory overhead. Using `better-sqlite3` with Write-Ahead Logging (`WAL`) mode allows synchronous, high-throughput in-process queries with sub-millisecond execution times, which is ideal for graph traversals and relational skill lookups.

---

### Q17: How did you evaluate the NLP pipeline?
**Answer:** We built an automated test harness ([aiEvaluation.ts](file:///Users/piyushkumarjha/Documents/AI_LAB_Project/backend/src/test/aiEvaluation.ts)) executing 20 verification assertions across curated synthetic profiles. It measures Micro Precision (92.59%), Micro Recall (100%), Micro F1 (96.15%), and tests adversarial text containing non-technical verbs ("react", "go", "git", "rest", "next") to ensure 0 false positives.

---

### Q18: What are the primary limitations of the current implementation?
**Answer:**
1. **Lexical vs Deep Semantic Understanding:** TF-IDF and n-grams match term distributions but do not capture complex semantic paraphrasing (e.g., understanding that "wrangled tabular data" means "Pandas").
2. **Ontology Scale:** The skill ontology currently has 43 curated skills; emerging niche technologies outside the taxonomy require manual addition.
3. **Document Layout Sensitivity:** Complex multi-column graphic resumes without standard section headers can challenge text order reconstruction.

---

### Q19: What would you improve in a future production version?
**Answer:**
1. Integrate local Sentence-BERT (`sentence-transformers`) or ONNX embeddings to add dense semantic vector similarity alongside TF-IDF.
2. Expand the ontology to 5,000+ skills using O*NET or ESCO occupational taxonomies.
3. Implement an OCR fallback for scanned image resumes.

---

### Q20: What makes Career.AI an AI / NLP project if it doesn't use deep neural networks?
**Answer:** Artificial Intelligence and NLP encompass both **statistical/symbolic systems** and **neural systems**. Career.AI implements core NLP paradigms: document text tokenization, stopword filtering, n-gram lexical analysis, polysemy disambiguation, Jaro-Winkler string distance metrics, TF-IDF vector space modeling, Cosine Similarity linear algebra, and Graph Theory (DAG topological sorting).

---

### Q21: What is Explainable AI (XAI) in Career.AI?
**Answer:** Rather than returning an opaque match score, the XAI engine provides mathematical feature attribution: it itemizes positive match contributions (e.g., "+18% from Node.js"), flags prerequisite blockers (e.g., "-15% missing React, requires JavaScript first"), and outputs the exact mathematical formula used to produce the score.

---

### Q22: How are passwords and authentication secured?
**Answer:** User passwords are encrypted using `bcryptjs` with 10 salt rounds. Sessions are authenticated using signed JSON Web Tokens (`jsonwebtoken`) passed in HTTP Authorization headers, with type-safe route protection middleware.
