import { Pool, PoolClient, QueryResult, QueryResultRow } from 'pg';
import path from 'path';
import dotenv from 'dotenv';

dotenv.config({ path: path.resolve(__dirname, '../../.env') });

const connectionString =
  process.env.DATABASE_URL || 'postgresql://postgres:postgres@localhost:5433/career_ai';

const isSslRequired =
  connectionString.includes('sslmode=require') ||
  process.env.NODE_ENV === 'production';

export const pool = new Pool({
  connectionString,
  ssl: isSslRequired ? { rejectUnauthorized: false } : undefined,
  max: 20,
  idleTimeoutMillis: 30000,
  connectionTimeoutMillis: 10000,
});

pool.on('error', (err) => {
  console.error('Unexpected error on idle PostgreSQL client:', err);
});

/**
 * Normalizes SQL statements:
 * - Translates SQLite `?` placeholders into PostgreSQL `$1, $2, ...`
 * - Translates SQLite `INSERT OR IGNORE INTO` to PostgreSQL `INSERT INTO ... ON CONFLICT DO NOTHING`
 */
export function normalizeSql(sql: string): string {
  let normalized = sql.trim();

  // Convert "INSERT OR IGNORE INTO" -> "INSERT INTO ... ON CONFLICT DO NOTHING"
  if (/^INSERT\s+OR\s+IGNORE\s+INTO\s+/i.test(normalized)) {
    normalized = normalized.replace(/^INSERT\s+OR\s+IGNORE\s+INTO\s+/i, 'INSERT INTO ');
    if (!/ON\s+CONFLICT/i.test(normalized)) {
      normalized = `${normalized} ON CONFLICT DO NOTHING`;
    }
  }

  // Convert "?" placeholders to "$1", "$2", etc.
  let paramIndex = 1;
  normalized = normalized.replace(/\?/g, () => `$${paramIndex++}`);

  return normalized;
}

function normalizeArgs(args: any[]): any[] {
  if (args.length === 1 && Array.isArray(args[0])) {
    return args[0];
  }
  return args;
}

export async function query<T extends QueryResultRow = Record<string, any>>(sql: string, params?: any[]): Promise<QueryResult<T>> {
  const normalizedSql = normalizeSql(sql);
  return pool.query<T>(normalizedSql, params || []);
}

export async function get<T extends QueryResultRow = Record<string, any>>(sql: string, params?: any[]): Promise<T | undefined> {
  const res = await query<T>(sql, params);
  return res.rows[0];
}

export async function all<T extends QueryResultRow = Record<string, any>>(sql: string, params?: any[]): Promise<T[]> {
  const res = await query<T>(sql, params);
  return res.rows;
}

export async function run(sql: string, params?: any[]): Promise<{ changes: number; rowCount: number }> {
  const res = await query(sql, params);
  const count = res.rowCount || 0;
  return { changes: count, rowCount: count };
}

export async function exec(sql: string): Promise<void> {
  await pool.query(sql);
}

export async function transaction<T>(callback: (client: PoolClient) => Promise<T>): Promise<T> {
  const client = await pool.connect();
  try {
    await client.query('BEGIN');
    const result = await callback(client);
    await client.query('COMMIT');
    return result;
  } catch (error) {
    await client.query('ROLLBACK');
    throw error;
  } finally {
    client.release();
  }
}

/**
 * Universal db adapter compatible with both existing controller syntax and modern async calls.
 */
export const db = {
  pool,
  query,
  get,
  all,
  run,
  exec,
  transaction,
  prepare: (sql: string) => ({
    get: async (...args: any[]) => get(sql, normalizeArgs(args)),
    all: async (...args: any[]) => all(sql, normalizeArgs(args)),
    run: async (...args: any[]) => run(sql, normalizeArgs(args)),
  }),
  pragma: (_cmd: string) => {
    // No-op for SQLite PRAGMA compatibility
  },
  close: async () => {
    await pool.end();
  },
};

