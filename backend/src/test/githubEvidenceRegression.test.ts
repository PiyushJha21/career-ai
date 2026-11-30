import { db } from '../db/database';
import { persistGitHubAnalysis, SkillEvidenceItem } from '../ai/githubAnalyzer';
import crypto from 'crypto';

let passedTests = 0;
let totalTests = 0;

function assert(condition: boolean, testName: string, details?: string) {
  totalTests++;
  if (condition) {
    passedTests++;
    console.log(`  ✅ PASS: ${testName}`);
  } else {
    console.error(`  ❌ FAIL: ${testName}${details ? ` -> ${details}` : ''}`);
    throw new Error(`Test assertion failed: ${testName}`);
  }
}

export async function runGitHubEvidenceRegressionSuite() {
  console.log('========================================================================================');
  console.log('🧪 RUNNING GITHUB EVIDENCE & UNIQUE CONSTRAINT REGRESSION SUITE');
  console.log('========================================================================================\n');

  // Create isolated test user
  const testUserId = crypto.randomUUID();
  const testEmail = `test.gh.${Date.now()}@example.com`;
  await db.prepare(`
    INSERT INTO users (id, name, email, password_hash)
    VALUES (?, ?, ?, 'test_hash')
  `).run(testUserId, 'GitHub Test Candidate', testEmail);

  // Retrieve canonical skills
  const jsSkill: any = await db.prepare('SELECT id, name FROM skills WHERE name = ?').get('JavaScript');
  const dockerSkill: any = await db.prepare('SELECT id, name FROM skills WHERE name = ?').get('Docker');
  const reactSkill: any = await db.prepare('SELECT id, name FROM skills WHERE name = ?').get('React');

  assert(!!jsSkill && !!dockerSkill && !!reactSkill, 'Canonical skills (JavaScript, Docker, React) exist in PostgreSQL');

  try {
    // -------------------------------------------------------------------------------------------------
    // 1. First-time GitHub Profile Analysis
    // -------------------------------------------------------------------------------------------------
    console.log('\n--- 1. First-Time GitHub Profile Analysis ---');

    const firstTimeEvidences: SkillEvidenceItem[] = [
      {
        skillName: 'JavaScript',
        evidence: 'Primary language across 5 public repos (50% codebase)',
        confidence: 0.85,
      },
      {
        skillName: 'Docker',
        evidence: 'Detected container manifests across active projects',
        confidence: 0.80,
      },
    ];

    const result1 = await persistGitHubAnalysis(
      testUserId,
      {
        username: 'testdeveloper',
        avatarUrl: 'https://avatars.githubusercontent.com/u/1000',
        profileUrl: 'https://github.com/testdeveloper',
        totalRepos: 10,
        totalStars: 25,
        topLanguages: { JavaScript: 50, Python: 30, HTML: 20 },
        dataSource: 'Live GitHub REST API v3',
      },
      firstTimeEvidences
    );

    assert(!!result1.profileId, 'First-time analysis returned valid profileId');
    assert(result1.savedEvidences.length === 2, 'Two distinct skill evidences saved');

    const profileInDb: any = await db.prepare('SELECT * FROM github_profiles WHERE user_id = ?').get(testUserId);
    assert(!!profileInDb, 'github_profiles record created in PostgreSQL');
    assert(profileInDb.username === 'testdeveloper', 'Profile username correctly saved');

    const evidencesInDb: any[] = await db.prepare('SELECT * FROM github_evidences WHERE github_profile_id = ?').all(result1.profileId);
    assert(evidencesInDb.length === 2, 'Exactly 2 records exist in github_evidences');

    const userSkillsInDb: any[] = await db.prepare("SELECT * FROM user_skills WHERE user_id = ? AND evidence_source = 'github'").all(testUserId);
    assert(userSkillsInDb.length === 2, 'Corresponding user_skills records created with source "github"');

    // -------------------------------------------------------------------------------------------------
    // 2. Analyzing the Same Profile Twice (Idempotence & No Crash)
    // -------------------------------------------------------------------------------------------------
    console.log('\n--- 2. Analyzing the Same Profile Twice (Idempotent) ---');

    let duplicateCrashError: string | null = null;
    let result2: any = null;

    try {
      result2 = await persistGitHubAnalysis(
        testUserId,
        {
          username: 'testdeveloper',
          avatarUrl: 'https://avatars.githubusercontent.com/u/1000',
          profileUrl: 'https://github.com/testdeveloper',
          totalRepos: 10,
          totalStars: 25,
          topLanguages: { JavaScript: 50, Python: 30, HTML: 20 },
          dataSource: 'Live GitHub REST API v3',
        },
        firstTimeEvidences
      );
    } catch (err: any) {
      duplicateCrashError = err.message;
    }

    assert(duplicateCrashError === null, 'Re-analyzing same profile completes with zero errors (no crash)');
    assert(result2?.profileId === result1.profileId, 'Profile ID is preserved across idempotent re-scans');

    const profilesCount: any = await db.prepare('SELECT count(*) as count FROM github_profiles WHERE user_id = ?').get(testUserId);
    assert(parseInt(profilesCount.count, 10) === 1, 'Only 1 github_profiles record exists for user (no duplicate profile)');

    const evidencesCountAfterRerun: any = await db.prepare('SELECT count(*) as count FROM github_evidences WHERE github_profile_id = ?').get(result1.profileId);
    assert(parseInt(evidencesCountAfterRerun.count, 10) === 2, 'Exactly 2 records remain in github_evidences (no duplicate evidences)');

    // -------------------------------------------------------------------------------------------------
    // 3. Updating Existing Evidence After Repository Changes
    // -------------------------------------------------------------------------------------------------
    console.log('\n--- 3. Updating Existing Evidence After Repository Changes ---');

    const updatedEvidences: SkillEvidenceItem[] = [
      {
        skillName: 'JavaScript',
        evidence: 'Primary language across 12 public repos (75% codebase distribution)',
        confidence: 0.95,
      },
      {
        skillName: 'Docker',
        evidence: 'Production Dockerfile and Docker Compose configurations detected',
        confidence: 0.92,
      },
      {
        skillName: 'React',
        evidence: 'Detected frontend framework in package manifests',
        confidence: 0.88,
      },
    ];

    const result3 = await persistGitHubAnalysis(
      testUserId,
      {
        username: 'testdeveloper',
        avatarUrl: 'https://avatars.githubusercontent.com/u/1000',
        profileUrl: 'https://github.com/testdeveloper',
        totalRepos: 15,
        totalStars: 60,
        topLanguages: { JavaScript: 75, TypeScript: 25 },
        dataSource: 'Live GitHub REST API v3',
      },
      updatedEvidences
    );

    assert(result3.savedEvidences.length === 3, '3 skill evidences returned after repository updates');

    const updatedJsEvidence: any = await db.prepare(`
      SELECT * FROM github_evidences WHERE github_profile_id = ? AND skill_id = ?
    `).get(result1.profileId, jsSkill.id);

    assert(!!updatedJsEvidence, 'JavaScript evidence record exists');
    assert(Number(updatedJsEvidence.confidence) === 0.95, `Confidence updated to 0.95 (Found: ${updatedJsEvidence.confidence})`);
    assert(updatedJsEvidence.evidence.includes('12 public repos'), 'Evidence string updated with latest repository findings');

    const totalEvidencesAfterUpdate: any = await db.prepare('SELECT count(*) as count FROM github_evidences WHERE github_profile_id = ?').get(result1.profileId);
    assert(parseInt(totalEvidencesAfterUpdate.count, 10) === 3, 'Exactly 3 total evidences exist (Docker, JavaScript, React)');

    // -------------------------------------------------------------------------------------------------
    // 4. Duplicate Skill Entries in One Analysis Batch
    // -------------------------------------------------------------------------------------------------
    console.log('\n--- 4. Duplicate Skill Entries in One Analysis Batch ---');

    const batchWithDuplicates: SkillEvidenceItem[] = [
      {
        skillName: 'JavaScript',
        evidence: 'Language detection in 14 repos',
        confidence: 0.92,
      },
      {
        skillName: 'JavaScript',
        evidence: 'Package.json engine specification detected',
        confidence: 0.96,
      },
      {
        skillName: 'Docker',
        evidence: 'Dockerfile found in 3 services',
        confidence: 0.85,
      },
      {
        skillName: 'Docker',
        evidence: 'Docker Swarm configuration present',
        confidence: 0.89,
      },
      {
        skillName: 'Docker',
        evidence: 'Third duplicate Docker entry in single batch',
        confidence: 0.78,
      },
    ];

    let batchCrashError: string | null = null;
    let result4: any = null;

    try {
      result4 = await persistGitHubAnalysis(
        testUserId,
        {
          username: 'testdeveloper',
          avatarUrl: 'https://avatars.githubusercontent.com/u/1000',
          profileUrl: 'https://github.com/testdeveloper',
          totalRepos: 16,
          totalStars: 70,
          topLanguages: { JavaScript: 80, Docker: 20 },
          dataSource: 'Live GitHub REST API v3',
        },
        batchWithDuplicates
      );
    } catch (err: any) {
      batchCrashError = err.message;
    }

    assert(batchCrashError === null, 'Batch with repeated skill entries executes with ZERO constraint errors');
    assert(result4?.savedEvidences.length === 2, 'Deduplicated into exactly 2 canonical skills (JavaScript & Docker)');

    const jsEvAfterBatch: any = await db.prepare(`
      SELECT * FROM github_evidences WHERE github_profile_id = ? AND skill_id = ?
    `).get(result1.profileId, jsSkill.id);

    assert(Number(jsEvAfterBatch.confidence) === 0.96, `Confidence picked maximum of duplicate entries (0.96 vs ${jsEvAfterBatch.confidence})`);
    assert(
      jsEvAfterBatch.evidence.includes('14 repos') && jsEvAfterBatch.evidence.includes('Package.json'),
      'Evidence text merged and preserved from duplicate entries'
    );

    const dockerEvAfterBatch: any = await db.prepare(`
      SELECT * FROM github_evidences WHERE github_profile_id = ? AND skill_id = ?
    `).get(result1.profileId, dockerSkill.id);

    assert(Number(dockerEvAfterBatch.confidence) === 0.89, `Docker confidence picked maximum (0.89 vs ${dockerEvAfterBatch.confidence})`);

    // Verify PostgreSQL unique constraint integrity
    const allEvidencesForProfile: any[] = await db.prepare('SELECT skill_id, count(*) as count FROM github_evidences WHERE github_profile_id = ? GROUP BY skill_id').all(result1.profileId);
    const hasAnyDuplicateSkillRow = allEvidencesForProfile.some((r) => parseInt(r.count, 10) > 1);
    assert(!hasAnyDuplicateSkillRow, 'Zero duplicate (github_profile_id, skill_id) rows exist in PostgreSQL');

    // -------------------------------------------------------------------------------------------------
    // 5. Raw SQL Direct Upsert Safety Verification
    // -------------------------------------------------------------------------------------------------
    console.log('\n--- 5. Direct SQL ON CONFLICT Resolution Verification ---');

    let directSqlError: string | null = null;
    try {
      // Execute 3 identical insertions directly at SQL level
      await db.prepare(`
        INSERT INTO github_evidences (id, github_profile_id, skill_id, evidence, confidence)
        VALUES (?, ?, ?, ?, ?)
        ON CONFLICT(github_profile_id, skill_id) DO UPDATE SET
          evidence = excluded.evidence,
          confidence = excluded.confidence
      `).run(crypto.randomUUID(), result1.profileId, jsSkill.id, 'Direct SQL Run 1', 0.91);
      await db.prepare(`
        INSERT INTO github_evidences (id, github_profile_id, skill_id, evidence, confidence)
        VALUES (?, ?, ?, ?, ?)
        ON CONFLICT(github_profile_id, skill_id) DO UPDATE SET
          evidence = excluded.evidence,
          confidence = excluded.confidence
      `).run(crypto.randomUUID(), result1.profileId, jsSkill.id, 'Direct SQL Run 2', 0.93);
      await db.prepare(`
        INSERT INTO github_evidences (id, github_profile_id, skill_id, evidence, confidence)
        VALUES (?, ?, ?, ?, ?)
        ON CONFLICT(github_profile_id, skill_id) DO UPDATE SET
          evidence = excluded.evidence,
          confidence = excluded.confidence
      `).run(crypto.randomUUID(), result1.profileId, jsSkill.id, 'Direct SQL Run 3', 0.97);
    } catch (err: any) {
      directSqlError = err.message;
    }

    assert(directSqlError === null, 'Direct repeated SQL statements on unique key resolve cleanly via ON CONFLICT');
    const finalJsEv: any = await db.prepare('SELECT * FROM github_evidences WHERE github_profile_id = ? AND skill_id = ?').get(result1.profileId, jsSkill.id);
    assert(Number(finalJsEv.confidence) === 0.97 && finalJsEv.evidence === 'Direct SQL Run 3', 'Final SQL upsert state correctly persisted');

    console.log('\n========================================================================================');
    console.log(`🎉 ALL ${passedTests}/${totalTests} GITHUB EVIDENCE REGRESSION TESTS PASSED!`);
    console.log('========================================================================================\n');
  } finally {
    // Cleanup test user and cascaded records
    await db.prepare('DELETE FROM github_evidences WHERE github_profile_id IN (SELECT id FROM github_profiles WHERE user_id = ?)').run(testUserId);
    await db.prepare('DELETE FROM github_profiles WHERE user_id = ?').run(testUserId);
    await db.prepare('DELETE FROM user_skills WHERE user_id = ?').run(testUserId);
    await db.prepare('DELETE FROM users WHERE id = ?').run(testUserId);
  }
}

if (require.main === module) {
  runGitHubEvidenceRegressionSuite().catch((err) => {
    console.error('Test execution failed:', err);
    process.exit(1);
  });
}
