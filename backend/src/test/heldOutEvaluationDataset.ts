/**
 * HELD-OUT INDEPENDENT EVALUATION BENCHMARK (100 PAIRS)
 *
 * PROVENANCE & TRANSPARENCY NOTICE:
 * This dataset contains exactly 100 independently defined candidate-resume/job-description pairs
 * spanning 5 distinct domains:
 * 1. Software Engineering (Backend, Frontend, DevOps, Full-Stack)
 * 2. Data Science & AI (Machine Learning, NLP, Data Analytics, MLOps)
 * 3. Cybersecurity (SOC Analyst, Penetration Testing, Cloud Security, AppSec)
 * 4. Business, Product & Management (Tech PM, Scrum Master, Data Product, BizOps)
 * 5. Systems Engineering & Adjacent Disciplines (Embedded, Game Dev, DBA, Mobile)
 *
 * RELEVANCE LABELING METHODOLOGY:
 * Established independently PRIOR to executing any scoring models:
 * - Binary 1 (Relevant / Interview Worthy): Core competency alignment (Exact match or valid conceptual paraphrase).
 * - Binary 0 (Non-Relevant): Insufficient match, hard negative (polysemy/deceptive overlap), or unrelated profession.
 *
 * Distribution:
 * - Total Pairs: 100
 * - Total Queries: 20
 * - Positive Labels (Binary 1): 40 (20 Exact Matches, 20 Paraphrases)
 * - Negative Labels (Binary 0): 60 (20 Partial Matches, 20 Hard Negatives, 20 Unrelated)
 */

