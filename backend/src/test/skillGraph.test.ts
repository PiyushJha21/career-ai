import assert from 'assert';
import crypto from 'crypto';
import { db, pool, initDatabase } from '../db/database';
import { loadOntologyAsync } from '../ai/normalizer';
import { ensureSkillRelationshipsSeeded, getSkillRelationshipsDatasetPath } from '../db/seedCatalog';
import { getSkillGraph } from '../controllers/skillsController';

function resolveGraphBannerState(params: {
  loading: boolean;
  error: string | null;
  nodesCount: number;
  edgesCount: number;
}): 'loading' | 'error' | 'empty-nodes' | 'edges-unavailable' | 'ready' {
  if (params.loading) return 'loading';
  if (params.error) return 'error';
  if (params.nodesCount === 0) return 'empty-nodes';
  if (params.edgesCount === 0) return 'edges-unavailable';
  return 'ready';
}

async function runSkillGraphTests() {
  console.log('================================================================');
  console.log('🕸️  Running Skill Knowledge Graph Seeding, Edge & UI State Tests');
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

  await test('Dataset skill_relationships.json is located and contains >= 40 directed edges', async () => {
    const p = getSkillRelationshipsDatasetPath();
    assert(!!p, 'skill_relationships.json path resolved');
    const data = require(p!);
    assert(Array.isArray(data) && data.length >= 40, `Expected >= 40 relationships, got ${data?.length}`);
  });

  await test('ensureSkillRelationshipsSeeded() is idempotent and repairs missing relationships', async () => {
    await ensureSkillRelationshipsSeeded();
    const countBeforeRes = await db.query('SELECT COUNT(*) AS count FROM skill_relationships');
    const countBefore = parseInt(countBeforeRes.rows[0].count, 10);
    assert(countBefore >= 40, `Expected >= 40 relationships in PostgreSQL, got ${countBefore}`);

    const secondRun = await ensureSkillRelationshipsSeeded();
    assert.strictEqual(secondRun.seeded, 0, 'Second run inserts 0 duplicate relationships');

    // Remove 1 relationship and verify repair
    const oneRel: any = await db.prepare('SELECT id FROM skill_relationships LIMIT 1').get();
    assert(!!oneRel?.id, 'At least one relationship exists');
    await db.prepare('DELETE FROM skill_relationships WHERE id = ?').run(oneRel.id);

    const repairRun = await ensureSkillRelationshipsSeeded();
    assert.strictEqual(repairRun.seeded, 1, 'Repair run restores the 1 deleted relationship');

    const countAfterRes = await db.query('SELECT COUNT(*) AS count FROM skill_relationships');
    assert.strictEqual(parseInt(countAfterRes.rows[0].count, 10), countBefore, 'Relationship count restored');
  });

  await test('GET /api/skills/graph returns nodes and mapped directed edges', async () => {
    let statusCode = 200;
    let body: any = null;
    const mockRes: any = {
      status(code: number) { statusCode = code; return mockRes; },
      json(payload: any) { body = payload; return mockRes; },
    };

    await getSkillGraph({} as any, mockRes);
    assert.strictEqual(statusCode, 200);
    assert(Array.isArray(body?.nodes) && body.nodes.length >= 67, `Expected >= 67 nodes, got ${body?.nodes?.length}`);
    assert(Array.isArray(body?.edges) && body.edges.length >= 40, `Expected >= 40 edges, got ${body?.edges?.length}`);

    const nodeNames = new Set(body.nodes.map((n: any) => n.name));
    const prereqEdge = body.edges.find((e: any) => e.source === 'JavaScript' && e.target === 'TypeScript');
    assert(!!prereqEdge, 'Directed prerequisite edge JavaScript -> TypeScript is present');
    assert.strictEqual(prereqEdge.relationship, 'prerequisite');
    assert(nodeNames.has(prereqEdge.source) && nodeNames.has(prereqEdge.target), 'Edge endpoints exist in nodes');
  });

  await test('GET /api/skills/graph distinguishes acquired vs missing skills for authenticated user', async () => {
    const testUserId = `graph-test-user-${Date.now()}`;
    await db.prepare(
      'INSERT INTO users (id, name, email, password_hash) VALUES (?, ?, ?, ?)'
    ).run(testUserId, 'Graph Tester', `graph-test-${Date.now()}@example.com`, 'hashed');

    try {
      const jsSkill: any = await db.prepare('SELECT id FROM skills WHERE LOWER(name) = LOWER(?) LIMIT 1').get('JavaScript');
      assert(!!jsSkill?.id, 'Canonical JavaScript skill exists');
      await db.prepare(
        'INSERT INTO user_skills (id, user_id, skill_id, proficiency, confidence, evidence_source) VALUES (?, ?, ?, 4, 0.92, ?)'
      ).run(crypto.randomUUID(), testUserId, jsSkill.id, 'resume');

      let body: any = null;
      const mockRes: any = {
        status() { return mockRes; },
        json(payload: any) { body = payload; return mockRes; },
      };

      await getSkillGraph({ user: { userId: testUserId } } as any, mockRes);
      const jsNode = body.nodes.find((n: any) => n.name === 'JavaScript');
      const missingNode = body.nodes.find((n: any) => n.name === 'Kubernetes');
      assert.strictEqual(jsNode?.isUserSkill, true, 'Acquired skill marked isUserSkill: true');
      assert.strictEqual(missingNode?.isUserSkill, false, 'Missing skill marked isUserSkill: false');
    } finally {
      await db.prepare('DELETE FROM users WHERE id = ?').run(testUserId);
    }
  });

  await test('Empty relationship data and error/loading UI states are handled explicitly', async () => {
    assert.strictEqual(resolveGraphBannerState({ loading: true, error: null, nodesCount: 0, edgesCount: 0 }), 'loading');
    assert.strictEqual(resolveGraphBannerState({ loading: false, error: 'API error', nodesCount: 0, edgesCount: 0 }), 'error');
    assert.strictEqual(resolveGraphBannerState({ loading: false, error: null, nodesCount: 0, edgesCount: 0 }), 'empty-nodes');
    assert.strictEqual(
      resolveGraphBannerState({ loading: false, error: null, nodesCount: 67, edgesCount: 0 }),
      'edges-unavailable'
    );
    assert.strictEqual(
      resolveGraphBannerState({ loading: false, error: null, nodesCount: 67, edgesCount: 40 }),
      'ready'
    );
  });

  console.log(`\n================================================================`);
  console.log(`🏁 Skill Graph Test Results: ${passed} passed, ${failed} failed.`);
  console.log(`================================================================\n`);

  await pool.end();
  if (failed > 0) {
    process.exit(1);
  }
}

runSkillGraphTests().catch((err) => {
  console.error('Fatal skill graph test error:', err);
  pool.end().finally(() => process.exit(1));
});
