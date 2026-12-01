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

  // Run the case-insensitive skill deduplication migration transactionally with advisory locking
  await migrateCaseInsensitiveSkillDeduplication();

  console.log('📦 PostgreSQL database initialized with full schema and indexes.');
}

/**
 * Safely deduplicates case-insensitive duplicate skills and remaps all foreign keys
 * across every referencing table using explicit deterministic merge policies:
 * - Deterministic conflict resolution for unique constraints: when multiple duplicate rows collide
 *   for the same parent entity, numeric metrics (proficiency, confidence, required, importance, strength)
 *   are merged using MAX() to retain the highest demonstrated rating.
 * - Evidence strings (user_skills, github_evidences): concatenated using DISTINCT non-empty values
 *   with whitespace trimmed to prevent duplicate identical entries. Original text is preserved without fabrication.
 * - Learning resources: distinct resources (differing in URL, title, type, difficulty, or estimated hours)
 *   remain separate rows; only byte-for-byte exact 5-tuple duplicates are consolidated.
 * - Skill descriptions: all distinct descriptions concatenated with ' | '.
 * - Skill aliases: all distinct aliases and casing variants consolidated into a JSON array.
 * - Transaction & Deletion safety: For every table, the designated canonical/target row is UPDATED FIRST
 *   with all merged attributes and canonical ID before any duplicate source rows are deleted.
 *   This ensures no data is ever deleted before the canonical row is successfully written.
 */
