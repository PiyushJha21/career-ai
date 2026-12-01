import assert from 'assert';
import crypto from 'crypto';
import { db, pool, initDatabase } from '../db/database';
import { loadOntologyAsync } from '../ai/normalizer';
import { ensureJobsCatalogSeeded, getJobsDatasetPath } from '../db/seedCatalog';
import { getAllJobs } from '../controllers/jobController';

function filterJobs(
  jobs: any[],
  searchTerm: string,
  selectedDomain: string,
  selectedExp: string
): any[] {
  const query = searchTerm.trim().toLowerCase();
  return jobs.filter((j) => {
    const matchSearch =
      !query ||
      (j.title || '').toLowerCase().includes(query) ||
      (j.company || '').toLowerCase().includes(query) ||
      (j.location || '').toLowerCase().includes(query);
    const matchDomain = selectedDomain === 'all' || j.domain === selectedDomain;
    const matchExp = selectedExp === 'all' || j.experienceLevel === selectedExp;
    return matchSearch && matchDomain && matchExp;
  });
}

async function runJobsCatalogTests() {
  console.log('================================================================');
  console.log('💼 Running Jobs Catalog Seeding, API & Filter Tests');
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

  await test('Dataset jobs.json is located and contains >= 30 postings', async () => {
    const p = getJobsDatasetPath();
    assert(!!p, 'jobs.json path resolved');
    const data = require(p!);
    assert(Array.isArray(data) && data.length >= 30, `Expected >= 30 jobs, got ${data?.length}`);
  });

  await test('ensureJobsCatalogSeeded() ensures jobs exist and is idempotent across repeated runs', async () => {
    await ensureJobsCatalogSeeded();
    const countBeforeRes = await db.query('SELECT COUNT(*) AS count FROM jobs');
    const countBefore = parseInt(countBeforeRes.rows[0].count, 10);
    assert(countBefore >= 30, `Expected >= 30 jobs in PostgreSQL, got ${countBefore}`);

    const secondRun = await ensureJobsCatalogSeeded();
    assert.strictEqual(secondRun.seeded, 0, 'Second run must insert 0 duplicate jobs');
    assert.strictEqual(secondRun.existing, countBefore, 'Second run reports existing count accurately');

    const countAfterRes = await db.query('SELECT COUNT(*) AS count FROM jobs');
    const countAfter = parseInt(countAfterRes.rows[0].count, 10);
    assert.strictEqual(countAfter, countBefore, 'Total job count unchanged after idempotent seed');
  });

  let fetchedJobs: any[] = [];

  await test('GET /api/jobs (guest) returns >= 30 formatted jobs from PostgreSQL', async () => {
    let statusCode = 200;
    let body: any = null;
    const mockRes: any = {
      status(code: number) {
        statusCode = code;
        return mockRes;
      },
      json(payload: any) {
        body = payload;
        return mockRes;
      },
    };

    await getAllJobs({} as any, mockRes);
    assert.strictEqual(statusCode, 200);
    assert(Array.isArray(body?.jobs), 'Response contains jobs array');
    assert(body.jobs.length >= 30, `Expected >= 30 jobs, got ${body.jobs.length}`);

    const sample = body.jobs[0];
    assert(typeof sample.id === 'string' && sample.id.length > 0, 'Job has id');
    assert(typeof sample.title === 'string' && sample.title.length > 0, 'Job has title');
    assert(typeof sample.company === 'string' && sample.company.length > 0, 'Job has company');
    assert(typeof sample.location === 'string' && sample.location.length > 0, 'Job has location');
    assert(typeof sample.domain === 'string' && sample.domain.length > 0, 'Job has domain');
    assert(typeof sample.experienceLevel === 'string' && sample.experienceLevel.length > 0, 'Job has experienceLevel');
    assert(Array.isArray(sample.skills?.required), 'Job has skills.required array');
    assert(Array.isArray(sample.skills?.preferred), 'Job has skills.preferred array');
    assert.strictEqual(sample.compatibilityScore, null, 'Guest compatibilityScore is null');

    fetchedJobs = body.jobs;
  });

  await test('GET /api/jobs (authenticated) computes compatibilityScore for user skills', async () => {
    const testUserId = `jobs-test-user-${Date.now()}`;
    await db.prepare(
      'INSERT INTO users (id, name, email, password_hash) VALUES (?, ?, ?, ?)'
    ).run(testUserId, 'Jobs Tester', `jobs-test-${Date.now()}@example.com`, 'hashed');

    try {
      const skillRow: any = await db.prepare('SELECT id FROM skills WHERE LOWER(name) = LOWER(?) LIMIT 1').get('JavaScript');
      assert(!!skillRow?.id, 'Canonical JavaScript skill exists');
      await db.prepare(
        'INSERT INTO user_skills (id, user_id, skill_id, proficiency, confidence, evidence_source) VALUES (?, ?, ?, 4, 0.9, ?)'
      ).run(crypto.randomUUID(), testUserId, skillRow.id, 'resume');

      let body: any = null;
      const mockRes: any = {
        status() { return mockRes; },
        json(payload: any) { body = payload; return mockRes; },
      };

      await getAllJobs({ user: { userId: testUserId } } as any, mockRes);
      assert(Array.isArray(body?.jobs) && body.jobs.length >= 30);
      const scored = body.jobs.filter((j: any) => typeof j.compatibilityScore === 'number');
      assert(scored.length >= 30, 'Authenticated user receives numeric compatibilityScore on jobs');
    } finally {
      await db.prepare('DELETE FROM users WHERE id = ?').run(testUserId);
    }
  });

  await test('Search, domain, and experience-level filters preserve defaults and narrow results accurately', async () => {
    const allDefault = filterJobs(fetchedJobs, '', 'all', 'all');
    assert.strictEqual(allDefault.length, fetchedJobs.length, 'Default filters show all jobs');

    const firstJob = fetchedJobs[0];
    const byCompany = filterJobs(fetchedJobs, firstJob.company, 'all', 'all');
    assert(byCompany.length >= 1 && byCompany.every((j) => j.company.toLowerCase().includes(firstJob.company.toLowerCase())));

    const byDomain = filterJobs(fetchedJobs, '', firstJob.domain, 'all');
    assert(byDomain.length >= 1 && byDomain.every((j) => j.domain === firstJob.domain));

    const byExp = filterJobs(fetchedJobs, '', 'all', firstJob.experienceLevel);
    assert(byExp.length >= 1 && byExp.every((j) => j.experienceLevel === firstJob.experienceLevel));
  });

  console.log(`\n================================================================`);
  console.log(`🏁 Jobs Catalog Test Results: ${passed} passed, ${failed} failed.`);
  console.log(`================================================================\n`);

  await pool.end();
  if (failed > 0) {
    process.exit(1);
  }
}

runJobsCatalogTests().catch((err) => {
  console.error('Fatal jobs catalog test error:', err);
  pool.end().finally(() => process.exit(1));
});
