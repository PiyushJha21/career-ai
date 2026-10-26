import { db } from '../db/database';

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

export function loadOntology(): { aliasMap: Map<string, NormalizedSkill>; canonicalList: NormalizedSkill[] } {
  if (aliasMap && canonicalList) {
    return { aliasMap, canonicalList };
  }

  aliasMap = new Map<string, NormalizedSkill>();
  canonicalList = [];

  const rows: any[] = db.prepare('SELECT id, name, category, aliases, difficulty FROM skills').all();

  for (const row of rows) {
    const item: NormalizedSkill = {
      id: row.id,
      name: row.name,
      category: row.category,
      difficulty: row.difficulty || 'Intermediate',
    };

    canonicalList.push(item);

    // Map exact canonical name (lowercase)
    aliasMap.set(row.name.toLowerCase().trim(), item);

    // Map all aliases
    try {
      const aliases: string[] = JSON.parse(row.aliases || '[]');
      for (const alias of aliases) {
        aliasMap.set(alias.toLowerCase().trim(), item);
      }
    } catch {
      // ignore JSON parse error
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
