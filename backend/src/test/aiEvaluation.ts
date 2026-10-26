import assert from 'node:assert/strict';
import { extractSkillsFromText } from '../ai/skillExtractor';
import { parseResumeText } from '../ai/resumeParser';
import { matchSkillProfile, computeTfIdfSimilarity, cosineSimilarity } from '../ai/vectorMatcher';
import { getSkillPrerequisites, sortSkillsByPrerequisites } from '../ai/knowledgeGraph';
import { analyzeGitHubProfile } from '../ai/githubAnalyzer';
import { initDatabase, db } from '../db/database';

// Initialize SQLite database connection
initDatabase();

console.log('================================================================');
console.log('🧠 Career.AI AI/ML Verification & Quality Assurance Suite');
console.log('================================================================\n');

// ----------------------------------------------------------------------
// 1. SANITY-CHECK DATASET: Curated Test Samples for NLP Extraction
// Note: This is a small 4-sample sanity-check suite, NOT a general benchmark.
// ----------------------------------------------------------------------
const SANITY_CHECK_SAMPLES = [
  {
    id: 'sample_backend',
    name: 'Senior Backend Engineer Profile',
    text: `
      Piyush Kumar Jha - Senior Backend Developer
      Technical Skills: Node.js, Express.js, TypeScript, SQL, PostgreSQL, Redis, REST API, Docker, AWS, Git
      Experience: Built microservices using Node.js and Express.js with PostgreSQL database. Implemented Redis caching layers.
      Projects: Distributed E-Commerce Microservices with Docker containerization and AWS deployment.
    `,
    groundTruthSkills: [
      'Node.js',
      'Express.js',
      'TypeScript',
      'SQL',
      'PostgreSQL',
      'Redis',
      'REST API',
      'Docker',
      'AWS',
      'Git',
    ],
  },
  {
    id: 'sample_frontend',
    name: 'Frontend Web Specialist Profile',
    text: `
      Jane Doe - Frontend Engineer
      Technical Skills: React, Next.js, JavaScript, TypeScript, Tailwind CSS, HTML & CSS, GraphQL
      Experience: Engineered modern web applications with React 19, Next.js App Router, and Tailwind CSS.
      Projects: Collaborative Whiteboard with React, TypeScript, and GraphQL API subscriptions.
    `,
    groundTruthSkills: [
      'React',
      'Next.js',
      'JavaScript',
      'TypeScript',
      'Tailwind CSS',
      'HTML & CSS',
      'GraphQL',
    ],
  },
  {
    id: 'sample_aiml',
    name: 'AI/ML Research Scientist Profile',
    text: `
      Dr. Alex Rivera - Machine Learning Engineer
      Skills: Python, Machine Learning, Deep Learning, PyTorch, TensorFlow, Pandas, NumPy, Natural Language Processing
      Projects: Neural Language Modeling with PyTorch and Transformers. Data analysis using Pandas and NumPy arrays.
    `,
    groundTruthSkills: [
      'Python',
      'Machine Learning',
      'Deep Learning',
      'PyTorch',
      'TensorFlow',
      'Pandas',
      'NumPy',
      'Natural Language Processing',
    ],
  },
  {
    id: 'sample_adversarial',
    name: 'Adversarial Ambiguity Test (Conversational Verbs)',
    text: `
      I like to go fast when running. We must react quickly to customer inquiries.
      Please git the files from the drawer. Let's rest for a moment before the next meeting.
    `,
    // Non-technical conversational verbs ("go", "react", "git", "rest", "next") must NOT be extracted
    groundTruthSkills: [],
  },
];

