import fs from 'fs';
import path from 'path';
import crypto from 'crypto';
import { db } from './database';

interface SeedJobRecord {
  title: string;
  company: string;
  location: string;
  experienceLevel: string;
  domain: string;
  salaryRange?: string;
  description: string;
  requiredSkills?: string[];
  preferredSkills?: string[];
  skillWeights?: Record<string, number>;
}

interface SeedCareerSkill {
  name: string;
  weight?: number;
}

interface SeedCareerRecord {
  name: string;
  description: string;
  averageSalary?: string;
  domain?: string;
  requiredSkills?: SeedCareerSkill[];
  preferredSkills?: SeedCareerSkill[];
}

/**
 * Resolves a dataset JSON file across dev, compiled dist, and Render rootDir environments.
 */
export function getDatasetFilePath(fileName: string): string | null {
  const possiblePaths = [
    path.resolve(__dirname, `../dataset/${fileName}`),
    path.resolve(__dirname, `../../dataset/${fileName}`),
    path.resolve(__dirname, `../../../dataset/${fileName}`),
    path.resolve(__dirname, `../../src/dataset/${fileName}`),
    path.resolve(__dirname, `../../../src/dataset/${fileName}`),
    path.resolve(__dirname, `../../../../dataset/${fileName}`),
    path.resolve(process.cwd(), `src/dataset/${fileName}`),
    path.resolve(process.cwd(), `backend/src/dataset/${fileName}`),
    path.resolve(process.cwd(), `dataset/${fileName}`),
    path.resolve(process.cwd(), `../dataset/${fileName}`),
  ];

  for (const p of possiblePaths) {
    if (fs.existsSync(p)) {
      return p;
    }
  }
  return null;
}

export function getJobsDatasetPath(): string | null {
  return getDatasetFilePath('jobs.json');
}

export function getCareersDatasetPath(): string | null {
  return getDatasetFilePath('careers.json');
}

export function getSkillRelationshipsDatasetPath(): string | null {
  return getDatasetFilePath('skill_relationships.json');
}

export function getLearningResourcesDatasetPath(): string | null {
  return getDatasetFilePath('learning_resources.json');
}

/**
 * Safely and idempotently seeds the PostgreSQL `jobs` and `job_skills` catalog
 * from dataset/jobs.json when the `jobs` table is empty.
 * - Uses a transaction-level advisory lock to prevent concurrent startup races.
 * - Never deletes, resets, or overwrites existing jobs or user data.
 */
export async function ensureJobsCatalogSeeded(): Promise<{ seeded: number; existing: number }> {
  const datasetPath = getJobsDatasetPath();
  if (!datasetPath) {
    console.warn('⚠️ Could not locate dataset/jobs.json to seed PostgreSQL jobs table.');
    return { seeded: 0, existing: 0 };
  }

  return db.transaction(async (client) => {
    await client.query('SELECT pg_advisory_xact_lock(782348235)');

    const countRes = await client.query('SELECT COUNT(*) AS count FROM jobs');
    const existingCount = parseInt(countRes.rows[0]?.count || '0', 10);
    if (existingCount > 0) {
      return { seeded: 0, existing: existingCount };
    }

    const raw = fs.readFileSync(datasetPath, 'utf-8');
    const jobsData: SeedJobRecord[] = JSON.parse(raw);

    const skillsRes = await client.query('SELECT id, name FROM skills');
    const skillMap = new Map<string, string>();
    for (const row of skillsRes.rows) {
      skillMap.set(String(row.name).toLowerCase().trim(), row.id);
    }

    let seeded = 0;
    for (const j of jobsData) {
      const existingJob = await client.query(
        'SELECT id FROM jobs WHERE LOWER(title) = LOWER($1) AND LOWER(company) = LOWER($2) LIMIT 1',
        [j.title, j.company]
      );

      let jobId: string;
      if (existingJob.rows.length > 0) {
        jobId = existingJob.rows[0].id;
      } else {
        jobId = crypto.randomUUID();
        await client.query(
          `INSERT INTO jobs (id, title, company, location, description, experience_level, domain, salary_range, is_seed_demo)
           VALUES ($1, $2, $3, $4, $5, $6, $7, $8, 1)`,
          [
            jobId,
            j.title,
            j.company,
            j.location,
            j.description,
            j.experienceLevel || 'Mid',
            j.domain || 'Software Engineering',
            j.salaryRange || null,
          ]
        );
        seeded++;
      }

      for (const reqSkill of j.requiredSkills || []) {
        const skillId = skillMap.get(reqSkill.toLowerCase().trim());
        if (skillId) {
          const weight = j.skillWeights?.[reqSkill] ?? 0.9;
          await client.query(
            `INSERT INTO job_skills (id, job_id, skill_id, required, importance_weight)
             VALUES ($1, $2, $3, 1, $4)
             ON CONFLICT (job_id, skill_id) DO NOTHING`,
            [crypto.randomUUID(), jobId, skillId, weight]
          );
        }
      }

      for (const prefSkill of j.preferredSkills || []) {
        const skillId = skillMap.get(prefSkill.toLowerCase().trim());
        if (skillId) {
          const weight = j.skillWeights?.[prefSkill] ?? 0.7;
          await client.query(
            `INSERT INTO job_skills (id, job_id, skill_id, required, importance_weight)
             VALUES ($1, $2, $3, 0, $4)
             ON CONFLICT (job_id, skill_id) DO NOTHING`,
            [crypto.randomUUID(), jobId, skillId, weight]
          );
        }
      }
    }

    console.log(`✅ Auto-seeded ${seeded} job postings into PostgreSQL jobs table.`);
    return { seeded, existing: existingCount };
  });
}

