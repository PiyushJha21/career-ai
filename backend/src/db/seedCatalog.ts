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

/**
 * Resolves dataset/jobs.json across dev, compiled dist, and Render rootDir environments.
 */
export function getJobsDatasetPath(): string | null {
  const possiblePaths = [
    path.resolve(__dirname, '../dataset/jobs.json'),
    path.resolve(__dirname, '../../dataset/jobs.json'),
    path.resolve(__dirname, '../../../dataset/jobs.json'),
    path.resolve(__dirname, '../../src/dataset/jobs.json'),
    path.resolve(__dirname, '../../../src/dataset/jobs.json'),
    path.resolve(__dirname, '../../../../dataset/jobs.json'),
    path.resolve(process.cwd(), 'src/dataset/jobs.json'),
    path.resolve(process.cwd(), 'backend/src/dataset/jobs.json'),
    path.resolve(process.cwd(), 'dataset/jobs.json'),
    path.resolve(process.cwd(), '../dataset/jobs.json'),
  ];

  for (const p of possiblePaths) {
    if (fs.existsSync(p)) {
      return p;
    }
  }
  return null;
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