export async function initDatabase(): Promise<void> {
  console.log('🐘 Initializing PostgreSQL schema and indexes...');

  await pool.query(`
    CREATE TABLE IF NOT EXISTS users (
      id TEXT PRIMARY KEY,
      name TEXT NOT NULL,
      email TEXT UNIQUE NOT NULL,
      password_hash TEXT NOT NULL,
      created_at TIMESTAMPTZ DEFAULT CURRENT_TIMESTAMP,
      updated_at TIMESTAMPTZ DEFAULT CURRENT_TIMESTAMP
    );

    CREATE TABLE IF NOT EXISTS resumes (
      id TEXT PRIMARY KEY,
      user_id TEXT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
      file_name TEXT NOT NULL,
      file_size INTEGER DEFAULT 0,
      mime_type TEXT DEFAULT 'text/plain',
      extracted_text TEXT NOT NULL,
      parsed_data TEXT,
      created_at TIMESTAMPTZ DEFAULT CURRENT_TIMESTAMP
    );

    CREATE TABLE IF NOT EXISTS educations (
      id TEXT PRIMARY KEY,
      user_id TEXT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
      institution TEXT NOT NULL,
      degree TEXT NOT NULL,
      field TEXT NOT NULL,
      start_year INTEGER,
      end_year INTEGER,
      grade TEXT
    );

    CREATE TABLE IF NOT EXISTS experiences (
      id TEXT PRIMARY KEY,
      user_id TEXT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
      company TEXT NOT NULL,
      role TEXT NOT NULL,
      description TEXT NOT NULL,
      start_date TEXT,
      end_date TEXT,
      is_current INTEGER DEFAULT 0
    );

    CREATE TABLE IF NOT EXISTS projects (
      id TEXT PRIMARY KEY,
      user_id TEXT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
      name TEXT NOT NULL,
      description TEXT NOT NULL,
      technologies TEXT NOT NULL,
      github_url TEXT,
      live_url TEXT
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
      user_id TEXT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
      skill_id TEXT NOT NULL REFERENCES skills(id) ON DELETE CASCADE,
      proficiency INTEGER DEFAULT 3,
      confidence REAL DEFAULT 0.8,
      evidence_source TEXT DEFAULT 'manual',
      UNIQUE(user_id, skill_id)
    );

    CREATE TABLE IF NOT EXISTS jobs (
      id TEXT PRIMARY KEY,
      title TEXT NOT NULL,
      company TEXT NOT NULL,
      location TEXT NOT NULL,
      description TEXT NOT NULL,
      experience_level TEXT NOT NULL,
      domain TEXT DEFAULT 'Software Engineering',
      salary_range TEXT,
      is_seed_demo INTEGER DEFAULT 1,
      created_at TIMESTAMPTZ DEFAULT CURRENT_TIMESTAMP
    );

    CREATE TABLE IF NOT EXISTS job_skills (
      id TEXT PRIMARY KEY,
      job_id TEXT NOT NULL REFERENCES jobs(id) ON DELETE CASCADE,
      skill_id TEXT NOT NULL REFERENCES skills(id) ON DELETE CASCADE,
      required INTEGER DEFAULT 1,
      importance_weight REAL DEFAULT 1.0,
      UNIQUE(job_id, skill_id)
    );

    CREATE TABLE IF NOT EXISTS skill_relationships (
      id TEXT PRIMARY KEY,
      source_skill_id TEXT NOT NULL REFERENCES skills(id) ON DELETE CASCADE,
      target_skill_id TEXT NOT NULL REFERENCES skills(id) ON DELETE CASCADE,
      relationship_type TEXT NOT NULL,
      strength REAL DEFAULT 0.8,
      UNIQUE(source_skill_id, target_skill_id, relationship_type)
    );

    CREATE TABLE IF NOT EXISTS careers (
      id TEXT PRIMARY KEY,
      name TEXT UNIQUE NOT NULL,
      description TEXT NOT NULL,
      average_salary TEXT,
      domain TEXT DEFAULT 'Tech'
    );

    CREATE TABLE IF NOT EXISTS career_skills (
      id TEXT PRIMARY KEY,
      career_id TEXT NOT NULL REFERENCES careers(id) ON DELETE CASCADE,
      skill_id TEXT NOT NULL REFERENCES skills(id) ON DELETE CASCADE,
      required INTEGER DEFAULT 1,
      importance_weight REAL DEFAULT 1.0,
      UNIQUE(career_id, skill_id)
    );

    CREATE TABLE IF NOT EXISTS recommendations (
      id TEXT PRIMARY KEY,
      user_id TEXT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
      career_id TEXT NOT NULL REFERENCES careers(id) ON DELETE CASCADE,
      score REAL NOT NULL,
      explanation TEXT NOT NULL,
      created_at TIMESTAMPTZ DEFAULT CURRENT_TIMESTAMP
    );

    CREATE TABLE IF NOT EXISTS roadmaps (
      id TEXT PRIMARY KEY,
      user_id TEXT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
      target_career_id TEXT NOT NULL REFERENCES careers(id) ON DELETE CASCADE,
      overall_progress INTEGER DEFAULT 0,
      created_at TIMESTAMPTZ DEFAULT CURRENT_TIMESTAMP,
      updated_at TIMESTAMPTZ DEFAULT CURRENT_TIMESTAMP
    );

    CREATE TABLE IF NOT EXISTS roadmap_items (
      id TEXT PRIMARY KEY,
      roadmap_id TEXT NOT NULL REFERENCES roadmaps(id) ON DELETE CASCADE,
      skill_id TEXT NOT NULL REFERENCES skills(id) ON DELETE CASCADE,
      order_index INTEGER NOT NULL,
      level INTEGER DEFAULT 1,
      status TEXT DEFAULT 'pending',
      estimated_hours INTEGER DEFAULT 20,
      reason TEXT NOT NULL,
      project_idea TEXT
    );

    CREATE TABLE IF NOT EXISTS learning_resources (
      id TEXT PRIMARY KEY,
      skill_id TEXT NOT NULL REFERENCES skills(id) ON DELETE CASCADE,
      title TEXT NOT NULL,
      type TEXT NOT NULL,
      url TEXT NOT NULL,
      difficulty TEXT DEFAULT 'Beginner',
      estimated_hours INTEGER DEFAULT 10
    );

    CREATE TABLE IF NOT EXISTS what_if_simulations (
      id TEXT PRIMARY KEY,
      user_id TEXT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
      target_job_id TEXT REFERENCES jobs(id) ON DELETE SET NULL,
      target_career_id TEXT REFERENCES careers(id) ON DELETE SET NULL,
      before_score REAL NOT NULL,
      after_score REAL NOT NULL,
      delta REAL NOT NULL,
      unlocked_careers TEXT,
      created_at TIMESTAMPTZ DEFAULT CURRENT_TIMESTAMP
    );

    CREATE TABLE IF NOT EXISTS what_if_skills (
      id TEXT PRIMARY KEY,
      simulation_id TEXT NOT NULL REFERENCES what_if_simulations(id) ON DELETE CASCADE,
      skill_id TEXT NOT NULL REFERENCES skills(id) ON DELETE CASCADE,
      UNIQUE(simulation_id, skill_id)
    );

    CREATE TABLE IF NOT EXISTS github_profiles (
      id TEXT PRIMARY KEY,
      user_id TEXT UNIQUE NOT NULL REFERENCES users(id) ON DELETE CASCADE,
      username TEXT NOT NULL,
      profile_url TEXT NOT NULL,
      avatar_url TEXT,
      total_repos INTEGER DEFAULT 0,
      total_stars INTEGER DEFAULT 0,
      top_languages TEXT,
      data_source TEXT DEFAULT 'Live GitHub REST API v3',
      analyzed_at TIMESTAMPTZ DEFAULT CURRENT_TIMESTAMP
    );

    CREATE TABLE IF NOT EXISTS github_evidences (
      id TEXT PRIMARY KEY,
      github_profile_id TEXT NOT NULL REFERENCES github_profiles(id) ON DELETE CASCADE,
      skill_id TEXT NOT NULL REFERENCES skills(id) ON DELETE CASCADE,
      evidence TEXT NOT NULL,
      confidence REAL DEFAULT 0.75,
      UNIQUE(github_profile_id, skill_id)
    );

    CREATE TABLE IF NOT EXISTS job_embeddings (
      job_id TEXT PRIMARY KEY REFERENCES jobs(id) ON DELETE CASCADE,
      embedding TEXT NOT NULL,
      model_name TEXT NOT NULL,
      text_hash TEXT,
      created_at TIMESTAMPTZ DEFAULT CURRENT_TIMESTAMP
    );

    CREATE TABLE IF NOT EXISTS resume_embeddings (
      resume_id TEXT PRIMARY KEY REFERENCES resumes(id) ON DELETE CASCADE,
      embedding TEXT NOT NULL,
      model_name TEXT NOT NULL,
      text_hash TEXT,
      created_at TIMESTAMPTZ DEFAULT CURRENT_TIMESTAMP
    );

    CREATE INDEX IF NOT EXISTS idx_user_skills_user ON user_skills(user_id);
    CREATE INDEX IF NOT EXISTS idx_job_skills_job ON job_skills(job_id);
    CREATE INDEX IF NOT EXISTS idx_career_skills_career ON career_skills(career_id);
    CREATE INDEX IF NOT EXISTS idx_roadmap_items_roadmap ON roadmap_items(roadmap_id);
    CREATE INDEX IF NOT EXISTS idx_skill_relationships_source ON skill_relationships(source_skill_id);
    CREATE INDEX IF NOT EXISTS idx_skill_relationships_target ON skill_relationships(target_skill_id);
  `);

  console.log('📦 PostgreSQL database initialized with full schema and indexes.');
}