/**
 * Safely and idempotently seeds or repairs the PostgreSQL `careers` and `career_skills` catalog
 * from dataset/careers.json.
 * - Uses a PostgreSQL transaction and transaction-level advisory lock to prevent concurrent startup races.
 * - Inserts any missing careers and restores any missing `career_skills` relationships even if the
 *   `careers` table is only partially populated.
 * - Ensures any referenced skill missing from `skills` is safely registered (`ON CONFLICT DO NOTHING`)
 *   before linking `career_skills`.
 * - Never deletes, resets, or overwrites existing careers, relationships, or user data.
 */
export async function ensureCareersCatalogSeeded(): Promise<{
  seeded: number;
  existing: number;
  relationshipsAdded: number;
}> {
  const datasetPath = getCareersDatasetPath();
  if (!datasetPath) {
    console.warn('⚠️ Could not locate dataset/careers.json to seed PostgreSQL careers table.');
    return { seeded: 0, existing: 0, relationshipsAdded: 0 };
  }

  return db.transaction(async (client) => {
    await client.query('SELECT pg_advisory_xact_lock(782348236)');

    const countRes = await client.query('SELECT COUNT(*) AS count FROM careers');
    const existingCount = parseInt(countRes.rows[0]?.count || '0', 10);

    const raw = fs.readFileSync(datasetPath, 'utf-8');
    const careersData: SeedCareerRecord[] = JSON.parse(raw);

    const skillsRes = await client.query('SELECT id, name FROM skills');
    const skillMap = new Map<string, string>();
    for (const row of skillsRes.rows) {
      skillMap.set(String(row.name).toLowerCase().trim(), row.id);
    }

    const resolveOrCreateSkillId = async (rawSkillName: string): Promise<string | null> => {
      const normalizedKey = rawSkillName.toLowerCase().trim();
      if (!normalizedKey) return null;

      const cached = skillMap.get(normalizedKey);
      if (cached) return cached;

      await client.query(
        `INSERT INTO skills (id, name, category, aliases, difficulty)
         VALUES ($1, $2, $3, $4, $5)
         ON CONFLICT ((LOWER(name))) DO NOTHING`,
        [
          crypto.randomUUID(),
          rawSkillName.trim(),
          'General',
          JSON.stringify([rawSkillName.trim()]),
          'Intermediate',
        ]
      );

      const recheck = await client.query(
        'SELECT id FROM skills WHERE LOWER(name) = LOWER($1) LIMIT 1',
        [rawSkillName.trim()]
      );
      const resolvedId = recheck.rows[0]?.id || null;
      if (resolvedId) {
        skillMap.set(normalizedKey, resolvedId);
      }
      return resolvedId;
    };

    let seeded = 0;
    let relationshipsAdded = 0;

    for (const c of careersData) {
      const existingCareer = await client.query(
        'SELECT id FROM careers WHERE LOWER(name) = LOWER($1) LIMIT 1',
        [c.name]
      );

      let careerId: string;
      if (existingCareer.rows.length > 0) {
        careerId = existingCareer.rows[0].id;
      } else {
        careerId = crypto.randomUUID();
        await client.query(
          `INSERT INTO careers (id, name, description, average_salary, domain)
           VALUES ($1, $2, $3, $4, $5)
           ON CONFLICT (name) DO NOTHING`,
          [
            careerId,
            c.name,
            c.description || '',
            c.averageSalary || null,
            c.domain || 'Tech',
          ]
        );
        const recheck = await client.query(
          'SELECT id FROM careers WHERE LOWER(name) = LOWER($1) LIMIT 1',
          [c.name]
        );
        careerId = recheck.rows[0]?.id || careerId;
        seeded++;
      }

      for (const reqSkill of c.requiredSkills || []) {
        const skillId = await resolveOrCreateSkillId(reqSkill.name);
        if (skillId) {
          const ins = await client.query(
            `INSERT INTO career_skills (id, career_id, skill_id, required, importance_weight)
             VALUES ($1, $2, $3, 1, $4)
             ON CONFLICT (career_id, skill_id) DO NOTHING`,
            [crypto.randomUUID(), careerId, skillId, reqSkill.weight ?? 0.9]
          );
          if (ins.rowCount && ins.rowCount > 0) relationshipsAdded++;
        }
      }

      for (const prefSkill of c.preferredSkills || []) {
        const skillId = await resolveOrCreateSkillId(prefSkill.name);
        if (skillId) {
          const ins = await client.query(
            `INSERT INTO career_skills (id, career_id, skill_id, required, importance_weight)
             VALUES ($1, $2, $3, 0, $4)
             ON CONFLICT (career_id, skill_id) DO NOTHING`,
            [crypto.randomUUID(), careerId, skillId, prefSkill.weight ?? 0.7]
          );
          if (ins.rowCount && ins.rowCount > 0) relationshipsAdded++;
        }
      }
    }

    if (seeded > 0 || relationshipsAdded > 0) {
      console.log(
        `✅ Career catalog sync: ${seeded} career(s) added, ${relationshipsAdded} career_skills relationship(s) restored.`
      );
    }
    return { seeded, existing: existingCount, relationshipsAdded };
  });
}

