import { db } from '../db/database';
import fs from 'fs';
import path from 'path';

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
 * Loads ontology asynchronously from PostgreSQL skills table and populates the in-memory cache.
 */
export async function loadOntologyAsync(): Promise<{ aliasMap: Map<string, NormalizedSkill>; canonicalList: NormalizedSkill[] }> {
  aliasMap = new Map<string, NormalizedSkill>();
  canonicalList = [];

  const rows: any[] = await db.all('SELECT id, name, category, aliases, difficulty FROM skills');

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

  return { aliasMap, canonicalList };
}

/**
 * Loads ontology synchronously from in-memory cache, with fallback to dataset/skills.json
 * to ensure zero breakage for synchronous NLP extractors and vector matchers.
 */
export function loadOntology(): { aliasMap: Map<string, NormalizedSkill>; canonicalList: NormalizedSkill[] } {
  if (aliasMap && canonicalList) {
    return { aliasMap, canonicalList };
  }

  aliasMap = new Map<string, NormalizedSkill>();
  canonicalList = [];

  // Attempt to load from dataset file as instantaneous fallback
  const possiblePaths = [
    path.resolve(__dirname, '../../../dataset/skills.json'),
    path.resolve(__dirname, '../../dataset/skills.json'),
    path.resolve(process.cwd(), 'dataset/skills.json'),
  ];

  for (const p of possiblePaths) {
    if (fs.existsSync(p)) {
      try {
        const skillsData = JSON.parse(fs.readFileSync(p, 'utf-8'));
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
        return { aliasMap, canonicalList };
      } catch {
        // continue search
      }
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
