import { performance } from 'perf_hooks';
import { initDatabase } from '../db/database';
import { computeTfIdfSimilarity, matchSkillProfile } from '../ai/vectorMatcher';
import { computeSemanticOrTfIdfSimilarity } from '../ai/embeddingService';
import { extractSkillsFromText } from '../ai/skillExtractor';

// Initialize SQLite schema
initDatabase();

interface BenchmarkPair {
  id: string;
  name: string;
  resumeText: string;
  jobText: string;
  targetSkills: { name: string; category: string; required: boolean; importanceWeight: number }[];
}

const pairs: BenchmarkPair[] = [
  {
    id: 'PAIR-1-EXACT',
    name: 'Exact Keyword Match (Node.js/Express Backend)',
    resumeText: 'Senior Backend Engineer experienced in Node.js, Express.js, TypeScript, PostgreSQL, REST API, Docker, and Redis microservices.',
    jobText: 'Backend Developer responsible for building REST APIs with Node.js, Express.js, PostgreSQL, Docker, and Redis.',
    targetSkills: [
      { name: 'Node.js', category: 'Framework', required: true, importanceWeight: 0.95 },
      { name: 'Express.js', category: 'Framework', required: true, importanceWeight: 0.9 },
      { name: 'PostgreSQL', category: 'Database', required: true, importanceWeight: 0.85 },
      { name: 'REST API', category: 'Concept', required: true, importanceWeight: 0.9 },
      { name: 'Docker', category: 'Cloud/DevOps', required: false, importanceWeight: 0.75 }
    ]
  },
  {
    id: 'PAIR-2-PARAPHRASE',
    name: 'Conceptual Paraphrase (Zero Term Overlap)',
    resumeText: 'Architected scalable server-side microservices with automated failover, distributed message queuing, and relational database schema optimizations.',
    jobText: 'Looking for a cloud backend engineer to build high-availability web service endpoints, handle asynchronous transaction pipelines, and manage SQL data stores.',
    targetSkills: [
      { name: 'Microservices', category: 'Concept', required: true, importanceWeight: 0.9 },
      { name: 'SQL', category: 'Database', required: true, importanceWeight: 0.85 },
      { name: 'REST API', category: 'Concept', required: false, importanceWeight: 0.8 }
    ]
  },
  {
    id: 'PAIR-3-UNRELATED',
    name: 'Unrelated / Disjoint Domain (Software vs Agriculture)',
    resumeText: 'Full stack developer proficient in React, Next.js, Node.js, and TypeScript building enterprise SaaS web applications.',
    jobText: 'Agronomist and Dairy Operations Lead. Oversee bovine herd nutrition, crop harvest rotation, and tractor machinery logistics.',
    targetSkills: [
      { name: 'Agronomy', category: 'Agriculture', required: true, importanceWeight: 1.0 },
      { name: 'Crop Science', category: 'Agriculture', required: true, importanceWeight: 0.9 }
    ]
  },
  {
    id: 'PAIR-4-ADVERSARIAL',
    name: 'Adversarial Non-Technical Polysemy (Conversational Verbs)',
    resumeText: 'I like to go fast when running. We must react quickly to customer inquiries. Let us rest before the next meeting.',
    jobText: 'Senior Full Stack Engineer proficient in React, Go, and Next.js REST API development.',
    targetSkills: [
      { name: 'React', category: 'Framework', required: true, importanceWeight: 0.95 },
      { name: 'Go', category: 'Programming Language', required: true, importanceWeight: 0.9 },
      { name: 'REST API', category: 'Concept', required: true, importanceWeight: 0.85 }
    ]
  }
];

async function runBenchmark() {
  console.log('========================================================================================');
  console.log('🔬 REPRODUCIBLE BENCHMARK: TF-IDF vs. all-MiniLM-L6-v2 NEURAL HYBRID MATCHING');
  console.log('========================================================================================\n');

  for (const p of pairs) {
    const extractedResumeSkills = extractSkillsFromText(p.resumeText).map((e) => ({
      name: e.skill.name,
      category: e.skill.category,
      proficiency: 4,
      confidence: e.confidence
    }));

    // 1. TF-IDF-only matching
    const t0 = performance.now();
    const tfidfSim = computeTfIdfSimilarity(p.resumeText, p.jobText);
    const tfidfMatch = matchSkillProfile(extractedResumeSkills, p.targetSkills, p.resumeText, p.jobText);
    const t1 = performance.now();
    const tfidfTimeMs = (t1 - t0).toFixed(2);

    // 2. Neural hybrid matching
    const t2 = performance.now();
    const neuralRes = await computeSemanticOrTfIdfSimilarity(p.resumeText, p.jobText);
    const neuralMatch = matchSkillProfile(
      extractedResumeSkills,
      p.targetSkills,
      p.resumeText,
      p.jobText,
      neuralRes.similarity,
      neuralRes.method
    );
    const t3 = performance.now();
    const neuralTimeMs = (t3 - t2).toFixed(2);

    console.log(`[${p.id}] ${p.name}`);
    console.log(`  Extracted Skills from Resume: [${extractedResumeSkills.map((s) => s.name).join(', ') || 'None'}]`);
    console.log(`  Target Role Skills:           [${p.targetSkills.map((s) => s.name).join(', ')}]`);
    console.log(`  --------------------------------------------------------------------------------------`);
    console.log(`  Metric                      | TF-IDF Baseline          | Neural Hybrid (all-MiniLM-L6-v2)`);
    console.log(`  ----------------------------+--------------------------+----------------------------------`);
    console.log(`  Text Semantic Similarity    | ${tfidfSim.toFixed(3).padEnd(24)} | ${neuralRes.similarity.toFixed(3)} (${neuralRes.method})`);
    console.log(`  Skill Match Score (85% wt)  | ${(tfidfMatch.skillMatchScore + '%').padEnd(24)} | ${neuralMatch.skillMatchScore}%`);
    console.log(`  Overall Composite Score     | ${(tfidfMatch.overallScore + '%').padEnd(24)} | ${neuralMatch.overallScore}%`);
    console.log(`  Execution Latency           | ${(tfidfTimeMs + ' ms').padEnd(24)} | ${neuralTimeMs} ms`);
    console.log(`  --------------------------------------------------------------------------------------\n`);
  }
}

runBenchmark().catch((err) => {
  console.error('Benchmark execution error:', err);
  process.exit(1);
});