interface SeedRelationshipRecord {
  source: string;
  target: string;
  relationship: string;
  strength?: number;
}

/**
 * Safely and idempotently seeds or repairs PostgreSQL `skill_relationships`
 * from dataset/skill_relationships.json.
 * - Uses a PostgreSQL transaction and transaction-level advisory lock.
 * - Preserves existing skills, relationships, and user data.
 * - Inserts missing relationships via ON CONFLICT DO NOTHING.
 */
export async function ensureSkillRelationshipsSeeded(): Promise<{
  seeded: number;
  existing: number;
}> {
  const datasetPath = getSkillRelationshipsDatasetPath();
  if (!datasetPath) {
    console.warn('⚠️ Could not locate dataset/skill_relationships.json to seed PostgreSQL skill_relationships.');
    return { seeded: 0, existing: 0 };
  }

  return db.transaction(async (client) => {
    await client.query('SELECT pg_advisory_xact_lock(782348237)');

    const countRes = await client.query('SELECT COUNT(*) AS count FROM skill_relationships');
    const existingCount = parseInt(countRes.rows[0]?.count || '0', 10);

    const raw = fs.readFileSync(datasetPath, 'utf-8');
    const relsData: SeedRelationshipRecord[] = JSON.parse(raw);

    const skillsRes = await client.query('SELECT id, name FROM skills');
    const skillMap = new Map<string, string>();
    for (const row of skillsRes.rows) {
      skillMap.set(String(row.name).toLowerCase().trim(), row.id);
    }

    const resolveOrCreateSkillId = async (rawSkillName: string): Promise<string | null> => {
      const normalizedKey = rawSkillName.toLowerCase().trim();
      if (!normalizedKey) return null;

      const cached = skillMap.get(normalizedKey);
      if (cached) return cached;

      await client.query(
        `INSERT INTO skills (id, name, category, aliases, difficulty)
         VALUES ($1, $2, $3, $4, $5)
         ON CONFLICT ((LOWER(name))) DO NOTHING`,
        [
          crypto.randomUUID(),
          rawSkillName.trim(),
          'General',
          JSON.stringify([rawSkillName.trim()]),
          'Intermediate',
        ]
      );

      const recheck = await client.query(
        'SELECT id FROM skills WHERE LOWER(name) = LOWER($1) LIMIT 1',
        [rawSkillName.trim()]
      );
      const resolvedId = recheck.rows[0]?.id || null;
      if (resolvedId) {
        skillMap.set(normalizedKey, resolvedId);
      }
      return resolvedId;
    };

    let seeded = 0;
    for (const r of relsData) {
      const sourceId = await resolveOrCreateSkillId(r.source);
      const targetId = await resolveOrCreateSkillId(r.target);
      if (!sourceId || !targetId || sourceId === targetId) continue;

      const ins = await client.query(
        `INSERT INTO skill_relationships (id, source_skill_id, target_skill_id, relationship_type, strength)
         VALUES ($1, $2, $3, $4, $5)
         ON CONFLICT (source_skill_id, target_skill_id, relationship_type) DO NOTHING`,
        [
          crypto.randomUUID(),
          sourceId,
          targetId,
          r.relationship || 'prerequisite',
          typeof r.strength === 'number' ? r.strength : 0.8,
        ]
      );
      if (ins.rowCount && ins.rowCount > 0) seeded++;
    }

    if (seeded > 0) {
      console.log(`✅ Skill graph sync: ${seeded} relationship(s) added to PostgreSQL.`);
    }
    return { seeded, existing: existingCount };
  });
}

