import assert from 'assert';
import crypto from 'crypto';
import { db, pool, initDatabase } from '../db/database';
import { loadOntologyAsync } from '../ai/normalizer';
import { ensureCareersCatalogSeeded, getCareersDatasetPath } from '../db/seedCatalog';
import { getRecommendations } from '../controllers/careerController';

/**
 * Mirrors frontend/app/careers/page.tsx view-state selection for loading, error, empty, and loaded states.
 */
function resolveCareersViewState(params: {
  loading: boolean;
  error: string | null;
  recommendations: any[];
}): 'loading' | 'error' | 'empty' | 'list' {
  if (params.loading) return 'loading';
  if (params.error) return 'error';
  if (!Array.isArray(params.recommendations) || params.recommendations.length === 0) return 'empty';
  return 'list';
}

async function runCareersCatalogTests() {
  console.log('================================================================');
  console.log('🧭 Running Career Intelligence Seeding, API & UI State Tests');
  console.log('================================================================\n');

  let passed = 0;
  let failed = 0;

  async function test(name: string, fn: () => Promise<void>) {
    try {
      await fn();
      passed++;
      console.log(`  ✅ PASS: ${name}`);
    } catch (err: any) {
      failed++;
      console.error(`  ❌ FAIL: ${name} -> ${err.message}`);
    }
  }

  await initDatabase();
  await loadOntologyAsync();

  await test('Dataset careers.json is located and contains >= 10 career tracks', async () => {
    const p = getCareersDatasetPath();
    assert(!!p, 'careers.json path resolved');
    const data = require(p!);
    assert(Array.isArray(data) && data.length >= 10, `Expected >= 10 careers, got ${data?.length}`);
  });

  await test('ensureCareersCatalogSeeded() ensures careers exist and is idempotent across repeated runs', async () => {
    await ensureCareersCatalogSeeded();
    const countBeforeRes = await db.query('SELECT COUNT(*) AS count FROM careers');
    const countBefore = parseInt(countBeforeRes.rows[0].count, 10);
    assert(countBefore >= 10, `Expected >= 10 careers in PostgreSQL, got ${countBefore}`);

    const secondRun = await ensureCareersCatalogSeeded();
    assert.strictEqual(secondRun.seeded, 0, 'Second run must insert 0 duplicate careers');
    assert.strictEqual(secondRun.relationshipsAdded, 0, 'Second run must add 0 duplicate relationships');
    assert.strictEqual(secondRun.existing, countBefore, 'Second run reports existing count accurately');

    const countAfterRes = await db.query('SELECT COUNT(*) AS count FROM careers');
    const countAfter = parseInt(countAfterRes.rows[0].count, 10);
    assert.strictEqual(countAfter, countBefore, 'Total career count unchanged after idempotent seed');
  });

  await test('ensureCareersCatalogSeeded() repairs missing careers and missing career_skills in a partial catalog', async () => {
    // Pick one seeded career from careers.json and temporarily remove it + strip career_skills from another
    const p = getCareersDatasetPath()!;
    const careersJson = require(p);
    assert(careersJson.length >= 2, 'Need at least 2 careers in careers.json');

    const targetCareerToDelete = careersJson[0].name;
    const targetCareerToStrip = careersJson[1].name;

    const delRow: any = await db.prepare('SELECT id FROM careers WHERE LOWER(name) = LOWER(?) LIMIT 1').get(targetCareerToDelete);
    const stripRow: any = await db.prepare('SELECT id FROM careers WHERE LOWER(name) = LOWER(?) LIMIT 1').get(targetCareerToStrip);
    assert(!!delRow?.id && !!stripRow?.id, 'Target careers exist before partial-catalog simulation');

    const origStripSkillsCountRes: any = await db.prepare('SELECT COUNT(*) AS count FROM career_skills WHERE career_id = ?').get(stripRow.id);
    const origStripSkillsCount = parseInt(origStripSkillsCountRes.count, 10);
    assert(origStripSkillsCount > 0, 'Target career has career_skills before stripping');

    // Simulate partial catalog: delete 1 career and strip career_skills from another
    await db.prepare('DELETE FROM careers WHERE id = ?').run(delRow.id);
    await db.prepare('DELETE FROM career_skills WHERE career_id = ?').run(stripRow.id);

    const repairRes = await ensureCareersCatalogSeeded();
    assert.strictEqual(repairRes.seeded, 1, 'Restored the 1 missing career without duplicating existing ones');
    assert(repairRes.relationshipsAdded >= origStripSkillsCount, 'Restored missing career_skills relationships');

    const restoredCareer: any = await db.prepare('SELECT id FROM careers WHERE LOWER(name) = LOWER(?) LIMIT 1').get(targetCareerToDelete);
    assert(!!restoredCareer?.id, 'Missing career is present again in PostgreSQL');

    const restoredStripCountRes: any = await db.prepare('SELECT COUNT(*) AS count FROM career_skills WHERE career_id = ?').get(stripRow.id);
    assert.strictEqual(
      parseInt(restoredStripCountRes.count, 10),
      origStripSkillsCount,
      'Stripped career_skills relationships fully restored'
    );
  });

  await test('GET /api/careers/recommendations returns ranked recommendations for user with skills', async () => {
    const testUserId = `careers-test-user-${Date.now()}`;
    await db.prepare(
      'INSERT INTO users (id, name, email, password_hash) VALUES (?, ?, ?, ?)'
    ).run(testUserId, 'Careers Tester', `careers-test-${Date.now()}@example.com`, 'hashed');

    try {
      for (const skillName of ['JavaScript', 'TypeScript', 'React', 'Node.js']) {
        const skillRow: any = await db.prepare('SELECT id FROM skills WHERE LOWER(name) = LOWER(?) LIMIT 1').get(skillName);
        if (skillRow?.id) {
          await db.prepare(
            'INSERT INTO user_skills (id, user_id, skill_id, proficiency, confidence, evidence_source) VALUES (?, ?, ?, 4, 0.9, ?) ON CONFLICT (user_id, skill_id) DO NOTHING'
          ).run(crypto.randomUUID(), testUserId, skillRow.id, 'resume');
        }
      }

      let statusCode = 200;
      let body: any = null;
      const mockRes: any = {
        status(code: number) { statusCode = code; return mockRes; },
        json(payload: any) { body = payload; return mockRes; },
      };

      await getRecommendations({ user: { userId: testUserId } } as any, mockRes);
      assert.strictEqual(statusCode, 200);
      assert(Array.isArray(body?.recommendations) && body.recommendations.length >= 10, 'Returns >= 10 recommendations');

      for (let i = 1; i < body.recommendations.length; i++) {
        assert(
          body.recommendations[i - 1].compatibilityScore >= body.recommendations[i].compatibilityScore,
          'Recommendations are ranked by compatibilityScore descending'
        );
      }

      const top = body.recommendations[0];
      assert(typeof top.careerId === 'string' && top.careerId.length > 0, 'Has careerId');
      assert(typeof top.careerName === 'string' && top.careerName.length > 0, 'Has careerName');
      assert(typeof top.description === 'string' && top.description.length > 0, 'Has description');
      assert(Array.isArray(top.matchedSkills) && top.matchedSkills.length >= 1, 'Has matchedSkills');
      assert(Array.isArray(top.missingSkills), 'Has missingSkills array');
      assert(!!top.explanation, 'Has XAI explanation');
    } finally {
      await db.prepare('DELETE FROM users WHERE id = ?').run(testUserId);
    }
  });

  await test('GET /api/careers/recommendations handles user with zero skills without crashing', async () => {
    const emptyUserId = `careers-empty-user-${Date.now()}`;
    await db.prepare(
      'INSERT INTO users (id, name, email, password_hash) VALUES (?, ?, ?, ?)'
    ).run(emptyUserId, 'Empty User', `careers-empty-${Date.now()}@example.com`, 'hashed');

    try {
      let statusCode = 200;
      let body: any = null;
      const mockRes: any = {
        status(code: number) { statusCode = code; return mockRes; },
        json(payload: any) { body = payload; return mockRes; },
      };

      await getRecommendations({ user: { userId: emptyUserId } } as any, mockRes);
      assert.strictEqual(statusCode, 200);
      assert(Array.isArray(body?.recommendations) && body.recommendations.length >= 10);
      assert(body.recommendations.every((r: any) => r.compatibilityScore === 0 && r.matchedSkills.length === 0));
    } finally {
      await db.prepare('DELETE FROM users WHERE id = ?').run(emptyUserId);
    }
  });

  await test('Frontend view-state resolution never renders blank across loading, error, empty, and list states', async () => {
    assert.strictEqual(resolveCareersViewState({ loading: true, error: null, recommendations: [] }), 'loading');
    assert.strictEqual(resolveCareersViewState({ loading: false, error: 'Network error', recommendations: [] }), 'error');
    assert.strictEqual(resolveCareersViewState({ loading: false, error: null, recommendations: [] }), 'empty');
    assert.strictEqual(
      resolveCareersViewState({ loading: false, error: null, recommendations: [{ careerId: '1' }] }),
      'list'
    );
  });

  console.log(`\n================================================================`);
  console.log(`🏁 Career Intelligence Test Results: ${passed} passed, ${failed} failed.`);
  console.log(`================================================================\n`);

  await pool.end();
  if (failed > 0) {
    process.exit(1);
  }
}

runCareersCatalogTests().catch((err) => {
  console.error('Fatal careers catalog test error:', err);
  pool.end().finally(() => process.exit(1));
});
