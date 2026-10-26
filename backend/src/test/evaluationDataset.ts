/**
 * Reproducible Evaluation Benchmark Dataset for Resume-to-Job Matching
 *
 * PROVENANCE & TRANSPARENCY NOTICE:
 * This benchmark dataset contains 20 curated synthetic and semi-synthetic pairs
 * representing 4 distinct candidate personas evaluated against 5 job categories each.
 *
 * GROUND TRUTH METHODOLOGY:
 * Ground truth relevance labels (Binary: 0/1, Graded: 0-3) were established independently
 * by human domain specifications BEFORE running any algorithmic or neural evaluation:
 * - Graded 3 (Highly Relevant / Strong Match): Core competency match or exact conceptual equivalent.
 * - Graded 2 (Partially Relevant / Adjacent): Overlapping technical foundations, but different scope/seniority.
 * - Graded 1 (Marginally Relevant): Peripheral commonalities, but major missing competencies.
 * - Graded 0 (Irrelevant / Hard Negative): Different domains, conflicting specializations, or deceptive lexical overlap.
 *
 * Binary Threshold: Binary 1 corresponds to Interview-Worthy / Qualified (Graded >= 2 with core requirements satisfied).
 */

export interface EvaluationPair {
  id: string;
  queryId: string;
  candidateName: string;
  candidateProfileDomain: string;
  category: 'exact_match' | 'paraphrase' | 'partial_match' | 'hard_negative' | 'irrelevant';
  resumeText: string;
  jobId: string;
  jobTitle: string;
  jobDomain: string;
  jobText: string;
  targetSkills: { name: string; category: string; required: boolean; importanceWeight: number }[];
  groundTruthBinary: 0 | 1;
  groundTruthGraded: 0 | 1 | 2 | 3;
  lexicalOverlapExpectation: 'high' | 'low' | 'none' | 'deceptive';
  groundTruthRationale: string;
}