export async function migrateCaseInsensitiveSkillDeduplication(customClient?: PoolClient): Promise<number> {
  const executeMigration = async (client: PoolClient): Promise<number> => {
    // 1. Acquire transaction-level advisory lock to ensure only 1 backend instance migrates at a time
    await client.query('SELECT pg_advisory_xact_lock(782348234)');

    // 2. Check if any case-insensitive duplicates exist
    const hasDuplicatesRes = await client.query(`
      SELECT 1 FROM skills
      GROUP BY LOWER(name)
      HAVING COUNT(*) > 1
      LIMIT 1
    `);

    if (hasDuplicatesRes.rows.length === 0) {
      await client.query('CREATE UNIQUE INDEX IF NOT EXISTS idx_skills_lower_name ON skills (LOWER(name))');
      return 0;
    }

    console.log('🔄 Case-insensitive duplicate skills detected. Executing aggregation-first multi-table data merge...');

    // 3. Drop existing unique index temporarily if it exists to allow atomic remapping
    await client.query('DROP INDEX IF EXISTS idx_skills_lower_name');

    // 4. Build mapping table for all skills in duplicate groups (mapping original_id -> canonical_id)
    await client.query(`
      CREATE TEMP TABLE IF NOT EXISTS temp_all_skill_map (
        original_id TEXT PRIMARY KEY,
        canonical_id TEXT,
        canonical_name TEXT,
        lower_name TEXT,
        is_canonical BOOLEAN
      ) ON COMMIT DROP;
      TRUNCATE temp_all_skill_map;

      INSERT INTO temp_all_skill_map
      WITH ranked_skills AS (
        SELECT
          id,
          name,
          LOWER(name) as lower_name,
          category,
          description,
          ROW_NUMBER() OVER (
            PARTITION BY LOWER(name)
            ORDER BY
              -- 1. Metadata richness: specific category > 'General' or empty
              (CASE WHEN category IS NOT NULL AND TRIM(category) != '' AND category != 'General' THEN 0 ELSE 1 END) ASC,
              -- 2. Metadata richness: has meaningful description
              (CASE WHEN description IS NOT NULL AND TRIM(description) != '' THEN 0 ELSE 1 END) ASC,
              -- 3. Appropriate formatting: Mixed case (0) > All uppercase (1) > All lowercase (2)
              (CASE
                WHEN name != LOWER(name) AND name != UPPER(name) THEN 0
                WHEN name = UPPER(name) AND name != LOWER(name) THEN 1
                ELSE 2
              END) ASC,
              -- 4. Stable tie-breaker: deterministic by ID
              id ASC
          ) as rn
        FROM skills
      ),
      canonical_skills AS (
        SELECT id as canonical_id, name as canonical_name, lower_name
        FROM ranked_skills
        WHERE rn = 1
      ),
      duplicate_groups AS (
        SELECT lower_name
        FROM ranked_skills
        GROUP BY lower_name
        HAVING COUNT(*) > 1
      )
      SELECT
        r.id as original_id,
        c.canonical_id,
        c.canonical_name,
        r.lower_name,
        (r.id = c.canonical_id) as is_canonical
      FROM ranked_skills r
      JOIN canonical_skills c ON r.lower_name = c.lower_name
      JOIN duplicate_groups dg ON dg.lower_name = r.lower_name;
    `);

    const duplicateCountRes = await client.query('SELECT COUNT(*) as count FROM temp_all_skill_map WHERE is_canonical IS FALSE');
    const duplicateCount = parseInt(duplicateCountRes.rows[0].count, 10);
    console.log(`📊 Found ${duplicateCount} duplicate skill row(s) across duplicate groups.`);

    if (duplicateCount === 0) {
      await client.query('CREATE UNIQUE INDEX IF NOT EXISTS idx_skills_lower_name ON skills (LOWER(name))');
      return 0;
    }

    // -----------------------------------------------------------------------------------------
    // Step A: user_skills (Aggregate all duplicates for each user, then update target and delete duplicates)
    // -----------------------------------------------------------------------------------------
    await client.query(`
      CREATE TEMP TABLE IF NOT EXISTS temp_agg_user_skills (
        target_row_id TEXT,
        user_id TEXT,
        canonical_id TEXT,
        max_proficiency INTEGER,
        max_confidence REAL,
        merged_evidence TEXT
      ) ON COMMIT DROP;
      TRUNCATE temp_agg_user_skills;

      INSERT INTO temp_agg_user_skills
      WITH matched_rows AS (
        SELECT
          us.id as row_id,
          us.user_id,
          m.canonical_id,
          us.proficiency,
          us.confidence,
          us.evidence_source,
          ROW_NUMBER() OVER (
            PARTITION BY us.user_id, m.canonical_id
            ORDER BY (CASE WHEN m.is_canonical THEN 0 ELSE 1 END) ASC, us.id ASC
          ) as priority_rn
        FROM user_skills us
        JOIN temp_all_skill_map m ON us.skill_id = m.original_id
      ),
      aggregated AS (
        SELECT
          user_id,
          canonical_id,
          MAX(proficiency) as max_proficiency,
          MAX(confidence) as max_confidence,
          string_agg(DISTINCT NULLIF(TRIM(evidence_source), ''), ', ' ORDER BY NULLIF(TRIM(evidence_source), '')) as merged_evidence
        FROM matched_rows
        GROUP BY user_id, canonical_id
      )
      SELECT
        r.row_id as target_row_id,
        r.user_id,
        r.canonical_id,
        a.max_proficiency,
        a.max_confidence,
        COALESCE(a.merged_evidence, r.evidence_source) as merged_evidence
      FROM matched_rows r
      JOIN aggregated a ON r.user_id = a.user_id AND r.canonical_id = a.canonical_id
      WHERE r.priority_rn = 1;

      -- 1. Safely update/promote target row with canonical ID and merged attributes FIRST
      UPDATE user_skills us
      SET
        skill_id = t.canonical_id,
        proficiency = t.max_proficiency,
        confidence = t.max_confidence,
        evidence_source = t.merged_evidence
      FROM temp_agg_user_skills t
      WHERE us.id = t.target_row_id;

      -- 2. ONLY AFTER canonical row is updated, remove conflicting duplicate rows
      DELETE FROM user_skills us
      USING temp_all_skill_map m, temp_agg_user_skills t
      WHERE us.skill_id = m.original_id
        AND us.user_id = t.user_id
        AND m.canonical_id = t.canonical_id
        AND us.id != t.target_row_id;
    `);

    // -----------------------------------------------------------------------------------------
    // Step B: job_skills (Aggregate all duplicates for each job, then update target and delete duplicates)
    // -----------------------------------------------------------------------------------------
    await client.query(`
      CREATE TEMP TABLE IF NOT EXISTS temp_agg_job_skills (
        target_row_id TEXT,
        job_id TEXT,
        canonical_id TEXT,
        max_required INTEGER,
        max_importance_weight REAL
      ) ON COMMIT DROP;
      TRUNCATE temp_agg_job_skills;

      INSERT INTO temp_agg_job_skills
      WITH matched_rows AS (
        SELECT
          js.id as row_id,
          js.job_id,
          m.canonical_id,
          js.required,
          js.importance_weight,
          ROW_NUMBER() OVER (
            PARTITION BY js.job_id, m.canonical_id
            ORDER BY (CASE WHEN m.is_canonical THEN 0 ELSE 1 END) ASC, js.id ASC
          ) as priority_rn
        FROM job_skills js
        JOIN temp_all_skill_map m ON js.skill_id = m.original_id
      ),
      aggregated AS (
        SELECT
          job_id,
          canonical_id,
          MAX(required) as max_required,
          MAX(importance_weight) as max_importance_weight
        FROM matched_rows
        GROUP BY job_id, canonical_id
      )
      SELECT
        r.row_id as target_row_id,
        r.job_id,
        r.canonical_id,
        a.max_required,
        a.max_importance_weight
      FROM matched_rows r
      JOIN aggregated a ON r.job_id = a.job_id AND r.canonical_id = a.canonical_id
      WHERE r.priority_rn = 1;

      -- 1. Safely update/promote target row with canonical ID and merged attributes FIRST
      UPDATE job_skills js
      SET
        skill_id = t.canonical_id,
        required = t.max_required,
        importance_weight = t.max_importance_weight
      FROM temp_agg_job_skills t
      WHERE js.id = t.target_row_id;

      -- 2. ONLY AFTER canonical row is updated, remove conflicting duplicate rows
      DELETE FROM job_skills js
      USING temp_all_skill_map m, temp_agg_job_skills t
      WHERE js.skill_id = m.original_id
        AND js.job_id = t.job_id
        AND m.canonical_id = t.canonical_id
        AND js.id != t.target_row_id;
    `);

    // -----------------------------------------------------------------------------------------
    // Step C: career_skills (Aggregate all duplicates for each career, then update target and delete duplicates)
    // -----------------------------------------------------------------------------------------
    await client.query(`
      CREATE TEMP TABLE IF NOT EXISTS temp_agg_career_skills (
        target_row_id TEXT,
        career_id TEXT,
        canonical_id TEXT,
        max_required INTEGER,
        max_importance_weight REAL
      ) ON COMMIT DROP;
      TRUNCATE temp_agg_career_skills;

      INSERT INTO temp_agg_career_skills
      WITH matched_rows AS (
        SELECT
          cs.id as row_id,
          cs.career_id,
          m.canonical_id,
          cs.required,
          cs.importance_weight,
          ROW_NUMBER() OVER (
            PARTITION BY cs.career_id, m.canonical_id
            ORDER BY (CASE WHEN m.is_canonical THEN 0 ELSE 1 END) ASC, cs.id ASC
          ) as priority_rn
        FROM career_skills cs
        JOIN temp_all_skill_map m ON cs.skill_id = m.original_id
      ),
      aggregated AS (
        SELECT
          career_id,
          canonical_id,
          MAX(required) as max_required,
          MAX(importance_weight) as max_importance_weight
        FROM matched_rows
        GROUP BY career_id, canonical_id
      )
      SELECT
        r.row_id as target_row_id,
        r.career_id,
        r.canonical_id,
        a.max_required,
        a.max_importance_weight
      FROM matched_rows r
      JOIN aggregated a ON r.career_id = a.career_id AND r.canonical_id = a.canonical_id
      WHERE r.priority_rn = 1;

      -- 1. Safely update/promote target row with canonical ID and merged attributes FIRST
      UPDATE career_skills cs
      SET
        skill_id = t.canonical_id,
        required = t.max_required,
        importance_weight = t.max_importance_weight
      FROM temp_agg_career_skills t
      WHERE cs.id = t.target_row_id;

      -- 2. ONLY AFTER canonical row is updated, remove conflicting duplicate rows
      DELETE FROM career_skills cs
      USING temp_all_skill_map m, temp_agg_career_skills t
      WHERE cs.skill_id = m.original_id
        AND cs.career_id = t.career_id
        AND m.canonical_id = t.canonical_id
        AND cs.id != t.target_row_id;
    `);

    // -----------------------------------------------------------------------------------------
    // Step D: skill_relationships (Eliminate self-references, aggregate duplicate pairs)
    // -----------------------------------------------------------------------------------------
    await client.query(`
      -- Delete self-referential relationships
      DELETE FROM skill_relationships sr
      USING (
        SELECT
          sr_inner.id,
          COALESCE(ms.canonical_id, sr_inner.source_skill_id) as c_source,
          COALESCE(mt.canonical_id, sr_inner.target_skill_id) as c_target
        FROM skill_relationships sr_inner
        LEFT JOIN temp_all_skill_map ms ON sr_inner.source_skill_id = ms.original_id
        LEFT JOIN temp_all_skill_map mt ON sr_inner.target_skill_id = mt.original_id
        WHERE (ms.original_id IS NOT NULL OR mt.original_id IS NOT NULL)
      ) sub
      WHERE sr.id = sub.id AND sub.c_source = sub.c_target;

      CREATE TEMP TABLE IF NOT EXISTS temp_agg_skill_relationships (
        target_row_id TEXT,
        c_source TEXT,
        c_target TEXT,
        relationship_type TEXT,
        max_strength REAL
      ) ON COMMIT DROP;
      TRUNCATE temp_agg_skill_relationships;

      INSERT INTO temp_agg_skill_relationships
      WITH affected_rows AS (
        SELECT
          sr.id as row_id,
          COALESCE(ms.canonical_id, sr.source_skill_id) as c_source,
          COALESCE(mt.canonical_id, sr.target_skill_id) as c_target,
          sr.relationship_type,
          sr.strength,
          ROW_NUMBER() OVER (
            PARTITION BY COALESCE(ms.canonical_id, sr.source_skill_id),
                         COALESCE(mt.canonical_id, sr.target_skill_id),
                         sr.relationship_type
            ORDER BY
              (CASE WHEN ms.is_canonical IS TRUE AND mt.is_canonical IS TRUE THEN 0
                    WHEN ms.is_canonical IS TRUE OR mt.is_canonical IS TRUE THEN 1
                    ELSE 2 END) ASC,
              sr.id ASC
          ) as priority_rn
        FROM skill_relationships sr
        LEFT JOIN temp_all_skill_map ms ON sr.source_skill_id = ms.original_id
        LEFT JOIN temp_all_skill_map mt ON sr.target_skill_id = mt.original_id
        WHERE (ms.original_id IS NOT NULL OR mt.original_id IS NOT NULL)
          AND COALESCE(ms.canonical_id, sr.source_skill_id) != COALESCE(mt.canonical_id, sr.target_skill_id)
      ),
      aggregated AS (
        SELECT
          c_source,
          c_target,
          relationship_type,
          MAX(strength) as max_strength
        FROM affected_rows
        GROUP BY c_source, c_target, relationship_type
      )
      SELECT
        r.row_id as target_row_id,
        r.c_source,
        r.c_target,
        r.relationship_type,
        a.max_strength
      FROM affected_rows r
      JOIN aggregated a ON r.c_source = a.c_source AND r.c_target = a.c_target AND r.relationship_type = a.relationship_type
      WHERE r.priority_rn = 1;

      -- 1. Safely update target row with canonical endpoints and merged max strength FIRST
      UPDATE skill_relationships sr
      SET
        source_skill_id = t.c_source,
        target_skill_id = t.c_target,
        strength = t.max_strength
      FROM temp_agg_skill_relationships t
      WHERE sr.id = t.target_row_id;

      -- 2. ONLY AFTER canonical row is updated, remove conflicting duplicate relationship rows
      DELETE FROM skill_relationships sr
      USING (
        SELECT
          sr_inner.id,
          COALESCE(ms.canonical_id, sr_inner.source_skill_id) as c_source,
          COALESCE(mt.canonical_id, sr_inner.target_skill_id) as c_target,
          sr_inner.relationship_type
        FROM skill_relationships sr_inner
        LEFT JOIN temp_all_skill_map ms ON sr_inner.source_skill_id = ms.original_id
        LEFT JOIN temp_all_skill_map mt ON sr_inner.target_skill_id = mt.original_id
        WHERE ms.original_id IS NOT NULL OR mt.original_id IS NOT NULL
      ) sub, temp_agg_skill_relationships t
      WHERE sr.id = sub.id
        AND sub.c_source = t.c_source
        AND sub.c_target = t.c_target
        AND sub.relationship_type = t.relationship_type
        AND sr.id != t.target_row_id;
    `);

    // -----------------------------------------------------------------------------------------
    // Step E: what_if_skills (Handle collisions among multiple duplicate skill IDs even without canonical)
    // -----------------------------------------------------------------------------------------
    await client.query(`
      CREATE TEMP TABLE IF NOT EXISTS temp_agg_what_if_skills (
        target_row_id TEXT,
        simulation_id TEXT,
        canonical_id TEXT
      ) ON COMMIT DROP;
      TRUNCATE temp_agg_what_if_skills;

      INSERT INTO temp_agg_what_if_skills
      WITH matched_rows AS (
        SELECT
          w.id as row_id,
          w.simulation_id,
          m.canonical_id,
          ROW_NUMBER() OVER (
            PARTITION BY w.simulation_id, m.canonical_id
            ORDER BY (CASE WHEN m.is_canonical THEN 0 ELSE 1 END) ASC, w.id ASC
          ) as priority_rn
        FROM what_if_skills w
        JOIN temp_all_skill_map m ON w.skill_id = m.original_id
      )
      SELECT
        row_id as target_row_id,
        simulation_id,
        canonical_id
      FROM matched_rows
      WHERE priority_rn = 1;

      -- 1. Safely update/promote target row with canonical ID FIRST
      UPDATE what_if_skills w
      SET skill_id = t.canonical_id
      FROM temp_agg_what_if_skills t
      WHERE w.id = t.target_row_id;

      -- 2. ONLY AFTER canonical row is updated, remove conflicting duplicate rows
      DELETE FROM what_if_skills w
      USING temp_all_skill_map m, temp_agg_what_if_skills t
      WHERE w.skill_id = m.original_id
        AND w.simulation_id = t.simulation_id
        AND m.canonical_id = t.canonical_id
        AND w.id != t.target_row_id;
    `);

    // -----------------------------------------------------------------------------------------
    // Step F: github_evidences (Aggregate confidence and merge evidence text)
    // -----------------------------------------------------------------------------------------
    await client.query(`
      CREATE TEMP TABLE IF NOT EXISTS temp_agg_github_evidences (
        target_row_id TEXT,
        github_profile_id TEXT,
        canonical_id TEXT,
        max_confidence REAL,
        merged_evidence TEXT
      ) ON COMMIT DROP;
      TRUNCATE temp_agg_github_evidences;

      INSERT INTO temp_agg_github_evidences
      WITH matched_rows AS (
        SELECT
          ge.id as row_id,
          ge.github_profile_id,
          m.canonical_id,
          ge.confidence,
          ge.evidence,
          ROW_NUMBER() OVER (
            PARTITION BY ge.github_profile_id, m.canonical_id
            ORDER BY (CASE WHEN m.is_canonical THEN 0 ELSE 1 END) ASC, ge.id ASC
          ) as priority_rn
        FROM github_evidences ge
        JOIN temp_all_skill_map m ON ge.skill_id = m.original_id
      ),
      aggregated AS (
        SELECT
          github_profile_id,
          canonical_id,
          MAX(confidence) as max_confidence,
          string_agg(DISTINCT NULLIF(TRIM(evidence), ''), '; ' ORDER BY NULLIF(TRIM(evidence), '')) as merged_evidence
        FROM matched_rows
        GROUP BY github_profile_id, canonical_id
      )
      SELECT
        r.row_id as target_row_id,
        r.github_profile_id,
        r.canonical_id,
        a.max_confidence,
        COALESCE(a.merged_evidence, r.evidence) as merged_evidence
      FROM matched_rows r
      JOIN aggregated a ON r.github_profile_id = a.github_profile_id AND r.canonical_id = a.canonical_id
      WHERE r.priority_rn = 1;

      -- 1. Safely update/promote target row with canonical ID and merged attributes FIRST
      UPDATE github_evidences ge
      SET
        skill_id = t.canonical_id,
        confidence = t.max_confidence,
        evidence = t.merged_evidence
      FROM temp_agg_github_evidences t
      WHERE ge.id = t.target_row_id;

      -- 2. ONLY AFTER canonical row is updated, remove conflicting duplicate rows
      DELETE FROM github_evidences ge
      USING temp_all_skill_map m, temp_agg_github_evidences t
      WHERE ge.skill_id = m.original_id
        AND ge.github_profile_id = t.github_profile_id
        AND m.canonical_id = t.canonical_id
        AND ge.id != t.target_row_id;
    `);

    // -----------------------------------------------------------------------------------------
    // Step G: learning_resources (Strictly null-safe exact deduplication: preserve distinct metadata & estimates)
    // -----------------------------------------------------------------------------------------
    await client.query(`
      CREATE TEMP TABLE IF NOT EXISTS temp_exact_dup_learning_resources (
        target_row_id TEXT,
        canonical_id TEXT,
        url TEXT,
        title TEXT,
        type TEXT,
        difficulty TEXT,
        estimated_hours INTEGER
      ) ON COMMIT DROP;
      TRUNCATE temp_exact_dup_learning_resources;

      INSERT INTO temp_exact_dup_learning_resources
      WITH matched_rows AS (
        SELECT
          lr.id as row_id,
          m.canonical_id,
          lr.url,
          lr.title,
          lr.type,
          lr.difficulty,
          lr.estimated_hours,
          ROW_NUMBER() OVER (
            PARTITION BY
              m.canonical_id,
              lr.url,
              lr.title,
              lr.type,
              lr.difficulty,
              lr.estimated_hours
            ORDER BY (CASE WHEN m.is_canonical THEN 0 ELSE 1 END) ASC, lr.id ASC
          ) as rn
        FROM learning_resources lr
        JOIN temp_all_skill_map m ON lr.skill_id = m.original_id
      )
      SELECT
        row_id as target_row_id,
        canonical_id,
        url,
        title,
        type,
        difficulty,
        estimated_hours
      FROM matched_rows
      WHERE rn = 1;

      -- 1. Safely re-point retained distinct learning resources to canonical ID FIRST
      UPDATE learning_resources lr
      SET skill_id = t.canonical_id
      FROM temp_exact_dup_learning_resources t
      WHERE lr.id = t.target_row_id;

      -- 2. ONLY AFTER retained rows are pointed to canonical ID, remove identical duplicate rows using null-safe equality
      DELETE FROM learning_resources lr
      USING temp_all_skill_map m, temp_exact_dup_learning_resources t
      WHERE lr.skill_id = m.original_id
        AND m.canonical_id = t.canonical_id
        AND lr.url = t.url
        AND lr.title = t.title
        AND lr.type = t.type
        AND lr.difficulty IS NOT DISTINCT FROM t.difficulty
        AND lr.estimated_hours IS NOT DISTINCT FROM t.estimated_hours
        AND lr.id != t.target_row_id;
    `);

    // -----------------------------------------------------------------------------------------
    // Step H: roadmap_items
    // -----------------------------------------------------------------------------------------
    await client.query(`
      UPDATE roadmap_items r
      SET skill_id = m.canonical_id
      FROM temp_all_skill_map m
      WHERE r.skill_id = m.original_id;
    `);

    // -----------------------------------------------------------------------------------------
    // Step I: skills metadata & aliases merge (Multi-value description and alias preservation)
    // -----------------------------------------------------------------------------------------
    await client.query(`
      CREATE TEMP TABLE IF NOT EXISTS temp_merged_skills_meta (
        canonical_id TEXT,
        merged_aliases TEXT,
        merged_desc TEXT,
        best_category TEXT,
        best_difficulty TEXT
      ) ON COMMIT DROP;
      TRUNCATE temp_merged_skills_meta;

      INSERT INTO temp_merged_skills_meta
      WITH skill_elements AS (
        SELECT
          m.canonical_id,
          s.name as alias_entry
        FROM skills s
        JOIN temp_all_skill_map m ON s.id = m.original_id
        WHERE s.id != m.canonical_id AND s.name IS NOT NULL

        UNION

        SELECT
          m.canonical_id,
          elem.value as alias_entry
        FROM skills s
        JOIN temp_all_skill_map m ON s.id = m.original_id
        CROSS JOIN LATERAL (
          SELECT json_array_elements_text(
            CASE
              WHEN s.aliases IS NOT NULL AND s.aliases ~ '^\s*\\[' THEN s.aliases::json
              ELSE '[]'::json
            END
          ) as value
        ) elem
        WHERE elem.value IS NOT NULL AND TRIM(elem.value) != ''
      ),
      distinct_aliases AS (
        SELECT DISTINCT
          canonical_id,
          TRIM(alias_entry) as alias_entry
        FROM skill_elements
        WHERE TRIM(alias_entry) != ''
      ),
      aggregated_aliases AS (
        SELECT
          canonical_id,
          json_agg(alias_entry)::text as merged_aliases_json
        FROM distinct_aliases
        GROUP BY canonical_id
      ),
      distinct_descriptions AS (
        SELECT DISTINCT
          m.canonical_id,
          TRIM(s.description) as desc_piece,
          (CASE WHEN m.is_canonical THEN 0 ELSE 1 END) as canon_order
        FROM skills s
        JOIN temp_all_skill_map m ON s.id = m.original_id
        WHERE s.description IS NOT NULL AND TRIM(s.description) != ''
      ),
      aggregated_descriptions AS (
        SELECT
          canonical_id,
          string_agg(desc_piece, ' | ' ORDER BY canon_order ASC, desc_piece ASC) as merged_desc
        FROM distinct_descriptions
        GROUP BY canonical_id
      ),
      aggregated_meta AS (
        SELECT
          m.canonical_id,
          (ARRAY_AGG(s.category ORDER BY
            (CASE WHEN s.category IS NOT NULL AND TRIM(s.category) != '' AND s.category != 'General' THEN 0 ELSE 1 END) ASC,
            (CASE WHEN m.is_canonical THEN 0 ELSE 1 END) ASC,
            s.id ASC
          ) FILTER (WHERE s.category IS NOT NULL AND TRIM(s.category) != ''))[1] as best_cat,
          (ARRAY_AGG(s.difficulty ORDER BY (CASE WHEN m.is_canonical THEN 0 ELSE 1 END) ASC, s.id ASC) FILTER (WHERE s.difficulty IS NOT NULL))[1] as best_diff
        FROM skills s
        JOIN temp_all_skill_map m ON s.id = m.original_id
        GROUP BY m.canonical_id
      )
      SELECT
        a.canonical_id,
        COALESCE(al.merged_aliases_json, '[]') as merged_aliases,
        ad.merged_desc,
        COALESCE(a.best_cat, 'General') as best_category,
        COALESCE(a.best_diff, 'Intermediate') as best_difficulty
      FROM aggregated_meta a
      LEFT JOIN aggregated_aliases al ON a.canonical_id = al.canonical_id
      LEFT JOIN aggregated_descriptions ad ON a.canonical_id = ad.canonical_id;

      UPDATE skills s
      SET
        aliases = COALESCE(t.merged_aliases, s.aliases),
        description = COALESCE(t.merged_desc, s.description),
        category = COALESCE(t.best_category, s.category),
        difficulty = COALESCE(t.best_difficulty, s.difficulty)
      FROM temp_merged_skills_meta t
      WHERE s.id = t.canonical_id;

      -- Delete duplicate skill rows from skills table
      DELETE FROM skills s
      USING temp_all_skill_map m
      WHERE s.id = m.original_id AND m.is_canonical IS FALSE;
    `);

    // 5. Apply unique index on LOWER(name)
    await client.query('CREATE UNIQUE INDEX IF NOT EXISTS idx_skills_lower_name ON skills (LOWER(name))');

    console.log(`✅ Case-insensitive skill deduplication migration completed successfully (${duplicateCount} merged).`);
    return duplicateCount;
  };

  if (customClient) {
    const isInTransaction = (customClient as any)._txStatus === 'T';
    if (isInTransaction) {
      await customClient.query('SAVEPOINT dedup_migration_savepoint');
      try {
        const result = await executeMigration(customClient);
        await customClient.query('RELEASE SAVEPOINT dedup_migration_savepoint');
        return result;
      } catch (migrationError) {
        try {
          await customClient.query('ROLLBACK TO SAVEPOINT dedup_migration_savepoint');
          await customClient.query('RELEASE SAVEPOINT dedup_migration_savepoint');
        } catch (cleanupError) {
          console.error('Error during savepoint rollback/release cleanup:', cleanupError);
        }
        throw migrationError;
      }
    } else {
      await customClient.query('BEGIN');
      try {
        const result = await executeMigration(customClient);
        await customClient.query('COMMIT');
        return result;
      } catch (migrationError) {
        try {
          await customClient.query('ROLLBACK');
        } catch (cleanupError) {
          console.error('Error during transaction rollback cleanup:', cleanupError);
        }
        throw migrationError;
      }
    }
  }

  return transaction(async (txClient) => {
    return executeMigration(txClient);
  });
}