export interface HeldOutEvaluationPair {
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

export const heldOutEvaluationDataset: HeldOutEvaluationPair[] = [
  {
    "id": "HELD-Q01-PAIR-1-EXACT",
    "queryId": "HELD-Q01-BACKEND",
    "candidateName": "Ethan Ross",
    "candidateProfileDomain": "Software Engineering - Backend & Distributed Systems",
    "category": "exact_match",
    "resumeText": "Ethan Ross - Senior Backend Engineer. 6+ years designing scalable server-side systems, microservices architectures, and distributed streaming pipelines. Expert in Go, Node.js, PostgreSQL, Kafka, and Redis. Built high-throughput transaction engines handling 50k requests/sec.",
    "jobId": "HELD-JOB-01-1",
    "jobTitle": "Senior Distributed Systems Engineer",
    "jobDomain": "Backend Engineering",
    "jobText": "Role: Senior Distributed Systems Engineer.\nDomain: Backend Engineering.\nDescription: Looking for a Senior Backend Engineer to design high-throughput distributed microservices. Must have deep experience in Go, Node.js, Kafka streaming, PostgreSQL database indexing, and Redis caching.",
    "targetSkills": [
      {
        "name": "Go",
        "category": "Programming Language",
        "required": true,
        "importanceWeight": 1
      },
      {
        "name": "Node.js",
        "category": "Framework",
        "required": true,
        "importanceWeight": 0.9
      },
      {
        "name": "PostgreSQL",
        "category": "Database",
        "required": true,
        "importanceWeight": 0.85
      },
      {
        "name": "Kafka",
        "category": "Cloud/DevOps",
        "required": true,
        "importanceWeight": 0.8
      },
      {
        "name": "Redis",
        "category": "Database",
        "required": false,
        "importanceWeight": 0.75
      }
    ],
    "groundTruthBinary": 1,
    "groundTruthGraded": 3,
    "lexicalOverlapExpectation": "high",
    "groundTruthRationale": "Direct exact match for Ethan Ross in Software Engineering - Backend & Distributed Systems. High skill and conceptual alignment."
  },
  {
    "id": "HELD-Q01-PAIR-2-PARAPHRASE",
    "queryId": "HELD-Q01-BACKEND",
    "candidateName": "Ethan Ross",
    "candidateProfileDomain": "Software Engineering - Backend & Distributed Systems",
    "category": "paraphrase",
    "resumeText": "Ethan Ross - Senior Backend Engineer. 6+ years designing scalable server-side systems, microservices architectures, and distributed streaming pipelines. Expert in Go, Node.js, PostgreSQL, Kafka, and Redis. Built high-throughput transaction engines handling 50k requests/sec.",
    "jobId": "HELD-JOB-01-2",
    "jobTitle": "Cloud Asynchronous Pipeline Architect",
    "jobDomain": "Backend Architecture",
    "jobText": "Role: Cloud Asynchronous Pipeline Architect.\nDomain: Backend Architecture.\nDescription: Seeking a backend software specialist to architect resilient asynchronous event channels, concurrent network servers, and message-driven data persistence backends. Experience orchestrating high-concurrency event queues and distributed state synchronization.",
    "targetSkills": [
      {
        "name": "Go",
        "category": "Programming Language",
        "required": false,
        "importanceWeight": 0.8
      },
      {
        "name": "Microservices",
        "category": "Concept",
        "required": true,
        "importanceWeight": 0.9
      },
      {
        "name": "System Design",
        "category": "Concept",
        "required": true,
        "importanceWeight": 0.85
      }
    ],
    "groundTruthBinary": 1,
    "groundTruthGraded": 3,
    "lexicalOverlapExpectation": "low",
    "groundTruthRationale": "Conceptual paraphrase for Ethan Ross. Employs descriptive functional terminology with low lexical overlap."
  },
  {
    "id": "HELD-Q01-PAIR-3-PARTIAL",
    "queryId": "HELD-Q01-BACKEND",
    "candidateName": "Ethan Ross",
    "candidateProfileDomain": "Software Engineering - Backend & Distributed Systems",
    "category": "partial_match",
    "resumeText": "Ethan Ross - Senior Backend Engineer. 6+ years designing scalable server-side systems, microservices architectures, and distributed streaming pipelines. Expert in Go, Node.js, PostgreSQL, Kafka, and Redis. Built high-throughput transaction engines handling 50k requests/sec.",
    "jobId": "HELD-JOB-01-3",
    "jobTitle": "Junior Go Backend Developer",
    "jobDomain": "Backend Development",
    "jobText": "Role: Junior Go Backend Developer.\nDomain: Backend Development.\nDescription: Entry-level position for a junior developer writing basic Go CRUD endpoints under senior guidance. Ideal for recent college graduates with basic understanding of SQL databases and Git.",
    "targetSkills": [
      {
        "name": "Go",
        "category": "Programming Language",
        "required": true,
        "importanceWeight": 1
      },
      {
        "name": "SQL",
        "category": "Database",
        "required": true,
        "importanceWeight": 0.9
      }
    ],
    "groundTruthBinary": 0,
    "groundTruthGraded": 1,
    "lexicalOverlapExpectation": "low",
    "groundTruthRationale": "Partial / mismatched seniority match. Candidate is overqualified or target role lacks core technical requirements."
  },
  {
    "id": "HELD-Q01-PAIR-4-HARD-NEGATIVE",
    "queryId": "HELD-Q01-BACKEND",
    "candidateName": "Ethan Ross",
    "candidateProfileDomain": "Software Engineering - Backend & Distributed Systems",
    "category": "hard_negative",
    "resumeText": "Ethan Ross - Senior Backend Engineer. 6+ years designing scalable server-side systems, microservices architectures, and distributed streaming pipelines. Expert in Go, Node.js, PostgreSQL, Kafka, and Redis. Built high-throughput transaction engines handling 50k requests/sec.",
    "jobId": "HELD-JOB-01-4",
    "jobTitle": "Strategic Chess and Go Tournament Director",
    "jobDomain": "Board Game Management",
    "jobText": "Role: Strategic Chess and Go Tournament Director.\nDomain: Board Game Management.\nDescription: Organizing national Go and chess tournaments. Must be proficient in the game of Go, pairing algorithms, tournament bracket management, and board game event hosting.",
    "targetSkills": [
      {
        "name": "Tournament Operations",
        "category": "Sports",
        "required": true,
        "importanceWeight": 1
      }
    ],
    "groundTruthBinary": 0,
    "groundTruthGraded": 0,
    "lexicalOverlapExpectation": "deceptive",
    "groundTruthRationale": "Hard negative with deceptive keyword overlap or polysemous vocabulary."
  },
  {
    "id": "HELD-Q01-PAIR-5-IRRELEVANT",
    "queryId": "HELD-Q01-BACKEND",
    "candidateName": "Ethan Ross",
    "candidateProfileDomain": "Software Engineering - Backend & Distributed Systems",
    "category": "irrelevant",
    "resumeText": "Ethan Ross - Senior Backend Engineer. 6+ years designing scalable server-side systems, microservices architectures, and distributed streaming pipelines. Expert in Go, Node.js, PostgreSQL, Kafka, and Redis. Built high-throughput transaction engines handling 50k requests/sec.",
    "jobId": "HELD-JOB-01-5",
    "jobTitle": "Pediatric Clinical Care Nurse",
    "jobDomain": "Healthcare",
    "jobText": "Role: Pediatric Clinical Care Nurse.\nDomain: Healthcare.\nDescription: Registered nurse providing inpatient care to pediatric hospital patients. Administering medications, monitoring vital signs, and communicating with families in acute care environments.",
    "targetSkills": [
      {
        "name": "Nursing",
        "category": "Healthcare",
        "required": true,
        "importanceWeight": 1
      }
    ],
    "groundTruthBinary": 0,
    "groundTruthGraded": 0,
    "lexicalOverlapExpectation": "none",
    "groundTruthRationale": "Completely disjoint occupational domain."
  },
  {
    "id": "HELD-Q02-PAIR-1-EXACT",
    "queryId": "HELD-Q02-FRONTEND",
    "candidateName": "Maya Lin",
    "candidateProfileDomain": "Software Engineering - Modern Web Frontend",
    "category": "exact_match",
    "resumeText": "Maya Lin - Lead Frontend Web Developer. Specializing in React, Next.js, TypeScript, and modern CSS architecture. Built complex interactive user interfaces, design system component libraries, and optimized web performance metrics.",
    "jobId": "HELD-JOB-02-1",
    "jobTitle": "Senior Frontend React Engineer",
    "jobDomain": "Frontend Engineering",
    "jobText": "Role: Senior Frontend React Engineer.\nDomain: Frontend Engineering.\nDescription: Seeking a Senior Frontend Engineer to build responsive customer web applications with React, Next.js, TypeScript, and Tailwind CSS. Deep understanding of virtual DOM, state management, and modern browser APIs.",
    "targetSkills": [
      {
        "name": "React",
        "category": "Framework",
        "required": true,
        "importanceWeight": 1
      },
      {
        "name": "Next.js",
        "category": "Framework",
        "required": true,
        "importanceWeight": 0.95
      },
      {
        "name": "TypeScript",
        "category": "Programming Language",
        "required": true,
        "importanceWeight": 0.9
      },
      {
        "name": "Tailwind CSS",
        "category": "Framework",
        "required": true,
        "importanceWeight": 0.85
      },
      {
        "name": "JavaScript",
        "category": "Programming Language",
        "required": false,
        "importanceWeight": 0.8
      }
    ],
    "groundTruthBinary": 1,
    "groundTruthGraded": 3,
    "lexicalOverlapExpectation": "high",
    "groundTruthRationale": "Direct exact match for Maya Lin in Software Engineering - Modern Web Frontend. High skill and conceptual alignment."
  },
  {
    "id": "HELD-Q02-PAIR-2-PARAPHRASE",
    "queryId": "HELD-Q02-FRONTEND",
    "candidateName": "Maya Lin",
    "candidateProfileDomain": "Software Engineering - Modern Web Frontend",
    "category": "paraphrase",
    "resumeText": "Maya Lin - Lead Frontend Web Developer. Specializing in React, Next.js, TypeScript, and modern CSS architecture. Built complex interactive user interfaces, design system component libraries, and optimized web performance metrics.",
    "jobId": "HELD-JOB-02-2",
    "jobTitle": "Client-Side User Interface Specialist",
    "jobDomain": "Web Experience",
    "jobText": "Role: Client-Side User Interface Specialist.\nDomain: Web Experience.\nDescription: Looking for a web technologist to construct fluid client-side screen workflows, declarative view templates, interactive layout hierarchies, and smooth client rendering transitions for web consumers.",
    "targetSkills": [
      {
        "name": "React",
        "category": "Framework",
        "required": false,
        "importanceWeight": 0.8
      },
      {
        "name": "HTML & CSS",
        "category": "Concept",
        "required": true,
        "importanceWeight": 0.9
      },
      {
        "name": "JavaScript",
        "category": "Programming Language",
        "required": true,
        "importanceWeight": 0.85
      }
    ],
    "groundTruthBinary": 1,
    "groundTruthGraded": 3,
    "lexicalOverlapExpectation": "low",
    "groundTruthRationale": "Conceptual paraphrase for Maya Lin. Employs descriptive functional terminology with low lexical overlap."
  },
  {
    "id": "HELD-Q02-PAIR-3-PARTIAL",
    "queryId": "HELD-Q02-FRONTEND",
    "candidateName": "Maya Lin",
    "candidateProfileDomain": "Software Engineering - Modern Web Frontend",
    "category": "partial_match",
    "resumeText": "Maya Lin - Lead Frontend Web Developer. Specializing in React, Next.js, TypeScript, and modern CSS architecture. Built complex interactive user interfaces, design system component libraries, and optimized web performance metrics.",
    "jobId": "HELD-JOB-02-3",
    "jobTitle": "WordPress Content Layout Designer",
    "jobDomain": "Content Management",
    "jobText": "Role: WordPress Content Layout Designer.\nDomain: Content Management.\nDescription: Designing marketing landing pages using WordPress Elementor and basic custom CSS tweaks. No JavaScript application engineering required.",
    "targetSkills": [
      {
        "name": "HTML & CSS",
        "category": "Concept",
        "required": true,
        "importanceWeight": 1
      }
    ],
    "groundTruthBinary": 0,
    "groundTruthGraded": 1,
    "lexicalOverlapExpectation": "low",
    "groundTruthRationale": "Partial / mismatched seniority match. Candidate is overqualified or target role lacks core technical requirements."
  },
  {
    "id": "HELD-Q02-PAIR-4-HARD-NEGATIVE",
    "queryId": "HELD-Q02-FRONTEND",
    "candidateName": "Maya Lin",
    "candidateProfileDomain": "Software Engineering - Modern Web Frontend",
    "category": "hard_negative",
    "resumeText": "Maya Lin - Lead Frontend Web Developer. Specializing in React, Next.js, TypeScript, and modern CSS architecture. Built complex interactive user interfaces, design system component libraries, and optimized web performance metrics.",
    "jobId": "HELD-JOB-02-4",
    "jobTitle": "Public Relations Crisis Reaction Manager",
    "jobDomain": "Corporate Communications",
    "jobText": "Role: Public Relations Crisis Reaction Manager.\nDomain: Corporate Communications.\nDescription: Crisis PR strategist skilled in reacting quickly to negative brand exposure, coordinating immediate press statements, and managing stakeholder reactions during public controversies.",
    "targetSkills": [
      {
        "name": "Crisis Communication",
        "category": "Marketing",
        "required": true,
        "importanceWeight": 1
      }
    ],
    "groundTruthBinary": 0,
    "groundTruthGraded": 0,
    "lexicalOverlapExpectation": "deceptive",
    "groundTruthRationale": "Hard negative with deceptive keyword overlap or polysemous vocabulary."
  },
  {
    "id": "HELD-Q02-PAIR-5-IRRELEVANT",
    "queryId": "HELD-Q02-FRONTEND",
    "candidateName": "Maya Lin",
    "candidateProfileDomain": "Software Engineering - Modern Web Frontend",
    "category": "irrelevant",
    "resumeText": "Maya Lin - Lead Frontend Web Developer. Specializing in React, Next.js, TypeScript, and modern CSS architecture. Built complex interactive user interfaces, design system component libraries, and optimized web performance metrics.",
    "jobId": "HELD-JOB-02-5",
    "jobTitle": "Civil Bridge Structural Inspector",
    "jobDomain": "Civil Engineering",
    "jobText": "Role: Civil Bridge Structural Inspector.\nDomain: Civil Engineering.\nDescription: Inspecting reinforced concrete highway bridges, ultrasonic steel weld flaw testing, and checking seismic bearing joints for municipal transit authorities.",
    "targetSkills": [
      {
        "name": "Structural Inspection",
        "category": "Civil",
        "required": true,
        "importanceWeight": 1
      }
    ],
    "groundTruthBinary": 0,
    "groundTruthGraded": 0,
    "lexicalOverlapExpectation": "none",
    "groundTruthRationale": "Completely disjoint occupational domain."
  },
  {
    "id": "HELD-Q03-PAIR-1-EXACT",
    "queryId": "HELD-Q03-DEVOPS",
    "candidateName": "Devon Vance",
    "candidateProfileDomain": "Software Engineering - Cloud Infrastructure & SRE",
    "category": "exact_match",
    "resumeText": "Devon Vance - Senior DevOps & Cloud Infrastructure Engineer. Expert in AWS, Kubernetes, Docker, CI/CD automation pipelines, and infrastructure as code. Managed multi-region high availability clusters and automated disaster recovery.",
    "jobId": "HELD-JOB-03-1",
    "jobTitle": "Senior DevOps / SRE Engineer",
    "jobDomain": "Cloud Infrastructure",
    "jobText": "Role: Senior DevOps / SRE Engineer.\nDomain: Cloud Infrastructure.\nDescription: Looking for an experienced DevOps engineer to manage AWS infrastructure, maintain Kubernetes clusters, configure Docker image registries, and build automated GitLab CI/CD deployment pipelines.",
    "targetSkills": [
      {
        "name": "Kubernetes",
        "category": "Cloud/DevOps",
        "required": true,
        "importanceWeight": 1
      },
      {
        "name": "Docker",
        "category": "Cloud/DevOps",
        "required": true,
        "importanceWeight": 0.95
      },
      {
        "name": "AWS",
        "category": "Cloud/DevOps",
        "required": true,
        "importanceWeight": 0.9
      },
      {
        "name": "CI/CD",
        "category": "Cloud/DevOps",
        "required": true,
        "importanceWeight": 0.85
      },
      {
        "name": "Linux",
        "category": "Tool",
        "required": false,
        "importanceWeight": 0.8
      }
    ],
    "groundTruthBinary": 1,
    "groundTruthGraded": 3,
    "lexicalOverlapExpectation": "high",
    "groundTruthRationale": "Direct exact match for Devon Vance in Software Engineering - Cloud Infrastructure & SRE. High skill and conceptual alignment."
  },
  {
    "id": "HELD-Q03-PAIR-2-PARAPHRASE",
    "queryId": "HELD-Q03-DEVOPS",
    "candidateName": "Devon Vance",
    "candidateProfileDomain": "Software Engineering - Cloud Infrastructure & SRE",
    "category": "paraphrase",
    "resumeText": "Devon Vance - Senior DevOps & Cloud Infrastructure Engineer. Expert in AWS, Kubernetes, Docker, CI/CD automation pipelines, and infrastructure as code. Managed multi-region high availability clusters and automated disaster recovery.",
    "jobId": "HELD-JOB-03-2",
    "jobTitle": "Cloud Platform Automation Architect",
    "jobDomain": "Systems Architecture",
    "jobText": "Role: Cloud Platform Automation Architect.\nDomain: Systems Architecture.\nDescription: Seeking a platform specialist to automate containerized microservice lifecycles, orchestrate resilient compute fabrics across cloud regions, establish continuous software delivery gates, and ensure high system uptime.",
    "targetSkills": [
      {
        "name": "Kubernetes",
        "category": "Cloud/DevOps",
        "required": false,
        "importanceWeight": 0.8
      },
      {
        "name": "Docker",
        "category": "Cloud/DevOps",
        "required": false,
        "importanceWeight": 0.8
      },
      {
        "name": "System Design",
        "category": "Concept",
        "required": true,
        "importanceWeight": 0.9
      }
    ],
    "groundTruthBinary": 1,
    "groundTruthGraded": 3,
    "lexicalOverlapExpectation": "low",
    "groundTruthRationale": "Conceptual paraphrase for Devon Vance. Employs descriptive functional terminology with low lexical overlap."
  },
  {
    "id": "HELD-Q03-PAIR-3-PARTIAL",
    "queryId": "HELD-Q03-DEVOPS",
    "candidateName": "Devon Vance",
    "candidateProfileDomain": "Software Engineering - Cloud Infrastructure & SRE",
    "category": "partial_match",
    "resumeText": "Devon Vance - Senior DevOps & Cloud Infrastructure Engineer. Expert in AWS, Kubernetes, Docker, CI/CD automation pipelines, and infrastructure as code. Managed multi-region high availability clusters and automated disaster recovery.",
    "jobId": "HELD-JOB-03-3",
    "jobTitle": "IT Helpdesk & System Support Specialist",
    "jobDomain": "IT Support",
    "jobText": "Role: IT Helpdesk & System Support Specialist.\nDomain: IT Support.\nDescription: Managing office laptop provisioning, local Active Directory accounts, network printer troubleshooting, and internal helpdesk ticketing for corporate staff.",
    "targetSkills": [
      {
        "name": "Linux",
        "category": "Tool",
        "required": true,
        "importanceWeight": 0.9
      }
    ],
    "groundTruthBinary": 0,
    "groundTruthGraded": 1,
    "lexicalOverlapExpectation": "low",
    "groundTruthRationale": "Partial / mismatched seniority match. Candidate is overqualified or target role lacks core technical requirements."
  },
  {
    "id": "HELD-Q03-PAIR-4-HARD-NEGATIVE",
    "queryId": "HELD-Q03-DEVOPS",
    "candidateName": "Devon Vance",
    "candidateProfileDomain": "Software Engineering - Cloud Infrastructure & SRE",
    "category": "hard_negative",
    "resumeText": "Devon Vance - Senior DevOps & Cloud Infrastructure Engineer. Expert in AWS, Kubernetes, Docker, CI/CD automation pipelines, and infrastructure as code. Managed multi-region high availability clusters and automated disaster recovery.",
    "jobId": "HELD-JOB-03-4",
    "jobTitle": "Executive Head Chef (French Cuisine)",
    "jobDomain": "Culinary Arts",
    "jobText": "Role: Executive Head Chef (French Cuisine).\nDomain: Culinary Arts.\nDescription: Master Chef required for fine dining restaurant. Orchestrating kitchen line stations, sourcing organic meats and produce, designing culinary menus, and managing sous-chefs.",
    "targetSkills": [
      {
        "name": "Culinary Management",
        "category": "Hospitality",
        "required": true,
        "importanceWeight": 1
      }
    ],
    "groundTruthBinary": 0,
    "groundTruthGraded": 0,
    "lexicalOverlapExpectation": "deceptive",
    "groundTruthRationale": "Hard negative with deceptive keyword overlap or polysemous vocabulary."
  },
  {
    "id": "HELD-Q03-PAIR-5-IRRELEVANT",
    "queryId": "HELD-Q03-DEVOPS",
    "candidateName": "Devon Vance",
    "candidateProfileDomain": "Software Engineering - Cloud Infrastructure & SRE",
    "category": "irrelevant",
    "resumeText": "Devon Vance - Senior DevOps & Cloud Infrastructure Engineer. Expert in AWS, Kubernetes, Docker, CI/CD automation pipelines, and infrastructure as code. Managed multi-region high availability clusters and automated disaster recovery.",
    "jobId": "HELD-JOB-03-5",
    "jobTitle": "Corporate Tax & Audit Accountant",
    "jobDomain": "Finance",
    "jobText": "Role: Corporate Tax & Audit Accountant.\nDomain: Finance.\nDescription: Managing corporate federal income tax filings, preparing GAAP balance sheets, conducting quarterly audits, and ensuring IRS compliance for mid-market enterprises.",
    "targetSkills": [
      {
        "name": "Tax Accounting",
        "category": "Finance",
        "required": true,
        "importanceWeight": 1
      }
    ],
    "groundTruthBinary": 0,
    "groundTruthGraded": 0,
    "lexicalOverlapExpectation": "none",
    "groundTruthRationale": "Completely disjoint occupational domain."
  },
  {
    "id": "HELD-Q04-PAIR-1-EXACT",
    "queryId": "HELD-Q04-FULLSTACK",
    "candidateName": "Lucas Gomez",
    "candidateProfileDomain": "Software Engineering - Full-Stack Web Development",
    "category": "exact_match",
    "resumeText": "Lucas Gomez - Senior Full Stack Developer. Extensive background across full web software stack: Node.js, Express.js, React, TypeScript, PostgreSQL, and Redis. Built end-to-end e-commerce and fintech portals with REST APIs.",
    "jobId": "HELD-JOB-04-1",
    "jobTitle": "Senior Full Stack Software Engineer",
    "jobDomain": "Software Engineering",
    "jobText": "Role: Senior Full Stack Software Engineer.\nDomain: Software Engineering.\nDescription: We are hiring a Full Stack Engineer to lead full product development. Must have production experience in Node.js, Express.js, React, TypeScript, and relational SQL databases (PostgreSQL/MySQL).",
    "targetSkills": [
      {
        "name": "Node.js",
        "category": "Framework",
        "required": true,
        "importanceWeight": 1
      },
      {
        "name": "React",
        "category": "Framework",
        "required": true,
        "importanceWeight": 0.95
      },
      {
        "name": "TypeScript",
        "category": "Programming Language",
        "required": true,
        "importanceWeight": 0.9
      },
      {
        "name": "Express.js",
        "category": "Framework",
        "required": true,
        "importanceWeight": 0.85
      },
      {
        "name": "PostgreSQL",
        "category": "Database",
        "required": false,
        "importanceWeight": 0.8
      }
    ],
    "groundTruthBinary": 1,
    "groundTruthGraded": 3,
    "lexicalOverlapExpectation": "high",
    "groundTruthRationale": "Direct exact match for Lucas Gomez in Software Engineering - Full-Stack Web Development. High skill and conceptual alignment."
  },
  {
    "id": "HELD-Q04-PAIR-2-PARAPHRASE",
    "queryId": "HELD-Q04-FULLSTACK",
    "candidateName": "Lucas Gomez",
    "candidateProfileDomain": "Software Engineering - Full-Stack Web Development",
    "category": "paraphrase",
    "resumeText": "Lucas Gomez - Senior Full Stack Developer. Extensive background across full web software stack: Node.js, Express.js, React, TypeScript, PostgreSQL, and Redis. Built end-to-end e-commerce and fintech portals with REST APIs.",
    "jobId": "HELD-JOB-04-2",
    "jobTitle": "End-to-End Application Developer",
    "jobDomain": "Web Development",
    "jobText": "Role: End-to-End Application Developer.\nDomain: Web Development.\nDescription: Seeking a versatile software engineer to develop both browser consumer interfaces and server-side data persistence services. Responsible for end-to-end feature delivery, API contracting, and relational schema optimization.",
    "targetSkills": [
      {
        "name": "JavaScript",
        "category": "Programming Language",
        "required": true,
        "importanceWeight": 0.9
      },
      {
        "name": "REST API",
        "category": "Concept",
        "required": true,
        "importanceWeight": 0.9
      },
      {
        "name": "SQL",
        "category": "Database",
        "required": true,
        "importanceWeight": 0.85
      }
    ],
    "groundTruthBinary": 1,
    "groundTruthGraded": 3,
    "lexicalOverlapExpectation": "low",
    "groundTruthRationale": "Conceptual paraphrase for Lucas Gomez. Employs descriptive functional terminology with low lexical overlap."
  },
  {
    "id": "HELD-Q04-PAIR-3-PARTIAL",
    "queryId": "HELD-Q04-FULLSTACK",
    "candidateName": "Lucas Gomez",
    "candidateProfileDomain": "Software Engineering - Full-Stack Web Development",
    "category": "partial_match",
    "resumeText": "Lucas Gomez - Senior Full Stack Developer. Extensive background across full web software stack: Node.js, Express.js, React, TypeScript, PostgreSQL, and Redis. Built end-to-end e-commerce and fintech portals with REST APIs.",
    "jobId": "HELD-JOB-04-3",
    "jobTitle": "Junior HTML/CSS Email Template Coder",
    "jobDomain": "Digital Marketing",
    "jobText": "Role: Junior HTML/CSS Email Template Coder.\nDomain: Digital Marketing.\nDescription: Creating responsive email newsletter templates using HTML tables and inline CSS for marketing blast campaigns across Gmail and Outlook.",
    "targetSkills": [
      {
        "name": "HTML & CSS",
        "category": "Concept",
        "required": true,
        "importanceWeight": 1
      }
    ],
    "groundTruthBinary": 0,
    "groundTruthGraded": 1,
    "lexicalOverlapExpectation": "low",
    "groundTruthRationale": "Partial / mismatched seniority match. Candidate is overqualified or target role lacks core technical requirements."
  },
  {
    "id": "HELD-Q04-PAIR-4-HARD-NEGATIVE",
    "queryId": "HELD-Q04-FULLSTACK",
    "candidateName": "Lucas Gomez",
    "candidateProfileDomain": "Software Engineering - Full-Stack Web Development",
    "category": "hard_negative",
    "resumeText": "Lucas Gomez - Senior Full Stack Developer. Extensive background across full web software stack: Node.js, Express.js, React, TypeScript, PostgreSQL, and Redis. Built end-to-end e-commerce and fintech portals with REST APIs.",
    "jobId": "HELD-JOB-04-4",
    "jobTitle": "Timber Harvesting and Lumber Yard Manager",
    "jobDomain": "Forestry & Agriculture",
    "jobText": "Role: Timber Harvesting and Lumber Yard Manager.\nDomain: Forestry & Agriculture.\nDescription: Managing commercial timber logging operations, log stack grading, lumber yard inventory processing, and saw mill cutting safety protocols.",
    "targetSkills": [
      {
        "name": "Forestry Management",
        "category": "Agriculture",
        "required": true,
        "importanceWeight": 1
      }
    ],
    "groundTruthBinary": 0,
    "groundTruthGraded": 0,
    "lexicalOverlapExpectation": "deceptive",
    "groundTruthRationale": "Hard negative with deceptive keyword overlap or polysemous vocabulary."
  },
  {
    "id": "HELD-Q04-PAIR-5-IRRELEVANT",
    "queryId": "HELD-Q04-FULLSTACK",
    "candidateName": "Lucas Gomez",
    "candidateProfileDomain": "Software Engineering - Full-Stack Web Development",
    "category": "irrelevant",
    "resumeText": "Lucas Gomez - Senior Full Stack Developer. Extensive background across full web software stack: Node.js, Express.js, React, TypeScript, PostgreSQL, and Redis. Built end-to-end e-commerce and fintech portals with REST APIs.",
    "jobId": "HELD-JOB-04-5",
    "jobTitle": "Commercial Airline Captain (Boeing 737)",
    "jobDomain": "Aviation",
    "jobText": "Role: Commercial Airline Captain (Boeing 737).\nDomain: Aviation.\nDescription: Operating commercial scheduled passenger flights. Complying with FAA regulations, instrument flight rules, weather radar navigation, and flight crew resource management.",
    "targetSkills": [
      {
        "name": "Flight Operations",
        "category": "Aviation",
        "required": true,
        "importanceWeight": 1
      }
    ],
    "groundTruthBinary": 0,
    "groundTruthGraded": 0,
    "lexicalOverlapExpectation": "none",
    "groundTruthRationale": "Completely disjoint occupational domain."
  },
  {
    "id": "HELD-Q05-PAIR-1-EXACT",
    "queryId": "HELD-Q05-MACHINE-LEARNING",
    "candidateName": "Dr. Aris Thorne",
    "candidateProfileDomain": "Data Science & AI - Machine Learning & Deep Learning",
    "category": "exact_match",
    "resumeText": "Dr. Aris Thorne - Senior Machine Learning Engineer. PhD in Computer Science with focus on Deep Learning. Expert in PyTorch, TensorFlow, Python, NumPy, and Scikit-Learn. Deployed neural network models for computer vision and generative systems.",
    "jobId": "HELD-JOB-05-1",
    "jobTitle": "Senior Machine Learning / Deep Learning Engineer",
    "jobDomain": "Artificial Intelligence",
    "jobText": "Role: Senior Machine Learning / Deep Learning Engineer.\nDomain: Artificial Intelligence.\nDescription: Looking for a Senior ML Engineer to architect, train, and deploy deep neural network models in production. Required skills include PyTorch, TensorFlow, Python, NumPy, and deep learning architectures (CNNs, Transformers).",
    "targetSkills": [
      {
        "name": "Machine Learning",
        "category": "AI/ML",
        "required": true,
        "importanceWeight": 1
      },
      {
        "name": "Deep Learning",
        "category": "AI/ML",
        "required": true,
        "importanceWeight": 0.95
      },
      {
        "name": "PyTorch",
        "category": "AI/ML",
        "required": true,
        "importanceWeight": 0.9
      },
      {
        "name": "Python",
        "category": "Programming Language",
        "required": true,
        "importanceWeight": 0.9
      },
      {
        "name": "TensorFlow",
        "category": "AI/ML",
        "required": false,
        "importanceWeight": 0.8
      }
    ],
    "groundTruthBinary": 1,
    "groundTruthGraded": 3,
    "lexicalOverlapExpectation": "high",
    "groundTruthRationale": "Direct exact match for Dr. Aris Thorne in Data Science & AI - Machine Learning & Deep Learning. High skill and conceptual alignment."
  },
  {
    "id": "HELD-Q05-PAIR-2-PARAPHRASE",
    "queryId": "HELD-Q05-MACHINE-LEARNING",
    "candidateName": "Dr. Aris Thorne",
    "candidateProfileDomain": "Data Science & AI - Machine Learning & Deep Learning",
    "category": "paraphrase",
    "resumeText": "Dr. Aris Thorne - Senior Machine Learning Engineer. PhD in Computer Science with focus on Deep Learning. Expert in PyTorch, TensorFlow, Python, NumPy, and Scikit-Learn. Deployed neural network models for computer vision and generative systems.",
    "jobId": "HELD-JOB-05-2",
    "jobTitle": "Neural Systems & Predictive Modeling Specialist",
    "jobDomain": "Applied AI",
    "jobText": "Role: Neural Systems & Predictive Modeling Specialist.\nDomain: Applied AI.\nDescription: Seeking an applied scientist to construct statistical learning algorithms, multi-layer neural architectures, and automated feature representation pipelines. Experience training deep statistical models on large-scale tensor datasets.",
    "targetSkills": [
      {
        "name": "Python",
        "category": "Programming Language",
        "required": true,
        "importanceWeight": 0.9
      },
      {
        "name": "Machine Learning",
        "category": "AI/ML",
        "required": true,
        "importanceWeight": 0.9
      },
      {
        "name": "NumPy",
        "category": "AI/ML",
        "required": false,
        "importanceWeight": 0.8
      }
    ],
    "groundTruthBinary": 1,
    "groundTruthGraded": 3,
    "lexicalOverlapExpectation": "low",
    "groundTruthRationale": "Conceptual paraphrase for Dr. Aris Thorne. Employs descriptive functional terminology with low lexical overlap."
  },
  {
    "id": "HELD-Q05-PAIR-3-PARTIAL",
    "queryId": "HELD-Q05-MACHINE-LEARNING",
    "candidateName": "Dr. Aris Thorne",
    "candidateProfileDomain": "Data Science & AI - Machine Learning & Deep Learning",
    "category": "partial_match",
    "resumeText": "Dr. Aris Thorne - Senior Machine Learning Engineer. PhD in Computer Science with focus on Deep Learning. Expert in PyTorch, TensorFlow, Python, NumPy, and Scikit-Learn. Deployed neural network models for computer vision and generative systems.",
    "jobId": "HELD-JOB-05-3",
    "jobTitle": "Excel Data Entry Specialist",
    "jobDomain": "Administrative",
    "jobText": "Role: Excel Data Entry Specialist.\nDomain: Administrative.\nDescription: Entering numerical sales receipts and customer survey scores into Microsoft Excel spreadsheets and generating basic pie charts.",
    "targetSkills": [
      {
        "name": "Data Visualization",
        "category": "AI/ML",
        "required": true,
        "importanceWeight": 0.8
      }
    ],
    "groundTruthBinary": 0,
    "groundTruthGraded": 1,
    "lexicalOverlapExpectation": "low",
    "groundTruthRationale": "Partial / mismatched seniority match. Candidate is overqualified or target role lacks core technical requirements."
  },
  {
    "id": "HELD-Q05-PAIR-4-HARD-NEGATIVE",
    "queryId": "HELD-Q05-MACHINE-LEARNING",
    "candidateName": "Dr. Aris Thorne",
    "candidateProfileDomain": "Data Science & AI - Machine Learning & Deep Learning",
    "category": "hard_negative",
    "resumeText": "Dr. Aris Thorne - Senior Machine Learning Engineer. PhD in Computer Science with focus on Deep Learning. Expert in PyTorch, TensorFlow, Python, NumPy, and Scikit-Learn. Deployed neural network models for computer vision and generative systems.",
    "jobId": "HELD-JOB-05-4",
    "jobTitle": "Reptile Zoo Keeper & Python Herpetologist",
    "jobDomain": "Zoology",
    "jobText": "Role: Reptile Zoo Keeper & Python Herpetologist.\nDomain: Zoology.\nDescription: Caring for exotic Burmese and ball python snakes in a zoological reptile habitat. Managing python feeding schedules, humidity enclosures, and snake health monitoring.",
    "targetSkills": [
      {
        "name": "Herpetology",
        "category": "Science",
        "required": true,
        "importanceWeight": 1
      }
    ],
    "groundTruthBinary": 0,
    "groundTruthGraded": 0,
    "lexicalOverlapExpectation": "deceptive",
    "groundTruthRationale": "Hard negative with deceptive keyword overlap or polysemous vocabulary."
  },
  {
    "id": "HELD-Q05-PAIR-5-IRRELEVANT",
    "queryId": "HELD-Q05-MACHINE-LEARNING",
    "candidateName": "Dr. Aris Thorne",
    "candidateProfileDomain": "Data Science & AI - Machine Learning & Deep Learning",
    "category": "irrelevant",
    "resumeText": "Dr. Aris Thorne - Senior Machine Learning Engineer. PhD in Computer Science with focus on Deep Learning. Expert in PyTorch, TensorFlow, Python, NumPy, and Scikit-Learn. Deployed neural network models for computer vision and generative systems.",
    "jobId": "HELD-JOB-05-5",
    "jobTitle": "High School Biology and Genetics Teacher",
    "jobDomain": "Education",
    "jobText": "Role: High School Biology and Genetics Teacher.\nDomain: Education.\nDescription: Teaching secondary high school students fundamental biology, cellular mitosis, Mendelian genetics, and laboratory microscope dissection techniques.",
    "targetSkills": [
      {
        "name": "Curriculum Instruction",
        "category": "Education",
        "required": true,
        "importanceWeight": 1
      }
    ],
    "groundTruthBinary": 0,
    "groundTruthGraded": 0,
    "lexicalOverlapExpectation": "none",
    "groundTruthRationale": "Completely disjoint occupational domain."
  },
  {
    "id": "HELD-Q06-PAIR-1-EXACT",
    "queryId": "HELD-Q06-NLP",
    "candidateName": "Elena Rostova",
    "candidateProfileDomain": "Data Science & AI - Natural Language Processing",
    "category": "exact_match",
    "resumeText": "Elena Rostova - NLP Research Engineer. 5 years building language models, text summarization, Named Entity Recognition, and semantic search engines. Deep proficiency in Natural Language Processing, Python, PyTorch, Transformers, and embeddings.",
    "jobId": "HELD-JOB-06-1",
    "jobTitle": "Senior Natural Language Processing (NLP) Engineer",
    "jobDomain": "AI & Data Science",
    "jobText": "Role: Senior Natural Language Processing (NLP) Engineer.\nDomain: AI & Data Science.\nDescription: We are seeking an NLP Specialist to build semantic search, document classification, and generative AI features. Must have extensive experience in Natural Language Processing, PyTorch, Python, and modern transformer architectures.",
    "targetSkills": [
      {
        "name": "Natural Language Processing",
        "category": "AI/ML",
        "required": true,
        "importanceWeight": 1
      },
      {
        "name": "Python",
        "category": "Programming Language",
        "required": true,
        "importanceWeight": 0.95
      },
      {
        "name": "PyTorch",
        "category": "AI/ML",
        "required": true,
        "importanceWeight": 0.9
      },
      {
        "name": "Machine Learning",
        "category": "AI/ML",
        "required": true,
        "importanceWeight": 0.85
      }
    ],
    "groundTruthBinary": 1,
    "groundTruthGraded": 3,
    "lexicalOverlapExpectation": "high",
    "groundTruthRationale": "Direct exact match for Elena Rostova in Data Science & AI - Natural Language Processing. High skill and conceptual alignment."
  },
  {
    "id": "HELD-Q06-PAIR-2-PARAPHRASE",
    "queryId": "HELD-Q06-NLP",
    "candidateName": "Elena Rostova",
    "candidateProfileDomain": "Data Science & AI - Natural Language Processing",
    "category": "paraphrase",
    "resumeText": "Elena Rostova - NLP Research Engineer. 5 years building language models, text summarization, Named Entity Recognition, and semantic search engines. Deep proficiency in Natural Language Processing, Python, PyTorch, Transformers, and embeddings.",
    "jobId": "HELD-JOB-06-2",
    "jobTitle": "Computational Linguistics & Semantic Text Technologist",
    "jobDomain": "AI Research",
    "jobText": "Role: Computational Linguistics & Semantic Text Technologist.\nDomain: AI Research.\nDescription: Looking for a specialist in computational text understanding, syntactic token analysis, embedding vector representations, and contextual semantic retrieval for unstructured text corpora.",
    "targetSkills": [
      {
        "name": "Python",
        "category": "Programming Language",
        "required": true,
        "importanceWeight": 0.9
      },
      {
        "name": "Natural Language Processing",
        "category": "AI/ML",
        "required": false,
        "importanceWeight": 0.85
      }
    ],
    "groundTruthBinary": 1,
    "groundTruthGraded": 3,
    "lexicalOverlapExpectation": "low",
    "groundTruthRationale": "Conceptual paraphrase for Elena Rostova. Employs descriptive functional terminology with low lexical overlap."
  },
  {
    "id": "HELD-Q06-PAIR-3-PARTIAL",
    "queryId": "HELD-Q06-NLP",
    "candidateName": "Elena Rostova",
    "candidateProfileDomain": "Data Science & AI - Natural Language Processing",
    "category": "partial_match",
    "resumeText": "Elena Rostova - NLP Research Engineer. 5 years building language models, text summarization, Named Entity Recognition, and semantic search engines. Deep proficiency in Natural Language Processing, Python, PyTorch, Transformers, and embeddings.",
    "jobId": "HELD-JOB-06-3",
    "jobTitle": "Technical Copywriter & Document Proofreader",
    "jobDomain": "Content Publishing",
    "jobText": "Role: Technical Copywriter & Document Proofreader.\nDomain: Content Publishing.\nDescription: Proofreading software user manuals for correct English grammar, punctuation, and readability. Editing markdown documentation for clarity.",
    "targetSkills": [
      {
        "name": "Technical Writing",
        "category": "Content",
        "required": true,
        "importanceWeight": 1
      }
    ],
    "groundTruthBinary": 0,
    "groundTruthGraded": 1,
    "lexicalOverlapExpectation": "low",
    "groundTruthRationale": "Partial / mismatched seniority match. Candidate is overqualified or target role lacks core technical requirements."
  },
  {
    "id": "HELD-Q06-PAIR-4-HARD-NEGATIVE",
    "queryId": "HELD-Q06-NLP",
    "candidateName": "Elena Rostova",
    "candidateProfileDomain": "Data Science & AI - Natural Language Processing",
    "category": "hard_negative",
    "resumeText": "Elena Rostova - NLP Research Engineer. 5 years building language models, text summarization, Named Entity Recognition, and semantic search engines. Deep proficiency in Natural Language Processing, Python, PyTorch, Transformers, and embeddings.",
    "jobId": "HELD-JOB-06-4",
    "jobTitle": "Certified Speech-Language Pathologist (Therapy)",
    "jobDomain": "Healthcare Therapy",
    "jobText": "Role: Certified Speech-Language Pathologist (Therapy).\nDomain: Healthcare Therapy.\nDescription: Licensed speech-language therapist providing clinical swallowing and stuttering rehabilitation for stroke patients and children with speech articulation delays.",
    "targetSkills": [
      {
        "name": "Speech Therapy",
        "category": "Healthcare",
        "required": true,
        "importanceWeight": 1
      }
    ],
    "groundTruthBinary": 0,
    "groundTruthGraded": 0,
    "lexicalOverlapExpectation": "deceptive",
    "groundTruthRationale": "Hard negative with deceptive keyword overlap or polysemous vocabulary."
  },
  {
    "id": "HELD-Q06-PAIR-5-IRRELEVANT",
    "queryId": "HELD-Q06-NLP",
    "candidateName": "Elena Rostova",
    "candidateProfileDomain": "Data Science & AI - Natural Language Processing",
    "category": "irrelevant",
    "resumeText": "Elena Rostova - NLP Research Engineer. 5 years building language models, text summarization, Named Entity Recognition, and semantic search engines. Deep proficiency in Natural Language Processing, Python, PyTorch, Transformers, and embeddings.",
    "jobId": "HELD-JOB-06-5",
    "jobTitle": "Commercial Real Estate Property Manager",
    "jobDomain": "Real Estate",
    "jobText": "Role: Commercial Real Estate Property Manager.\nDomain: Real Estate.\nDescription: Managing commercial office leases, tenant maintenance requests, physical property security, and building operating vendor contracts.",
    "targetSkills": [
      {
        "name": "Property Management",
        "category": "Business",
        "required": true,
        "importanceWeight": 1
      }
    ],
    "groundTruthBinary": 0,
    "groundTruthGraded": 0,
    "lexicalOverlapExpectation": "none",
    "groundTruthRationale": "Completely disjoint occupational domain."
  },
  {
    "id": "HELD-Q07-PAIR-1-EXACT",
    "queryId": "HELD-Q07-DATA-ANALYST",
    "candidateName": "Siddharth Nair",
    "candidateProfileDomain": "Data Science & AI - Business Intelligence & Analytics",
    "category": "exact_match",
    "resumeText": "Siddharth Nair - Senior Data & Business Intelligence Analyst. Proficient in SQL, Python, Pandas, NumPy, Data Visualization, and relational database schema queries. Transformed complex raw transactional data into actionable business dashboards.",
    "jobId": "HELD-JOB-07-1",
    "jobTitle": "Senior Business Intelligence / Data Analyst",
    "jobDomain": "Data Analytics",
    "jobText": "Role: Senior Business Intelligence / Data Analyst.\nDomain: Data Analytics.\nDescription: Seeking a Senior Data Analyst to analyze user behavior, build executive dashboards, and run cohort retention queries. Strong proficiency in SQL, Python, Pandas, Data Visualization, and statistical reporting required.",
    "targetSkills": [
      {
        "name": "SQL",
        "category": "Database",
        "required": true,
        "importanceWeight": 1
      },
      {
        "name": "Python",
        "category": "Programming Language",
        "required": true,
        "importanceWeight": 0.9
      },
      {
        "name": "Pandas",
        "category": "AI/ML",
        "required": true,
        "importanceWeight": 0.9
      },
      {
        "name": "Data Visualization",
        "category": "AI/ML",
        "required": true,
        "importanceWeight": 0.85
      }
    ],
    "groundTruthBinary": 1,
    "groundTruthGraded": 3,
    "lexicalOverlapExpectation": "high",
    "groundTruthRationale": "Direct exact match for Siddharth Nair in Data Science & AI - Business Intelligence & Analytics. High skill and conceptual alignment."
  },
  {
    "id": "HELD-Q07-PAIR-2-PARAPHRASE",
    "queryId": "HELD-Q07-DATA-ANALYST",
    "candidateName": "Siddharth Nair",
    "candidateProfileDomain": "Data Science & AI - Business Intelligence & Analytics",
    "category": "paraphrase",
    "resumeText": "Siddharth Nair - Senior Data & Business Intelligence Analyst. Proficient in SQL, Python, Pandas, NumPy, Data Visualization, and relational database schema queries. Transformed complex raw transactional data into actionable business dashboards.",
    "jobId": "HELD-JOB-07-2",
    "jobTitle": "Quantitative Business Metrics Specialist",
    "jobDomain": "Analytics",
    "jobText": "Role: Quantitative Business Metrics Specialist.\nDomain: Analytics.\nDescription: Looking for an analyst to extract relational metric tables, compute statistical cohort distributions, perform dimensional aggregation, and build visual business intelligence reporting.",
    "targetSkills": [
      {
        "name": "SQL",
        "category": "Database",
        "required": true,
        "importanceWeight": 0.9
      },
      {
        "name": "Data Visualization",
        "category": "AI/ML",
        "required": false,
        "importanceWeight": 0.8
      }
    ],
    "groundTruthBinary": 1,
    "groundTruthGraded": 3,
    "lexicalOverlapExpectation": "low",
    "groundTruthRationale": "Conceptual paraphrase for Siddharth Nair. Employs descriptive functional terminology with low lexical overlap."
  },
  {
    "id": "HELD-Q07-PAIR-3-PARTIAL",
    "queryId": "HELD-Q07-DATA-ANALYST",
    "candidateName": "Siddharth Nair",
    "candidateProfileDomain": "Data Science & AI - Business Intelligence & Analytics",
    "category": "partial_match",
    "resumeText": "Siddharth Nair - Senior Data & Business Intelligence Analyst. Proficient in SQL, Python, Pandas, NumPy, Data Visualization, and relational database schema queries. Transformed complex raw transactional data into actionable business dashboards.",
    "jobId": "HELD-JOB-07-3",
    "jobTitle": "Manual Inventory Warehouse Clerk",
    "jobDomain": "Supply Chain",
    "jobText": "Role: Manual Inventory Warehouse Clerk.\nDomain: Supply Chain.\nDescription: Counting physical cardboard boxes on warehouse shelves and ticking paper inventory tally sheets for monthly inventory counts.",
    "targetSkills": [
      {
        "name": "Inventory Tallying",
        "category": "Logistics",
        "required": true,
        "importanceWeight": 1
      }
    ],
    "groundTruthBinary": 0,
    "groundTruthGraded": 1,
    "lexicalOverlapExpectation": "low",
    "groundTruthRationale": "Partial / mismatched seniority match. Candidate is overqualified or target role lacks core technical requirements."
  },
  {
    "id": "HELD-Q07-PAIR-4-HARD-NEGATIVE",
    "queryId": "HELD-Q07-DATA-ANALYST",
    "candidateName": "Siddharth Nair",
    "candidateProfileDomain": "Data Science & AI - Business Intelligence & Analytics",
    "category": "hard_negative",
    "resumeText": "Siddharth Nair - Senior Data & Business Intelligence Analyst. Proficient in SQL, Python, Pandas, NumPy, Data Visualization, and relational database schema queries. Transformed complex raw transactional data into actionable business dashboards.",
    "jobId": "HELD-JOB-07-4",
    "jobTitle": "Private Detective & Forensic Fraud Investigator",
    "jobDomain": "Security Investigation",
    "jobText": "Role: Private Detective & Forensic Fraud Investigator.\nDomain: Security Investigation.\nDescription: Conducting physical surveillance, background investigations, interviewing witnesses, and inspecting paper fraud trails for insurance claims.",
    "targetSkills": [
      {
        "name": "Surveillance Operations",
        "category": "Investigation",
        "required": true,
        "importanceWeight": 1
      }
    ],
    "groundTruthBinary": 0,
    "groundTruthGraded": 0,
    "lexicalOverlapExpectation": "deceptive",
    "groundTruthRationale": "Hard negative with deceptive keyword overlap or polysemous vocabulary."
  },
  {
    "id": "HELD-Q07-PAIR-5-IRRELEVANT",
    "queryId": "HELD-Q07-DATA-ANALYST",
    "candidateName": "Siddharth Nair",
    "candidateProfileDomain": "Data Science & AI - Business Intelligence & Analytics",
    "category": "irrelevant",
    "resumeText": "Siddharth Nair - Senior Data & Business Intelligence Analyst. Proficient in SQL, Python, Pandas, NumPy, Data Visualization, and relational database schema queries. Transformed complex raw transactional data into actionable business dashboards.",
    "jobId": "HELD-JOB-07-5",
    "jobTitle": "Automotive Transmission Repair Mechanic",
    "jobDomain": "Automotive Trade",
    "jobText": "Role: Automotive Transmission Repair Mechanic.\nDomain: Automotive Trade.\nDescription: Diagnosing automatic and manual gearbox faults, replacing torque converters, flushing transmission fluid, and tuning planetary gear sets in passenger vehicles.",
    "targetSkills": [
      {
        "name": "Automotive Mechanics",
        "category": "Trade",
        "required": true,
        "importanceWeight": 1
      }
    ],
    "groundTruthBinary": 0,
    "groundTruthGraded": 0,
    "lexicalOverlapExpectation": "none",
    "groundTruthRationale": "Completely disjoint occupational domain."
  },
  {
    "id": "HELD-Q08-PAIR-1-EXACT",
    "queryId": "HELD-Q08-MLOPS",
    "candidateName": "Karan Mehra",
    "candidateProfileDomain": "Data Science & AI - MLOps & Machine Learning Infrastructure",
    "category": "exact_match",
    "resumeText": "Karan Mehra - MLOps Platform Engineer. Specialized in operationalizing machine learning models. Built automated training and deployment pipelines with Docker, Kubernetes, CI/CD, Python, and AWS. Integrated model monitoring and drift detection.",
    "jobId": "HELD-JOB-08-1",
    "jobTitle": "Senior MLOps / Machine Learning Platform Engineer",
    "jobDomain": "ML Engineering",
    "jobText": "Role: Senior MLOps / Machine Learning Platform Engineer.\nDomain: ML Engineering.\nDescription: Hiring an MLOps Engineer to productionize machine learning workflows. Must have deep experience in Docker, Kubernetes, CI/CD pipelines, Python, and AWS cloud infrastructure for ML serving.",
    "targetSkills": [
      {
        "name": "Python",
        "category": "Programming Language",
        "required": true,
        "importanceWeight": 1
      },
      {
        "name": "Docker",
        "category": "Cloud/DevOps",
        "required": true,
        "importanceWeight": 0.95
      },
      {
        "name": "Kubernetes",
        "category": "Cloud/DevOps",
        "required": true,
        "importanceWeight": 0.9
      },
      {
        "name": "CI/CD",
        "category": "Cloud/DevOps",
        "required": true,
        "importanceWeight": 0.85
      },
      {
        "name": "Machine Learning",
        "category": "AI/ML",
        "required": false,
        "importanceWeight": 0.8
      }
    ],
    "groundTruthBinary": 1,
    "groundTruthGraded": 3,
    "lexicalOverlapExpectation": "high",
    "groundTruthRationale": "Direct exact match for Karan Mehra in Data Science & AI - MLOps & Machine Learning Infrastructure. High skill and conceptual alignment."
  },
  {
    "id": "HELD-Q08-PAIR-2-PARAPHRASE",
    "queryId": "HELD-Q08-MLOPS",
    "candidateName": "Karan Mehra",
    "candidateProfileDomain": "Data Science & AI - MLOps & Machine Learning Infrastructure",
    "category": "paraphrase",
    "resumeText": "Karan Mehra - MLOps Platform Engineer. Specialized in operationalizing machine learning models. Built automated training and deployment pipelines with Docker, Kubernetes, CI/CD, Python, and AWS. Integrated model monitoring and drift detection.",
    "jobId": "HELD-JOB-08-2",
    "jobTitle": "Predictive Model Deployment & Lifecycle Architect",
    "jobDomain": "Platform Operations",
    "jobText": "Role: Predictive Model Deployment & Lifecycle Architect.\nDomain: Platform Operations.\nDescription: Seeking an infrastructure engineer to manage containerized mathematical inference services, construct continuous model delivery gates, and automate model artifact registry rollouts.",
    "targetSkills": [
      {
        "name": "Docker",
        "category": "Cloud/DevOps",
        "required": false,
        "importanceWeight": 0.8
      },
      {
        "name": "Kubernetes",
        "category": "Cloud/DevOps",
        "required": false,
        "importanceWeight": 0.8
      },
      {
        "name": "Python",
        "category": "Programming Language",
        "required": true,
        "importanceWeight": 0.9
      }
    ],
    "groundTruthBinary": 1,
    "groundTruthGraded": 3,
    "lexicalOverlapExpectation": "low",
    "groundTruthRationale": "Conceptual paraphrase for Karan Mehra. Employs descriptive functional terminology with low lexical overlap."
  },
  {
    "id": "HELD-Q08-PAIR-3-PARTIAL",
    "queryId": "HELD-Q08-MLOPS",
    "candidateName": "Karan Mehra",
    "candidateProfileDomain": "Data Science & AI - MLOps & Machine Learning Infrastructure",
    "category": "partial_match",
    "resumeText": "Karan Mehra - MLOps Platform Engineer. Specialized in operationalizing machine learning models. Built automated training and deployment pipelines with Docker, Kubernetes, CI/CD, Python, and AWS. Integrated model monitoring and drift detection.",
    "jobId": "HELD-JOB-08-3",
    "jobTitle": "Data Labeling & Annotation Associate",
    "jobDomain": "Data Operations",
    "jobText": "Role: Data Labeling & Annotation Associate.\nDomain: Data Operations.\nDescription: Drawing bounding boxes around pedestrians and vehicles in images to produce labeled training data for computer vision datasets.",
    "targetSkills": [
      {
        "name": "Data Annotation",
        "category": "Operations",
        "required": true,
        "importanceWeight": 1
      }
    ],
    "groundTruthBinary": 0,
    "groundTruthGraded": 1,
    "lexicalOverlapExpectation": "low",
    "groundTruthRationale": "Partial / mismatched seniority match. Candidate is overqualified or target role lacks core technical requirements."
  },
  {
    "id": "HELD-Q08-PAIR-4-HARD-NEGATIVE",
    "queryId": "HELD-Q08-MLOPS",
    "candidateName": "Karan Mehra",
    "candidateProfileDomain": "Data Science & AI - MLOps & Machine Learning Infrastructure",
    "category": "hard_negative",
    "resumeText": "Karan Mehra - MLOps Platform Engineer. Specialized in operationalizing machine learning models. Built automated training and deployment pipelines with Docker, Kubernetes, CI/CD, Python, and AWS. Integrated model monitoring and drift detection.",
    "jobId": "HELD-JOB-08-4",
    "jobTitle": "Special Forces Military Operations Officer",
    "jobDomain": "Defense",
    "jobText": "Role: Special Forces Military Operations Officer.\nDomain: Defense.\nDescription: Planning tactical ground defense operations, reconnaissance missions, convoy security, and command center communications in high threat environments.",
    "targetSkills": [
      {
        "name": "Tactical Command",
        "category": "Military",
        "required": true,
        "importanceWeight": 1
      }
    ],
    "groundTruthBinary": 0,
    "groundTruthGraded": 0,
    "lexicalOverlapExpectation": "deceptive",
    "groundTruthRationale": "Hard negative with deceptive keyword overlap or polysemous vocabulary."
  },
  {
    "id": "HELD-Q08-PAIR-5-IRRELEVANT",
    "queryId": "HELD-Q08-MLOPS",
    "candidateName": "Karan Mehra",
    "candidateProfileDomain": "Data Science & AI - MLOps & Machine Learning Infrastructure",
    "category": "irrelevant",
    "resumeText": "Karan Mehra - MLOps Platform Engineer. Specialized in operationalizing machine learning models. Built automated training and deployment pipelines with Docker, Kubernetes, CI/CD, Python, and AWS. Integrated model monitoring and drift detection.",
    "jobId": "HELD-JOB-08-5",
    "jobTitle": "Artisan Sourdough Bakery Master",
    "jobDomain": "Food & Culinary",
    "jobText": "Role: Artisan Sourdough Bakery Master.\nDomain: Food & Culinary.\nDescription: Managing wild yeast sourdough fermentation, kneading whole grain artisan dough, operating stone deck ovens, and baking crusty baguettes.",
    "targetSkills": [
      {
        "name": "Baking & Fermentation",
        "category": "Food",
        "required": true,
        "importanceWeight": 1
      }
    ],
    "groundTruthBinary": 0,
    "groundTruthGraded": 0,
    "lexicalOverlapExpectation": "none",
    "groundTruthRationale": "Completely disjoint occupational domain."
  },
  {
    "id": "HELD-Q09-PAIR-1-EXACT",
    "queryId": "HELD-Q09-SOC-ANALYST",
    "candidateName": "Tanya Morales",
    "candidateProfileDomain": "Cybersecurity - Security Operations Center (SOC)",
    "category": "exact_match",
    "resumeText": "Tanya Morales - Senior SOC Security Analyst. 5+ years monitoring enterprise threat landscapes, SIEM incident triage, log correlation, and network intrusion detection. Strong knowledge of Linux, Authentication & Security protocols, and firewall rules.",
    "jobId": "HELD-JOB-09-1",
    "jobTitle": "Senior SOC Analyst / Threat Detection Engineer",
    "jobDomain": "Cybersecurity",
    "jobText": "Role: Senior SOC Analyst / Threat Detection Engineer.\nDomain: Cybersecurity.\nDescription: Seeking an experienced SOC Analyst to detect cyber threats, triage SIEM alerts, inspect network intrusion telemetry, and enforce Authentication & Security controls across Linux servers.",
    "targetSkills": [
      {
        "name": "Authentication & Security",
        "category": "Concept",
        "required": true,
        "importanceWeight": 1
      },
      {
        "name": "Linux",
        "category": "Tool",
        "required": true,
        "importanceWeight": 0.95
      },
      {
        "name": "Python",
        "category": "Programming Language",
        "required": false,
        "importanceWeight": 0.75
      }
    ],
    "groundTruthBinary": 1,
    "groundTruthGraded": 3,
    "lexicalOverlapExpectation": "high",
    "groundTruthRationale": "Direct exact match for Tanya Morales in Cybersecurity - Security Operations Center (SOC). High skill and conceptual alignment."
  },
  {
    "id": "HELD-Q09-PAIR-2-PARAPHRASE",
    "queryId": "HELD-Q09-SOC-ANALYST",
    "candidateName": "Tanya Morales",
    "candidateProfileDomain": "Cybersecurity - Security Operations Center (SOC)",
    "category": "paraphrase",
    "resumeText": "Tanya Morales - Senior SOC Security Analyst. 5+ years monitoring enterprise threat landscapes, SIEM incident triage, log correlation, and network intrusion detection. Strong knowledge of Linux, Authentication & Security protocols, and firewall rules.",
    "jobId": "HELD-JOB-09-2",
    "jobTitle": "Enterprise Cyber Threat Sentinel",
    "jobDomain": "Information Security",
    "jobText": "Role: Enterprise Cyber Threat Sentinel.\nDomain: Information Security.\nDescription: Looking for a security monitor to investigate anomaly alerts, inspect malicious endpoint behavior, track adversarial lateral movement, and contain unauthorized perimeter intrusions.",
    "targetSkills": [
      {
        "name": "Authentication & Security",
        "category": "Concept",
        "required": true,
        "importanceWeight": 0.9
      },
      {
        "name": "Linux",
        "category": "Tool",
        "required": false,
        "importanceWeight": 0.8
      }
    ],
    "groundTruthBinary": 1,
    "groundTruthGraded": 3,
    "lexicalOverlapExpectation": "low",
    "groundTruthRationale": "Conceptual paraphrase for Tanya Morales. Employs descriptive functional terminology with low lexical overlap."
  },
  {
    "id": "HELD-Q09-PAIR-3-PARTIAL",
    "queryId": "HELD-Q09-SOC-ANALYST",
    "candidateName": "Tanya Morales",
    "candidateProfileDomain": "Cybersecurity - Security Operations Center (SOC)",
    "category": "partial_match",
    "resumeText": "Tanya Morales - Senior SOC Security Analyst. 5+ years monitoring enterprise threat landscapes, SIEM incident triage, log correlation, and network intrusion detection. Strong knowledge of Linux, Authentication & Security protocols, and firewall rules.",
    "jobId": "HELD-JOB-09-3",
    "jobTitle": "Night Shift Building Physical Security Guard",
    "jobDomain": "Physical Security",
    "jobText": "Role: Night Shift Building Physical Security Guard.\nDomain: Physical Security.\nDescription: Patrolling commercial office premises during night hours, checking locked exterior doors, and logging employee physical badge taps at turnstiles.",
    "targetSkills": [
      {
        "name": "Facility Patrol",
        "category": "Security",
        "required": true,
        "importanceWeight": 1
      }
    ],
    "groundTruthBinary": 0,
    "groundTruthGraded": 1,
    "lexicalOverlapExpectation": "low",
    "groundTruthRationale": "Partial / mismatched seniority match. Candidate is overqualified or target role lacks core technical requirements."
  },
  {
    "id": "HELD-Q09-PAIR-4-HARD-NEGATIVE",
    "queryId": "HELD-Q09-SOC-ANALYST",
    "candidateName": "Tanya Morales",
    "candidateProfileDomain": "Cybersecurity - Security Operations Center (SOC)",
    "category": "hard_negative",
    "resumeText": "Tanya Morales - Senior SOC Security Analyst. 5+ years monitoring enterprise threat landscapes, SIEM incident triage, log correlation, and network intrusion detection. Strong knowledge of Linux, Authentication & Security protocols, and firewall rules.",
    "jobId": "HELD-JOB-09-4",
    "jobTitle": "Social Media Community Moderator",
    "jobDomain": "Content Moderation",
    "jobText": "Role: Social Media Community Moderator.\nDomain: Content Moderation.\nDescription: Monitoring public social media forums for hateful comments, offensive spam, and blocking disruptive user accounts under platform community guidelines.",
    "targetSkills": [
      {
        "name": "Content Moderation",
        "category": "Community",
        "required": true,
        "importanceWeight": 1
      }
    ],
    "groundTruthBinary": 0,
    "groundTruthGraded": 0,
    "lexicalOverlapExpectation": "deceptive",
    "groundTruthRationale": "Hard negative with deceptive keyword overlap or polysemous vocabulary."
  },
  {
    "id": "HELD-Q09-PAIR-5-IRRELEVANT",
    "queryId": "HELD-Q09-SOC-ANALYST",
    "candidateName": "Tanya Morales",
    "candidateProfileDomain": "Cybersecurity - Security Operations Center (SOC)",
    "category": "irrelevant",
    "resumeText": "Tanya Morales - Senior SOC Security Analyst. 5+ years monitoring enterprise threat landscapes, SIEM incident triage, log correlation, and network intrusion detection. Strong knowledge of Linux, Authentication & Security protocols, and firewall rules.",
    "jobId": "HELD-JOB-09-5",
    "jobTitle": "Residential Interior Designer",
    "jobDomain": "Design",
    "jobText": "Role: Residential Interior Designer.\nDomain: Design.\nDescription: Designing luxury residential living room layouts, selecting upholstery fabrics, coordinating lighting fixtures, and staging home decor.",
    "targetSkills": [
      {
        "name": "Interior Decorating",
        "category": "Design",
        "required": true,
        "importanceWeight": 1
      }
    ],
    "groundTruthBinary": 0,
    "groundTruthGraded": 0,
    "lexicalOverlapExpectation": "none",
    "groundTruthRationale": "Completely disjoint occupational domain."
  },
  {
    "id": "HELD-Q10-PAIR-1-EXACT",
    "queryId": "HELD-Q10-PEN-TESTER",
    "candidateName": "Vikram Joshi",
    "candidateProfileDomain": "Cybersecurity - Offensive Security & Penetration Testing",
    "category": "exact_match",
    "resumeText": "Vikram Joshi - Offensive Security Consultant & Ethical Hacker. Conducting authorized penetration tests against web applications, network perimeters, and cloud environments. Expertise in Linux, Python, Authentication & Security, and discovering OWASP Top 10 vulnerabilities.",
    "jobId": "HELD-JOB-10-1",
    "jobTitle": "Senior Penetration Tester / Ethical Hacker",
    "jobDomain": "Offensive Security",
    "jobText": "Role: Senior Penetration Tester / Ethical Hacker.\nDomain: Offensive Security.\nDescription: We are hiring a Senior Penetration Tester to conduct vulnerability assessments, ethical hacking, and red team engagements. Must possess deep expertise in Linux, Python scripting, Authentication & Security, and web app exploits.",
    "targetSkills": [
      {
        "name": "Authentication & Security",
        "category": "Concept",
        "required": true,
        "importanceWeight": 1
      },
      {
        "name": "Linux",
        "category": "Tool",
        "required": true,
        "importanceWeight": 0.95
      },
      {
        "name": "Python",
        "category": "Programming Language",
        "required": true,
        "importanceWeight": 0.9
      }
    ],
    "groundTruthBinary": 1,
    "groundTruthGraded": 3,
    "lexicalOverlapExpectation": "high",
    "groundTruthRationale": "Direct exact match for Vikram Joshi in Cybersecurity - Offensive Security & Penetration Testing. High skill and conceptual alignment."
  },
  {
    "id": "HELD-Q10-PAIR-2-PARAPHRASE",
    "queryId": "HELD-Q10-PEN-TESTER",
    "candidateName": "Vikram Joshi",
    "candidateProfileDomain": "Cybersecurity - Offensive Security & Penetration Testing",
    "category": "paraphrase",
    "resumeText": "Vikram Joshi - Offensive Security Consultant & Ethical Hacker. Conducting authorized penetration tests against web applications, network perimeters, and cloud environments. Expertise in Linux, Python, Authentication & Security, and discovering OWASP Top 10 vulnerabilities.",
    "jobId": "HELD-JOB-10-2",
    "jobTitle": "Adversarial Vulnerability & Exploit Evaluator",
    "jobDomain": "Security Assessment",
    "jobText": "Role: Adversarial Vulnerability & Exploit Evaluator.\nDomain: Security Assessment.\nDescription: Seeking an offensive security practitioner to simulate external threat actor attacks, uncover software security flaws, bypass defensive authorization barriers, and produce remediation advisories.",
    "targetSkills": [
      {
        "name": "Authentication & Security",
        "category": "Concept",
        "required": true,
        "importanceWeight": 0.9
      },
      {
        "name": "Linux",
        "category": "Tool",
        "required": false,
        "importanceWeight": 0.8
      }
    ],
    "groundTruthBinary": 1,
    "groundTruthGraded": 3,
    "lexicalOverlapExpectation": "low",
    "groundTruthRationale": "Conceptual paraphrase for Vikram Joshi. Employs descriptive functional terminology with low lexical overlap."
  },
  {
    "id": "HELD-Q10-PAIR-3-PARTIAL",
    "queryId": "HELD-Q10-PEN-TESTER",
    "candidateName": "Vikram Joshi",
    "candidateProfileDomain": "Cybersecurity - Offensive Security & Penetration Testing",
    "category": "partial_match",
    "resumeText": "Vikram Joshi - Offensive Security Consultant & Ethical Hacker. Conducting authorized penetration tests against web applications, network perimeters, and cloud environments. Expertise in Linux, Python, Authentication & Security, and discovering OWASP Top 10 vulnerabilities.",
    "jobId": "HELD-JOB-10-3",
    "jobTitle": "Manual Software QA Tester (Spreadsheet Checklists)",
    "jobDomain": "Quality Assurance",
    "jobText": "Role: Manual Software QA Tester (Spreadsheet Checklists).\nDomain: Quality Assurance.\nDescription: Executing manual test cases on desktop GUI applications, checking button clicks against Word doc requirements, and reporting UI typos.",
    "targetSkills": [
      {
        "name": "Testing & QA",
        "category": "Concept",
        "required": true,
        "importanceWeight": 1
      }
    ],
    "groundTruthBinary": 0,
    "groundTruthGraded": 1,
    "lexicalOverlapExpectation": "low",
    "groundTruthRationale": "Partial / mismatched seniority match. Candidate is overqualified or target role lacks core technical requirements."
  },
  {
    "id": "HELD-Q10-PAIR-4-HARD-NEGATIVE",
    "queryId": "HELD-Q10-PEN-TESTER",
    "candidateName": "Vikram Joshi",
    "candidateProfileDomain": "Cybersecurity - Offensive Security & Penetration Testing",
    "category": "hard_negative",
    "resumeText": "Vikram Joshi - Offensive Security Consultant & Ethical Hacker. Conducting authorized penetration tests against web applications, network perimeters, and cloud environments. Expertise in Linux, Python, Authentication & Security, and discovering OWASP Top 10 vulnerabilities.",
    "jobId": "HELD-JOB-10-4",
    "jobTitle": "Industrial Pressure Vessel & Leakage Tester",
    "jobDomain": "Manufacturing QA",
    "jobText": "Role: Industrial Pressure Vessel & Leakage Tester.\nDomain: Manufacturing QA.\nDescription: Testing welded steel tanks for hydraulic pressure resistance, checking pipe valve seals for gaseous leaks, and certifying boiler safety limits.",
    "targetSkills": [
      {
        "name": "Pressure Testing",
        "category": "Manufacturing",
        "required": true,
        "importanceWeight": 1
      }
    ],
    "groundTruthBinary": 0,
    "groundTruthGraded": 0,
    "lexicalOverlapExpectation": "deceptive",
    "groundTruthRationale": "Hard negative with deceptive keyword overlap or polysemous vocabulary."
  },
  {
    "id": "HELD-Q10-PAIR-5-IRRELEVANT",
    "queryId": "HELD-Q10-PEN-TESTER",
    "candidateName": "Vikram Joshi",
    "candidateProfileDomain": "Cybersecurity - Offensive Security & Penetration Testing",
    "category": "irrelevant",
    "resumeText": "Vikram Joshi - Offensive Security Consultant & Ethical Hacker. Conducting authorized penetration tests against web applications, network perimeters, and cloud environments. Expertise in Linux, Python, Authentication & Security, and discovering OWASP Top 10 vulnerabilities.",
    "jobId": "HELD-JOB-10-5",
    "jobTitle": "Equestrian Horse Trainer & Riding Instructor",
    "jobDomain": "Animal Sports",
    "jobText": "Role: Equestrian Horse Trainer & Riding Instructor.\nDomain: Animal Sports.\nDescription: Training thoroughbred jumping horses, teaching novice riders show jumping techniques, and grooming stables in equestrian centers.",
    "targetSkills": [
      {
        "name": "Equine Training",
        "category": "Sports",
        "required": true,
        "importanceWeight": 1
      }
    ],
    "groundTruthBinary": 0,
    "groundTruthGraded": 0,
    "lexicalOverlapExpectation": "none",
    "groundTruthRationale": "Completely disjoint occupational domain."
  },
  {
    "id": "HELD-Q11-PAIR-1-EXACT",
    "queryId": "HELD-Q11-CLOUD-SEC",
    "candidateName": "Nadia Chen",
    "candidateProfileDomain": "Cybersecurity - Cloud Security Architecture",
    "category": "exact_match",
    "resumeText": "Nadia Chen - Cloud Security Architect. Designing secure multi-tenant cloud environments on AWS. Specialized in IAM least privilege policies, Kubernetes pod security standards, Docker image hardening, and microservice encryption at rest and in transit.",
    "jobId": "HELD-JOB-11-1",
    "jobTitle": "Senior Cloud Security Architect",
    "jobDomain": "Cloud Security",
    "jobText": "Role: Senior Cloud Security Architect.\nDomain: Cloud Security.\nDescription: Hiring a Cloud Security Architect to harden cloud deployments. Must have deep expertise in AWS security configurations, Kubernetes container security, Docker scanning, and Authentication & Security frameworks.",
    "targetSkills": [
      {
        "name": "AWS",
        "category": "Cloud/DevOps",
        "required": true,
        "importanceWeight": 1
      },
      {
        "name": "Authentication & Security",
        "category": "Concept",
        "required": true,
        "importanceWeight": 1
      },
      {
        "name": "Kubernetes",
        "category": "Cloud/DevOps",
        "required": true,
        "importanceWeight": 0.9
      },
      {
        "name": "Docker",
        "category": "Cloud/DevOps",
        "required": false,
        "importanceWeight": 0.8
      }
    ],
    "groundTruthBinary": 1,
    "groundTruthGraded": 3,
    "lexicalOverlapExpectation": "high",
    "groundTruthRationale": "Direct exact match for Nadia Chen in Cybersecurity - Cloud Security Architecture. High skill and conceptual alignment."
  },
  {
    "id": "HELD-Q11-PAIR-2-PARAPHRASE",
    "queryId": "HELD-Q11-CLOUD-SEC",
    "candidateName": "Nadia Chen",
    "candidateProfileDomain": "Cybersecurity - Cloud Security Architecture",
    "category": "paraphrase",
    "resumeText": "Nadia Chen - Cloud Security Architect. Designing secure multi-tenant cloud environments on AWS. Specialized in IAM least privilege policies, Kubernetes pod security standards, Docker image hardening, and microservice encryption at rest and in transit.",
    "jobId": "HELD-JOB-11-2",
    "jobTitle": "Cloud Infrastructure Defense & Isolation Lead",
    "jobDomain": "Infrastructure Security",
    "jobText": "Role: Cloud Infrastructure Defense & Isolation Lead.\nDomain: Infrastructure Security.\nDescription: Seeking an architect to implement cryptographic boundaries across distributed cloud infrastructure, enforce zero-trust identity policies, and secure container runtimes against breakout exploits.",
    "targetSkills": [
      {
        "name": "AWS",
        "category": "Cloud/DevOps",
        "required": false,
        "importanceWeight": 0.8
      },
      {
        "name": "Authentication & Security",
        "category": "Concept",
        "required": true,
        "importanceWeight": 0.9
      },
      {
        "name": "System Design",
        "category": "Concept",
        "required": true,
        "importanceWeight": 0.85
      }
    ],
    "groundTruthBinary": 1,
    "groundTruthGraded": 3,
    "lexicalOverlapExpectation": "low",
    "groundTruthRationale": "Conceptual paraphrase for Nadia Chen. Employs descriptive functional terminology with low lexical overlap."
  },
  {
    "id": "HELD-Q11-PAIR-3-PARTIAL",
    "queryId": "HELD-Q11-CLOUD-SEC",
    "candidateName": "Nadia Chen",
    "candidateProfileDomain": "Cybersecurity - Cloud Security Architecture",
    "category": "partial_match",
    "resumeText": "Nadia Chen - Cloud Security Architect. Designing secure multi-tenant cloud environments on AWS. Specialized in IAM least privilege policies, Kubernetes pod security standards, Docker image hardening, and microservice encryption at rest and in transit.",
    "jobId": "HELD-JOB-11-3",
    "jobTitle": "Junior Cloud Account Billing Administrator",
    "jobDomain": "Cloud Administration",
    "jobText": "Role: Junior Cloud Account Billing Administrator.\nDomain: Cloud Administration.\nDescription: Reviewing monthly AWS utility invoices, tracking cost savings recommendations in cost explorer, and tagging unallocated resources.",
    "targetSkills": [
      {
        "name": "AWS",
        "category": "Cloud/DevOps",
        "required": true,
        "importanceWeight": 1
      }
    ],
    "groundTruthBinary": 0,
    "groundTruthGraded": 1,
    "lexicalOverlapExpectation": "low",
    "groundTruthRationale": "Partial / mismatched seniority match. Candidate is overqualified or target role lacks core technical requirements."
  },
  {
    "id": "HELD-Q11-PAIR-4-HARD-NEGATIVE",
    "queryId": "HELD-Q11-CLOUD-SEC",
    "candidateName": "Nadia Chen",
    "candidateProfileDomain": "Cybersecurity - Cloud Security Architecture",
    "category": "hard_negative",
    "resumeText": "Nadia Chen - Cloud Security Architect. Designing secure multi-tenant cloud environments on AWS. Specialized in IAM least privilege policies, Kubernetes pod security standards, Docker image hardening, and microservice encryption at rest and in transit.",
    "jobId": "HELD-JOB-11-4",
    "jobTitle": "Meteorologist & Weather Cloud Pattern Forecaster",
    "jobDomain": "Atmospheric Science",
    "jobText": "Role: Meteorologist & Weather Cloud Pattern Forecaster.\nDomain: Atmospheric Science.\nDescription: Analyzing Doppler radar feeds, tracking atmospheric cumulonimbus cloud formation, and issuing seasonal thunderstorm warnings.",
    "targetSkills": [
      {
        "name": "Meteorology",
        "category": "Science",
        "required": true,
        "importanceWeight": 1
      }
    ],
    "groundTruthBinary": 0,
    "groundTruthGraded": 0,
    "lexicalOverlapExpectation": "deceptive",
    "groundTruthRationale": "Hard negative with deceptive keyword overlap or polysemous vocabulary."
  },
  {
    "id": "HELD-Q11-PAIR-5-IRRELEVANT",
    "queryId": "HELD-Q11-CLOUD-SEC",
    "candidateName": "Nadia Chen",
    "candidateProfileDomain": "Cybersecurity - Cloud Security Architecture",
    "category": "irrelevant",
    "resumeText": "Nadia Chen - Cloud Security Architect. Designing secure multi-tenant cloud environments on AWS. Specialized in IAM least privilege policies, Kubernetes pod security standards, Docker image hardening, and microservice encryption at rest and in transit.",
    "jobId": "HELD-JOB-11-5",
    "jobTitle": "Dental Hygienist & Oral Care Specialist",
    "jobDomain": "Healthcare",
    "jobText": "Role: Dental Hygienist & Oral Care Specialist.\nDomain: Healthcare.\nDescription: Performing dental prophylaxis, ultrasonic tartar scaling, dental enamel polishing, and taking diagnostic bitewing dental x-rays.",
    "targetSkills": [
      {
        "name": "Dental Hygiene",
        "category": "Healthcare",
        "required": true,
        "importanceWeight": 1
      }
    ],
    "groundTruthBinary": 0,
    "groundTruthGraded": 0,
    "lexicalOverlapExpectation": "none",
    "groundTruthRationale": "Completely disjoint occupational domain."
  },
  {
    "id": "HELD-Q12-PAIR-1-EXACT",
    "queryId": "HELD-Q12-APPSEC",
    "candidateName": "Darius Cole",
    "candidateProfileDomain": "Cybersecurity - Application Security (AppSec)",
    "category": "exact_match",
    "resumeText": "Darius Cole - Application Security Engineer. Focus on secure software development lifecycle (SSDLC), static/dynamic code analysis (SAST/DAST), Authentication & Security, and threat modeling for Node.js, Python, and Java microservices.",
    "jobId": "HELD-JOB-12-1",
    "jobTitle": "Senior Application Security (AppSec) Engineer",
    "jobDomain": "Application Security",
    "jobText": "Role: Senior Application Security (AppSec) Engineer.\nDomain: Application Security.\nDescription: Seeking an AppSec Engineer to embed security in development. Must be skilled in code auditing, threat modeling, Authentication & Security, and fixing vulnerabilities in Node.js, Python, or Java web microservices.",
    "targetSkills": [
      {
        "name": "Authentication & Security",
        "category": "Concept",
        "required": true,
        "importanceWeight": 1
      },
      {
        "name": "Node.js",
        "category": "Framework",
        "required": true,
        "importanceWeight": 0.9
      },
      {
        "name": "Python",
        "category": "Programming Language",
        "required": true,
        "importanceWeight": 0.85
      },
      {
        "name": "Microservices",
        "category": "Concept",
        "required": false,
        "importanceWeight": 0.8
      }
    ],
    "groundTruthBinary": 1,
    "groundTruthGraded": 3,
    "lexicalOverlapExpectation": "high",
    "groundTruthRationale": "Direct exact match for Darius Cole in Cybersecurity - Application Security (AppSec). High skill and conceptual alignment."
  },
  {
    "id": "HELD-Q12-PAIR-2-PARAPHRASE",
    "queryId": "HELD-Q12-APPSEC",
    "candidateName": "Darius Cole",
    "candidateProfileDomain": "Cybersecurity - Application Security (AppSec)",
    "category": "paraphrase",
    "resumeText": "Darius Cole - Application Security Engineer. Focus on secure software development lifecycle (SSDLC), static/dynamic code analysis (SAST/DAST), Authentication & Security, and threat modeling for Node.js, Python, and Java microservices.",
    "jobId": "HELD-JOB-12-2",
    "jobTitle": "Secure Code Lifecycle & Software Assurance Specialist",
    "jobDomain": "AppSec",
    "jobText": "Role: Secure Code Lifecycle & Software Assurance Specialist.\nDomain: AppSec.\nDescription: Looking for a software engineer to audit source repositories for security vulnerabilities, implement automated security scanning in pull requests, and enforce cryptographic session hygiene.",
    "targetSkills": [
      {
        "name": "Authentication & Security",
        "category": "Concept",
        "required": true,
        "importanceWeight": 0.9
      },
      {
        "name": "Testing & QA",
        "category": "Concept",
        "required": true,
        "importanceWeight": 0.85
      }
    ],
    "groundTruthBinary": 1,
    "groundTruthGraded": 3,
    "lexicalOverlapExpectation": "low",
    "groundTruthRationale": "Conceptual paraphrase for Darius Cole. Employs descriptive functional terminology with low lexical overlap."
  },
  {
    "id": "HELD-Q12-PAIR-3-PARTIAL",
    "queryId": "HELD-Q12-APPSEC",
    "candidateName": "Darius Cole",
    "candidateProfileDomain": "Cybersecurity - Application Security (AppSec)",
    "category": "partial_match",
    "resumeText": "Darius Cole - Application Security Engineer. Focus on secure software development lifecycle (SSDLC), static/dynamic code analysis (SAST/DAST), Authentication & Security, and threat modeling for Node.js, Python, and Java microservices.",
    "jobId": "HELD-JOB-12-3",
    "jobTitle": "Junior Technical Documentation Writer",
    "jobDomain": "Technical Writing",
    "jobText": "Role: Junior Technical Documentation Writer.\nDomain: Technical Writing.\nDescription: Writing markdown user manuals for internal developer tools and formatting API documentation in Git repositories.",
    "targetSkills": [
      {
        "name": "Git",
        "category": "Tool",
        "required": true,
        "importanceWeight": 0.9
      }
    ],
    "groundTruthBinary": 0,
    "groundTruthGraded": 1,
    "lexicalOverlapExpectation": "low",
    "groundTruthRationale": "Partial / mismatched seniority match. Candidate is overqualified or target role lacks core technical requirements."
  },
  {
    "id": "HELD-Q12-PAIR-4-HARD-NEGATIVE",
    "queryId": "HELD-Q12-APPSEC",
    "candidateName": "Darius Cole",
    "candidateProfileDomain": "Cybersecurity - Application Security (AppSec)",
    "category": "hard_negative",
    "resumeText": "Darius Cole - Application Security Engineer. Focus on secure software development lifecycle (SSDLC), static/dynamic code analysis (SAST/DAST), Authentication & Security, and threat modeling for Node.js, Python, and Java microservices.",
    "jobId": "HELD-JOB-12-4",
    "jobTitle": "Mobile Phone Repair & Screen Replacement Technician",
    "jobDomain": "Electronics Repair",
    "jobText": "Role: Mobile Phone Repair & Screen Replacement Technician.\nDomain: Electronics Repair.\nDescription: Disassembling cracked smartphone displays, soldering charging ports, replacing lithium-ion batteries, and testing touchscreen digitizers.",
    "targetSkills": [
      {
        "name": "Hardware Repair",
        "category": "Trade",
        "required": true,
        "importanceWeight": 1
      }
    ],
    "groundTruthBinary": 0,
    "groundTruthGraded": 0,
    "lexicalOverlapExpectation": "deceptive",
    "groundTruthRationale": "Hard negative with deceptive keyword overlap or polysemous vocabulary."
  },
  {
    "id": "HELD-Q12-PAIR-5-IRRELEVANT",
    "queryId": "HELD-Q12-APPSEC",
    "candidateName": "Darius Cole",
    "candidateProfileDomain": "Cybersecurity - Application Security (AppSec)",
    "category": "irrelevant",
    "resumeText": "Darius Cole - Application Security Engineer. Focus on secure software development lifecycle (SSDLC), static/dynamic code analysis (SAST/DAST), Authentication & Security, and threat modeling for Node.js, Python, and Java microservices.",
    "jobId": "HELD-JOB-12-5",
    "jobTitle": "Landscape Architect & Public Park Designer",
    "jobDomain": "Landscape Architecture",
    "jobText": "Role: Landscape Architect & Public Park Designer.\nDomain: Landscape Architecture.\nDescription: Planning public municipal botanical gardens, designing drought-tolerant irrigation systems, and selecting indigenous flowering trees.",
    "targetSkills": [
      {
        "name": "Landscape Design",
        "category": "Architecture",
        "required": true,
        "importanceWeight": 1
      }
    ],
    "groundTruthBinary": 0,
    "groundTruthGraded": 0,
    "lexicalOverlapExpectation": "none",
    "groundTruthRationale": "Completely disjoint occupational domain."
  },
  {
    "id": "HELD-Q13-PAIR-1-EXACT",
    "queryId": "HELD-Q13-TECH-PM",
    "candidateName": "Ananya Sharma",
    "candidateProfileDomain": "Business & Product - Technical Product Management",
    "category": "exact_match",
    "resumeText": "Ananya Sharma - Senior Technical Product Manager. 7+ years guiding SaaS products from inception to scale. Strong technical literacy in System Design, REST API specifications, Agile product discovery, and SQL data queries.",
    "jobId": "HELD-JOB-13-1",
    "jobTitle": "Senior Technical Product Manager (SaaS Platform)",
    "jobDomain": "Product Management",
    "jobText": "Role: Senior Technical Product Manager (SaaS Platform).\nDomain: Product Management.\nDescription: Hiring a Technical Product Manager to lead platform initiatives. Requires strong experience in Agile roadmaps, System Design evaluation, writing detailed REST API technical specs, and running SQL analytics.",
    "targetSkills": [
      {
        "name": "System Design",
        "category": "Concept",
        "required": true,
        "importanceWeight": 1
      },
      {
        "name": "REST API",
        "category": "Concept",
        "required": true,
        "importanceWeight": 0.9
      },
      {
        "name": "SQL",
        "category": "Database",
        "required": true,
        "importanceWeight": 0.85
      }
    ],
    "groundTruthBinary": 1,
    "groundTruthGraded": 3,
    "lexicalOverlapExpectation": "high",
    "groundTruthRationale": "Direct exact match for Ananya Sharma in Business & Product - Technical Product Management. High skill and conceptual alignment."
  },
  {
    "id": "HELD-Q13-PAIR-2-PARAPHRASE",
    "queryId": "HELD-Q13-TECH-PM",
    "candidateName": "Ananya Sharma",
    "candidateProfileDomain": "Business & Product - Technical Product Management",
    "category": "paraphrase",
    "resumeText": "Ananya Sharma - Senior Technical Product Manager. 7+ years guiding SaaS products from inception to scale. Strong technical literacy in System Design, REST API specifications, Agile product discovery, and SQL data queries.",
    "jobId": "HELD-JOB-13-2",
    "jobTitle": "Software Solution Strategy & Feature Definition Lead",
    "jobDomain": "Product Leadership",
    "jobText": "Role: Software Solution Strategy & Feature Definition Lead.\nDomain: Product Leadership.\nDescription: Seeking a product strategist to translate business growth goals into technical architecture specs, define engineering deliverables, balance technical debt, and analyze product telemetry.",
    "targetSkills": [
      {
        "name": "System Design",
        "category": "Concept",
        "required": true,
        "importanceWeight": 0.9
      },
      {
        "name": "SQL",
        "category": "Database",
        "required": false,
        "importanceWeight": 0.8
      }
    ],
    "groundTruthBinary": 1,
    "groundTruthGraded": 3,
    "lexicalOverlapExpectation": "low",
    "groundTruthRationale": "Conceptual paraphrase for Ananya Sharma. Employs descriptive functional terminology with low lexical overlap."
  },
  {
    "id": "HELD-Q13-PAIR-3-PARTIAL",
    "queryId": "HELD-Q13-TECH-PM",
    "candidateName": "Ananya Sharma",
    "candidateProfileDomain": "Business & Product - Technical Product Management",
    "category": "partial_match",
    "resumeText": "Ananya Sharma - Senior Technical Product Manager. 7+ years guiding SaaS products from inception to scale. Strong technical literacy in System Design, REST API specifications, Agile product discovery, and SQL data queries.",
    "jobId": "HELD-JOB-13-3",
    "jobTitle": "Office Administrative Project Secretary",
    "jobDomain": "Administration",
    "jobText": "Role: Office Administrative Project Secretary.\nDomain: Administration.\nDescription: Scheduling conference room calendars, ordering office coffee supplies, and taking meeting minutes in paper notebooks.",
    "targetSkills": [
      {
        "name": "Office Scheduling",
        "category": "Admin",
        "required": true,
        "importanceWeight": 1
      }
    ],
    "groundTruthBinary": 0,
    "groundTruthGraded": 1,
    "lexicalOverlapExpectation": "low",
    "groundTruthRationale": "Partial / mismatched seniority match. Candidate is overqualified or target role lacks core technical requirements."
  },
  {
    "id": "HELD-Q13-PAIR-4-HARD-NEGATIVE",
    "queryId": "HELD-Q13-TECH-PM",
    "candidateName": "Ananya Sharma",
    "candidateProfileDomain": "Business & Product - Technical Product Management",
    "category": "hard_negative",
    "resumeText": "Ananya Sharma - Senior Technical Product Manager. 7+ years guiding SaaS products from inception to scale. Strong technical literacy in System Design, REST API specifications, Agile product discovery, and SQL data queries.",
    "jobId": "HELD-JOB-13-4",
    "jobTitle": "Factory Assembly Line Shift Supervisor",
    "jobDomain": "Manufacturing",
    "jobText": "Role: Factory Assembly Line Shift Supervisor.\nDomain: Manufacturing.\nDescription: Managing factory floor workers packing consumer electronics into cardboard cartons on an automated conveyor line.",
    "targetSkills": [
      {
        "name": "Assembly Line Operations",
        "category": "Manufacturing",
        "required": true,
        "importanceWeight": 1
      }
    ],
    "groundTruthBinary": 0,
    "groundTruthGraded": 0,
    "lexicalOverlapExpectation": "deceptive",
    "groundTruthRationale": "Hard negative with deceptive keyword overlap or polysemous vocabulary."
  },
  {
    "id": "HELD-Q13-PAIR-5-IRRELEVANT",
    "queryId": "HELD-Q13-TECH-PM",
    "candidateName": "Ananya Sharma",
    "candidateProfileDomain": "Business & Product - Technical Product Management",
    "category": "irrelevant",
    "resumeText": "Ananya Sharma - Senior Technical Product Manager. 7+ years guiding SaaS products from inception to scale. Strong technical literacy in System Design, REST API specifications, Agile product discovery, and SQL data queries.",
    "jobId": "HELD-JOB-13-5",
    "jobTitle": "Commercial Sea Vessel Harbor Pilot",
    "jobDomain": "Maritime Navigation",
    "jobText": "Role: Commercial Sea Vessel Harbor Pilot.\nDomain: Maritime Navigation.\nDescription: Guiding large container freight ships into coastal port harbors, coordinating with tugboats, and navigating tidal channels.",
    "targetSkills": [
      {
        "name": "Maritime Navigation",
        "category": "Maritime",
        "required": true,
        "importanceWeight": 1
      }
    ],
    "groundTruthBinary": 0,
    "groundTruthGraded": 0,
    "lexicalOverlapExpectation": "none",
    "groundTruthRationale": "Completely disjoint occupational domain."
  },
  {
    "id": "HELD-Q14-PAIR-1-EXACT",
    "queryId": "HELD-Q14-SCRUM-MASTER",
    "candidateName": "Marcus Brody",
    "candidateProfileDomain": "Business & Product - Agile Coaching & Scrum Leadership",
    "category": "exact_match",
    "resumeText": "Marcus Brody - Agile Coach & Certified Scrum Master. Guided 15+ engineering squads across sprint cadences, backlog grooming, retrospective root cause analysis, and removing development blockers in software engineering teams.",
    "jobId": "HELD-JOB-14-1",
    "jobTitle": "Senior Scrum Master / Agile Delivery Lead",
    "jobDomain": "Agile Management",
    "jobText": "Role: Senior Scrum Master / Agile Delivery Lead.\nDomain: Agile Management.\nDescription: Looking for a Senior Scrum Master to facilitate sprint planning, daily standups, and retrospective ceremonies for multi-functional software engineering teams.",
    "targetSkills": [
      {
        "name": "Testing & QA",
        "category": "Concept",
        "required": false,
        "importanceWeight": 0.7
      }
    ],
    "groundTruthBinary": 1,
    "groundTruthGraded": 3,
    "lexicalOverlapExpectation": "high",
    "groundTruthRationale": "Direct exact match for Marcus Brody in Business & Product - Agile Coaching & Scrum Leadership. High skill and conceptual alignment."
  },
  {
    "id": "HELD-Q14-PAIR-2-PARAPHRASE",
    "queryId": "HELD-Q14-SCRUM-MASTER",
    "candidateName": "Marcus Brody",
    "candidateProfileDomain": "Business & Product - Agile Coaching & Scrum Leadership",
    "category": "paraphrase",
    "resumeText": "Marcus Brody - Agile Coach & Certified Scrum Master. Guided 15+ engineering squads across sprint cadences, backlog grooming, retrospective root cause analysis, and removing development blockers in software engineering teams.",
    "jobId": "HELD-JOB-14-2",
    "jobTitle": "Engineering Process & Delivery Facilitator",
    "jobDomain": "Delivery Management",
    "jobText": "Role: Engineering Process & Delivery Facilitator.\nDomain: Delivery Management.\nDescription: Seeking a facilitator to optimize iterative team delivery workflows, eliminate organizational impediments, foster continuous improvement retrospectives, and track team velocity.",
    "targetSkills": [
      {
        "name": "System Design",
        "category": "Concept",
        "required": false,
        "importanceWeight": 0.6
      }
    ],
    "groundTruthBinary": 1,
    "groundTruthGraded": 3,
    "lexicalOverlapExpectation": "low",
    "groundTruthRationale": "Conceptual paraphrase for Marcus Brody. Employs descriptive functional terminology with low lexical overlap."
  },
  {
    "id": "HELD-Q14-PAIR-3-PARTIAL",
    "queryId": "HELD-Q14-SCRUM-MASTER",
    "candidateName": "Marcus Brody",
    "candidateProfileDomain": "Business & Product - Agile Coaching & Scrum Leadership",
    "category": "partial_match",
    "resumeText": "Marcus Brody - Agile Coach & Certified Scrum Master. Guided 15+ engineering squads across sprint cadences, backlog grooming, retrospective root cause analysis, and removing development blockers in software engineering teams.",
    "jobId": "HELD-JOB-14-3",
    "jobTitle": "Entry Level Ticket Logger",
    "jobDomain": "Operations",
    "jobText": "Role: Entry Level Ticket Logger.\nDomain: Operations.\nDescription: Receiving customer complaints over email and copying the customer phone number into an Excel sheet.",
    "targetSkills": [
      {
        "name": "Ticket Entry",
        "category": "Operations",
        "required": true,
        "importanceWeight": 1
      }
    ],
    "groundTruthBinary": 0,
    "groundTruthGraded": 1,
    "lexicalOverlapExpectation": "low",
    "groundTruthRationale": "Partial / mismatched seniority match. Candidate is overqualified or target role lacks core technical requirements."
  },
  {
    "id": "HELD-Q14-PAIR-4-HARD-NEGATIVE",
    "queryId": "HELD-Q14-SCRUM-MASTER",
    "candidateName": "Marcus Brody",
    "candidateProfileDomain": "Business & Product - Agile Coaching & Scrum Leadership",
    "category": "hard_negative",
    "resumeText": "Marcus Brody - Agile Coach & Certified Scrum Master. Guided 15+ engineering squads across sprint cadences, backlog grooming, retrospective root cause analysis, and removing development blockers in software engineering teams.",
    "jobId": "HELD-JOB-14-4",
    "jobTitle": "Martial Arts Karate Master & Dojo Instructor",
    "jobDomain": "Martial Arts",
    "jobText": "Role: Martial Arts Karate Master & Dojo Instructor.\nDomain: Martial Arts.\nDescription: Teaching black belt karate kata, sparring techniques, and discipline to youth martial arts students in a community dojo.",
    "targetSkills": [
      {
        "name": "Martial Arts",
        "category": "Sports",
        "required": true,
        "importanceWeight": 1
      }
    ],
    "groundTruthBinary": 0,
    "groundTruthGraded": 0,
    "lexicalOverlapExpectation": "deceptive",
    "groundTruthRationale": "Hard negative with deceptive keyword overlap or polysemous vocabulary."
  },
  {
    "id": "HELD-Q14-PAIR-5-IRRELEVANT",
    "queryId": "HELD-Q14-SCRUM-MASTER",
    "candidateName": "Marcus Brody",
    "candidateProfileDomain": "Business & Product - Agile Coaching & Scrum Leadership",
    "category": "irrelevant",
    "resumeText": "Marcus Brody - Agile Coach & Certified Scrum Master. Guided 15+ engineering squads across sprint cadences, backlog grooming, retrospective root cause analysis, and removing development blockers in software engineering teams.",
    "jobId": "HELD-JOB-14-5",
    "jobTitle": "Veterinary Small Animal Surgeon",
    "jobDomain": "Veterinary Medicine",
    "jobText": "Role: Veterinary Small Animal Surgeon.\nDomain: Veterinary Medicine.\nDescription: Performing soft tissue orthopedic surgeries, administering anesthesia, and treating fractured limbs on canine and feline pets.",
    "targetSkills": [
      {
        "name": "Veterinary Surgery",
        "category": "Medicine",
        "required": true,
        "importanceWeight": 1
      }
    ],
    "groundTruthBinary": 0,
    "groundTruthGraded": 0,
    "lexicalOverlapExpectation": "none",
    "groundTruthRationale": "Completely disjoint occupational domain."
  },
  {
    "id": "HELD-Q15-PAIR-1-EXACT",
    "queryId": "HELD-Q15-DATA-PRODUCT",
    "candidateName": "Pooja Reddy",
    "candidateProfileDomain": "Business & Product - Data Product Management",
    "category": "exact_match",
    "resumeText": "Pooja Reddy - Data Product Manager. Bridging data engineering, analytics, and business stakeholders. Experienced in SQL, Data Visualization, System Design, building experimentation platforms, and launching automated analytics reporting.",
    "jobId": "HELD-JOB-15-1",
    "jobTitle": "Lead Data Product Manager",
    "jobDomain": "Product Management",
    "jobText": "Role: Lead Data Product Manager.\nDomain: Product Management.\nDescription: We are seeking a Data Product Manager to oversee internal data platform products, data warehouse governance, SQL analytics instrumentation, and executive visualization reporting.",
    "targetSkills": [
      {
        "name": "SQL",
        "category": "Database",
        "required": true,
        "importanceWeight": 1
      },
      {
        "name": "Data Visualization",
        "category": "AI/ML",
        "required": true,
        "importanceWeight": 0.9
      },
      {
        "name": "System Design",
        "category": "Concept",
        "required": true,
        "importanceWeight": 0.85
      }
    ],
    "groundTruthBinary": 1,
    "groundTruthGraded": 3,
    "lexicalOverlapExpectation": "high",
    "groundTruthRationale": "Direct exact match for Pooja Reddy in Business & Product - Data Product Management. High skill and conceptual alignment."
  },
  {
    "id": "HELD-Q15-PAIR-2-PARAPHRASE",
    "queryId": "HELD-Q15-DATA-PRODUCT",
    "candidateName": "Pooja Reddy",
    "candidateProfileDomain": "Business & Product - Data Product Management",
    "category": "paraphrase",
    "resumeText": "Pooja Reddy - Data Product Manager. Bridging data engineering, analytics, and business stakeholders. Experienced in SQL, Data Visualization, System Design, building experimentation platforms, and launching automated analytics reporting.",
    "jobId": "HELD-JOB-15-2",
    "jobTitle": "Analytics Platform & Information Assets Director",
    "jobDomain": "Data Leadership",
    "jobText": "Role: Analytics Platform & Information Assets Director.\nDomain: Data Leadership.\nDescription: Looking for a product leader to direct data warehouse access tiers, design quantitative experimentation workflows, and deliver trusted analytical data assets to business teams.",
    "targetSkills": [
      {
        "name": "SQL",
        "category": "Database",
        "required": true,
        "importanceWeight": 0.85
      },
      {
        "name": "Data Visualization",
        "category": "AI/ML",
        "required": false,
        "importanceWeight": 0.75
      }
    ],
    "groundTruthBinary": 1,
    "groundTruthGraded": 3,
    "lexicalOverlapExpectation": "low",
    "groundTruthRationale": "Conceptual paraphrase for Pooja Reddy. Employs descriptive functional terminology with low lexical overlap."
  },
  {
    "id": "HELD-Q15-PAIR-3-PARTIAL",
    "queryId": "HELD-Q15-DATA-PRODUCT",
    "candidateName": "Pooja Reddy",
    "candidateProfileDomain": "Business & Product - Data Product Management",
    "category": "partial_match",
    "resumeText": "Pooja Reddy - Data Product Manager. Bridging data engineering, analytics, and business stakeholders. Experienced in SQL, Data Visualization, System Design, building experimentation platforms, and launching automated analytics reporting.",
    "jobId": "HELD-JOB-15-3",
    "jobTitle": "Paper Filing Clerk",
    "jobDomain": "Office Administration",
    "jobText": "Role: Paper Filing Clerk.\nDomain: Office Administration.\nDescription: Organizing paper manila folders alphabetically in metal filing cabinets and shredding obsolete paper invoices.",
    "targetSkills": [
      {
        "name": "Filing",
        "category": "Admin",
        "required": true,
        "importanceWeight": 1
      }
    ],
    "groundTruthBinary": 0,
    "groundTruthGraded": 1,
    "lexicalOverlapExpectation": "low",
    "groundTruthRationale": "Partial / mismatched seniority match. Candidate is overqualified or target role lacks core technical requirements."
  },
  {
    "id": "HELD-Q15-PAIR-4-HARD-NEGATIVE",
    "queryId": "HELD-Q15-DATA-PRODUCT",
    "candidateName": "Pooja Reddy",
    "candidateProfileDomain": "Business & Product - Data Product Management",
    "category": "hard_negative",
    "resumeText": "Pooja Reddy - Data Product Manager. Bridging data engineering, analytics, and business stakeholders. Experienced in SQL, Data Visualization, System Design, building experimentation platforms, and launching automated analytics reporting.",
    "jobId": "HELD-JOB-15-4",
    "jobTitle": "Retail Grocery Store Assistant Produce Manager",
    "jobDomain": "Retail Management",
    "jobText": "Role: Retail Grocery Store Assistant Produce Manager.\nDomain: Retail Management.\nDescription: Ordering crates of fresh apples and bananas, inspecting perishable fruit quality, and stocking produce display shelves in supermarkets.",
    "targetSkills": [
      {
        "name": "Produce Merchandising",
        "category": "Retail",
        "required": true,
        "importanceWeight": 1
      }
    ],
    "groundTruthBinary": 0,
    "groundTruthGraded": 0,
    "lexicalOverlapExpectation": "deceptive",
    "groundTruthRationale": "Hard negative with deceptive keyword overlap or polysemous vocabulary."
  },
  {
    "id": "HELD-Q15-PAIR-5-IRRELEVANT",
    "queryId": "HELD-Q15-DATA-PRODUCT",
    "candidateName": "Pooja Reddy",
    "candidateProfileDomain": "Business & Product - Data Product Management",
    "category": "irrelevant",
    "resumeText": "Pooja Reddy - Data Product Manager. Bridging data engineering, analytics, and business stakeholders. Experienced in SQL, Data Visualization, System Design, building experimentation platforms, and launching automated analytics reporting.",
    "jobId": "HELD-JOB-15-5",
    "jobTitle": "Geotechnical Soil & Rock Drilling Technician",
    "jobDomain": "Mining & Geology",
    "jobText": "Role: Geotechnical Soil & Rock Drilling Technician.\nDomain: Mining & Geology.\nDescription: Operating diamond core drilling rigs to extract subterranean granite core samples for geological foundation stability studies.",
    "targetSkills": [
      {
        "name": "Core Drilling",
        "category": "Geology",
        "required": true,
        "importanceWeight": 1
      }
    ],
    "groundTruthBinary": 0,
    "groundTruthGraded": 0,
    "lexicalOverlapExpectation": "none",
    "groundTruthRationale": "Completely disjoint occupational domain."
  },
  {
    "id": "HELD-Q16-PAIR-1-EXACT",
    "queryId": "HELD-Q16-BIZ-OPS",
    "candidateName": "Christian Bauer",
    "candidateProfileDomain": "Business & Product - Business Operations & Systems",
    "category": "exact_match",
    "resumeText": "Christian Bauer - Business Operations & Systems Analyst. Specialized in automating business processes, cross-system data reconciliation using SQL, Python scripting, and optimizing operational workflows.",
    "jobId": "HELD-JOB-16-1",
    "jobTitle": "Senior Business Operations & Systems Specialist",
    "jobDomain": "Business Operations",
    "jobText": "Role: Senior Business Operations & Systems Specialist.\nDomain: Business Operations.\nDescription: Hiring a Business Operations Analyst to audit revenue workflows, query transactional databases using SQL, build Python operational automations, and eliminate workflow bottlenecks.",
    "targetSkills": [
      {
        "name": "SQL",
        "category": "Database",
        "required": true,
        "importanceWeight": 1
      },
      {
        "name": "Python",
        "category": "Programming Language",
        "required": true,
        "importanceWeight": 0.9
      }
    ],
    "groundTruthBinary": 1,
    "groundTruthGraded": 3,
    "lexicalOverlapExpectation": "high",
    "groundTruthRationale": "Direct exact match for Christian Bauer in Business & Product - Business Operations & Systems. High skill and conceptual alignment."
  },
  {
    "id": "HELD-Q16-PAIR-2-PARAPHRASE",
    "queryId": "HELD-Q16-BIZ-OPS",
    "candidateName": "Christian Bauer",
    "candidateProfileDomain": "Business & Product - Business Operations & Systems",
    "category": "paraphrase",
    "resumeText": "Christian Bauer - Business Operations & Systems Analyst. Specialized in automating business processes, cross-system data reconciliation using SQL, Python scripting, and optimizing operational workflows.",
    "jobId": "HELD-JOB-16-2",
    "jobTitle": "Corporate Workflow & Efficiency Engineer",
    "jobDomain": "Operations Engineering",
    "jobText": "Role: Corporate Workflow & Efficiency Engineer.\nDomain: Operations Engineering.\nDescription: Seeking an analyst to streamline organizational workflows, execute relational database queries for reconciliation, and design automated operational task dispatching.",
    "targetSkills": [
      {
        "name": "SQL",
        "category": "Database",
        "required": true,
        "importanceWeight": 0.85
      }
    ],
    "groundTruthBinary": 1,
    "groundTruthGraded": 3,
    "lexicalOverlapExpectation": "low",
    "groundTruthRationale": "Conceptual paraphrase for Christian Bauer. Employs descriptive functional terminology with low lexical overlap."
  },
  {
    "id": "HELD-Q16-PAIR-3-PARTIAL",
    "queryId": "HELD-Q16-BIZ-OPS",
    "candidateName": "Christian Bauer",
    "candidateProfileDomain": "Business & Product - Business Operations & Systems",
    "category": "partial_match",
    "resumeText": "Christian Bauer - Business Operations & Systems Analyst. Specialized in automating business processes, cross-system data reconciliation using SQL, Python scripting, and optimizing operational workflows.",
    "jobId": "HELD-JOB-16-3",
    "jobTitle": "Front Desk Receptionist",
    "jobDomain": "Hospitality",
    "jobText": "Role: Front Desk Receptionist.\nDomain: Hospitality.\nDescription: Greeting visitors in office lobby, handing out visitor adhesive name tags, and answering incoming landline telephone calls.",
    "targetSkills": [
      {
        "name": "Visitor Hospitality",
        "category": "Admin",
        "required": true,
        "importanceWeight": 1
      }
    ],
    "groundTruthBinary": 0,
    "groundTruthGraded": 1,
    "lexicalOverlapExpectation": "low",
    "groundTruthRationale": "Partial / mismatched seniority match. Candidate is overqualified or target role lacks core technical requirements."
  },
  {
    "id": "HELD-Q16-PAIR-4-HARD-NEGATIVE",
    "queryId": "HELD-Q16-BIZ-OPS",
    "candidateName": "Christian Bauer",
    "candidateProfileDomain": "Business & Product - Business Operations & Systems",
    "category": "hard_negative",
    "resumeText": "Christian Bauer - Business Operations & Systems Analyst. Specialized in automating business processes, cross-system data reconciliation using SQL, Python scripting, and optimizing operational workflows.",
    "jobId": "HELD-JOB-16-4",
    "jobTitle": "General Surgery Operating Room Nurse",
    "jobDomain": "Surgical Medicine",
    "jobText": "Role: General Surgery Operating Room Nurse.\nDomain: Surgical Medicine.\nDescription: Sterilizing surgical scalpels and retractors in hospital operating rooms, assisting surgeons during abdominal appendectomies, and monitoring patient oxygen saturation.",
    "targetSkills": [
      {
        "name": "Surgical Nursing",
        "category": "Medicine",
        "required": true,
        "importanceWeight": 1
      }
    ],
    "groundTruthBinary": 0,
    "groundTruthGraded": 0,
    "lexicalOverlapExpectation": "deceptive",
    "groundTruthRationale": "Hard negative with deceptive keyword overlap or polysemous vocabulary."
  },
  {
    "id": "HELD-Q16-PAIR-5-IRRELEVANT",
    "queryId": "HELD-Q16-BIZ-OPS",
    "candidateName": "Christian Bauer",
    "candidateProfileDomain": "Business & Product - Business Operations & Systems",
    "category": "irrelevant",
    "resumeText": "Christian Bauer - Business Operations & Systems Analyst. Specialized in automating business processes, cross-system data reconciliation using SQL, Python scripting, and optimizing operational workflows.",
    "jobId": "HELD-JOB-16-5",
    "jobTitle": "Antique Furniture Wood Restoration Artisan",
    "jobDomain": "Crafts",
    "jobText": "Role: Antique Furniture Wood Restoration Artisan.\nDomain: Crafts.\nDescription: Stripping decayed varnish from 19th-century mahogany armoires, applying French polish shellac, and hand-carving replacement chair spindles.",
    "targetSkills": [
      {
        "name": "Wood Restoration",
        "category": "Crafts",
        "required": true,
        "importanceWeight": 1
      }
    ],
    "groundTruthBinary": 0,
    "groundTruthGraded": 0,
    "lexicalOverlapExpectation": "none",
    "groundTruthRationale": "Completely disjoint occupational domain."
  },
  {
    "id": "HELD-Q17-PAIR-1-EXACT",
    "queryId": "HELD-Q17-EMBEDDED",
    "candidateName": "Alexander Novak",
    "candidateProfileDomain": "Systems Engineering - Embedded Systems & Firmware",
    "category": "exact_match",
    "resumeText": "Alexander Novak - Senior Embedded Firmware Engineer. 8+ years developing low-level systems in C, C++, and Python. Expert in microcontrollers, real-time operating systems, memory management, and hardware communication protocols (SPI, I2C, CAN).",
    "jobId": "HELD-JOB-17-1",
    "jobTitle": "Senior Embedded Firmware Engineer",
    "jobDomain": "Embedded Systems",
    "jobText": "Role: Senior Embedded Firmware Engineer.\nDomain: Embedded Systems.\nDescription: Looking for a Senior Firmware Engineer to write bare-metal and RTOS code in C and C++. Must have hands-on experience in microcontroller peripherals, low-level memory management, and Python test automation.",
    "targetSkills": [
      {
        "name": "C++",
        "category": "Programming Language",
        "required": true,
        "importanceWeight": 1
      },
      {
        "name": "Python",
        "category": "Programming Language",
        "required": true,
        "importanceWeight": 0.85
      },
      {
        "name": "Linux",
        "category": "Tool",
        "required": false,
        "importanceWeight": 0.8
      }
    ],
    "groundTruthBinary": 1,
    "groundTruthGraded": 3,
    "lexicalOverlapExpectation": "high",
    "groundTruthRationale": "Direct exact match for Alexander Novak in Systems Engineering - Embedded Systems & Firmware. High skill and conceptual alignment."
  },
  {
    "id": "HELD-Q17-PAIR-2-PARAPHRASE",
    "queryId": "HELD-Q17-EMBEDDED",
    "candidateName": "Alexander Novak",
    "candidateProfileDomain": "Systems Engineering - Embedded Systems & Firmware",
    "category": "paraphrase",
    "resumeText": "Alexander Novak - Senior Embedded Firmware Engineer. 8+ years developing low-level systems in C, C++, and Python. Expert in microcontrollers, real-time operating systems, memory management, and hardware communication protocols (SPI, I2C, CAN).",
    "jobId": "HELD-JOB-17-2",
    "jobTitle": "Microcontroller Low-Level Code Architect",
    "jobDomain": "Hardware Software",
    "jobText": "Role: Microcontroller Low-Level Code Architect.\nDomain: Hardware Software.\nDescription: Seeking an engineer to author real-time deterministic software for silicon microprocessors, interface with register-level hardware buses, and manage constrained microchip RAM limits.",
    "targetSkills": [
      {
        "name": "C++",
        "category": "Programming Language",
        "required": true,
        "importanceWeight": 0.9
      }
    ],
    "groundTruthBinary": 1,
    "groundTruthGraded": 3,
    "lexicalOverlapExpectation": "low",
    "groundTruthRationale": "Conceptual paraphrase for Alexander Novak. Employs descriptive functional terminology with low lexical overlap."
  },
  {
    "id": "HELD-Q17-PAIR-3-PARTIAL",
    "queryId": "HELD-Q17-EMBEDDED",
    "candidateName": "Alexander Novak",
    "candidateProfileDomain": "Systems Engineering - Embedded Systems & Firmware",
    "category": "partial_match",
    "resumeText": "Alexander Novak - Senior Embedded Firmware Engineer. 8+ years developing low-level systems in C, C++, and Python. Expert in microcontrollers, real-time operating systems, memory management, and hardware communication protocols (SPI, I2C, CAN).",
    "jobId": "HELD-JOB-17-3",
    "jobTitle": "Automobile Tire Pressure Gauge Inspector",
    "jobDomain": "Automotive Maintenance",
    "jobText": "Role: Automobile Tire Pressure Gauge Inspector.\nDomain: Automotive Maintenance.\nDescription: Checking pneumatic tire pressure using handheld brass pressure gauges and filling passenger car tires with compressed air at service stations.",
    "targetSkills": [
      {
        "name": "Tire Inflation",
        "category": "Automotive",
        "required": true,
        "importanceWeight": 1
      }
    ],
    "groundTruthBinary": 0,
    "groundTruthGraded": 1,
    "lexicalOverlapExpectation": "low",
    "groundTruthRationale": "Partial / mismatched seniority match. Candidate is overqualified or target role lacks core technical requirements."
  },
  {
    "id": "HELD-Q17-PAIR-4-HARD-NEGATIVE",
    "queryId": "HELD-Q17-EMBEDDED",
    "candidateName": "Alexander Novak",
    "candidateProfileDomain": "Systems Engineering - Embedded Systems & Firmware",
    "category": "hard_negative",
    "resumeText": "Alexander Novak - Senior Embedded Firmware Engineer. 8+ years developing low-level systems in C, C++, and Python. Expert in microcontrollers, real-time operating systems, memory management, and hardware communication protocols (SPI, I2C, CAN).",
    "jobId": "HELD-JOB-17-4",
    "jobTitle": "Professional Coffee Barista & Java Shop Manager",
    "jobDomain": "Food & Beverage",
    "jobText": "Role: Professional Coffee Barista & Java Shop Manager.\nDomain: Food & Beverage.\nDescription: Managing a busy artisan coffee bar. Pulling double espresso shots from espresso machines, steaming silky oat milk foam, and grinding single-origin Ethiopian coffee beans.",
    "targetSkills": [
      {
        "name": "Espresso Brewing",
        "category": "Food",
        "required": true,
        "importanceWeight": 1
      }
    ],
    "groundTruthBinary": 0,
    "groundTruthGraded": 0,
    "lexicalOverlapExpectation": "deceptive",
    "groundTruthRationale": "Hard negative with deceptive keyword overlap or polysemous vocabulary."
  },
  {
    "id": "HELD-Q17-PAIR-5-IRRELEVANT",
    "queryId": "HELD-Q17-EMBEDDED",
    "candidateName": "Alexander Novak",
    "candidateProfileDomain": "Systems Engineering - Embedded Systems & Firmware",
    "category": "irrelevant",
    "resumeText": "Alexander Novak - Senior Embedded Firmware Engineer. 8+ years developing low-level systems in C, C++, and Python. Expert in microcontrollers, real-time operating systems, memory management, and hardware communication protocols (SPI, I2C, CAN).",
    "jobId": "HELD-JOB-17-5",
    "jobTitle": "Fine Jewelry Diamond Gemologist",
    "jobDomain": "Gemology",
    "jobText": "Role: Fine Jewelry Diamond Gemologist.\nDomain: Gemology.\nDescription: Inspecting raw cut diamonds under binocular microscopes, grading clarity inclusions, evaluating color saturation, and issuing GIA certificates.",
    "targetSkills": [
      {
        "name": "Diamond Grading",
        "category": "Gemology",
        "required": true,
        "importanceWeight": 1
      }
    ],
    "groundTruthBinary": 0,
    "groundTruthGraded": 0,
    "lexicalOverlapExpectation": "none",
    "groundTruthRationale": "Completely disjoint occupational domain."
  },
  {
    "id": "HELD-Q18-PAIR-1-EXACT",
    "queryId": "HELD-Q18-GAME-DEV",
    "candidateName": "Liam Sterling",
    "candidateProfileDomain": "Systems Engineering - Game Development & Graphics",
    "category": "exact_match",
    "resumeText": "Liam Sterling - Senior Game Engine & 3D Graphics Engineer. Built real-time rendering pipelines and physics simulation in C++, Data Structures & Algorithms, and modern graphics shaders. Passionate about frame rate optimization.",
    "jobId": "HELD-JOB-18-1",
    "jobTitle": "Senior Game Engine C++ Programmer",
    "jobDomain": "Game Development",
    "jobText": "Role: Senior Game Engine C++ Programmer.\nDomain: Game Development.\nDescription: Seeking a Senior Game Programmer to engineer gameplay mechanics and real-time graphics in C++. Requires deep proficiency in 3D mathematics, Data Structures & Algorithms, and frame rate optimization.",
    "targetSkills": [
      {
        "name": "C++",
        "category": "Programming Language",
        "required": true,
        "importanceWeight": 1
      },
      {
        "name": "Data Structures & Algorithms",
        "category": "Concept",
        "required": true,
        "importanceWeight": 0.95
      }
    ],
    "groundTruthBinary": 1,
    "groundTruthGraded": 3,
    "lexicalOverlapExpectation": "high",
    "groundTruthRationale": "Direct exact match for Liam Sterling in Systems Engineering - Game Development & Graphics. High skill and conceptual alignment."
  },
  {
    "id": "HELD-Q18-PAIR-2-PARAPHRASE",
    "queryId": "HELD-Q18-GAME-DEV",
    "candidateName": "Liam Sterling",
    "candidateProfileDomain": "Systems Engineering - Game Development & Graphics",
    "category": "paraphrase",
    "resumeText": "Liam Sterling - Senior Game Engine & 3D Graphics Engineer. Built real-time rendering pipelines and physics simulation in C++, Data Structures & Algorithms, and modern graphics shaders. Passionate about frame rate optimization.",
    "jobId": "HELD-JOB-18-2",
    "jobTitle": "Interactive 3D Virtual Worlds Architect",
    "jobDomain": "Interactive Simulation",
    "jobText": "Role: Interactive 3D Virtual Worlds Architect.\nDomain: Interactive Simulation.\nDescription: Looking for a programmer to construct interactive real-time spatial simulations, optimize multi-threaded viewport rendering loops, and build low-latency player state replication.",
    "targetSkills": [
      {
        "name": "C++",
        "category": "Programming Language",
        "required": true,
        "importanceWeight": 0.9
      }
    ],
    "groundTruthBinary": 1,
    "groundTruthGraded": 3,
    "lexicalOverlapExpectation": "low",
    "groundTruthRationale": "Conceptual paraphrase for Liam Sterling. Employs descriptive functional terminology with low lexical overlap."
  },
  {
    "id": "HELD-Q18-PAIR-3-PARTIAL",
    "queryId": "HELD-Q18-GAME-DEV",
    "candidateName": "Liam Sterling",
    "candidateProfileDomain": "Systems Engineering - Game Development & Graphics",
    "category": "partial_match",
    "resumeText": "Liam Sterling - Senior Game Engine & 3D Graphics Engineer. Built real-time rendering pipelines and physics simulation in C++, Data Structures & Algorithms, and modern graphics shaders. Passionate about frame rate optimization.",
    "jobId": "HELD-JOB-18-3",
    "jobTitle": "Video Game Store Sales Associate",
    "jobDomain": "Retail Sales",
    "jobText": "Role: Video Game Store Sales Associate.\nDomain: Retail Sales.\nDescription: Selling pre-owned game console cartridges and Blu-ray discs to retail customers in shopping malls.",
    "targetSkills": [
      {
        "name": "Retail Cashiering",
        "category": "Retail",
        "required": true,
        "importanceWeight": 1
      }
    ],
    "groundTruthBinary": 0,
    "groundTruthGraded": 1,
    "lexicalOverlapExpectation": "low",
    "groundTruthRationale": "Partial / mismatched seniority match. Candidate is overqualified or target role lacks core technical requirements."
  },
  {
    "id": "HELD-Q18-PAIR-4-HARD-NEGATIVE",
    "queryId": "HELD-Q18-GAME-DEV",
    "candidateName": "Liam Sterling",
    "candidateProfileDomain": "Systems Engineering - Game Development & Graphics",
    "category": "hard_negative",
    "resumeText": "Liam Sterling - Senior Game Engine & 3D Graphics Engineer. Built real-time rendering pipelines and physics simulation in C++, Data Structures & Algorithms, and modern graphics shaders. Passionate about frame rate optimization.",
    "jobId": "HELD-JOB-18-4",
    "jobTitle": "Wildlife Park Safari Game Warden",
    "jobDomain": "Wildlife Conservation",
    "jobText": "Role: Wildlife Park Safari Game Warden.\nDomain: Wildlife Conservation.\nDescription: Protecting wild rhinos and elephants from illegal poachers, conducting 4x4 bush patrols, and maintaining wildlife reserve fencing.",
    "targetSkills": [
      {
        "name": "Anti-Poaching Patrol",
        "category": "Conservation",
        "required": true,
        "importanceWeight": 1
      }
    ],
    "groundTruthBinary": 0,
    "groundTruthGraded": 0,
    "lexicalOverlapExpectation": "deceptive",
    "groundTruthRationale": "Hard negative with deceptive keyword overlap or polysemous vocabulary."
  },
  {
    "id": "HELD-Q18-PAIR-5-IRRELEVANT",
    "queryId": "HELD-Q18-GAME-DEV",
    "candidateName": "Liam Sterling",
    "candidateProfileDomain": "Systems Engineering - Game Development & Graphics",
    "category": "irrelevant",
    "resumeText": "Liam Sterling - Senior Game Engine & 3D Graphics Engineer. Built real-time rendering pipelines and physics simulation in C++, Data Structures & Algorithms, and modern graphics shaders. Passionate about frame rate optimization.",
    "jobId": "HELD-JOB-18-5",
    "jobTitle": "Municipal Water Quality Chemical Inspector",
    "jobDomain": "Public Works",
    "jobText": "Role: Municipal Water Quality Chemical Inspector.\nDomain: Public Works.\nDescription: Sampling municipal reservoir drinking water, measuring parts-per-million chlorine residual, and testing for coliform bacterial contamination.",
    "targetSkills": [
      {
        "name": "Water Quality Testing",
        "category": "Public Works",
        "required": true,
        "importanceWeight": 1
      }
    ],
    "groundTruthBinary": 0,
    "groundTruthGraded": 0,
    "lexicalOverlapExpectation": "none",
    "groundTruthRationale": "Completely disjoint occupational domain."
  },
  {
    "id": "HELD-Q19-PAIR-1-EXACT",
    "queryId": "HELD-Q19-DBA",
    "candidateName": "Fatima Al-Mansoor",
    "candidateProfileDomain": "Systems Engineering - Database Administration (DBA)",
    "category": "exact_match",
    "resumeText": "Fatima Al-Mansoor - Senior Database Administrator (DBA). 9+ years managing enterprise PostgreSQL, MySQL, and Redis databases. Specialized in high availability replication, query index tuning, automated disaster recovery, and SQL security.",
    "jobId": "HELD-JOB-19-1",
    "jobTitle": "Senior Database Administrator (PostgreSQL & MySQL)",
    "jobDomain": "Database Engineering",
    "jobText": "Role: Senior Database Administrator (PostgreSQL & MySQL).\nDomain: Database Engineering.\nDescription: Hiring a Senior DBA to maintain high-availability database clusters. Extensive experience in PostgreSQL, MySQL, Redis, query performance optimization, and SQL disaster recovery required.",
    "targetSkills": [
      {
        "name": "PostgreSQL",
        "category": "Database",
        "required": true,
        "importanceWeight": 1
      },
      {
        "name": "MySQL",
        "category": "Database",
        "required": true,
        "importanceWeight": 0.95
      },
      {
        "name": "SQL",
        "category": "Database",
        "required": true,
        "importanceWeight": 0.9
      },
      {
        "name": "Redis",
        "category": "Database",
        "required": false,
        "importanceWeight": 0.8
      }
    ],
    "groundTruthBinary": 1,
    "groundTruthGraded": 3,
    "lexicalOverlapExpectation": "high",
    "groundTruthRationale": "Direct exact match for Fatima Al-Mansoor in Systems Engineering - Database Administration (DBA). High skill and conceptual alignment."
  },
  {
    "id": "HELD-Q19-PAIR-2-PARAPHRASE",
    "queryId": "HELD-Q19-DBA",
    "candidateName": "Fatima Al-Mansoor",
    "candidateProfileDomain": "Systems Engineering - Database Administration (DBA)",
    "category": "paraphrase",
    "resumeText": "Fatima Al-Mansoor - Senior Database Administrator (DBA). 9+ years managing enterprise PostgreSQL, MySQL, and Redis databases. Specialized in high availability replication, query index tuning, automated disaster recovery, and SQL security.",
    "jobId": "HELD-JOB-19-2",
    "jobTitle": "Relational Storage Reliability & Tuning Engineer",
    "jobDomain": "Data Storage",
    "jobText": "Role: Relational Storage Reliability & Tuning Engineer.\nDomain: Data Storage.\nDescription: Seeking an infrastructure engineer to manage relational persistence clusters, eliminate query lock contention, execute partition maintenance, and ensure zero-data-loss failover.",
    "targetSkills": [
      {
        "name": "PostgreSQL",
        "category": "Database",
        "required": false,
        "importanceWeight": 0.85
      },
      {
        "name": "SQL",
        "category": "Database",
        "required": true,
        "importanceWeight": 0.9
      }
    ],
    "groundTruthBinary": 1,
    "groundTruthGraded": 3,
    "lexicalOverlapExpectation": "low",
    "groundTruthRationale": "Conceptual paraphrase for Fatima Al-Mansoor. Employs descriptive functional terminology with low lexical overlap."
  },
  {
    "id": "HELD-Q19-PAIR-3-PARTIAL",
    "queryId": "HELD-Q19-DBA",
    "candidateName": "Fatima Al-Mansoor",
    "candidateProfileDomain": "Systems Engineering - Database Administration (DBA)",
    "category": "partial_match",
    "resumeText": "Fatima Al-Mansoor - Senior Database Administrator (DBA). 9+ years managing enterprise PostgreSQL, MySQL, and Redis databases. Specialized in high availability replication, query index tuning, automated disaster recovery, and SQL security.",
    "jobId": "HELD-JOB-19-3",
    "jobTitle": "Library Book Shelving Assistant",
    "jobDomain": "Library Services",
    "jobText": "Role: Library Book Shelving Assistant.\nDomain: Library Services.\nDescription: Returning returned hardcover library books to wooden bookshelves according to the Dewey Decimal classification system.",
    "targetSkills": [
      {
        "name": "Book Shelving",
        "category": "Library",
        "required": true,
        "importanceWeight": 1
      }
    ],
    "groundTruthBinary": 0,
    "groundTruthGraded": 1,
    "lexicalOverlapExpectation": "low",
    "groundTruthRationale": "Partial / mismatched seniority match. Candidate is overqualified or target role lacks core technical requirements."
  },
  {
    "id": "HELD-Q19-PAIR-4-HARD-NEGATIVE",
    "queryId": "HELD-Q19-DBA",
    "candidateName": "Fatima Al-Mansoor",
    "candidateProfileDomain": "Systems Engineering - Database Administration (DBA)",
    "category": "hard_negative",
    "resumeText": "Fatima Al-Mansoor - Senior Database Administrator (DBA). 9+ years managing enterprise PostgreSQL, MySQL, and Redis databases. Specialized in high availability replication, query index tuning, automated disaster recovery, and SQL security.",
    "jobId": "HELD-JOB-19-4",
    "jobTitle": "Pharmaceutical Laboratory Data Archivist",
    "jobDomain": "Pharma Administration",
    "jobText": "Role: Pharmaceutical Laboratory Data Archivist.\nDomain: Pharma Administration.\nDescription: Scanning handwritten chemical synthesis lab notebooks into PDF microfilms and indexing paper binder folders in medical storage archives.",
    "targetSkills": [
      {
        "name": "Document Archival",
        "category": "Pharma",
        "required": true,
        "importanceWeight": 1
      }
    ],
    "groundTruthBinary": 0,
    "groundTruthGraded": 0,
    "lexicalOverlapExpectation": "deceptive",
    "groundTruthRationale": "Hard negative with deceptive keyword overlap or polysemous vocabulary."
  },
  {
    "id": "HELD-Q19-PAIR-5-IRRELEVANT",
    "queryId": "HELD-Q19-DBA",
    "candidateName": "Fatima Al-Mansoor",
    "candidateProfileDomain": "Systems Engineering - Database Administration (DBA)",
    "category": "irrelevant",
    "resumeText": "Fatima Al-Mansoor - Senior Database Administrator (DBA). 9+ years managing enterprise PostgreSQL, MySQL, and Redis databases. Specialized in high availability replication, query index tuning, automated disaster recovery, and SQL security.",
    "jobId": "HELD-JOB-19-5",
    "jobTitle": "Commercial Roofer & Slate Tile Installer",
    "jobDomain": "Construction Trade",
    "jobText": "Role: Commercial Roofer & Slate Tile Installer.\nDomain: Construction Trade.\nDescription: Tearing off damaged bitumen asphalt roofing felt, installing vapor barriers, and nailing natural slate tiles onto steep commercial roofs.",
    "targetSkills": [
      {
        "name": "Roofing Installation",
        "category": "Construction",
        "required": true,
        "importanceWeight": 1
      }
    ],
    "groundTruthBinary": 0,
    "groundTruthGraded": 0,
    "lexicalOverlapExpectation": "none",
    "groundTruthRationale": "Completely disjoint occupational domain."
  },
  {
    "id": "HELD-Q20-PAIR-1-EXACT",
    "queryId": "HELD-Q20-MOBILE",
    "candidateName": "Chloe Dubois",
    "candidateProfileDomain": "Software Engineering - Mobile Applications",
    "category": "exact_match",
    "resumeText": "Chloe Dubois - Senior Mobile Application Developer. Built consumer-facing iOS and Android applications. Specialized in React Native, TypeScript, React, REST API integration, and mobile UI/UX performance optimization.",
    "jobId": "HELD-JOB-20-1",
    "jobTitle": "Senior Mobile App Developer (React Native & TypeScript)",
    "jobDomain": "Mobile Development",
    "jobText": "Role: Senior Mobile App Developer (React Native & TypeScript).\nDomain: Mobile Development.\nDescription: Looking for a Senior Mobile Developer to build cross-platform iOS and Android applications using React Native, TypeScript, React, and REST APIs.",
    "targetSkills": [
      {
        "name": "React",
        "category": "Framework",
        "required": true,
        "importanceWeight": 1
      },
      {
        "name": "TypeScript",
        "category": "Programming Language",
        "required": true,
        "importanceWeight": 0.95
      },
      {
        "name": "REST API",
        "category": "Concept",
        "required": true,
        "importanceWeight": 0.85
      },
      {
        "name": "JavaScript",
        "category": "Programming Language",
        "required": false,
        "importanceWeight": 0.8
      }
    ],
    "groundTruthBinary": 1,
    "groundTruthGraded": 3,
    "lexicalOverlapExpectation": "high",
    "groundTruthRationale": "Direct exact match for Chloe Dubois in Software Engineering - Mobile Applications. High skill and conceptual alignment."
  },
  {
    "id": "HELD-Q20-PAIR-2-PARAPHRASE",
    "queryId": "HELD-Q20-MOBILE",
    "candidateName": "Chloe Dubois",
    "candidateProfileDomain": "Software Engineering - Mobile Applications",
    "category": "paraphrase",
    "resumeText": "Chloe Dubois - Senior Mobile Application Developer. Built consumer-facing iOS and Android applications. Specialized in React Native, TypeScript, React, REST API integration, and mobile UI/UX performance optimization.",
    "jobId": "HELD-JOB-20-2",
    "jobTitle": "Handheld Device User Journey Engineer",
    "jobDomain": "Mobile Experience",
    "jobText": "Role: Handheld Device User Journey Engineer.\nDomain: Mobile Experience.\nDescription: Seeking a software engineer to build intuitive touchscreen interfaces on mobile operating systems, optimize handheld battery and frame budgets, and integrate asynchronous backend endpoints.",
    "targetSkills": [
      {
        "name": "React",
        "category": "Framework",
        "required": false,
        "importanceWeight": 0.8
      },
      {
        "name": "REST API",
        "category": "Concept",
        "required": true,
        "importanceWeight": 0.85
      }
    ],
    "groundTruthBinary": 1,
    "groundTruthGraded": 3,
    "lexicalOverlapExpectation": "low",
    "groundTruthRationale": "Conceptual paraphrase for Chloe Dubois. Employs descriptive functional terminology with low lexical overlap."
  },
  {
    "id": "HELD-Q20-PAIR-3-PARTIAL",
    "queryId": "HELD-Q20-MOBILE",
    "candidateName": "Chloe Dubois",
    "candidateProfileDomain": "Software Engineering - Mobile Applications",
    "category": "partial_match",
    "resumeText": "Chloe Dubois - Senior Mobile Application Developer. Built consumer-facing iOS and Android applications. Specialized in React Native, TypeScript, React, REST API integration, and mobile UI/UX performance optimization.",
    "jobId": "HELD-JOB-20-3",
    "jobTitle": "Cellular Phone Retail Sales Representative",
    "jobDomain": "Telecommunications",
    "jobText": "Role: Cellular Phone Retail Sales Representative.\nDomain: Telecommunications.\nDescription: Selling mobile phone monthly billing plans and explaining trade-in discounts to walk-in retail store customers.",
    "targetSkills": [
      {
        "name": "Retail Sales",
        "category": "Sales",
        "required": true,
        "importanceWeight": 1
      }
    ],
    "groundTruthBinary": 0,
    "groundTruthGraded": 1,
    "lexicalOverlapExpectation": "low",
    "groundTruthRationale": "Partial / mismatched seniority match. Candidate is overqualified or target role lacks core technical requirements."
  },
  {
    "id": "HELD-Q20-PAIR-4-HARD-NEGATIVE",
    "queryId": "HELD-Q20-MOBILE",
    "candidateName": "Chloe Dubois",
    "candidateProfileDomain": "Software Engineering - Mobile Applications",
    "category": "hard_negative",
    "resumeText": "Chloe Dubois - Senior Mobile Application Developer. Built consumer-facing iOS and Android applications. Specialized in React Native, TypeScript, React, REST API integration, and mobile UI/UX performance optimization.",
    "jobId": "HELD-JOB-20-4",
    "jobTitle": "Mobile Food Truck Operator & Taco Cook",
    "jobDomain": "Mobile Catering",
    "jobText": "Role: Mobile Food Truck Operator & Taco Cook.\nDomain: Mobile Catering.\nDescription: Driving a commercial mobile food truck to street festivals, preparing Mexican street tacos on a flat top grill, and serving hungry patrons.",
    "targetSkills": [
      {
        "name": "Food Truck Cooking",
        "category": "Food",
        "required": true,
        "importanceWeight": 1
      }
    ],
    "groundTruthBinary": 0,
    "groundTruthGraded": 0,
    "lexicalOverlapExpectation": "deceptive",
    "groundTruthRationale": "Hard negative with deceptive keyword overlap or polysemous vocabulary."
  },
  {
    "id": "HELD-Q20-PAIR-5-IRRELEVANT",
    "queryId": "HELD-Q20-MOBILE",
    "candidateName": "Chloe Dubois",
    "candidateProfileDomain": "Software Engineering - Mobile Applications",
    "category": "irrelevant",
    "resumeText": "Chloe Dubois - Senior Mobile Application Developer. Built consumer-facing iOS and Android applications. Specialized in React Native, TypeScript, React, REST API integration, and mobile UI/UX performance optimization.",
    "jobId": "HELD-JOB-20-5",
    "jobTitle": "Certified Public Notary & Loan Signing Agent",
    "jobDomain": "Legal Services",
    "jobText": "Role: Certified Public Notary & Loan Signing Agent.\nDomain: Legal Services.\nDescription: Verifying photo identification, administering legal oaths, and witnessing mortgage deed signatures with an official embossed notary stamp.",
    "targetSkills": [
      {
        "name": "Notarial Verification",
        "category": "Legal",
        "required": true,
        "importanceWeight": 1
      }
    ],
    "groundTruthBinary": 0,
    "groundTruthGraded": 0,
    "lexicalOverlapExpectation": "none",
    "groundTruthRationale": "Completely disjoint occupational domain."
  }
];
