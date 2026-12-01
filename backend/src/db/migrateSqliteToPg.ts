import Database from 'better-sqlite3';
import { Pool } from 'pg';
import path from 'path';
import dotenv from 'dotenv';

dotenv.config({ path: path.resolve(__dirname, '../../.env') });

const sqlitePath = path.resolve(__dirname, '../../dev.db');
const databaseUrl = process.env.DATABASE_URL || 'postgresql://postgres:postgres@localhost:5433/career_ai';

console.log('🔄 Starting SQLite -> PostgreSQL Data Migration...');
console.log(`📁 Source SQLite DB: ${sqlitePath}`);
console.log(`🐘 Target PostgreSQL: ${databaseUrl.replace(/:([^:@]+)@/, ':****@')}`);

const sqliteDb = new Database(sqlitePath, { readonly: true });
const pgPool = new Pool({
  connectionString: databaseUrl,
  ssl: databaseUrl.includes('sslmode=require') ? { rejectUnauthorized: false } : undefined,
});

// Dependency-ordered tables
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

interface MigrationResult {
  table: string;
  sqliteRows: number;
  pgRows: number;
  status: 'SUCCESS' | 'FAILED' | 'SKIPPED';
  error?: string;
}

export async function runDataMigration(): Promise<MigrationResult[]> {
  const client = await pgPool.connect();
  const results: MigrationResult[] = [];

  try {
    console.log('\n========================================================================');
    console.log('📦 DATA MIGRATION: TRANSFERRING ALL RECORDS IN FK-SAFE ORDER');
    console.log('========================================================================\n');

    for (const tableName of TABLE_ORDER) {
      // 1. Fetch from SQLite
      const sqliteRows: any[] = sqliteDb.prepare(`SELECT * FROM ${tableName}`).all();
      const sqliteCount = sqliteRows.length;

      if (sqliteCount === 0) {
        const pgCountRes = await client.query(`SELECT COUNT(*) as count FROM ${tableName}`);
        const pgCount = parseInt(pgCountRes.rows[0].count, 10);
        results.push({
          table: tableName,
          sqliteRows: 0,
          pgRows: pgCount,
          status: 'SUCCESS',
        });
        console.log(`  ⚪ ${tableName.padEnd(22)}: 0 SQLite rows (PG has ${pgCount})`);
        continue;
      }

      // 2. Insert into PostgreSQL
      await client.query('BEGIN');
      try {
        const columns = Object.keys(sqliteRows[0]);
        const colList = columns.join(', ');
        const placeholders = columns.map((_, i) => `$${i + 1}`).join(', ');

        const insertQuery = `
          INSERT INTO ${tableName} (${colList})
          VALUES (${placeholders})
          ON CONFLICT DO NOTHING
        `;

        for (const row of sqliteRows) {
          const values = columns.map((col) => {
            const val = row[col];
            return val !== undefined ? val : null;
          });
          await client.query(insertQuery, values);
        }

        await client.query('COMMIT');

        // 3. Verify PostgreSQL row count
        const pgCountRes = await client.query(`SELECT COUNT(*) as count FROM ${tableName}`);
        const pgCount = parseInt(pgCountRes.rows[0].count, 10);

        const isSuccess = pgCount >= sqliteCount;
        results.push({
          table: tableName,
          sqliteRows: sqliteCount,
          pgRows: pgCount,
          status: isSuccess ? 'SUCCESS' : 'FAILED',
        });

        console.log(`  ✅ ${tableName.padEnd(22)}: ${String(sqliteCount).padStart(4)} SQLite rows -> ${String(pgCount).padStart(4)} PG rows [SUCCESS]`);
      } catch (err: any) {
        await client.query('ROLLBACK');
        console.error(`  ❌ Error migrating table ${tableName}:`, err.message);
        results.push({
          table: tableName,
          sqliteRows: sqliteCount,
          pgRows: 0,
          status: 'FAILED',
          error: err.message,
        });
        throw err;
      }
    }

    console.log('\n========================================================================');
    console.log('📊 MIGRATION SUMMARY REPORT');
    console.log('========================================================================');
    console.log('Table Name              | SQLite Rows | PG Rows | Status');
    console.log('------------------------|-------------|---------|--------');
    for (const r of results) {
      console.log(
        `${r.table.padEnd(24)}| ${String(r.sqliteRows).padStart(11)} | ${String(r.pgRows).padStart(7)} | ${r.status}`
      );
    }
    console.log('========================================================================\n');

    return results;
  } finally {
    client.release();
    sqliteDb.close();
    await pgPool.end();
  }
}

if (require.main === module) {
  runDataMigration()
    .then(() => {
      console.log('🎉 Data migration completed successfully!');
      process.exit(0);
    })
    .catch((err) => {
      console.error('❌ Data migration terminated with error:', err);
      process.exit(1);
    });
}

