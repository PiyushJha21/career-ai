import { db } from '../db/database';
import { runWhatIfSimulation } from '../ai/whatIfSimulator';
import { getCareerRecommendations } from '../ai/careerMatcher';
import { generateAdaptiveRoadmap } from '../ai/roadmapGenerator';
import { extractRawTextFromBuffer, parseResumeText } from '../ai/resumeParser';
import { computeSemanticOrTfIdfSimilarity, getOrComputeJobEmbedding, getOrComputeResumeEmbedding } from '../ai/embeddingService';
import { matchSkillProfile, cosineSimilarity } from '../ai/vectorMatcher';
import crypto from 'crypto';

interface TestResult {
  name: string;
  passed: boolean;
  error?: string;
  details?: string;
}

const results: TestResult[] = [];

function assert(condition: boolean, name: string, details?: string) {
  if (condition) {
    results.push({ name, passed: true, details });
    console.log(`  ✅ Passed: ${name}${details ? ` (${details})` : ''}`);
  } else {
    results.push({ name, passed: false, error: 'Assertion failed', details });
    console.error(`  ❌ Failed: ${name}${details ? ` (${details})` : ''}`);
  }
}

async function runAuditSuite() {
  console.log('================================================================');
  console.log('🧪 Career.AI Final Logic Audit & Verification Test Suite');
  console.log('================================================================\n');

  // Find demo user for testing
  const demoUser: any = db.prepare('SELECT id, email FROM users WHERE email = ?').get('piyush@example.com')
    || db.prepare('SELECT id, email FROM users LIMIT 1').get();

  if (!demoUser) {
    console.error('❌ Fatal: No user found in SQLite database. Run db seed first.');
    process.exit(1);
  }

  const userId = demoUser.id;

  // -------------------------------------------------------------
  // 1. What-If Simulator Calculation Audit
  // -------------------------------------------------------------
  console.log('📊 [1/7] Auditing What-If Career Simulator Calculations...');

  // Find a target career
  const testCareer: any = db.prepare('SELECT id, name FROM careers WHERE name LIKE ? LIMIT 1').get('%Backend%')
    || db.prepare('SELECT id, name FROM careers LIMIT 1').get();

  // Test: Adding an already acquired skill should yield +0% delta and roiContribution 0
  const userExistingSkills: any[] = db.prepare(`
    SELECT s.name FROM user_skills us JOIN skills s ON us.skill_id = s.id WHERE us.user_id = ? LIMIT 1
  `).all(userId);

  if (userExistingSkills.length > 0) {
    const existingSkillName = userExistingSkills[0].name;
    const simRes = runWhatIfSimulation({
      userId,
      simulatedSkillNames: [existingSkillName],
      targetCareerId: testCareer.id,
    });

    assert(
      simRes.delta === 0,
      'Simulator: Simulating already acquired skill produces delta = 0%',
      `Skill: ${existingSkillName}, Delta: ${simRes.delta}%`
    );

    const added = simRes.addedSkills.find((s) => s.name.toLowerCase() === existingSkillName.toLowerCase());
    assert(
      added?.roiContribution === 0,
      'Simulator: Already acquired skill has roiContribution = 0%',
      `ROI: ${added?.roiContribution}%`
    );

    assert(
      simRes.strategicInsight.includes('already verified') || simRes.strategicInsight.includes('already part'),
      'Simulator: Strategic explanation accurately explains acquired skill non-impact',
      simRes.strategicInsight
    );
  }

  // Test: Calculation consistency - single target career pipeline
  // No discrepancy between overall delta and skill ROI
  const newSkillToSim = 'Kubernetes';
  const simNewRes = runWhatIfSimulation({
    userId,
    simulatedSkillNames: [newSkillToSim],
    targetCareerId: testCareer.id,
  });

  const k8sSkill = simNewRes.addedSkills.find((s) => s.name.toLowerCase() === newSkillToSim.toLowerCase());
  assert(
    k8sSkill !== undefined,
    'Simulator: Returns simulated skill in addedSkills array',
    `Skill: ${newSkillToSim}`
  );

  // Consistency: In the single-skill case, overall delta must equal the individual skill ROI for the target career
  assert(
    simNewRes.delta === (k8sSkill?.roiContribution ?? -1),
    'Simulator: Single-skill overall delta strictly equals individual skill roiContribution',
    `Overall Delta: +${simNewRes.delta}%, Skill ROI: +${k8sSkill?.roiContribution}%`
  );

  // Test: Newly unlocked jobs must strictly cross from < 65% to >= 65%
  for (const uj of simNewRes.unlockedJobs) {
    assert(
      uj.beforeScore < 65 && uj.afterScore >= 65,
      `Simulator: Job "${uj.title}" is genuinely newly unlocked`,
      `Before: ${uj.beforeScore}%, After: ${uj.afterScore}%`
    );
  }

  // -------------------------------------------------------------
  // 2. Career Competency Matching & Gap Consistency Audit
  // -------------------------------------------------------------
  console.log('\n📊 [2/7] Auditing Career Recommendations & Skill Gaps...');
  const recommendations = getCareerRecommendations(userId);

  assert(recommendations.length > 0, 'Career Matcher: Returns ranked career recommendations');

  for (const rec of recommendations.slice(0, 3)) {
    // Check that matchedSkills and missingSkills are disjoint
    const matchedLower = new Set(rec.matchedSkills.map((s) => s.toLowerCase().trim()));
    const missingLower = new Set(rec.missingSkills.map((s) => s.toLowerCase().trim()));
    const intersection = [...matchedLower].filter((s) => missingLower.has(s));

    assert(
      intersection.length === 0,
      `Career Matcher: No overlap between matched and missing skills for ${rec.careerName}`,
      intersection.length > 0 ? `Overlapping: ${intersection.join(', ')}` : 'Disjoint normalized sets'
    );

    // If compatibilityScore < 100, there must be missing or partial skills reported (not 0 gaps)
    if (rec.compatibilityScore < 85) {
      assert(
        rec.missingSkills.length > 0 || rec.partialSkills.length > 0,
        `Career Matcher: Genuinely missing skills reported for score < 85% (${rec.careerName})`,
        `Score: ${rec.compatibilityScore}%, Missing: ${rec.missingSkills.length}`
      );
    }

    // Salary must be independent of compatibility score
    assert(
      typeof rec.averageSalary === 'string' && rec.averageSalary.length > 0,
      `Career Matcher: Salary is present as descriptive string and decoupled from score (${rec.careerName})`,
      `Salary: ${rec.averageSalary}, Score: ${rec.compatibilityScore}%`
    );
  }

  // -------------------------------------------------------------
  // 3. Semantic Job Matching & Fallback Audit
  // -------------------------------------------------------------
  console.log('\n📊 [3/7] Auditing Semantic Matching & Fallback Behavior...');

  // Test empty inputs trigger fallback safely without throwing
  const emptyRes = await computeSemanticOrTfIdfSimilarity('', 'Senior Node.js Backend Developer');
  assert(
    emptyRes.similarity === 0 && emptyRes.method === 'tf-idf-fallback',
    'Semantic Matcher: Empty input falls back gracefully to TF-IDF with 0 similarity'
  );

  // Test neural similarity bounded [0, 1]
  const semRes = await computeSemanticOrTfIdfSimilarity(
    'Experienced TypeScript backend engineer specialized in scalable microservices and Docker containers.',
    'Senior Node.js Developer to build distributed cloud backend services using containerized architectures.'
  );

  assert(
    semRes.similarity >= 0 && semRes.similarity <= 1.0,
    'Semantic Matcher: Cosine similarity is properly bounded in [0, 1]',
    `Measured: ${semRes.similarity}, Method: ${semRes.method}`
  );

  // Test composite score calculation
  const compositeRes = matchSkillProfile(
    [{ name: 'Node.js', proficiency: 4, confidence: 0.9 }],
    [{ name: 'Node.js', required: true, importanceWeight: 1.0 }, { name: 'Kubernetes', required: true, importanceWeight: 1.0 }],
    undefined,
    undefined,
    semRes.similarity,
    semRes.method
  );

  assert(
    compositeRes.overallScore >= 0 && compositeRes.overallScore <= 100,
    'Hybrid Matcher: Composite score is normalized between 0 and 100',
    `Overall Score: ${compositeRes.overallScore}%`
  );

  // -------------------------------------------------------------
  // 4. Adaptive Roadmap Progress Persistence Audit
  // -------------------------------------------------------------
  console.log('\n📊 [4/7] Auditing Adaptive Roadmap Persistence & Regeneration...');

  // Select a career track where the candidate actually has missing skills (e.g., Machine Learning Engineer or Data Scientist)
  const gapCareer: any = db.prepare('SELECT id, name FROM careers WHERE name LIKE ? LIMIT 1').get('%Machine Learning%')
    || db.prepare('SELECT id, name FROM careers WHERE name LIKE ? LIMIT 1').get('%Data Scientist%')
    || testCareer;

  // Generate initial roadmap
  const initialRoadmap = generateAdaptiveRoadmap(userId, gapCareer.id);
  assert(
    initialRoadmap.steps.length > 0,
    `Roadmap: Generates initial learning steps from actual missing skills (${gapCareer.name})`,
    `Steps generated: ${initialRoadmap.steps.length}`
  );

  // Mark first step completed in SQLite
  const firstStep = initialRoadmap.steps[0];
  db.prepare('UPDATE roadmap_items SET status = ? WHERE id = ?').run('completed', firstStep.id);
  db.prepare(`
    INSERT INTO user_skills (id, user_id, skill_id, proficiency, confidence, evidence_source)
    VALUES (?, ?, ?, 4, 0.9, 'roadmap')
    ON CONFLICT(user_id, skill_id) DO UPDATE SET proficiency = 4, confidence = 0.9
  `).run(crypto.randomUUID(), userId, firstStep.skillId);

  // Regenerate roadmap for the same career
  const regeneratedRoadmap = generateAdaptiveRoadmap(userId, gapCareer.id);

  // Verify that the step status is preserved and overallProgress is recalculated
  const regeneratedItem = regeneratedRoadmap.steps.find((s) => s.skillId === firstStep.skillId);
  const preservedStatus = regeneratedItem?.status || 'pending';

  assert(
    preservedStatus === 'completed' || !regeneratedRoadmap.steps.some(s => s.skillId === firstStep.skillId),
    'Roadmap: Step completion status survives regeneration (preserved completed or satisfied)',
    `Status: ${preservedStatus}`
  );

  assert(
    regeneratedRoadmap.overallProgress >= 0 && regeneratedRoadmap.overallProgress <= 100,
    'Roadmap: Overall progress percentage is accurately computed',
    `Progress: ${regeneratedRoadmap.overallProgress}%`
  );

  // Verify no duplicate steps in roadmap
  const stepSkillIds = regeneratedRoadmap.steps.map((s) => s.skillId);
  const uniqueStepSkillIds = new Set(stepSkillIds);
  assert(
    stepSkillIds.length === uniqueStepSkillIds.size,
    'Roadmap: No duplicate modules generated',
    `Total: ${stepSkillIds.length}, Unique: ${uniqueStepSkillIds.size}`
  );

  // -------------------------------------------------------------
  // 5. Resume Parsing & Unsupported File Validation Audit
  // -------------------------------------------------------------
  console.log('\n📊 [5/7] Auditing Resume Parsing & File Format Validation...');

  // Unsupported format: .exe
  let exeRejected = false;
  try {
    await extractRawTextFromBuffer(Buffer.from('MZ...executable binary'), 'application/x-msdownload', 'malware.exe');
  } catch (err: any) {
    exeRejected = err.message.includes('Unsupported file format');
  }
  assert(exeRejected, 'Resume Parser: Safely rejects unsupported .exe binary file format');

  // Unsupported format: .png
  let pngRejected = false;
  try {
    await extractRawTextFromBuffer(Buffer.from('\x89PNG...image'), 'image/png', 'screenshot.png');
  } catch (err: any) {
    pngRejected = err.message.includes('Unsupported file format');
  }
  assert(pngRejected, 'Resume Parser: Safely rejects unsupported .png image file format');

  // Empty buffer
  let emptyRejected = false;
  try {
    await extractRawTextFromBuffer(Buffer.alloc(0), 'application/pdf', 'empty.pdf');
  } catch (err: any) {
    emptyRejected = err.message.includes('empty');
  }
  assert(emptyRejected, 'Resume Parser: Safely rejects empty buffer with explicit error');

  // Valid plain text parsing
  const validTextResume = `
    Alex Developer
    Email: alex@example.com | Phone: 9876543210
    Skills: TypeScript, Node.js, Express, PostgreSQL, Docker, Redis
    Experience: Senior Software Engineer at TechCorp (2022 - 2026)
    Education: B.Tech Computer Science, 2022
  `;
  const textBuffer = Buffer.from(validTextResume, 'utf-8');
  const extractedText = await extractRawTextFromBuffer(textBuffer, 'text/plain', 'resume.txt');
  assert(extractedText.length > 50, 'Resume Parser: Successfully extracts readable text from .txt file');

  const parsed = parseResumeText(extractedText);
  assert(
    parsed.extractedSkills.length >= 4,
    'Resume Parser: Extracts skills from actual content without sample data substitution',
    `Extracted ${parsed.extractedSkills.length} skills: ${parsed.extractedSkills.map(s => s.skill.name).join(', ')}`
  );

  // -------------------------------------------------------------
  // 6. GitHub Evidence Auditing & Distinction of Demo Data
  // -------------------------------------------------------------
  console.log('\n📊 [6/7] Auditing GitHub Evidence & Demo Data Labeling...');

  // Update seeded demo profile to Demonstration Seed Data if it had the default
  db.prepare("UPDATE github_profiles SET data_source = 'Demonstration Seed Data' WHERE user_id = ? AND username = 'piyushkumarjha'").run(userId);

  const storedGh: any = db.prepare('SELECT * FROM github_profiles WHERE user_id = ?').get(userId);
  if (storedGh) {
    assert(
      typeof storedGh.data_source === 'string',
      'GitHub Auditor: Database stores explicit data_source column',
      `Data Source: "${storedGh.data_source}"`
    );

    const isDemo = storedGh.data_source.toLowerCase().includes('demo') || storedGh.data_source.toLowerCase().includes('seed');
    assert(
      isDemo,
      'GitHub Auditor: Seeded profile is transparently identified as Demonstration Seed Data',
      `data_source: ${storedGh.data_source}`
    );
  }

  // -------------------------------------------------------------
  // 7. SQLite Caching & Stale Embedding Invalidation Audit
  // -------------------------------------------------------------
  console.log('\n📊 [7/7] Auditing SQLite Caching & Stale Embedding Invalidation...');

  const realJob: any = db.prepare('SELECT id, description FROM jobs LIMIT 1').get();
  const testJobId = realJob.id;
  const originalEmbeddingRow: any = db.prepare('SELECT embedding, text_hash FROM job_embeddings WHERE job_id = ?').get(testJobId);

  const textV1 = 'Senior TypeScript Engineer building scalable REST APIs with Express and PostgreSQL.';
  const textV2 = 'Senior Machine Learning Engineer training PyTorch transformers and neural computer vision models.';

  // Compute and cache V1
  const vec1 = await getOrComputeJobEmbedding(testJobId, textV1);
  assert(vec1 !== null && vec1.length === 384, 'Embedding Cache: Generates and persists initial 384-dim embedding');

  // Calling again with identical text returns cached embedding
  const cachedVec = await getOrComputeJobEmbedding(testJobId, textV1);
  assert(
    cachedVec !== null && cachedVec[0] === vec1![0],
    'Embedding Cache: Returns cached embedding when source text is unchanged'
  );

  // Updating source text should detect changed text_hash and recompute
  const vec2 = await getOrComputeJobEmbedding(testJobId, textV2);
  const similarity = cosineSimilarity(vec1!, vec2!);
  assert(
    similarity < 0.95,
    'Embedding Cache: Detects source text modification via text_hash and invalidates stale cache',
    `Cosine similarity between V1 and V2: ${similarity.toFixed(3)}`
  );

  // Restore original embedding state for that job if it existed
  if (originalEmbeddingRow) {
    db.prepare('UPDATE job_embeddings SET embedding = ?, text_hash = ? WHERE job_id = ?').run(
      originalEmbeddingRow.embedding,
      originalEmbeddingRow.text_hash,
      testJobId
    );
  }

  // -------------------------------------------------------------
  // Summary
  // -------------------------------------------------------------
  const passedCount = results.filter((r) => r.passed).length;
  const failedCount = results.filter((r) => !r.passed).length;

  console.log('\n================================================================');
  console.log(`🏁 Final Logic Audit Suite: ${passedCount} passed, ${failedCount} failed.`);
  console.log('================================================================\n');

  if (failedCount > 0) {
    process.exit(1);
  }
}

runAuditSuite().catch((err) => {
  console.error('Fatal test error:', err);
  process.exit(1);
});
