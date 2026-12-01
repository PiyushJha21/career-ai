import { db } from '../db/database';
import fs from 'fs';
import path from 'path';
import crypto from 'crypto';

export interface NormalizedSkill {
  id: string;
  name: string;
  category: string;
  difficulty: string;
}

let aliasMap: Map<string, NormalizedSkill> | null = null;
let canonicalList: NormalizedSkill[] | null = null;

export function clearOntologyCache(): void {
  aliasMap = null;
  canonicalList = null;
}

/**
 * Robustly resolves the path to skills.json across dev, compiled dist, and Render environments.
 */
export function getSkillsDatasetPath(): string | null {
  const possiblePaths = [
    path.resolve(__dirname, '../dataset/skills.json'),
    path.resolve(__dirname, '../../dataset/skills.json'),
    path.resolve(__dirname, '../../../dataset/skills.json'),
    path.resolve(__dirname, '../../src/dataset/skills.json'),
    path.resolve(__dirname, '../../../src/dataset/skills.json'),
    path.resolve(__dirname, '../../../../dataset/skills.json'),
    path.resolve(process.cwd(), 'src/dataset/skills.json'),
    path.resolve(process.cwd(), 'backend/src/dataset/skills.json'),
    path.resolve(process.cwd(), 'dataset/skills.json'),
    path.resolve(process.cwd(), '../dataset/skills.json'),
  ];

  for (const p of possiblePaths) {
    if (fs.existsSync(p)) {
      return p;
    }
  }
  return null;
}

/**
 * Seeds canonical skills into PostgreSQL if the skills table is empty.
 */
export async function autoSeedSkillsOntology(): Promise<number> {
  const datasetPath = getSkillsDatasetPath();
  if (!datasetPath) {
    console.warn('⚠️ Could not locate dataset/skills.json to seed PostgreSQL skills table.');
    return 0;
  }

  try {
    const raw = fs.readFileSync(datasetPath, 'utf-8');
    const skillsData = JSON.parse(raw);
    let seeded = 0;

    for (const item of skillsData) {
      const id = item.id || crypto.randomUUID();
      const aliasesJson = typeof item.aliases === 'string' ? item.aliases : JSON.stringify(item.aliases || []);
      await db.query(`
        INSERT INTO skills (id, name, category, aliases, difficulty, description)
        VALUES ($1, $2, $3, $4, $5, $6)
        ON CONFLICT ((LOWER(name))) DO NOTHING
      `, [id, item.name, item.category || 'General', aliasesJson, item.difficulty || 'Intermediate', item.description || null]);
      seeded++;
    }

    console.log(`✅ Auto-seeded ${seeded} canonical skills into PostgreSQL skills table.`);
    return seeded;
  } catch (err: any) {
    console.error('❌ Failed to auto-seed skills ontology into PostgreSQL:', err.message);
    return 0;
  }
}

/**
 * Loads ontology asynchronously from PostgreSQL skills table and populates the in-memory cache.
 * If the skills table is empty, it automatically seeds canonical skills from dataset/skills.json.
 */
export async function loadOntologyAsync(): Promise<{ aliasMap: Map<string, NormalizedSkill>; canonicalList: NormalizedSkill[] }> {
  aliasMap = new Map<string, NormalizedSkill>();
  canonicalList = [];

  let rows: any[] = [];
  try {
    rows = await db.all('SELECT id, name, category, aliases, difficulty FROM skills');
  } catch (err: any) {
    console.warn('⚠️ Could not query skills from PostgreSQL:', err?.message);
  }

  // If PostgreSQL skills table has 0 rows (e.g. fresh Render deployment), auto-seed from ontology
  if (!rows || rows.length === 0) {
    console.log('🌱 Skills table is empty in PostgreSQL. Auto-seeding canonical ontology...');
    await autoSeedSkillsOntology();
    try {
      rows = await db.all('SELECT id, name, category, aliases, difficulty FROM skills');
    } catch {
      rows = [];
    }
  }

  for (const row of rows) {
    const item: NormalizedSkill = {
      id: row.id,
      name: row.name,
      category: row.category,
      difficulty: row.difficulty || 'Intermediate',
    };

    canonicalList.push(item);
    aliasMap.set(row.name.toLowerCase().trim(), item);

    try {
      const aliases: string[] = typeof row.aliases === 'string' ? JSON.parse(row.aliases) : (row.aliases || []);
      for (const alias of aliases) {
        aliasMap.set(alias.toLowerCase().trim(), item);
      }
    } catch {
      // ignore parse error
    }
  }

  // If still empty (e.g. DB unavailable), fall back to file-based ontology
  if (aliasMap.size === 0) {
    return loadOntology();
  }

  return { aliasMap, canonicalList };
}

/**
 * Loads ontology synchronously from in-memory cache, with fallback to dataset/skills.json
 * to ensure zero breakage for synchronous NLP extractors and vector matchers.
 */
export function loadOntology(): { aliasMap: Map<string, NormalizedSkill>; canonicalList: NormalizedSkill[] } {
  if (aliasMap && canonicalList && aliasMap.size > 0) {
    return { aliasMap, canonicalList };
  }

  aliasMap = new Map<string, NormalizedSkill>();
  canonicalList = [];

  const datasetPath = getSkillsDatasetPath();
  if (datasetPath) {
    try {
      const skillsData = JSON.parse(fs.readFileSync(datasetPath, 'utf-8'));
      for (const row of skillsData) {
        const item: NormalizedSkill = {
          id: row.id || row.name,
          name: row.name,
          category: row.category,
          difficulty: row.difficulty || 'Intermediate',
        };
        canonicalList.push(item);
        aliasMap.set(row.name.toLowerCase().trim(), item);

        const aliases: string[] = row.aliases || [];
        for (const alias of aliases) {
          aliasMap.set(alias.toLowerCase().trim(), item);
        }
      }
    } catch (err: any) {
      console.warn('⚠️ Failed to load skills from datasetPath in loadOntology():', err.message);
    }
  }

  return { aliasMap, canonicalList };
}

/**
 * Normalizes any skill name variation to canonical Skill name.
 * e.g. "nodejs", "node.js", "node js" -> "Node.js"
 */
export function normalizeSkillName(rawName: string): NormalizedSkill | null {
  const { aliasMap } = loadOntology();
  const cleaned = rawName.toLowerCase().trim().replace(/['"]/g, '');
  return aliasMap.get(cleaned) || null;
}
