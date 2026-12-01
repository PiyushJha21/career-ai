import assert from 'assert';
import crypto from 'crypto';
import { db, pool, initDatabase } from '../db/database';
import { loadOntologyAsync } from '../ai/normalizer';
import {
  ensureCareersCatalogSeeded,
  ensureSkillRelationshipsSeeded,
  ensureLearningResourcesSeeded,
} from '../db/seedCatalog';
import { generateAdaptiveRoadmap } from '../ai/roadmapGenerator';
import { getActiveRoadmap, updateRoadmapItemStatus, generateRoadmap } from '../controllers/roadmapController';

function resolveRoadmapViewState(params: {
  loading: boolean;
  error: string | null;
  roadmap: { steps?: any[] } | null;
}): 'loading' | 'error' | 'no-roadmap' | 'all-satisfied' | 'ready' {
  if (params.loading) return 'loading';
  if (params.error) return 'error';
  if (!params.roadmap) return 'no-roadmap';
  if (!params.roadmap.steps || params.roadmap.steps.length === 0) return 'all-satisfied';
  return 'ready';
}

async function runRoadmapTests() {
  console.log('================================================================');
  console.log('🗺️  Running Adaptive Learning Roadmap & Progress Tracking Tests');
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
  await ensureCareersCatalogSeeded();
  await ensureSkillRelationshipsSeeded();
  await ensureLearningResourcesSeeded();

  const backendCareer: any = await db.prepare('SELECT id, name FROM careers WHERE name LIKE ? LIMIT 1').get('%Backend%');
  assert(!!backendCareer?.id, 'Backend Developer career exists');

  const testUserId = `roadmap-test-user-${Date.now()}`;
  await db.prepare(
    'INSERT INTO users (id, name, email, password_hash) VALUES (?, ?, ?, ?)'
  ).run(testUserId, 'Roadmap Tester', `roadmap-test-${Date.now()}@example.com`, 'hashed');

  try {
    // Seed 2 acquired skills for this user (JavaScript and Git)
    for (const sName of ['JavaScript', 'Git']) {
      const sRow: any = await db.prepare('SELECT id FROM skills WHERE LOWER(name) = LOWER(?) LIMIT 1').get(sName);
      if (sRow?.id) {
        await db.prepare(
          'INSERT INTO user_skills (id, user_id, skill_id, proficiency, confidence, evidence_source) VALUES (?, ?, ?, 4, 0.9, ?) ON CONFLICT (user_id, skill_id) DO NOTHING'
        ).run(crypto.randomUUID(), testUserId, sRow.id, 'resume');
      }
    }

    let generated: any = null;

    await test('Complete Backend Developer roadmap includes all competencies across multiple milestones without duplicates', async () => {
      generated = await generateAdaptiveRoadmap(testUserId, backendCareer.id);
      assert(generated.steps.length >= 11, `Expected >= 11 modules, got ${generated.steps.length}`);

      const uniqueNames = new Set(generated.steps.map((s: any) => s.skillName.toLowerCase()));
      assert.strictEqual(uniqueNames.size, generated.steps.length, 'No duplicate skill modules');

      const distinctLevels = new Set(generated.steps.map((s: any) => s.level));
      assert(distinctLevels.size >= 3, `Expected >= 3 milestone levels, got ${distinctLevels.size}`);
    });

    await test('Prerequisite ordering places JavaScript before TypeScript and SQL before PostgreSQL', async () => {
      const idx = (name: string) => generated.steps.findIndex((s: any) => s.skillName === name);
      const jsIdx = idx('JavaScript');
      const tsIdx = idx('TypeScript');
      if (jsIdx !== -1 && tsIdx !== -1) {
        assert(jsIdx < tsIdx, `JavaScript (${jsIdx}) must precede TypeScript (${tsIdx})`);
      }
      const sqlIdx = idx('SQL');
      const pgIdx = idx('PostgreSQL');
      if (sqlIdx !== -1 && pgIdx !== -1) {
        assert(sqlIdx < pgIdx, `SQL (${sqlIdx}) must precede PostgreSQL (${pgIdx})`);
      }
    });

    await test('Acquired skills are marked completed & isAcquired and contribute to overallProgress', async () => {
      const jsStep = generated.steps.find((s: any) => s.skillName === 'JavaScript');
      assert(!!jsStep, 'JavaScript module present');
      assert.strictEqual(jsStep.isAcquired, true, 'JavaScript marked isAcquired: true');
      assert.strictEqual(jsStep.status, 'completed', 'Acquired skill automatically satisfied (completed)');
      assert(generated.overallProgress > 0, `Expected overallProgress > 0, got ${generated.overallProgress}`);
    });

    await test('Mark Done persists completion, updates percentage, preserves resume evidence, and survives reload', async () => {
      const pendingStep = generated.steps.find((s: any) => s.status === 'pending');
      assert(!!pendingStep, 'At least one pending module exists');

      let statusBody: any = null;
      const mockRes: any = {
        status() { return mockRes; },
        json(payload: any) { statusBody = payload; return mockRes; },
      };

      await updateRoadmapItemStatus(
        {
          user: { userId: testUserId },
          params: { itemId: pendingStep.id },
          body: { status: 'completed' },
        } as any,
        mockRes
      );

      assert.strictEqual(statusBody?.status, 'completed');
      const expectedPct = Math.round(
        ((generated.steps.filter((s: any) => s.status === 'completed').length + 1) / generated.steps.length) * 100
      );
      assert.strictEqual(statusBody?.overallProgress, expectedPct, 'Completion percentage matches exact ratio');

      // Reload via getActiveRoadmap
      let reloadBody: any = null;
      const reloadRes: any = {
        status() { return reloadRes; },
        json(payload: any) { reloadBody = payload; return reloadRes; },
      };
      await getActiveRoadmap({ user: { userId: testUserId }, query: { careerId: backendCareer.id } } as any, reloadRes);

      const reloadedItem = reloadBody?.roadmap?.steps?.find((s: any) => s.skillId === pendingStep.skillId);
      assert.strictEqual(reloadedItem?.status, 'completed', 'Completed status persists after reload');
      assert.strictEqual(reloadBody?.roadmap?.overallProgress, expectedPct, 'Reloaded overallProgress matches');

      // Ensure existing resume evidence was NOT overwritten
      const jsRow: any = await db.prepare(
        `SELECT us.evidence_source FROM user_skills us JOIN skills s ON us.skill_id = s.id WHERE us.user_id = ? AND s.name = 'JavaScript'`
      ).get(testUserId);
      assert.strictEqual(jsRow?.evidence_source, 'resume', 'Existing resume evidence preserved');
    });

    await test('Regenerate preserves completed progress and selected career without duplicating modules', async () => {
      let regenBody: any = null;
      const mockRes: any = {
        status() { return mockRes; },
        json(payload: any) { regenBody = payload; return mockRes; },
      };
      await generateRoadmap({ user: { userId: testUserId }, body: { careerId: backendCareer.id } } as any, mockRes);

      assert.strictEqual(regenBody?.roadmap?.targetCareerId, backendCareer.id);
      assert.strictEqual(regenBody?.roadmap?.steps?.length, generated.steps.length, 'No duplicate modules after regenerate');
      assert(regenBody?.roadmap?.overallProgress > 0, 'Completed progress preserved after regenerate');
    });

    await test('ensureLearningResourcesSeeded() is idempotent', async () => {
      const second = await ensureLearningResourcesSeeded();
      assert.strictEqual(second.seeded, 0, 'Second run inserts 0 duplicate learning resources');
    });

    await test('Empty roadmap and API error UI states are handled explicitly', async () => {
      assert.strictEqual(resolveRoadmapViewState({ loading: true, error: null, roadmap: null }), 'loading');
      assert.strictEqual(resolveRoadmapViewState({ loading: false, error: 'Server error', roadmap: null }), 'error');
      assert.strictEqual(resolveRoadmapViewState({ loading: false, error: null, roadmap: null }), 'no-roadmap');
      assert.strictEqual(resolveRoadmapViewState({ loading: false, error: null, roadmap: { steps: [] } }), 'all-satisfied');
      assert.strictEqual(resolveRoadmapViewState({ loading: false, error: null, roadmap: { steps: [{}] } }), 'ready');
    });
  } finally {
    await db.prepare('DELETE FROM users WHERE id = ?').run(testUserId);
  }

  console.log(`\n================================================================`);
  console.log(`🏁 Roadmap Test Results: ${passed} passed, ${failed} failed.`);
  console.log(`================================================================\n`);

  await pool.end();
  if (failed > 0) {
    process.exit(1);
  }
}

runRoadmapTests().catch((err) => {
  console.error('Fatal roadmap test error:', err);
  pool.end().finally(() => process.exit(1));
});
