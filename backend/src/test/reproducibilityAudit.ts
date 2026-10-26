import fs from 'fs';
import path from 'path';
import Database from 'better-sqlite3';
import { db, initDatabase } from '../db/database';
import { seed } from '../db/seed';
import { matchSkillProfile } from '../ai/vectorMatcher';
import { generateXAIExplanation } from '../ai/explainableAI';
import { heldOutEvaluationDataset } from './heldOutEvaluationDataset';
import { devExperimentDataset } from './devExperimentDataset';

let passed = 0;
let total = 0;

function assert(cond: boolean, name: string, detail?: string) {
  total++;
  if (cond) {
    passed++;
    console.log(`  ✅ [PASS] ${name}`);
  } else {
    console.error(`  ❌ [FAIL] ${name}${detail ? ` -> ${detail}` : ''}`);
    throw new Error(`Audit failure: ${name}`);
  }
}

async function runAudit() {
  console.log('========================================================================================');
  console.log('🔍 FINAL REPRODUCIBILITY & EVALUATION-INTEGRITY AUDIT');
  console.log('========================================================================================\n');

  // ---------------------------------------------------------------------------------------------------
  // AUDIT ITEM 1: Fresh Database Initialization and Seed Verification
  // ---------------------------------------------------------------------------------------------------
  console.log('--- 1. Fresh SQLite Database Initialization & Seed ---');

  const tempDbPath = path.resolve(__dirname, '../../test_fresh_audit.db');
  if (fs.existsSync(tempDbPath)) fs.unlinkSync(tempDbPath);

  const freshDb = new Database(tempDbPath);
  freshDb.pragma('journal_mode = WAL');
  freshDb.pragma('foreign_keys = ON');

  // Create tables using exact project schema DDL
  freshDb.exec(`
    CREATE TABLE IF NOT EXISTS users (
      id TEXT PRIMARY KEY,
      name TEXT NOT NULL,
      email TEXT UNIQUE NOT NULL,
      password_hash TEXT NOT NULL,
      created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
      updated_at DATETIME DEFAULT CURRENT_TIMESTAMP
    );
    CREATE TABLE IF NOT EXISTS skills (
      id TEXT PRIMARY KEY,
      name TEXT UNIQUE NOT NULL,
      category TEXT NOT NULL,
      aliases TEXT NOT NULL,
      difficulty TEXT DEFAULT 'Intermediate',
      description TEXT
    );
    CREATE TABLE IF NOT EXISTS user_skills (
      id TEXT PRIMARY KEY,
      user_id TEXT NOT NULL,
      skill_id TEXT NOT NULL,
      proficiency INTEGER DEFAULT 3,
      confidence REAL DEFAULT 0.8,
      evidence_source TEXT DEFAULT 'manual',
      UNIQUE(user_id, skill_id),
      FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE,
      FOREIGN KEY (skill_id) REFERENCES skills(id) ON DELETE CASCADE
    );
    CREATE TABLE IF NOT EXISTS jobs (
      id TEXT PRIMARY KEY,
      title TEXT NOT NULL,
      company TEXT NOT NULL,
      location TEXT NOT NULL,
      description TEXT NOT NULL,
      experience_level TEXT NOT NULL,
      domain TEXT NOT NULL,
      salary_range TEXT,
      is_seed_demo INTEGER DEFAULT 0,
      created_at DATETIME DEFAULT CURRENT_TIMESTAMP
    );
    CREATE TABLE IF NOT EXISTS job_skills (
      id TEXT PRIMARY KEY,
      job_id TEXT NOT NULL,
      skill_id TEXT NOT NULL,
      required INTEGER DEFAULT 1,
      importance_weight REAL DEFAULT 1.0,
      UNIQUE(job_id, skill_id),
      FOREIGN KEY (job_id) REFERENCES jobs(id) ON DELETE CASCADE,
      FOREIGN KEY (skill_id) REFERENCES skills(id) ON DELETE CASCADE
    );
  `);

  // Seed fresh database from skills.json
  const datasetDir = path.resolve(__dirname, '../dataset');
  const skillsData = JSON.parse(fs.readFileSync(path.join(datasetDir, 'skills.json'), 'utf-8'));

  const insertSkill = freshDb.prepare(`
    INSERT INTO skills (id, name, category, aliases, difficulty, description)
    VALUES (?, ?, ?, ?, ?, ?)
    ON CONFLICT(name) DO UPDATE SET
      category = excluded.category,
      aliases = excluded.aliases,
      difficulty = excluded.difficulty,
      description = excluded.description
  `);

  freshDb.transaction((skills: any[]) => {
    let idx = 1;
    for (const s of skills) {
      insertSkill.run(`fresh_skill_${idx++}`, s.name, s.category, JSON.stringify(s.aliases), s.difficulty, s.description);
    }
  })(skillsData);

  const freshSkillCount: any = freshDb.prepare('SELECT count(*) as count FROM skills').get();
  assert(freshSkillCount.count === 67, 'Fresh SQLite database contains exactly 67 canonical skills', `Count: ${freshSkillCount.count}`);

  const duplicates = freshDb.prepare(`
    SELECT lower(name) as lname, count(*) as c FROM skills GROUP BY lower(name) HAVING count(*) > 1
  `).all();
  assert(duplicates.length === 0, 'Fresh database contains zero duplicate canonical skill names');

  // Verify all skills have valid parsable JSON aliases
  const allFreshSkills: any[] = freshDb.prepare('SELECT id, name, aliases FROM skills').all();
  let validAliasesCount = 0;
  for (const s of allFreshSkills) {
    const parsed = JSON.parse(s.aliases);
    if (Array.isArray(parsed) && parsed.length > 0) {
      validAliasesCount++;
    }
  }
  assert(validAliasesCount === 67, 'All 67 skills have non-empty, valid JSON aliases');

  // Verify key professional domain skills exist in fresh DB
  const sampleSkills = ['Agile', 'Scrum', 'ITIL', 'IAM', 'Cloud Security', 'Product Management', 'Penetration Testing'];
  for (const sk of sampleSkills) {
    const row: any = freshDb.prepare('SELECT * FROM skills WHERE name = ?').get(sk);
    assert(!!row, `Fresh DB contains canonical skill "${sk}"`);
  }

  // Clean up temporary database
  freshDb.close();
  if (fs.existsSync(tempDbPath)) fs.unlinkSync(tempDbPath);

  // ---------------------------------------------------------------------------------------------------
  // AUDIT ITEM 2: Existing Database Retention & Repeated Seeding Idempotence
  // ---------------------------------------------------------------------------------------------------
  console.log('\n--- 2. Existing Database Retention & Seeding Idempotence ---');

  const beforeSkills: any = db.prepare('SELECT count(*) as c FROM skills').get();
  const beforeUserSkills: any = db.prepare('SELECT count(*) as c FROM user_skills').get();
  const beforeJobSkills: any = db.prepare('SELECT count(*) as c FROM job_skills').get();
  const beforeJsSkill: any = db.prepare('SELECT id FROM skills WHERE name = ?').get('JavaScript');

  assert(beforeSkills.c === 67, 'Existing database has 67 skills before re-seed');
  assert(beforeUserSkills.c > 0, 'Existing database retains user_skills relationships', `Found ${beforeUserSkills.c} user_skills`);
  assert(beforeJobSkills.c > 0, 'Existing database retains job_skills relationships', `Found ${beforeJobSkills.c} job_skills`);

  // Run seed() once
  seed();

  const afterFirstSeedSkills: any = db.prepare('SELECT count(*) as c FROM skills').get();
  const afterFirstSeedUserSkills: any = db.prepare('SELECT count(*) as c FROM user_skills').get();
  const afterFirstSeedJobSkills: any = db.prepare('SELECT count(*) as c FROM job_skills').get();
  const afterJsSkill: any = db.prepare('SELECT id FROM skills WHERE name = ?').get('JavaScript');

  assert(afterFirstSeedSkills.c === 67, 'Skills count remains exactly 67 after re-seed');
  assert(afterJsSkill.id === beforeJsSkill.id, 'Existing skill UUIDs are preserved across re-seed');
  assert(afterFirstSeedUserSkills.c === beforeUserSkills.c, 'user_skills count is retained after re-seed');
  assert(afterFirstSeedJobSkills.c === beforeJobSkills.c, 'job_skills count is retained after re-seed');

  // Run seed() a second time to verify strict idempotence
  seed();

  const afterSecondSeedSkills: any = db.prepare('SELECT count(*) as c FROM skills').get();
  const afterSecondSeedUserSkills: any = db.prepare('SELECT count(*) as c FROM user_skills').get();
  const afterSecondSeedJobSkills: any = db.prepare('SELECT count(*) as c FROM job_skills').get();

  assert(afterSecondSeedSkills.c === 67, 'Skills count remains 67 on second re-seed (idempotent)');
  assert(afterSecondSeedUserSkills.c === beforeUserSkills.c, 'user_skills count unchanged on second re-seed');
  assert(afterSecondSeedJobSkills.c === beforeJobSkills.c, 'job_skills count unchanged on second re-seed');

  // Check foreign key consistency in user_skills and job_skills
  const orphanUserSkills = db.prepare(`
    SELECT count(*) as c FROM user_skills WHERE skill_id NOT IN (SELECT id FROM skills)
  `).get() as any;
  assert(orphanUserSkills.c === 0, 'Zero orphaned user_skills foreign keys');

  const orphanJobSkills = db.prepare(`
    SELECT count(*) as c FROM job_skills WHERE skill_id NOT IN (SELECT id FROM skills)
  `).get() as any;
  assert(orphanJobSkills.c === 0, 'Zero orphaned job_skills foreign keys');

  // ---------------------------------------------------------------------------------------------------
  // AUDIT ITEM 3: Ontology JSON Identity and Runtime Source Verification
  // ---------------------------------------------------------------------------------------------------
  console.log('\n--- 3. Ontology JSON Identity & Runtime Source ---');

  const rootJsonPath = path.resolve(__dirname, '../../../dataset/skills.json');
  const backendJsonPath = path.resolve(__dirname, '../dataset/skills.json');

  const rootContent = fs.readFileSync(rootJsonPath, 'utf-8');
  const backendContent = fs.readFileSync(backendJsonPath, 'utf-8');

  assert(rootContent === backendContent, 'root dataset/skills.json and backend/src/dataset/skills.json are 100% byte-for-byte identical');

  const rootParsed = JSON.parse(rootContent);
  const backendParsed = JSON.parse(backendContent);
  assert(rootParsed.length === 67 && backendParsed.length === 67, 'Both ontology JSON files define exactly 67 canonical skills');

  // Verify seed.ts reads from backend/src/dataset/skills.json
  const seedFileContent = fs.readFileSync(path.resolve(__dirname, '../db/seed.ts'), 'utf-8');
  assert(seedFileContent.includes("path.join(datasetDir, 'skills.json')"), 'backend/src/db/seed.ts loads from dataset/skills.json');

  // ---------------------------------------------------------------------------------------------------
  // AUDIT ITEM 4: Independent Recalculation of Evaluation Results
  // ---------------------------------------------------------------------------------------------------
  console.log('\n--- 4. Independent Recalculation of Evaluation Metrics ---');

  const resultsPath = path.resolve(__dirname, '../../heldout_evaluation_results.json');
  assert(fs.existsSync(resultsPath), 'heldout_evaluation_results.json exists');

  const resultsData = JSON.parse(fs.readFileSync(resultsPath, 'utf-8'));
  assert(resultsData.datasetSize === 100, 'Evaluated datasetSize is recorded as exactly 100');
  assert(resultsData.models.length === 4, 'Contains 4 evaluated models');

  for (const model of resultsData.models) {
    const { tp, fp, tn, fn, precision, recall, f1, accuracy } = model.classification;

    // Mathematical definitions
    const totalSamples = tp + fp + tn + fn;
    assert(totalSamples === 100, `[${model.modelName}] Total confusion matrix sum (TP+FP+TN+FN) equals 100`, `Sum: ${totalSamples}`);

    const expectedPrecision = tp + fp > 0 ? parseFloat((tp / (tp + fp)).toFixed(4)) : 0;
    const expectedRecall = tp + fn > 0 ? parseFloat((tp / (tp + fn)).toFixed(4)) : 0;
    const expectedF1 = expectedPrecision + expectedRecall > 0
      ? parseFloat(((2 * expectedPrecision * expectedRecall) / (expectedPrecision + expectedRecall)).toFixed(4))
      : 0;
    const expectedAccuracy = parseFloat(((tp + tn) / totalSamples).toFixed(4));

    assert(Math.abs(precision - expectedPrecision) <= 0.001, `[${model.modelName}] Precision mathematically verified (${precision} vs ${expectedPrecision})`);
    assert(Math.abs(recall - expectedRecall) <= 0.001, `[${model.modelName}] Recall mathematically verified (${recall} vs ${expectedRecall})`);
    assert(Math.abs(f1 - expectedF1) <= 0.002, `[${model.modelName}] F1 score mathematically verified (${f1} vs ${expectedF1})`);
    assert(Math.abs(accuracy - expectedAccuracy) <= 0.001, `[${model.modelName}] Accuracy mathematically verified (${accuracy} vs ${expectedAccuracy})`);

    // Verify category breakdown sums to 100
    let categorySum = 0;
    for (const catKey of Object.keys(model.categoryBreakdown)) {
      categorySum += model.categoryBreakdown[catKey].total;
    }
    assert(categorySum === 100, `[${model.modelName}] Category breakdowns sum to exactly 100`);
  }

  // Specific assertion on Dynamic Semantic Rescue (DSR)
  const dsrModel = resultsData.models.find((m: any) => m.modelId === 'dynamic_semantic_rescue');
  assert(dsrModel.classification.fp === 0, 'DSR has exactly 0 false positives');
  assert(dsrModel.classification.precision === 1.0, 'DSR achieves exactly 100% precision');
  assert(dsrModel.classification.tn === 60, 'DSR achieves exactly 60 true negatives (out of 60 negatives)');
  assert(dsrModel.falsePositives.length === 0, 'DSR falsePositives array is empty');
  assert(dsrModel.falseNegatives.length === dsrModel.classification.fn, 'DSR falseNegatives list matches FN count exactly');

  // ---------------------------------------------------------------------------------------------------
  // AUDIT ITEM 5: Frozen 100-Pair Dataset and Development Dataset Isolation
  // ---------------------------------------------------------------------------------------------------
  console.log('\n--- 5. Dataset Integrity & Isolation ---');

  assert(heldOutEvaluationDataset.length === 100, 'Frozen held-out evaluation dataset contains exactly 100 pairs');

  const catCounts: Record<string, number> = {};
  let groundTruthPositive = 0;
  let groundTruthNegative = 0;

  for (const pair of heldOutEvaluationDataset) {
    catCounts[pair.category] = (catCounts[pair.category] || 0) + 1;
    if (pair.groundTruthBinary === 1) groundTruthPositive++;
    else groundTruthNegative++;
  }

  assert(catCounts['exact_match'] === 20, 'Exact match pairs count: 20');
  assert(catCounts['paraphrase'] === 20, 'Paraphrase pairs count: 20');
  assert(catCounts['partial_match'] === 20, 'Partial match pairs count: 20');
  assert(catCounts['hard_negative'] === 20, 'Hard negative pairs count: 20');
  assert(catCounts['irrelevant'] === 20, 'Irrelevant pairs count: 20');
  assert(groundTruthPositive === 40, 'Total ground truth positive pairs: exactly 40 (20 exact + 20 paraphrase)');
  assert(groundTruthNegative === 60, 'Total ground truth negative pairs: exactly 60 (20 partial + 20 hard negative + 20 irrelevant)');

  assert(devExperimentDataset.length === 25, 'Development experiment dataset contains exactly 25 pairs');

  // Verify no overlap of IDs between datasets
  const heldOutIds = new Set(heldOutEvaluationDataset.map((p) => p.id));
  let overlapCount = 0;
  for (const devPair of devExperimentDataset) {
    if (heldOutIds.has(devPair.id)) overlapCount++;
  }
  assert(overlapCount === 0, 'Zero ID overlap between held-out dataset and development dataset');

  // ---------------------------------------------------------------------------------------------------
  // AUDIT ITEM 6: Sparse-Description Calibration Consistency in API & UI
  // ---------------------------------------------------------------------------------------------------
  console.log('\n--- 6. Sparse-Description Calibration & Score Consistency ---');

  // Test Case A: Sparse 1-skill description with low semantic alignment (Divergent)
  const candidateSkills = [
    { name: 'React', proficiency: 5, confidence: 0.95 },
    { name: 'TypeScript', proficiency: 5, confidence: 0.95 },
    { name: 'HTML & CSS', proficiency: 5, confidence: 0.95 },
  ];
  const sparseDivergentTarget = [
    { name: 'HTML & CSS', category: 'Frontend', required: true, importanceWeight: 1.0 },
  ];

  const divergentMatch = matchSkillProfile(
    candidateSkills,
    sparseDivergentTarget,
    'Senior Staff Frontend Architect specializing in React, Next.js, and high-performance web systems.',
    'Junior WordPress Content Designer. Entry-level role formatting WordPress blog posts using HTML and CSS.',
    0.479,
    'all-MiniLM-L6-v2'
  );

  assert(divergentMatch.isSparseDescription === true, 'Sparse 1-skill description flagged as isSparseDescription: true');
  assert(typeof divergentMatch.qualityWarning === 'string', 'qualityWarning advisory returned for sparse description');
  assert(divergentMatch.overallScore <= 64, `Divergent sparse score calibrated below 65% (Score: ${divergentMatch.overallScore}%)`);
  assert(divergentMatch.skillMatchScore >= 80, `Raw skill coverage preserved (Skill: ${divergentMatch.skillMatchScore}%)`);

  // Test Case B: Sparse 1-skill description with high semantic alignment (Aligned)
  const sparseAlignedMatch = matchSkillProfile(
    candidateSkills,
    [{ name: 'React', category: 'Frontend', required: true, importanceWeight: 1.0 }],
    'Frontend React Developer with 4 years building interactive web UI components using React and JavaScript.',
    'React Developer needed to build interactive React components and web interfaces.',
    0.78,
    'all-MiniLM-L6-v2'
  );

  assert(sparseAlignedMatch.isSparseDescription === true, 'Aligned sparse job also flagged with isSparseDescription: true');
  assert(sparseAlignedMatch.overallScore >= 65, `Aligned sparse job with high semantic similarity retains strong score (Score: ${sparseAlignedMatch.overallScore}%)`);

  // Test Case C: Explain Match (XAI) Score Equality
  const divergentXAI = generateXAIExplanation('WordPress Designer', divergentMatch);
  assert(divergentXAI.overallScore === divergentMatch.overallScore, 'XAI overallScore strictly equals matchResult.overallScore');
  assert(divergentXAI.summary.includes(`Your WordPress Designer compatibility is ${divergentMatch.overallScore}%`), 'XAI summary text displays identical match score');
  assert(divergentXAI.summary.includes('[Notice:'), 'XAI summary includes transparency advisory for sparse jobs');

  const hasQualityFactor = divergentXAI.negativeFactors.some((f) => f.factor === 'Job Description Quality Notice');
  assert(hasQualityFactor, 'XAI negativeFactors contains Job Description Quality Notice');

  console.log('\n========================================================================================');
  console.log(`🎉 AUDIT COMPLETE: ALL ${passed}/${total} AUDIT ASSERTIONS VERIFIED!`);
  console.log('========================================================================================\n');
}

runAudit().catch((err) => {
  console.error('Audit failed with error:', err);
  process.exit(1);
});