export const evaluationDataset: EvaluationPair[] = [
  // =========================================================================================
  // QUERY 1: Alex Rivera — Senior Cloud & Distributed Backend Engineer
  // =========================================================================================
  {
    id: 'Q1-PAIR-1-EXACT',
    queryId: 'QUERY-1-BACKEND',
    candidateName: 'Alex Rivera',
    candidateProfileDomain: 'Distributed Systems & Backend Engineering',
    category: 'exact_match',
    resumeText: `
      Alex Rivera - Senior Backend Systems Engineer
      Email: alex.rivera@example.com | Location: Remote
      Summary: Senior Backend Engineer with 6+ years building scalable distributed microservices in Node.js, Express.js, and TypeScript. Expert in PostgreSQL database modeling, Redis in-memory caching, Docker containerization, and REST API architectural patterns.
      Skills: Node.js, Express.js, TypeScript, PostgreSQL, Docker, Redis, REST API, Git.
      Experience: Designed high-throughput microservices handling 50k requests/minute. Built resilient PostgreSQL relational schemas with automated migrations and connection pooling. Integrated Redis distributed locks.
      Projects: Multi-tenant SaaS API with Node.js and Express; Containerized CI/CD workflow with Docker.
    `,
    jobId: 'JOB-Q1-1',
    jobTitle: 'Senior Node.js Backend Developer',
    jobDomain: 'Backend Engineering',
    jobText: `
      Role: Senior Node.js Backend Developer.
      Company: ScaleGrid Cloud Services.
      Requirements: We are seeking an experienced Backend Developer proficient in Node.js, Express.js, and TypeScript. The candidate will design robust REST APIs, architect relational databases using PostgreSQL, implement caching strategies using Redis, and deploy containerized services using Docker. Must possess strong debugging and distributed systems skills.
    `,
    targetSkills: [
      { name: 'Node.js', category: 'Framework', required: true, importanceWeight: 1.0 },
      { name: 'Express.js', category: 'Framework', required: true, importanceWeight: 0.95 },
      { name: 'TypeScript', category: 'Programming Language', required: true, importanceWeight: 0.9 },
      { name: 'PostgreSQL', category: 'Database', required: true, importanceWeight: 0.85 },
      { name: 'Redis', category: 'Database', required: false, importanceWeight: 0.75 },
      { name: 'Docker', category: 'Cloud/DevOps', required: false, importanceWeight: 0.8 }
    ],
    groundTruthBinary: 1,
    groundTruthGraded: 3,
    lexicalOverlapExpectation: 'high',
    groundTruthRationale: 'Ideal match. Candidate profile exhibits exact structured skill coverage, high experience level, and identical tech stack.'
  },
  {
    id: 'Q1-PAIR-2-PARAPHRASE',
    queryId: 'QUERY-1-BACKEND',
    candidateName: 'Alex Rivera',
    candidateProfileDomain: 'Distributed Systems & Backend Engineering',
    category: 'paraphrase',
    resumeText: `
      Alex Rivera - Senior Backend Systems Engineer
      Email: alex.rivera@example.com | Location: Remote
      Summary: Staff systems architect specializing in server-side microservices, resilient event streaming, horizontal scalability, relational data store query tuning, and fault-tolerant cloud backplanes.
      Skills: Node.js, Express.js, TypeScript, PostgreSQL, Docker, Redis, REST API.
      Experience: Spearheaded high-availability service meshes and asynchronous messaging pipelines. Orchestrated container workloads across virtualized cloud clusters. Tuned SQL relational transactions and eliminated query bottlenecks.
    `,
    jobId: 'JOB-Q1-2',
    jobTitle: 'Cloud Backplane Infrastructure Engineer',
    jobDomain: 'Cloud Systems',
    jobText: `
      Role: Cloud Backplane Infrastructure Engineer.
      Company: Distributed Horizons Inc.
      Description: Looking for an engineer to build resilient web-tier backplanes, handle asynchronous transaction pipelines, optimize persistent SQL storage engines, and manage clustered service fabrics for maximum uptime and zero-downtime maintenance.
    `,
    targetSkills: [
      { name: 'Microservices', category: 'Concept', required: true, importanceWeight: 0.95 },
      { name: 'SQL', category: 'Database', required: true, importanceWeight: 0.9 },
      { name: 'REST API', category: 'Concept', required: false, importanceWeight: 0.8 }
    ],
    groundTruthBinary: 1,
    groundTruthGraded: 3,
    lexicalOverlapExpectation: 'low',
    groundTruthRationale: 'High conceptual alignment with minimal keyword overlap (backplane vs server-side, service fabrics vs container workloads, SQL storage vs PostgreSQL).'
  },
  {
    id: 'Q1-PAIR-3-PARTIAL',
    queryId: 'QUERY-1-BACKEND',
    candidateName: 'Alex Rivera',
    candidateProfileDomain: 'Distributed Systems & Backend Engineering',
    category: 'partial_match',
    resumeText: `
      Alex Rivera - Senior Backend Systems Engineer
      Email: alex.rivera@example.com | Location: Remote
      Summary: Senior Backend Engineer with Node.js, TypeScript, and PostgreSQL experience. Limited exposure to modern frontend frameworks.
      Skills: Node.js, Express.js, TypeScript, PostgreSQL, Docker, Redis, REST API.
    `,
    jobId: 'JOB-Q1-3',
    jobTitle: 'Full-Stack Web Developer (React Heavy)',
    jobDomain: 'Full Stack Development',
    jobText: `
      Role: Full-Stack Web Developer.
      Description: Join our product team building rich customer portals. 70% of the role is crafting interactive React components, Next.js server-side rendering, Tailwind CSS styling, and client state management with Redux. 30% is lightweight Node.js API endpoints.
    `,
    targetSkills: [
      { name: 'React', category: 'Framework', required: true, importanceWeight: 1.0 },
      { name: 'Next.js', category: 'Framework', required: true, importanceWeight: 0.9 },
      { name: 'Tailwind CSS', category: 'Framework', required: true, importanceWeight: 0.85 },
      { name: 'Node.js', category: 'Framework', required: false, importanceWeight: 0.7 }
    ],
    groundTruthBinary: 0,
    groundTruthGraded: 1,
    lexicalOverlapExpectation: 'low',
    groundTruthRationale: 'Partial match. Candidate has solid backend foundation (Node.js) but lacks the required primary core competencies (React, Next.js, CSS).'
  },
  {
    id: 'Q1-PAIR-4-HARD-NEGATIVE',
    queryId: 'QUERY-1-BACKEND',
    candidateName: 'Alex Rivera',
    candidateProfileDomain: 'Distributed Systems & Backend Engineering',
    category: 'hard_negative',
    resumeText: `
      Alex Rivera - Senior Backend Systems Engineer
      Summary: Senior Backend Engineer proficient in Python utility scripting, REST APIs, JSON data pipelines, and relational database servers.
      Skills: Python, REST API, SQL, Docker, Git.
      Experience: Wrote Python scripts to ETL operational telemetry into database tables and exposed reporting endpoints.
    `,
    jobId: 'JOB-Q1-4',
    jobTitle: 'Quantitative Data Scientist & ML Researcher',
    jobDomain: 'Data Science & Machine Learning',
    jobText: `
      Role: Quantitative Data Scientist.
      Description: Apply statistical inference, predictive machine learning models, hypothesis testing, and deep mathematical modeling on financial time series. Requires deep mastery of Python, Pandas, NumPy, scikit-learn, econometric modeling, and stochastic analysis.
    `,
    targetSkills: [
      { name: 'Python', category: 'Programming Language', required: true, importanceWeight: 0.9 },
      { name: 'Pandas', category: 'Library', required: true, importanceWeight: 0.95 },
      { name: 'Machine Learning', category: 'Concept', required: true, importanceWeight: 1.0 },
      { name: 'scikit-learn', category: 'Library', required: true, importanceWeight: 0.9 }
    ],
    groundTruthBinary: 0,
    groundTruthGraded: 0,
    lexicalOverlapExpectation: 'deceptive',
    groundTruthRationale: 'Hard negative. Shares surface words like "Python", "data", "SQL", but requires advanced statistical ML and econometric modeling that the backend candidate does not possess.'
  },
  {
    id: 'Q1-PAIR-5-IRRELEVANT',
    queryId: 'QUERY-1-BACKEND',
    candidateName: 'Alex Rivera',
    candidateProfileDomain: 'Distributed Systems & Backend Engineering',
    category: 'irrelevant',
    resumeText: `
      Alex Rivera - Senior Backend Systems Engineer
      Summary: Senior Backend Engineer with Node.js, Express, TypeScript, and PostgreSQL microservices.
      Skills: Node.js, Express.js, TypeScript, PostgreSQL, Docker, Redis.
    `,
    jobId: 'JOB-Q1-5',
    jobTitle: 'Clinical Trials Quality Auditor & Compliance Officer',
    jobDomain: 'Healthcare / Pharma Compliance',
    jobText: `
      Role: Clinical Trials Quality Auditor.
      Company: BioHealth Pharma Labs.
      Description: Ensure trial adherence to FDA Title 21 CFR Part 312, Good Clinical Practice (GCP) guidelines, and institutional review board protocols. Conduct on-site bio-analytical laboratory audits and verify patient consent documentation.
    `,
    targetSkills: [
      { name: 'Clinical Research', category: 'Healthcare', required: true, importanceWeight: 1.0 },
      { name: 'FDA Regulations', category: 'Compliance', required: true, importanceWeight: 0.95 },
      { name: 'Good Clinical Practice', category: 'Compliance', required: true, importanceWeight: 0.9 }
    ],
    groundTruthBinary: 0,
    groundTruthGraded: 0,
    lexicalOverlapExpectation: 'none',
    groundTruthRationale: 'Completely disjoint domain. Software engineering candidate evaluated against pharmaceutical clinical trial auditing.'
  },

  // =========================================================================================
  // QUERY 2: Priya Sharma — Machine Learning & NLP Research Engineer
  // =========================================================================================
  {
    id: 'Q2-PAIR-1-EXACT',
    queryId: 'QUERY-2-AI-ML',
    candidateName: 'Priya Sharma',
    candidateProfileDomain: 'AI / Machine Learning & NLP',
    category: 'exact_match',
    resumeText: `
      Priya Sharma - Senior AI/ML Engineer
      Email: priya.sharma@example.com | Location: Bengaluru, India
      Summary: Applied AI Engineer with 5 years specializing in Natural Language Processing, deep learning architectures, Transformer models (BERT, GPT), and PyTorch. Experience deploying quantized neural networks with ONNX Runtime and FastAPI.
      Skills: Python, PyTorch, Natural Language Processing, Transformers, Deep Learning, Docker.
      Experience: Built state-of-the-art token classification and semantic text retrieval models using PyTorch and Hugging Face. Fine-tuned sentence embedding transformers on 500k domain-specific pairs.
    `,
    jobId: 'JOB-Q2-1',
    jobTitle: 'Senior Machine Learning Engineer (NLP & Transformers)',
    jobDomain: 'Machine Learning',
    jobText: `
      Role: Senior Machine Learning Engineer (NLP).
      Company: NeuroSemantic AI Labs.
      Description: We are seeking an ML Engineer to design and deploy state-of-the-art Natural Language Processing models. You will train deep learning architectures with PyTorch, fine-tune Transformer representations, and optimize inference latency using Docker and containerized serving frameworks.
    `,
    targetSkills: [
      { name: 'Python', category: 'Programming Language', required: true, importanceWeight: 0.95 },
      { name: 'PyTorch', category: 'Framework', required: true, importanceWeight: 1.0 },
      { name: 'Natural Language Processing', category: 'Concept', required: true, importanceWeight: 1.0 },
      { name: 'Deep Learning', category: 'Concept', required: true, importanceWeight: 0.95 },
      { name: 'Docker', category: 'Cloud/DevOps', required: false, importanceWeight: 0.75 }
    ],
    groundTruthBinary: 1,
    groundTruthGraded: 3,
    lexicalOverlapExpectation: 'high',
    groundTruthRationale: 'Exact match. Direct competency alignment on Python, PyTorch, NLP, Transformers, and Deep Learning.'
  },
  {
    id: 'Q2-PAIR-2-PARAPHRASE',
    queryId: 'QUERY-2-AI-ML',
    candidateName: 'Priya Sharma',
    candidateProfileDomain: 'AI / Machine Learning & NLP',
    category: 'paraphrase',
    resumeText: `
      Priya Sharma - Senior AI/ML Engineer
      Summary: Research scientist focused on automated computational linguistics, dense semantic feature extraction, neural representation learning, and high-dimensional vector proximity search.
      Skills: Python, PyTorch, Natural Language Processing, Deep Learning.
      Experience: Formulated loss objectives for contrastive linguistic representation matching. Deployed tensor accelerators to compress dense semantic encoders for low-latency similarity indexing.
    `,
    jobId: 'JOB-Q2-2',
    jobTitle: 'Neural Semantic Search Research Scientist',
    jobDomain: 'Information Retrieval / AI',
    jobText: `
      Role: Neural Semantic Search Research Scientist.
      Description: Drive innovations in machine comprehension and conceptual query understanding. Formulate learned latent embeddings, optimize vector-space retrieval algorithms, and scale automated textual comprehension pipelines across billions of documents.
    `,
    targetSkills: [
      { name: 'Deep Learning', category: 'Concept', required: true, importanceWeight: 1.0 },
      { name: 'Natural Language Processing', category: 'Concept', required: true, importanceWeight: 0.95 },
      { name: 'Python', category: 'Programming Language', required: false, importanceWeight: 0.85 }
    ],
    groundTruthBinary: 1,
    groundTruthGraded: 3,
    lexicalOverlapExpectation: 'low',
    groundTruthRationale: 'Conceptual paraphrase. Surface words vary (latent embeddings vs dense feature extraction; contrastive matching vs vector retrieval) but refer to identical AI subfield.'
  },
  {
    id: 'Q2-PAIR-3-PARTIAL',
    queryId: 'QUERY-2-AI-ML',
    candidateName: 'Priya Sharma',
    candidateProfileDomain: 'AI / Machine Learning & NLP',
    category: 'partial_match',
    resumeText: `
      Priya Sharma - Senior AI/ML Engineer
      Summary: Applied AI Engineer with deep learning and Python expertise.
      Skills: Python, PyTorch, Natural Language Processing, Deep Learning, SQL.
    `,
    jobId: 'JOB-Q2-3',
    jobTitle: 'Business Intelligence & Operations Analyst',
    jobDomain: 'Data Analytics & BI',
    jobText: `
      Role: Business Intelligence Analyst.
      Description: Build corporate financial dashboards in Tableau, formulate monthly cohort retention analyses, write advanced multi-table SQL queries, and present spreadsheet summaries to executive leadership.
    `,
    targetSkills: [
      { name: 'SQL', category: 'Database', required: true, importanceWeight: 1.0 },
      { name: 'Data Analysis', category: 'Concept', required: true, importanceWeight: 0.95 },
      { name: 'Tableau', category: 'Tool', required: true, importanceWeight: 0.9 },
      { name: 'Python', category: 'Programming Language', required: false, importanceWeight: 0.7 }
    ],
    groundTruthBinary: 0,
    groundTruthGraded: 1,
    lexicalOverlapExpectation: 'low',
    groundTruthRationale: 'Partial match. ML researcher can write SQL/Python, but role is focused on BI dashboards, executive reporting, and business metrics rather than model engineering.'
  },
  {
    id: 'Q2-PAIR-4-HARD-NEGATIVE',
    queryId: 'QUERY-2-AI-ML',
    candidateName: 'Priya Sharma',
    candidateProfileDomain: 'AI / Machine Learning & NLP',
    category: 'hard_negative',
    resumeText: `
      Priya Sharma - Senior AI/ML Engineer
      Summary: Machine learning engineer experienced in deploying cluster compute jobs, managing GPU hardware nodes, running batch scripts, and monitoring distributed model training workflows.
      Skills: Python, PyTorch, Linux, Docker, Git.
    `,
    jobId: 'JOB-Q2-4',
    jobTitle: 'Linux Systems Administrator & Network Operations',
    jobDomain: 'IT Systems Infrastructure',
    jobText: `
      Role: Linux Systems Administrator.
      Company: CoreTelecom Infrastructure.
      Description: Maintain physical enterprise datacenter racks, configure Cisco switches, manage BIND DNS zone records, maintain LDAP user accounts, and patch RedHat Linux kernels.
    `,
    targetSkills: [
      { name: 'Linux', category: 'OS', required: true, importanceWeight: 1.0 },
      { name: 'Networking', category: 'IT', required: true, importanceWeight: 0.95 },
      { name: 'System Administration', category: 'IT', required: true, importanceWeight: 0.9 }
    ],
    groundTruthBinary: 0,
    groundTruthGraded: 0,
    lexicalOverlapExpectation: 'deceptive',
    groundTruthRationale: 'Hard negative. Overlaps on generic infrastructure words ("nodes", "cluster", "Linux", "monitoring"), but candidate has AI/ML background, not IT telecom networking.'
  },
  {
    id: 'Q2-PAIR-5-IRRELEVANT',
    queryId: 'QUERY-2-AI-ML',
    candidateName: 'Priya Sharma',
    candidateProfileDomain: 'AI / Machine Learning & NLP',
    category: 'irrelevant',
    resumeText: `
      Priya Sharma - Senior AI/ML Engineer
      Skills: Python, PyTorch, Natural Language Processing, Deep Learning.
    `,
    jobId: 'JOB-Q2-5',
    jobTitle: 'Commercial Real Estate Broker & Lease Agent',
    jobDomain: 'Real Estate Sales',
    jobText: `
      Role: Commercial Real Estate Leasing Agent.
      Description: Represent commercial property landlords in tenant lease negotiations, conduct spatial walkthroughs of Class-A office buildings, and negotiate square-footage contracts in downtown metropolitan districts.
    `,
    targetSkills: [
      { name: 'Real Estate', category: 'Sales', required: true, importanceWeight: 1.0 },
      { name: 'Contract Negotiation', category: 'Sales', required: true, importanceWeight: 0.95 }
    ],
    groundTruthBinary: 0,
    groundTruthGraded: 0,
    lexicalOverlapExpectation: 'none',
    groundTruthRationale: 'Completely disjoint domain. AI researcher paired with commercial property leasing.'
  },

  // =========================================================================================
  // QUERY 3: Marcus Vance — Frontend UI/UX & React Web Specialist
  // =========================================================================================
  {
    id: 'Q3-PAIR-1-EXACT',
    queryId: 'QUERY-3-FRONTEND',
    candidateName: 'Marcus Vance',
    candidateProfileDomain: 'Frontend Web Engineering',
    category: 'exact_match',
    resumeText: `
      Marcus Vance - Lead Frontend Engineer
      Email: marcus.vance@example.com | Location: Austin, TX
      Summary: Frontend specialist with 6 years building modern, responsive, component-driven web applications using React, Next.js, TypeScript, and Tailwind CSS. Obsessed with WCAG accessibility, fluid micro-animations, and client-side performance optimization.
      Skills: React, Next.js, TypeScript, Tailwind CSS, JavaScript, HTML5, CSS3, Git.
      Experience: Spearheaded design system UI library in React and TypeScript. Migrated enterprise apps to Next.js App Router, boosting Core Web Vitals scores by 40%. Implemented responsive layouts with Tailwind CSS.
    `,
    jobId: 'JOB-Q3-1',
    jobTitle: 'Senior Frontend React / Next.js Developer',
    jobDomain: 'Frontend Engineering',
    jobText: `
      Role: Senior Frontend React Developer.
      Company: Horizon Interactive.
      Description: Looking for a skilled Frontend Developer to build customer-facing web interfaces. Must possess deep expertise in React, Next.js, TypeScript, and Tailwind CSS. The role entails architecting reusable UI component libraries, optimizing page render speed, and translating Figma mockups into pixel-perfect responsive web designs.
    `,
    targetSkills: [
      { name: 'React', category: 'Framework', required: true, importanceWeight: 1.0 },
      { name: 'Next.js', category: 'Framework', required: true, importanceWeight: 0.95 },
      { name: 'TypeScript', category: 'Programming Language', required: true, importanceWeight: 0.9 },
      { name: 'Tailwind CSS', category: 'Framework', required: true, importanceWeight: 0.85 },
      { name: 'JavaScript', category: 'Programming Language', required: false, importanceWeight: 0.8 }
    ],
    groundTruthBinary: 1,
    groundTruthGraded: 3,
    lexicalOverlapExpectation: 'high',
    groundTruthRationale: 'Exact match. Direct full-stack frontend alignment on React, Next.js, TypeScript, and Tailwind CSS.'
  },
  {
    id: 'Q3-PAIR-2-PARAPHRASE',
    queryId: 'QUERY-3-FRONTEND',
    candidateName: 'Marcus Vance',
    candidateProfileDomain: 'Frontend Web Engineering',
    category: 'paraphrase',
    resumeText: `
      Marcus Vance - Lead Frontend Engineer
      Summary: Digital experience architect skilled in crafting browser presentation tiers, declarative view hierarchies, fluid aesthetic layouts, and interactive client user journeys.
      Skills: React, Next.js, TypeScript, Tailwind CSS, JavaScript.
      Experience: Engineered rich browser software surfaces with modular presentation components. Minimized client reflow latency and achieved instantaneous screen repaint benchmarks.
    `,
    jobId: 'JOB-Q3-2',
    jobTitle: 'Client Interface Architect (Web Presentation)',
    jobDomain: 'Web Architecture',
    jobText: `
      Role: Client Interface Architect.
      Company: Canvas Creative.
      Description: Seeking an architect to lead browser viewport development. Build intuitive screen interactions, implement declarative view templates, streamline client-side state transitions, and deliver visually stunning user-facing software.
    `,
    targetSkills: [
      { name: 'React', category: 'Framework', required: false, importanceWeight: 0.8 },
      { name: 'JavaScript', category: 'Programming Language', required: false, importanceWeight: 0.8 },
      { name: 'UI/UX Design', category: 'Design', required: true, importanceWeight: 0.9 }
    ],
    groundTruthBinary: 1,
    groundTruthGraded: 3,
    lexicalOverlapExpectation: 'low',
    groundTruthRationale: 'Conceptual paraphrase. Employs descriptive design terminology ("declarative view templates", "browser presentation tiers") to describe modern frontend engineering.'
  },
  {
    id: 'Q3-PAIR-3-PARTIAL',
    queryId: 'QUERY-3-FRONTEND',
    candidateName: 'Marcus Vance',
    candidateProfileDomain: 'Frontend Web Engineering',
    category: 'partial_match',
    resumeText: `
      Marcus Vance - Lead Frontend Engineer
      Summary: Frontend specialist with React, Next.js, and TypeScript.
      Skills: React, Next.js, TypeScript, Tailwind CSS, JavaScript.
    `,
    jobId: 'JOB-Q3-3',
    jobTitle: 'Backend Go / Microservices Engineer',
    jobDomain: 'Backend Engineering',
    jobText: `
      Role: Backend Systems Engineer.
      Description: Build high-concurrency microservices in Go (Golang) and gRPC. Responsible for distributed transactional integrity, Kafka consumer groups, and PostgreSQL database performance. Occasional updates to internal admin React dashboards.
    `,
    targetSkills: [
      { name: 'Go', category: 'Programming Language', required: true, importanceWeight: 1.0 },
      { name: 'Kafka', category: 'Tool', required: true, importanceWeight: 0.95 },
      { name: 'PostgreSQL', category: 'Database', required: true, importanceWeight: 0.9 },
      { name: 'React', category: 'Framework', required: false, importanceWeight: 0.6 }
    ],
    groundTruthBinary: 0,
    groundTruthGraded: 1,
    lexicalOverlapExpectation: 'low',
    groundTruthRationale: 'Partial match. Candidate has React skills (which is a minor nice-to-have), but lacks the core Go, Kafka, and distributed backend systems requirements.'
  },
  {
    id: 'Q3-PAIR-4-HARD-NEGATIVE',
    queryId: 'QUERY-3-FRONTEND',
    candidateName: 'Marcus Vance',
    candidateProfileDomain: 'Frontend Web Engineering',
    category: 'hard_negative',
    resumeText: `
      Marcus Vance - Lead Frontend Engineer
      Summary: Frontend engineer proficient in building fast user interfaces and managing rapid customer change requests.
      Skills: React, Next.js, TypeScript, JavaScript.
    `,
    jobId: 'JOB-Q3-4',
    jobTitle: 'Crisis PR & Customer Incident Escalation Lead',
    jobDomain: 'Corporate Public Relations',
    jobText: `
      Role: Crisis PR Escalation Lead.
      Company: Global Brand Strategies.
      Description: We need a team lead who can react immediately to brand damage, react with composure during hostile press inquiries, coordinate next steps under pressure, and draft formal press releases for media broadcasting.
    `,
    targetSkills: [
      { name: 'Public Relations', category: 'Communications', required: true, importanceWeight: 1.0 },
      { name: 'Crisis Management', category: 'Communications', required: true, importanceWeight: 0.95 }
    ],
    groundTruthBinary: 0,
    groundTruthGraded: 0,
    lexicalOverlapExpectation: 'deceptive',
    groundTruthRationale: 'Hard negative with polysemous verbs ("react immediately", "react with composure", "next steps"). Lexical matchers that blindly match "react" and "next" will produce false positives.'
  },
  {
    id: 'Q3-PAIR-5-IRRELEVANT',
    queryId: 'QUERY-3-FRONTEND',
    candidateName: 'Marcus Vance',
    candidateProfileDomain: 'Frontend Web Engineering',
    category: 'irrelevant',
    resumeText: `
      Marcus Vance - Lead Frontend Engineer
      Skills: React, Next.js, TypeScript, Tailwind CSS, JavaScript.
    `,
    jobId: 'JOB-Q3-5',
    jobTitle: 'Structural Civil Engineer (Bridges & Heavy Concrete)',
    jobDomain: 'Civil Engineering',
    jobText: `
      Role: Structural Civil Engineer.
      Company: Apex Infrastructure Partners.
      Description: Calculate tensile load capacities for pre-stressed concrete highway overpasses. Review geotechnical soil core samples, prepare CAD seismic blueprints, and inspect bridge pier foundations.
    `,
    targetSkills: [
      { name: 'Civil Engineering', category: 'Engineering', required: true, importanceWeight: 1.0 },
      { name: 'AutoCAD', category: 'Engineering', required: true, importanceWeight: 0.95 }
    ],
    groundTruthBinary: 0,
    groundTruthGraded: 0,
    lexicalOverlapExpectation: 'none',
    groundTruthRationale: 'Completely disjoint domain. Frontend developer paired with heavy civil bridge engineering.'
  },

  // =========================================================================================
  // QUERY 4: Sara Lin — DevOps & Cloud Infrastructure Engineer
  // =========================================================================================
  {
    id: 'Q4-PAIR-1-EXACT',
    queryId: 'QUERY-4-DEVOPS',
    candidateName: 'Sara Lin',
    candidateProfileDomain: 'DevOps & Site Reliability Engineering',
    category: 'exact_match',
    resumeText: `
      Sara Lin - Senior DevOps & Site Reliability Engineer
      Email: sara.lin@example.com | Location: Seattle, WA
      Summary: Cloud Infrastructure & DevOps Engineer with 5+ years managing AWS multi-region infrastructure using Terraform, Kubernetes (EKS), Docker, and GitHub Actions CI/CD. Strong experience with Prometheus/Grafana monitoring, Linux systems, and automated infrastructure as code.
      Skills: Kubernetes, Docker, Terraform, AWS, CI/CD, Prometheus, Linux, Git.
      Experience: Provisioned and managed scalable AWS EKS clusters with Terraform modules. Automated continuous deployment pipelines reducing deployment cycle time from hours to minutes.
    `,
    jobId: 'JOB-Q4-1',
    jobTitle: 'Senior Cloud & DevOps Engineer (Kubernetes / Terraform)',
    jobDomain: 'DevOps & Cloud',
    jobText: `
      Role: Senior DevOps Engineer.
      Company: CloudPulse Systems.
      Description: We are hiring a Senior DevOps Engineer to lead our cloud infrastructure automation. Requirements include strong hands-on expertise with Kubernetes cluster management, Infrastructure as Code with Terraform, containerization with Docker, and building automated CI/CD deployment pipelines on AWS.
    `,
    targetSkills: [
      { name: 'Kubernetes', category: 'Cloud/DevOps', required: true, importanceWeight: 1.0 },
      { name: 'Terraform', category: 'Cloud/DevOps', required: true, importanceWeight: 0.95 },
      { name: 'Docker', category: 'Cloud/DevOps', required: true, importanceWeight: 0.9 },
      { name: 'AWS', category: 'Cloud/DevOps', required: true, importanceWeight: 0.9 },
      { name: 'Linux', category: 'OS', required: false, importanceWeight: 0.8 }
    ],
    groundTruthBinary: 1,
    groundTruthGraded: 3,
    lexicalOverlapExpectation: 'high',
    groundTruthRationale: 'Exact match. Direct 1:1 match across Kubernetes, Terraform, Docker, and AWS.'
  },
  {
    id: 'Q4-PAIR-2-PARAPHRASE',
    queryId: 'QUERY-4-DEVOPS',
    candidateName: 'Sara Lin',
    candidateProfileDomain: 'DevOps & Site Reliability Engineering',
    category: 'paraphrase',
    resumeText: `
      Sara Lin - Senior DevOps & Site Reliability Engineer
      Summary: Cloud architect specializing in declarative infrastructure provisioning, containerized workload scheduling, zero-downtime release orchestration, and distributed observability telemetry.
      Skills: Kubernetes, Docker, Terraform, AWS, Linux, Prometheus.
      Experience: Engineered multi-datacenter runtime fabrics, automated artifact promotion pipelines, and implemented real-time anomalous threshold alerting systems.
    `,
    jobId: 'JOB-Q4-2',
    jobTitle: 'Platform Reliability & Automated Deployment Lead',
    jobDomain: 'Site Reliability Engineering',
    jobText: `
      Role: Platform Reliability Lead.
      Company: Continuous Velocity Corp.
      Description: Looking for an engineer to ensure infrastructure resiliency, streamline deployment pipelines, configure containerized workload scheduling, and monitor system health metrics across production environments.
    `,
    targetSkills: [
      { name: 'Kubernetes', category: 'Cloud/DevOps', required: false, importanceWeight: 0.85 },
      { name: 'Docker', category: 'Cloud/DevOps', required: false, importanceWeight: 0.8 },
      { name: 'Linux', category: 'OS', required: false, importanceWeight: 0.75 }
    ],
    groundTruthBinary: 1,
    groundTruthGraded: 3,
    lexicalOverlapExpectation: 'low',
    groundTruthRationale: 'Conceptual paraphrase. Uses architectural SRE terminology (declarative provisioning vs Terraform; container scheduling vs Kubernetes; observability vs Prometheus).'
  },
  {
    id: 'Q4-PAIR-3-PARTIAL',
    queryId: 'QUERY-4-DEVOPS',
    candidateName: 'Sara Lin',
    candidateProfileDomain: 'DevOps & Site Reliability Engineering',
    category: 'partial_match',
    resumeText: `
      Sara Lin - Senior DevOps Engineer
      Summary: Cloud engineer with Linux and Docker containerization experience.
      Skills: Docker, Linux, Git, AWS.
    `,
    jobId: 'JOB-Q4-3',
    jobTitle: 'Junior IT Helpdesk & Desktop Support Specialist',
    jobDomain: 'IT Support',
    jobText: `
      Role: IT Desktop Support Specialist.
      Description: Assist office employees with laptop provisioning, configure local office printers, reset Active Directory employee passwords, and diagnose local Wi-Fi connectivity issues. Basic Linux terminal knowledge is a plus.
    `,
    targetSkills: [
      { name: 'Linux', category: 'OS', required: false, importanceWeight: 0.6 },
      { name: 'Helpdesk Support', category: 'IT', required: true, importanceWeight: 1.0 }
    ],
    groundTruthBinary: 0,
    groundTruthGraded: 1,
    lexicalOverlapExpectation: 'low',
    groundTruthRationale: 'Partial match. DevOps engineer has advanced Linux knowledge, but IT Helpdesk printer setup and password resets do not match the candidate career trajectory.'
  },
  {
    id: 'Q4-PAIR-4-HARD-NEGATIVE',
    queryId: 'QUERY-4-DEVOPS',
    candidateName: 'Sara Lin',
    candidateProfileDomain: 'DevOps & Site Reliability Engineering',
    category: 'hard_negative',
    resumeText: `
      Sara Lin - Senior DevOps Engineer
      Summary: Cloud infrastructure automation engineer experienced in maintaining software build pipelines and automated release testing.
      Skills: CI/CD, Docker, Linux, Git.
    `,
    jobId: 'JOB-Q4-4',
    jobTitle: 'Native iOS Mobile Application Developer (Swift)',
    jobDomain: 'Mobile Development',
    jobText: `
      Role: Senior iOS Mobile Developer.
      Company: AppVenture Studios.
      Description: Build native mobile applications for iPhone and iPad using Swift and SwiftUI. Implement CoreData persistence, optimize mobile frame rates, and publish releases to the Apple App Store. Experience with Fastlane build pipelines is a plus.
    `,
    targetSkills: [
      { name: 'Swift', category: 'Programming Language', required: true, importanceWeight: 1.0 },
      { name: 'iOS Development', category: 'Mobile', required: true, importanceWeight: 0.95 },
      { name: 'SwiftUI', category: 'Framework', required: true, importanceWeight: 0.9 }
    ],
    groundTruthBinary: 0,
    groundTruthGraded: 0,
    lexicalOverlapExpectation: 'deceptive',
    groundTruthRationale: 'Hard negative. Shares build pipeline / release keywords, but is an entirely different technical stack (Swift, iOS, SwiftUI).'
  },
  {
    id: 'Q4-PAIR-5-IRRELEVANT',
    queryId: 'QUERY-4-DEVOPS',
    candidateName: 'Sara Lin',
    candidateProfileDomain: 'DevOps & Site Reliability Engineering',
    category: 'irrelevant',
    resumeText: `
      Sara Lin - Senior DevOps Engineer
      Skills: Kubernetes, Docker, Terraform, AWS, Linux.
    `,
    jobId: 'JOB-Q4-5',
    jobTitle: 'Corporate Tax & Certified Public Accountant (CPA)',
    jobDomain: 'Corporate Finance',
    jobText: `
      Role: Senior Corporate Tax Accountant.
      Company: Global Audit LLP.
      Description: Prepare federal corporate tax returns, calculate state multi-jurisdiction liabilities, manage IRS audit defenses, and reconcile general ledger accounts.
    `,
    targetSkills: [
      { name: 'Tax Preparation', category: 'Finance', required: true, importanceWeight: 1.0 },
      { name: 'Accounting', category: 'Finance', required: true, importanceWeight: 0.95 }
    ],
    groundTruthBinary: 0,
    groundTruthGraded: 0,
    lexicalOverlapExpectation: 'none',
    groundTruthRationale: 'Completely disjoint domain. DevOps cloud infrastructure engineer paired with corporate tax accounting.'
  }
];