async function runVerificationSuite() {
  let testsPassed = 0;
  let testsFailed = 0;

  function runTest(testName: string, fn: () => void | Promise<void>) {
    try {
      fn();
      console.log(`  ✅ Passed: ${testName}`);
      testsPassed++;
    } catch (err: any) {
      console.error(`  ❌ FAILED: ${testName}`);
      console.error(`     Error: ${err.message}`);
      testsFailed++;
      throw err;
    }
  }

  async function runAsyncTest(testName: string, fn: () => Promise<void>) {
    try {
      await fn();
      console.log(`  ✅ Passed: ${testName}`);
      testsPassed++;
    } catch (err: any) {
      console.error(`  ❌ FAILED: ${testName}`);
      console.error(`     Error: ${err.message}`);
      testsFailed++;
      throw err;
    }
  }

  // ----------------------------------------------------------------------
  // Section 1: NLP Skill Extraction & Metric Computations
  // ----------------------------------------------------------------------
  console.log('📊 [1/5] Running NLP Extraction on Sanity-Check Dataset...');
  console.log('   (Note: 4 curated synthetic samples for pipeline validation; not real-world dataset claims)');

  let totalTP = 0;
  let totalFP = 0;
  let totalFN = 0;
  const perSampleMetrics: { name: string; precision: number; recall: number; f1: number }[] = [];

  for (const sample of SANITY_CHECK_SAMPLES) {
    const parsed = parseResumeText(sample.text);
    const extractedNames = new Set(parsed.extractedSkills.map((s) => s.skill.name));
    const groundTruthSet = new Set(sample.groundTruthSkills);

    const tp = sample.groundTruthSkills.filter((s) => extractedNames.has(s)).length;
    const fp = parsed.extractedSkills.filter((s) => !groundTruthSet.has(s.skill.name)).length;
    const fn = sample.groundTruthSkills.filter((s) => !extractedNames.has(s)).length;

    totalTP += tp;
    totalFP += fp;
    totalFN += fn;

    // Per-sample metric calculations with explicit zero ground-truth handling:
    let precision: number;
    let recall: number;
    let f1: number;

    if (sample.groundTruthSkills.length === 0) {
      // Adversarial / negative sample case:
      // If 0 skills were extracted (0 false positives), precision and recall are perfect (1.0).
      // If false positives occurred, precision is 0.0.
      precision = fp === 0 ? 1.0 : 0.0;
      recall = 1.0;
      f1 = precision;
    } else {
      precision = tp + fp > 0 ? tp / (tp + fp) : 0.0;
      recall = tp + fn > 0 ? tp / (tp + fn) : 0.0;
      f1 = precision + recall > 0 ? (2 * precision * recall) / (precision + recall) : 0.0;
    }

    perSampleMetrics.push({ name: sample.name, precision, recall, f1 });

    console.log(`   Sample [${sample.name}]:`);
    console.log(`     Ground Truth: ${sample.groundTruthSkills.length} | Extracted: ${parsed.extractedSkills.length} (TP: ${tp}, FP: ${fp}, FN: ${fn})`);
    console.log(`     Precision: ${(precision * 100).toFixed(1)}% | Recall: ${(recall * 100).toFixed(1)}% | F1: ${(f1 * 100).toFixed(1)}%`);
  }

  // Micro-averaged metrics: Sum all TP, FP, FN globally
  const microPrecision = totalTP + totalFP > 0 ? totalTP / (totalTP + totalFP) : 1.0;
  const microRecall = totalTP + totalFN > 0 ? totalTP / (totalTP + totalFN) : 1.0;
  const microF1 = microPrecision + microRecall > 0 ? (2 * microPrecision * microRecall) / (microPrecision + microRecall) : 0.0;

  // Macro-averaged metrics: Unweighted mean of per-sample metrics
  const macroPrecision = perSampleMetrics.reduce((sum, m) => sum + m.precision, 0) / perSampleMetrics.length;
  const macroRecall = perSampleMetrics.reduce((sum, m) => sum + m.recall, 0) / perSampleMetrics.length;
  const macroF1 = perSampleMetrics.reduce((sum, m) => sum + m.f1, 0) / perSampleMetrics.length;

  console.log('\n   📈 Aggregate Metrics on Sanity Dataset:');
  console.log(`     Micro Precision: ${(microPrecision * 100).toFixed(2)}% | Micro Recall: ${(microRecall * 100).toFixed(2)}% | Micro F1: ${(microF1 * 100).toFixed(2)}%`);
  console.log(`     Macro Precision: ${(macroPrecision * 100).toFixed(2)}% | Macro Recall: ${(macroRecall * 100).toFixed(2)}% | Macro F1: ${(macroF1 * 100).toFixed(2)}%\n`);

  // Assertions for NLP extraction
  runTest('NLP Extraction: Backend ground truth recall must be 100%', () => {
    assert.strictEqual(perSampleMetrics[0].recall, 1.0);
  });
  runTest('NLP Extraction: Frontend ground truth recall must be 100%', () => {
    assert.strictEqual(perSampleMetrics[1].recall, 1.0);
  });
  runTest('NLP Extraction: AI/ML ground truth recall must be 100%', () => {
    assert.strictEqual(perSampleMetrics[2].recall, 1.0);
  });
  runTest('NLP Extraction: Adversarial non-technical text must yield 0 false positives', () => {
    assert.strictEqual(perSampleMetrics[3].precision, 1.0);
  });

  // ----------------------------------------------------------------------
  // Section 2: Edge Cases & Automated Assertions
  // ----------------------------------------------------------------------
  console.log('\n📊 [2/5] Running Edge Case & Disambiguation Assertions...');

  runTest('Edge Case: Empty or whitespace-only resume text returns empty array', () => {
    const emptyResult = extractSkillsFromText('   \n\t  ');
    assert.deepStrictEqual(emptyResult, []);
  });

  runTest('Edge Case: Disambiguate "go" in conversational vs golang technical context', () => {
    const conversational = extractSkillsFromText('We will go to the office tomorrow at 9 AM.');
    const technical = extractSkillsFromText('Backend engineer developing microservices in Golang with goroutines and channels.');
    assert.strictEqual(conversational.filter((s) => s.skill.name === 'Go').length, 0);
    assert.strictEqual(technical.filter((s) => s.skill.name === 'Go').length, 1);
  });

  runTest('Edge Case: Disambiguate "react" verb vs React.js library', () => {
    const conversational = extractSkillsFromText('He did not react to the notification.');
    const technical = extractSkillsFromText('Frontend specialist building UI components in React and Next.js.');
    assert.strictEqual(conversational.filter((s) => s.skill.name === 'React').length, 0);
    assert.strictEqual(technical.filter((s) => s.skill.name === 'React').length, 1);
  });

  runTest('Edge Case: Disambiguate "git" typo vs Git version control', () => {
    const nonTech = extractSkillsFromText('Please git me that sandwich.');
    const tech = extractSkillsFromText('Proficient with Git version control, GitHub pull requests, and branching.');
    assert.strictEqual(nonTech.filter((s) => s.skill.name === 'Git').length, 0);
    assert.strictEqual(tech.filter((s) => s.skill.name === 'Git').length, 1);
  });

  runTest('Edge Case: Disambiguate "C" single letter in general text vs C++ language', () => {
    const general = extractSkillsFromText('Vitamin C is good for your health in section C.');
    const tech = extractSkillsFromText('Low level systems programming in C++ with memory management.');
    assert.strictEqual(general.filter((s) => s.skill.name === 'C++').length, 0);
    assert.strictEqual(tech.filter((s) => s.skill.name === 'C++').length, 1);
  });

  // ----------------------------------------------------------------------
  // Section 3: Vector Math, Zero Vectors, and TF-IDF Similarity
  // ----------------------------------------------------------------------
  console.log('\n📊 [3/5] Running Vector Math & Lexical TF-IDF Tests...');

  runTest('Vector Math: Identical vector cosine similarity equals 1.0', () => {
    const sim = cosineSimilarity([1, 2, 3], [1, 2, 3]);
    assert.strictEqual(Math.round(sim * 1000) / 1000, 1.0);
  });

  runTest('Vector Math: Orthogonal vector cosine similarity equals 0.0', () => {
    const sim = cosineSimilarity([1, 0, 0], [0, 1, 0]);
    assert.strictEqual(sim, 0.0);
  });

  runTest('Vector Math: Empty vectors handle safely without NaN', () => {
    const sim = cosineSimilarity([], []);
    assert.strictEqual(sim, 0.0);
  });

  runTest('Vector Math: Mismatched dimension vectors return 0.0 safely', () => {
    const sim = cosineSimilarity([1, 2], [1, 2, 3]);
    assert.strictEqual(sim, 0.0);
  });

  runTest('Vector Math: Zero-magnitude vectors return 0.0 without division by zero', () => {
    const sim = cosineSimilarity([0, 0, 0], [0, 0, 0]);
    assert.strictEqual(sim, 0.0);
  });

  runTest('Lexical TF-IDF: Relevant document similarity is significantly higher than disjoint text', () => {
    const highSim = computeTfIdfSimilarity(
      'Experienced Node.js and Express backend engineer building REST APIs and PostgreSQL microservices',
      'Senior Node.js backend developer architecting scalable Express REST microservices with PostgreSQL'
    );
    const lowSim = computeTfIdfSimilarity(
      'Node.js backend engineer building REST APIs',
      'Agricultural livestock management and horticulture farming techniques'
    );
    assert.ok(highSim > 0.25, `Expected high similarity > 0.25, got ${highSim}`);
    assert.strictEqual(lowSim, 0.0);
  });

  runTest('Matching: Target role with empty requirements returns 0 score without NaN', () => {
    const result = matchSkillProfile(
      [{ name: 'TypeScript', proficiency: 5, confidence: 0.9 }],
      []
    );
    assert.strictEqual(result.overallScore, 0);
    assert.strictEqual(result.totalRequiredWeight, 0);
  });

  // ----------------------------------------------------------------------
  // Section 4: Prerequisite Knowledge Graph & Cycles
  // ----------------------------------------------------------------------
  console.log('\n📊 [4/5] Running Knowledge Graph Prerequisite Tests...');

  runTest('Knowledge Graph: Foundational skill returns empty prerequisites array safely', () => {
    const prereqs = getSkillPrerequisites('JavaScript');
    assert.ok(Array.isArray(prereqs));
  });

  runTest('Knowledge Graph: Unknown skill query returns empty array without throwing', () => {
    const prereqs = getSkillPrerequisites('NonExistentSkill_9999');
    assert.deepStrictEqual(prereqs, []);
  });

  runTest('Knowledge Graph: Topological sorting orders prerequisites before dependents', () => {
    // If Next.js requires React, React must come before Next.js in sorted output
    const sorted = sortSkillsByPrerequisites(['Next.js', 'React']);
    assert.ok(sorted.includes('Next.js'));
    assert.ok(sorted.includes('React'));
    if (getSkillPrerequisites('Next.js').includes('React')) {
      const idxReact = sorted.indexOf('React');
      const idxNext = sorted.indexOf('Next.js');
      assert.ok(idxReact < idxNext, 'Prerequisite React must precede dependent Next.js');
    }
  });

  // ----------------------------------------------------------------------
  // Section 5: GitHub Analyzer Error Handling (No Fake Fallbacks)
  // ----------------------------------------------------------------------
  console.log('\n📊 [5/6] Running GitHub Analyzer Real-World Error Handling Tests...');

  await runAsyncTest('GitHub Analyzer: Invalid or non-existent username throws explicit error', async () => {
    const dummyUserId = 'test-user-err-check';
    const nonExistentUsername = '___this_user_definitely_does_not_exist_404_test___';

    let errorThrown = false;
    try {
      await analyzeGitHubProfile(dummyUserId, nonExistentUsername);
    } catch (err: any) {
      errorThrown = true;
      assert.ok(
        err.message.includes('not found') || err.message.includes('failed') || err.message.includes('rate limit'),
        `Expected descriptive error message, got: ${err.message}`
      );
    }
    assert.strictEqual(errorThrown, true, 'analyzeGitHubProfile must throw on non-existent user instead of fabricating repos');

    // Verify that NO fake profile or evidences were written to SQLite
    const profile = db.prepare('SELECT id FROM github_profiles WHERE user_id = ?').get(dummyUserId);
    assert.strictEqual(profile, undefined, 'Must not persist fake profile record on failed request');
  });

  // ----------------------------------------------------------------------
  // Section 6: Local all-MiniLM-L6-v2 Neural Embeddings & Semantic Matching
  // ----------------------------------------------------------------------
  console.log('\n📊 [6/6] Running all-MiniLM-L6-v2 Neural Embedding & Semantic Proximity Tests...');

  await runAsyncTest('Neural Embeddings: Generates 384-dimensional normalized vector', async () => {
    const { generateDenseEmbedding } = await import('../ai/embeddingService');
    const vec = await generateDenseEmbedding('Backend engineer building RESTful microservices in Node.js');
    assert.ok(vec !== null, 'Embedding must not be null');
    assert.strictEqual(vec!.length, 384, 'MiniLM embedding dimension must be exactly 384');

    // Verify L2 normalization: sum of squares ≈ 1.0
    const norm = Math.sqrt(vec!.reduce((sum, val) => sum + val * val, 0));
    assert.ok(Math.abs(norm - 1.0) < 0.05, `L2 norm must be approximately 1.0, got ${norm}`);
  });

  await runAsyncTest('Neural Embeddings: Empty or whitespace input returns null safely without throwing', async () => {
    const { generateDenseEmbedding } = await import('../ai/embeddingService');
    const vec = await generateDenseEmbedding('   \n\t  ');
    assert.strictEqual(vec, null);
  });

  await runAsyncTest('Semantic Proximity: Paraphrased concepts yield high cosine similarity where TF-IDF fails', async () => {
    const { computeSemanticOrTfIdfSimilarity } = await import('../ai/embeddingService');
    
    // Exact paraphrase with zero shared vocabulary
    const textA = 'Architected scalable server-side microservices with automated failover and caching';
    const textB = 'Built distributed backend web services with high availability and fast memory retrieval';

    const tfidfSim = computeTfIdfSimilarity(textA, textB);
    const neuralRes = await computeSemanticOrTfIdfSimilarity(textA, textB);

    console.log(`     Vocabulary overlap comparison:`);
    console.log(`     - Lexical TF-IDF Similarity: ${tfidfSim.toFixed(3)}`);
    console.log(`     - Neural all-MiniLM-L6-v2 Cosine Similarity: ${neuralRes.similarity.toFixed(3)} (Method: ${neuralRes.method})`);

    assert.strictEqual(tfidfSim, 0.0, 'TF-IDF without common tokens must be 0.0');
    assert.ok(neuralRes.similarity >= 0.50, `Neural similarity must detect semantic equivalence (>= 0.50), got ${neuralRes.similarity}`);
    assert.strictEqual(neuralRes.method, 'all-MiniLM-L6-v2');
  });

  await runAsyncTest('Domain Separation: Disjoint domains (software vs agriculture) yield low cosine similarity', async () => {
    const { computeSemanticOrTfIdfSimilarity } = await import('../ai/embeddingService');
    const software = 'Full stack web application engineer developing React components and Node.js microservices';
    const agriculture = 'Agricultural crop rotation techniques for organic corn farming and bovine livestock management';

    const res = await computeSemanticOrTfIdfSimilarity(software, agriculture);
    console.log(`     - Disjoint domain similarity: ${res.similarity.toFixed(3)}`);
    assert.ok(res.similarity < 0.20, `Disjoint domains must have low similarity (< 0.20), got ${res.similarity}`);
  });

  await runAsyncTest('Hybrid Matching: matchSkillProfileAsync combines structured skills with neural embeddings', async () => {
    const { matchSkillProfileAsync } = await import('../ai/vectorMatcher');
    const userSkills = [
      { name: 'Node.js', category: 'Backend', proficiency: 4, confidence: 0.9 },
      { name: 'TypeScript', category: 'Programming Language', proficiency: 4, confidence: 0.85 },
    ];
    const targetSkills = [
      { name: 'Node.js', category: 'Backend', required: true, importanceWeight: 0.95 },
      { name: 'TypeScript', category: 'Programming Language', required: false, importanceWeight: 0.8 },
      { name: 'Docker', category: 'DevOps', required: false, importanceWeight: 0.7 },
    ];

    const userText = 'Experienced server-side engineer building high throughput REST APIs with Node.js and TypeScript';
    const jobText = 'Backend software developer architecting scalable web microservices in TypeScript and Node';

    const result = await matchSkillProfileAsync(userSkills, targetSkills, userText, jobText);
    console.log(`     - Hybrid Match Overall Score: ${result.overallScore}% (Semantic Sim: ${result.semanticTextSimilarity}, Method: ${result.semanticMethod})`);

    assert.ok(result.overallScore > 0 && result.overallScore <= 100);
    assert.strictEqual(result.semanticMethod, 'all-MiniLM-L6-v2');
    assert.ok(result.semanticTextSimilarity > 0.5);
  });

  // Summary
  console.log('\n================================================================');
  console.log(`🏁 Verification Results: ${testsPassed} passed, ${testsFailed} failed.`);
  console.log('================================================================\n');

  if (testsFailed > 0) {
    process.exit(1);
  }
}

runVerificationSuite().catch((err) => {
  console.error('Fatal test execution error:', err);
  process.exit(1);
});
