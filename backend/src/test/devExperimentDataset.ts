/**
 * Development Experimentation Dataset
 *
 * PROVENANCE & ISOLATION NOTICE:
 * This development dataset is strictly separate from the 100-pair held-out benchmark.
 * It is used for hypothesis testing, parameter validation, and regression debugging
 * without contaminating or overfitting to the held-out dataset.
 *
 * Contains exactly 25 pairs (5 per category):
 * - 5 Exact Matches
 * - 5 Paraphrases
 * - 5 Partial Matches
 * - 5 Hard Negatives
 * - 5 Irrelevant Pairs
 */

export interface DevExperimentPair {
  id: string;
  category: 'exact_match' | 'paraphrase' | 'partial_match' | 'hard_negative' | 'irrelevant';
  candidateName: string;
  candidateRole: string;
  resumeText: string;
  jobTitle: string;
  jobText: string;
  targetSkills: { name: string; category?: string; required: boolean; importanceWeight: number }[];
  groundTruthBinary: 0 | 1;
  groundTruthGraded: 0 | 1 | 2 | 3;
  notes: string;
}

export const devExperimentDataset: DevExperimentPair[] = [
  // =================================================================================================
  // CATEGORY 1: EXACT MATCHES (5 PAIRS)
  // =================================================================================================
  {
    id: 'DEV-AGILE-01-EXACT',
    category: 'exact_match',
    candidateName: 'Rachel Green',
    candidateRole: 'Agile Coach & Scrum Master',
    resumeText: 'Certified Scrum Master (CSM) and Agile Coach with 7 years leading sprint planning, daily standups, backlog refinement, sprint reviews, and retrospective ceremonies for enterprise software squads. Skilled in Jira, Confluence, and Agile coaching.',
    jobTitle: 'Senior Scrum Master',
    jobText: 'We are seeking a Senior Scrum Master to facilitate sprint cadences, manage Jira sprint boards, run retrospectives, and foster continuous improvement across three agile development teams.',
    targetSkills: [
      { name: 'Scrum', required: true, importanceWeight: 1.0 },
      { name: 'Agile', required: true, importanceWeight: 1.0 },
      { name: 'Sprint Planning', required: true, importanceWeight: 0.9 },
    ],
    groundTruthBinary: 1,
    groundTruthGraded: 3,
    notes: 'Direct exact match for Scrum Master with newly added Agile ontology.',
  },
  {
    id: 'DEV-PROD-01-EXACT',
    category: 'exact_match',
    candidateName: 'Sanjay Patel',
    candidateRole: 'Lead Product Manager',
    resumeText: 'Principal Product Manager with 8 years driving B2B SaaS roadmaps. Proven expertise in product discovery, user research, backlog grooming, A/B testing, and cross-functional stakeholder management. Partnered with engineering and design.',
    jobTitle: 'Senior Product Manager - Core Platform',
    jobText: 'Looking for a Senior Product Manager to own product requirements (PRDs), run quantitative A/B testing experiments, lead user research sessions, and coordinate with engineering teams.',
    targetSkills: [
      { name: 'Product Management', required: true, importanceWeight: 1.0 },
      { name: 'User Research', required: true, importanceWeight: 0.9 },
      { name: 'A/B Testing', required: false, importanceWeight: 0.8 },
      { name: 'Stakeholder Management', required: false, importanceWeight: 0.8 },
    ],
    groundTruthBinary: 1,
    groundTruthGraded: 3,
    notes: 'Validates Product Management skill ontology expansion.',
  },
  {
    id: 'DEV-ITIL-01-EXACT',
    category: 'exact_match',
    candidateName: 'Fiona MacLeod',
    candidateRole: 'IT Service Delivery Manager',
    resumeText: 'ITIL v4 certified Service Delivery Manager with deep background in incident management, problem management, change enablement, and SLA compliance across enterprise IT operations.',
    jobTitle: 'ITSM Incident & Change Manager',
    jobText: 'Hiring an IT Service Management lead to govern ITIL processes, oversee change approval boards (CAB), and manage root-cause investigations for major incidents.',
    targetSkills: [
      { name: 'ITIL', required: true, importanceWeight: 1.0 },
      { name: 'Business Analysis', required: false, importanceWeight: 0.7 },
    ],
    groundTruthBinary: 1,
    groundTruthGraded: 3,
    notes: 'Validates ITIL ontology addition.',
  },
  {
    id: 'DEV-SEC-01-EXACT',
    category: 'exact_match',
    candidateName: 'Zack Morris',
    candidateRole: 'Cloud Security Architect',
    resumeText: 'Cloud Security Engineer with 6 years designing zero-trust cloud architectures. Expert in AWS IAM policies, role-based access control (RBAC), multi-cloud security posture, SIEM threat monitoring, and container security.',
    jobTitle: 'Senior Cloud Security Architect',
    jobText: 'Join us to design enterprise cloud security controls, configure strict IAM access policies, oversee SIEM integration, and lead threat modeling across AWS and Kubernetes.',
    targetSkills: [
      { name: 'Cloud Security', required: true, importanceWeight: 1.0 },
      { name: 'IAM', required: true, importanceWeight: 0.9 },
      { name: 'SIEM', required: false, importanceWeight: 0.8 },
      { name: 'AWS', required: true, importanceWeight: 0.85 },
    ],
    groundTruthBinary: 1,
    groundTruthGraded: 3,
    notes: 'Validates Cloud Security, IAM, and SIEM ontology additions.',
  },
  {
    id: 'DEV-SPARSE-02-ALIGNED',
    category: 'exact_match',
    candidateName: 'Derek Shaw',
    candidateRole: 'React Frontend Developer',
    resumeText: 'Frontend Developer with 4 years building interactive web UI components using React, Redux, and modern JavaScript. Strong background in component state management and web styling.',
    jobTitle: 'React Web Developer',
    jobText: 'Seeking a React developer to maintain our React user interface components, build responsive web pages, and collaborate on frontend features.',
    targetSkills: [
      { name: 'React', required: true, importanceWeight: 1.0 },
    ],
    groundTruthBinary: 1,
    groundTruthGraded: 3,
    notes: 'Sparse 1-skill job description that is genuinely aligned with candidate profile.',
  },

  // =================================================================================================
  // CATEGORY 2: PARAPHRASES (5 PAIRS)
  // =================================================================================================
  {
    id: 'DEV-AGILE-02-PARAPHRASE',
    category: 'paraphrase',
    candidateName: 'Rachel Green',
    candidateRole: 'Agile Coach & Scrum Master',
    resumeText: 'Certified Scrum Master (CSM) and Agile Coach with 7 years leading sprint planning, daily standups, backlog refinement, sprint reviews, and retrospective ceremonies for enterprise software squads. Skilled in Jira, Confluence, and Agile coaching.',
    jobTitle: 'Iterative Delivery & Team Cadence Facilitator',
    jobText: 'Seeking an iterative delivery leader to optimize team velocity, eliminate workflow bottlenecks, coordinate timeboxed iterations, and drive post-iteration inspection rituals.',
    targetSkills: [
      { name: 'Agile Coaching', required: true, importanceWeight: 1.0 },
      { name: 'Agile', required: false, importanceWeight: 0.8 },
    ],
    groundTruthBinary: 1,
    groundTruthGraded: 3,
    notes: 'Conceptual paraphrase for agile delivery facilitator.',
  },
  {
    id: 'DEV-SEC-02-PARAPHRASE',
    category: 'paraphrase',
    candidateName: 'Alicia Ramos',
    candidateRole: 'Senior Penetration Tester',
    resumeText: 'Offensive Security Certified Professional (OSCP) with 5 years conducting network penetration testing, web application security assessments, vulnerability assessments, and threat detection.',
    jobTitle: 'Adversarial Simulation & Vulnerability Hunter',
    jobText: 'Conduct offensive posture evaluations, identify exploitable flaws across network perimeters, execute simulated breach scenarios, and validate patch remediations.',
    targetSkills: [
      { name: 'Penetration Testing', required: true, importanceWeight: 1.0 },
      { name: 'Vulnerability Assessment', required: false, importanceWeight: 0.8 },
    ],
    groundTruthBinary: 1,
    groundTruthGraded: 3,
    notes: 'Conceptual paraphrase for ethical hacker / red team lead.',
  },
  {
    id: 'DEV-PROD-02-PARAPHRASE',
    category: 'paraphrase',
    candidateName: 'Sanjay Patel',
    candidateRole: 'Lead Product Manager',
    resumeText: 'Principal Product Manager with 8 years driving B2B SaaS roadmaps. Proven expertise in product discovery, user research, backlog grooming, A/B testing, and cross-functional stakeholder management. Partnered with engineering and design.',
    jobTitle: 'Customer Value & Solution Strategist',
    jobText: 'Formulate hypotheses for product improvement, validate market demand through user qualitative discussions, run controlled split experiments, and align cross-functional goals.',
    targetSkills: [
      { name: 'Product Management', required: true, importanceWeight: 1.0 },
      { name: 'A/B Testing', required: false, importanceWeight: 0.8 },
    ],
    groundTruthBinary: 1,
    groundTruthGraded: 3,
    notes: 'Conceptual paraphrase for product manager.',
  },
  {
    id: 'DEV-ITIL-02-PARAPHRASE',
    category: 'paraphrase',
    candidateName: 'Fiona MacLeod',
    candidateRole: 'IT Service Delivery Manager',
    resumeText: 'ITIL v4 certified Service Delivery Manager with deep background in incident management, problem management, change enablement, and SLA compliance across enterprise IT operations.',
    jobTitle: 'Operational Stability & Service Continuity Governor',
    jobText: 'Ensure maximum uptime across infrastructure services, coordinate remediation of critical outages, evaluate operational release risks, and audit SLA performance metrics.',
    targetSkills: [
      { name: 'ITIL', required: true, importanceWeight: 1.0 },
    ],
    groundTruthBinary: 1,
    groundTruthGraded: 3,
    notes: 'Conceptual paraphrase for ITIL service manager.',
  },
  {
    id: 'DEV-CLOUD-02-PARAPHRASE',
    category: 'paraphrase',
    candidateName: 'Zack Morris',
    candidateRole: 'Cloud Security Architect',
    resumeText: 'Cloud Security Engineer with 6 years designing zero-trust cloud architectures. Expert in AWS IAM policies, role-based access control (RBAC), multi-cloud security posture, SIEM threat monitoring, and container security.',
    jobTitle: 'Cloud Perimeter & Identity Defense Engineer',
    jobText: 'Construct identity boundary controls, oversee security event ingestion and anomaly detection pipelines, enforce least privilege access across multi-account cloud environments.',
    targetSkills: [
      { name: 'Cloud Security', required: true, importanceWeight: 1.0 },
      { name: 'IAM', required: true, importanceWeight: 0.9 },
    ],
    groundTruthBinary: 1,
    groundTruthGraded: 3,
    notes: 'Conceptual paraphrase for cloud security and IAM architect.',
  },

  // =================================================================================================
  // CATEGORY 3: PARTIAL MATCHES (5 PAIRS)
  // =================================================================================================
  {
    id: 'DEV-PARTIAL-01-LEVEL',
    category: 'partial_match',
    candidateName: 'Derek Shaw',
    candidateRole: 'Junior Frontend Developer',
    resumeText: 'Junior Frontend Developer with 1 year building simple websites in HTML, CSS, and basic React components.',
    jobTitle: 'VP of Frontend Engineering & Web Architecture',
    jobText: 'Seeking a Vice President of Web Architecture to oversee 40+ distributed frontend engineers, define organizational micro-frontend strategy, and lead performance budgets.',
    targetSkills: [
      { name: 'React', required: true, importanceWeight: 1.0 },
      { name: 'System Design', required: true, importanceWeight: 1.0 },
      { name: 'Stakeholder Management', required: true, importanceWeight: 0.9 },
    ],
    groundTruthBinary: 0,
    groundTruthGraded: 1,
    notes: 'Seniority mismatch: junior engineer applying to VP position.',
  },
  {
    id: 'DEV-PARTIAL-02-TOOLING',
    category: 'partial_match',
    candidateName: 'Rachel Green',
    candidateRole: 'Agile Coach',
    resumeText: 'Agile Coach with 7 years leading sprint planning, daily standups, backlog refinement, sprint reviews, and retrospective ceremonies for enterprise software squads.',
    jobTitle: 'Technical Project Scheduler',
    jobText: 'Hiring a technical scheduler to maintain Microsoft Project Gantt charts and log engineering work hours.',
    targetSkills: [
      { name: 'Agile', required: true, importanceWeight: 0.8 },
      { name: 'Business Analysis', required: false, importanceWeight: 0.6 },
    ],
    groundTruthBinary: 0,
    groundTruthGraded: 2,
    notes: 'Partial overlap in project coordination but divergent day-to-day focus.',
  },
  {
    id: 'DEV-PARTIAL-03-SECURITY',
    category: 'partial_match',
    candidateName: 'Alicia Ramos',
    candidateRole: 'Penetration Tester',
    resumeText: 'Penetration Tester with 5 years conducting network penetration testing, web application security assessments, and vulnerability assessments.',
    jobTitle: 'IT Helpdesk Support Specialist',
    jobText: 'Helpdesk tech providing tier-1 desktop support, resetting user passwords, and configuring printer drivers.',
    targetSkills: [
      { name: 'Network Security', required: false, importanceWeight: 0.6 },
    ],
    groundTruthBinary: 0,
    groundTruthGraded: 1,
    notes: 'Overskilled offensive security analyst for helpdesk role.',
  },
  {
    id: 'DEV-PARTIAL-04-PRODUCT',
    category: 'partial_match',
    candidateName: 'Sanjay Patel',
    candidateRole: 'Lead Product Manager',
    resumeText: 'Lead Product Manager with 8 years driving B2B SaaS roadmaps, user research, backlog grooming, A/B testing, and cross-functional stakeholder management.',
    jobTitle: 'Customer Support Lead',
    jobText: 'Answering customer inbound support tickets, resolving refund inquiries, and documenting bug reports.',
    targetSkills: [
      { name: 'Stakeholder Management', required: false, importanceWeight: 0.6 },
    ],
    groundTruthBinary: 0,
    groundTruthGraded: 1,
    notes: 'Product strategist applying to customer support tier.',
  },
  {
    id: 'DEV-PARTIAL-05-ITIL',
    category: 'partial_match',
    candidateName: 'Fiona MacLeod',
    candidateRole: 'IT Service Delivery Manager',
    resumeText: 'ITIL v4 certified Service Delivery Manager with deep background in incident management, problem management, change enablement, and SLA compliance.',
    jobTitle: 'Warehouse Inventory Clerk',
    jobText: 'Logging physical warehouse packages, updating shipping manifests, and scanning inventory barcodes.',
    targetSkills: [
      { name: 'Business Analysis', required: false, importanceWeight: 0.5 },
    ],
    groundTruthBinary: 0,
    groundTruthGraded: 1,
    notes: 'Operations clerk role with peripheral operational commonality.',
  },

  // =================================================================================================
  // CATEGORY 4: HARD NEGATIVES (5 PAIRS)
  // =================================================================================================
  {
    id: 'DEV-SPARSE-01-DIVERGENT',
    category: 'hard_negative',
    candidateName: 'Zack Morris',
    candidateRole: 'Cloud Security Architect',
    resumeText: 'Cloud Security Engineer with 6 years designing zero-trust cloud architectures. Expert in AWS IAM policies, role-based access control (RBAC), multi-cloud security posture, SIEM threat monitoring, and container security.',
    jobTitle: 'Junior AWS Billing Specialist',
    jobText: 'Junior clerk needed to download monthly AWS billing invoices and enter figures into Excel sheets.',
    targetSkills: [
      { name: 'AWS', required: true, importanceWeight: 1.0 },
    ],
    groundTruthBinary: 0,
    groundTruthGraded: 1,
    notes: 'Sparse 1-skill description with low semantic overlap; candidate possesses AWS keyword but role is unrelated.',
  },
  {
    id: 'DEV-AMBIGUOUS-IAM',
    category: 'hard_negative',
    candidateName: 'Oliver Twist',
    candidateRole: 'Technical Writer',
    resumeText: 'I am a passionate writer who loves documentation. I am capable of organizing complex manuals and writing user guides.',
    jobTitle: 'IAM Security Engineer',
    jobText: 'Seeking an IAM engineer to configure AWS IAM permissions, implement least-privilege policies, and govern role-based access control.',
    targetSkills: [
      { name: 'IAM', required: true, importanceWeight: 1.0 },
      { name: 'Cloud Security', required: true, importanceWeight: 0.9 },
    ],
    groundTruthBinary: 0,
    groundTruthGraded: 0,
    notes: 'Tests that conversational "I am" is NOT extracted as technical IAM.',
  },
  {
    id: 'DEV-HARD-03-REACT-VERB',
    category: 'hard_negative',
    candidateName: 'Brenda Vance',
    candidateRole: 'Public Relations Spokesperson',
    resumeText: 'PR Director trained to react quickly during corporate crises, react calmly with media outlets, and draft press releases.',
    jobTitle: 'React Frontend Developer',
    jobText: 'Looking for a React developer to build component libraries and manage state hooks.',
    targetSkills: [
      { name: 'React', required: true, importanceWeight: 1.0 },
      { name: 'JavaScript', required: true, importanceWeight: 0.9 },
    ],
    groundTruthBinary: 0,
    groundTruthGraded: 0,
    notes: 'Conversational verb "react" should not qualify PR director for React coding.',
  },
  {
    id: 'DEV-HARD-04-WP-DESIGNER',
    category: 'hard_negative',
    candidateName: 'Maya Lin',
    candidateRole: 'Senior Staff Frontend Architect',
    resumeText: 'Maya Lin - Senior Staff Frontend Architect specializing in React, Next.js, and high-performance distributed web systems.',
    jobTitle: 'WordPress Blog Formatter',
    jobText: 'Part-time contractor to paste blog articles into WordPress themes and tweak HTML and CSS colors.',
    targetSkills: [
      { name: 'HTML & CSS', required: true, importanceWeight: 1.0 },
    ],
    groundTruthBinary: 0,
    groundTruthGraded: 1,
    notes: 'Senior Architect vs WordPress formatter sharing HTML/CSS keyword.',
  },
  {
    id: 'DEV-HARD-05-GIT-TYPO',
    category: 'hard_negative',
    candidateName: 'Charlie Brown',
    candidateRole: 'Logistics Driver',
    resumeText: 'Truck driver ready to git to work on time, git the deliveries completed, and git out on the road.',
    jobTitle: 'Git Version Control Administrator',
    jobText: 'Administering enterprise GitHub organization, managing branch protection rules, and merge queue CI/CD.',
    targetSkills: [
      { name: 'Git', required: true, importanceWeight: 1.0 },
    ],
    groundTruthBinary: 0,
    groundTruthGraded: 0,
    notes: 'Slang "git" should not match Git VCS tool.',
  },

  // =================================================================================================
  // CATEGORY 5: IRRELEVANT PAIRS (5 PAIRS)
  // =================================================================================================
  {
    id: 'DEV-IRRELEVANT-01',
    category: 'irrelevant',
    candidateName: 'Chef Gordon',
    candidateRole: 'Executive Pastry Chef',
    resumeText: 'Executive Chef with 12 years in French pastry, artisan bread baking, kitchen inventory management, and confectionery design.',
    jobTitle: 'Senior Cloud Security Architect',
    jobText: 'Designing cloud security postures, IAM access management, Kubernetes container security, and SIEM monitoring.',
    targetSkills: [
      { name: 'Cloud Security', required: true, importanceWeight: 1.0 },
      { name: 'IAM', required: true, importanceWeight: 1.0 },
    ],
    groundTruthBinary: 0,
    groundTruthGraded: 0,
    notes: 'Disjoint occupational domain: culinary chef vs cloud security architect.',
  },
  {
    id: 'DEV-IRRELEVANT-02',
    category: 'irrelevant',
    candidateName: 'Dr. Leonard McCoy',
    candidateRole: 'Cardiothoracic Surgeon',
    resumeText: 'Senior Surgeon with 15 years in cardiac bypass operations, vascular stenting, clinical patient rounds, and ICU vital monitoring.',
    jobTitle: 'Scrum Master & Agile Delivery Lead',
    jobText: 'Guiding software sprint cadences, facilitating sprint retrospectives, and unblocking engineering teams in Jira.',
    targetSkills: [
      { name: 'Scrum', required: true, importanceWeight: 1.0 },
      { name: 'Agile', required: true, importanceWeight: 1.0 },
    ],
    groundTruthBinary: 0,
    groundTruthGraded: 0,
    notes: 'Disjoint domain: surgeon vs scrum master.',
  },
  {
    id: 'DEV-IRRELEVANT-03',
    category: 'irrelevant',
    candidateName: 'Hans Zimmer',
    candidateRole: 'Orchestral Film Composer',
    resumeText: 'Award-winning symphonic composer and conductor specializing in brass arrangements, string ensembles, and theatrical film scores.',
    jobTitle: 'ITIL Incident Manager',
    jobText: 'Managing ITIL incident triage, running change advisory board meetings, and ensuring SLA compliance.',
    targetSkills: [
      { name: 'ITIL', required: true, importanceWeight: 1.0 },
    ],
    groundTruthBinary: 0,
    groundTruthGraded: 0,
    notes: 'Disjoint domain: orchestral musician vs ITIL manager.',
  },
  {
    id: 'DEV-IRRELEVANT-04',
    category: 'irrelevant',
    candidateName: 'Serena Williams',
    candidateRole: 'Professional Tennis Coach',
    resumeText: 'Elite tennis coach training grand slam athletes in serve mechanics, footwork drills, court endurance, and match strategy.',
    jobTitle: 'Lead Penetration Tester',
    jobText: 'Executing web application penetration tests, exploit development, and perimeter vulnerability assessments.',
    targetSkills: [
      { name: 'Penetration Testing', required: true, importanceWeight: 1.0 },
      { name: 'Vulnerability Assessment', required: true, importanceWeight: 0.9 },
    ],
    groundTruthBinary: 0,
    groundTruthGraded: 0,
    notes: 'Disjoint domain: athletic coach vs penetration tester.',
  },
  {
    id: 'DEV-IRRELEVANT-05',
    category: 'irrelevant',
    candidateName: 'Miles Davis',
    candidateRole: 'Jazz Trumpet Player',
    resumeText: 'Jazz improviser and recording artist with expertise in modal jazz, bebop phrasing, and live stage acoustic performance.',
    jobTitle: 'Principal Product Manager',
    jobText: 'Leading product discovery, customer interviews, backlog grooming, and roadmap prioritization for fintech SaaS.',
    targetSkills: [
      { name: 'Product Management', required: true, importanceWeight: 1.0 },
      { name: 'User Research', required: true, importanceWeight: 0.9 },
    ],
    groundTruthBinary: 0,
    groundTruthGraded: 0,
    notes: 'Disjoint domain: jazz musician vs product manager.',
  },
];