interface SeedLearningResourceRecord {
  skill: string;
  title: string;
  type: string;
  url: string;
  difficulty?: string;
  estimatedHours?: number;
}

/**
 * Safely and idempotently seeds missing curated learning resources from dataset/learning_resources.json.
 * Never deletes or overwrites existing resources or user data.
 */
export async function ensureLearningResourcesSeeded(): Promise<{
  seeded: number;
  existing: number;
}> {
  const datasetPath = getLearningResourcesDatasetPath();
  if (!datasetPath) {
    console.warn('⚠️ Could not locate dataset/learning_resources.json to seed PostgreSQL learning_resources.');
    return { seeded: 0, existing: 0 };
  }

  return db.transaction(async (client) => {
    await client.query('SELECT pg_advisory_xact_lock(782348238)');

    const countRes = await client.query('SELECT COUNT(*) AS count FROM learning_resources');
    const existingCount = parseInt(countRes.rows[0]?.count || '0', 10);

    const raw = fs.readFileSync(datasetPath, 'utf-8');
    const resourcesData: SeedLearningResourceRecord[] = JSON.parse(raw);

    const skillsRes = await client.query('SELECT id, name FROM skills');
    const skillMap = new Map<string, string>();
    for (const row of skillsRes.rows) {
      skillMap.set(String(row.name).toLowerCase().trim(), row.id);
    }

    let seeded = 0;
    for (const r of resourcesData) {
      const skillId = skillMap.get(r.skill.toLowerCase().trim());
      if (!skillId) continue;

      const existing = await client.query(
        'SELECT id FROM learning_resources WHERE skill_id = $1 AND url = $2 AND title = $3 LIMIT 1',
        [skillId, r.url, r.title]
      );
      if (existing.rows.length > 0) continue;

      await client.query(
        `INSERT INTO learning_resources (id, skill_id, title, type, url, difficulty, estimated_hours)
         VALUES ($1, $2, $3, $4, $5, $6, $7)`,
        [
          crypto.randomUUID(),
          skillId,
          r.title,
          r.type || 'doc',
          r.url,
          r.difficulty || 'Beginner',
          typeof r.estimatedHours === 'number' ? r.estimatedHours : 10,
        ]
      );
      seeded++;
    }

    if (seeded > 0) {
      console.log(`✅ Learning resources sync: ${seeded} resource(s) added to PostgreSQL.`);
    }
    return { seeded, existing: existingCount };
  });
}
