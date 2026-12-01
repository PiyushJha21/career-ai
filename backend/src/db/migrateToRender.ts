import { Pool } from 'pg';
import path from 'path';
import dotenv from 'dotenv';

dotenv.config({ path: path.resolve(__dirname, '../../.env') });

const sourceUrl = process.env.DATABASE_URL || 'postgresql://postgres:postgres@localhost:5433/career_ai';
const targetUrl = process.env.TARGET_DATABASE_URL || process.env.RENDER_DATABASE_URL;

async function migrateToRender() {
  console.log('========================================================================');
  console.log('🚀 RENDER POSTGRESQL DATA MIGRATION SCRIPT');
  console.log('========================================================================\n');

  if (!targetUrl) {
    console.error('❌ Error: TARGET_DATABASE_URL or RENDER_DATABASE_URL environment variable is required.');
    console.error('Usage: TARGET_DATABASE_URL="postgresql://user:pass@dpg-xxxx.render.com/career_ai" npm run migrate:render\n');
    process.exit(1);
  }

  console.log(`📁 Source Database : ${sourceUrl.replace(/:([^:@]+)@/, ':****@')}`);
  console.log(`🎯 Target Render DB: ${targetUrl.replace(/:([^:@]+)@/, ':****@')}\n`);

  const sourcePool = new Pool({
    connectionString: sourceUrl,
    ssl: sourceUrl.includes('sslmode=require') ? { rejectUnauthorized: false } : undefined,
  });

  const targetPool = new Pool({
    connectionString: targetUrl,
    ssl: { rejectUnauthorized: false }, // Render PostgreSQL requires SSL
  });

  // Verify connection to target
  try {
    const tCheck = await targetPool.query('SELECT current_database(), version();');
    console.log(`✅ Connected to Render PostgreSQL: ${tCheck.rows[0].current_database} (${tCheck.rows[0].version.split(' ')[0]})\n`);
  } catch (err: any) {
    console.error(`❌ Could not connect to target Render PostgreSQL: ${err.message}`);
    process.exit(1);
  }

  // FK-safe migration order
  const TABLE_ORDER = [
    'users',
    'skills',
    'careers',
    'jobs',
    'resumes',
    'educations',
    'experiences',
    'projects',
    'learning_resources',
    'skill_relationships',
    'career_skills',
    'job_skills',
    'user_skills',
    'recommendations',
    'roadmaps',
    'roadmap_items',
    'what_if_simulations',
    'what_if_skills',
    'github_profiles',
    'github_evidences',
    'job_embeddings',
    'resume_embeddings',
  ];

  let totalMigrated = 0;

  for (const table of TABLE_ORDER) {
    // Exclude any transient test records that might contain "test-"
    let filterClause = '';
    if (table === 'users') {
      filterClause = "WHERE email NOT LIKE '%test-%' AND email NOT LIKE '%mock%'";
    }

    const { rows } = await sourcePool.query(`SELECT * FROM ${table} ${filterClause}`);
    if (rows.length === 0) {
      console.log(`  ⚪ ${table.padEnd(22)}: 0 records to transfer`);
      continue;
    }

    const cols = Object.keys(rows[0]);
    const colList = cols.map((c) => `"${c}"`).join(', ');
    const paramPlaceholders = cols.map((_, i) => `$${i + 1}`).join(', ');

    // Conflict targets
    let conflictClause = 'ON CONFLICT DO NOTHING';
    if (table === 'job_embeddings') {
      conflictClause = 'ON CONFLICT(job_id) DO NOTHING';
    } else if (table === 'resume_embeddings') {
      conflictClause = 'ON CONFLICT(resume_id) DO NOTHING';
    } else if (table === 'github_profiles') {
      conflictClause = 'ON CONFLICT(user_id) DO NOTHING';
    } else if (table === 'user_skills') {
      conflictClause = 'ON CONFLICT(user_id, skill_id) DO NOTHING';
    } else if (table === 'job_skills') {
      conflictClause = 'ON CONFLICT(job_id, skill_id) DO NOTHING';
    } else if (table === 'career_skills') {
      conflictClause = 'ON CONFLICT(career_id, skill_id) DO NOTHING';
    } else if (table === 'skill_relationships') {
      conflictClause = 'ON CONFLICT(source_skill_id, target_skill_id, relationship_type) DO NOTHING';
    } else if (cols.includes('id')) {
      conflictClause = 'ON CONFLICT(id) DO NOTHING';
    }

    const insertSql = `
      INSERT INTO ${table} (${colList})
      VALUES (${paramPlaceholders})
      ${conflictClause}
    `;

    let inserted = 0;
    const client = await targetPool.connect();
    try {
      await client.query('BEGIN');
      for (const row of rows) {
        const values = cols.map((c) => row[c]);
        const res = await client.query(insertSql, values);
        if (res.rowCount && res.rowCount > 0) inserted++;
      }
      await client.query('COMMIT');
    } catch (e) {
      await client.query('ROLLBACK');
      throw e;
    } finally {
      client.release();
    }

    const tCountRes = await targetPool.query(`SELECT count(*) as cnt FROM ${table}`);
    console.log(`  ✅ ${table.padEnd(22)}: Transferred ${inserted}/${rows.length} records (Target total: ${tCountRes.rows[0].cnt})`);
    totalMigrated += inserted;
  }

  console.log('\n========================================================================');
  console.log(`🎉 RENDER DATA MIGRATION COMPLETE! Migrated ${totalMigrated} real application records.`);
  console.log('========================================================================\n');

  await sourcePool.end();
  await targetPool.end();
}

migrateToRender().catch((err) => {
  console.error('Fatal migration error:', err);
  process.exit(1);
});
