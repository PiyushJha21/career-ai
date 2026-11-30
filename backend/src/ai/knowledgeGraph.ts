import { db } from '../db/database';

export interface GraphNode {
  id: string;
  name: string;
  category: string;
  difficulty: string;
  description: string;
  isUserSkill?: boolean;
  proficiency?: number;
  confidence?: number;
}

export interface GraphEdge {
  id: string;
  source: string;
  target: string;
  relationship: string;
  strength: number;
}

export interface SkillGraphData {
  nodes: GraphNode[];
  edges: GraphEdge[];
}

/**
 * Returns full Skill Knowledge Graph with user's acquired status annotated
 */
export async function getSkillKnowledgeGraph(userId?: string): Promise<SkillGraphData> {
  const skills: any[] = await db.prepare('SELECT id, name, category, difficulty, description FROM skills').all();
  const rels: any[] = await db.prepare(`
    SELECT sr.id, s1.name as source, s2.name as target, sr.relationship_type as relationship, sr.strength
    FROM skill_relationships sr
    JOIN skills s1 ON sr.source_skill_id = s1.id
    JOIN skills s2 ON sr.target_skill_id = s2.id
  `).all();

  const userSkillMap = new Map<string, { proficiency: number; confidence: number }>();
  if (userId) {
    const userSkills: any[] = await db.prepare(`
      SELECT s.name, us.proficiency, us.confidence
      FROM user_skills us
      JOIN skills s ON us.skill_id = s.id
      WHERE us.user_id = ?
    `).all(userId);
    userSkills.forEach((us) => userSkillMap.set(us.name, { proficiency: us.proficiency, confidence: us.confidence }));
  }

  const nodes: GraphNode[] = skills.map((s) => {
    const uData = userSkillMap.get(s.name);
    return {
      id: s.name,
      name: s.name,
      category: s.category,
      difficulty: s.difficulty,
      description: s.description || '',
      isUserSkill: !!uData,
      proficiency: uData?.proficiency,
      confidence: uData?.confidence,
    };
  });

  const edges: GraphEdge[] = rels.map((r) => ({
    id: r.id,
    source: r.source,
    target: r.target,
    relationship: r.relationship,
    strength: r.strength,
  }));

  return { nodes, edges };
}

/**
 * Finds direct prerequisites for a given skill
 */
export async function getSkillPrerequisites(skillName: string): Promise<string[]> {
  const rows: any[] = await db.prepare(`
    SELECT s1.name as prereq
    FROM skill_relationships sr
    JOIN skills s1 ON sr.source_skill_id = s1.id
    JOIN skills s2 ON sr.target_skill_id = s2.id
    WHERE s2.name = ? AND sr.relationship_type = 'prerequisite'
  `).all(skillName);

  return rows.map((r) => r.prereq);
}

/**
 * Topologically sorts missing skills so prerequisites come first in learning roadmaps
 */
export async function sortSkillsByPrerequisites(skillNames: string[]): Promise<string[]> {
  const { edges } = await getSkillKnowledgeGraph();
  const targetSet = new Set(skillNames);
  const prereqMap = new Map<string, Set<string>>();

  skillNames.forEach((s) => prereqMap.set(s, new Set()));

  edges.forEach((e) => {
    if (e.relationship === 'prerequisite' && targetSet.has(e.source) && targetSet.has(e.target)) {
      prereqMap.get(e.target)?.add(e.source);
    }
  });

  const sorted: string[] = [];
  const visited = new Set<string>();
  const visiting = new Set<string>();

  function visit(node: string) {
    if (visited.has(node)) return;
    if (visiting.has(node)) return; // Cycle protection
    visiting.add(node);

    const prereqs = prereqMap.get(node) || new Set();
    for (const p of prereqs) {
      visit(p);
    }

    visiting.delete(node);
    visited.add(node);
    sorted.push(node);
  }

  for (const s of skillNames) {
    if (!visited.has(s)) {
      visit(s);
    }
  }

  return sorted;
}
