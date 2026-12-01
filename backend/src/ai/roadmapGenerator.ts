import { db } from '../db/database';
import { sortSkillsByPrerequisites, getSkillPrerequisites } from './knowledgeGraph';
import crypto from 'crypto';

export interface RoadmapStep {
  id: string;
  skillId: string;
  skillName: string;
  category: string;
  level: number;
  status: 'pending' | 'in_progress' | 'completed';
  isAcquired: boolean;
  estimatedHours: number;
  reason: string;
  projectIdea: string;
  prerequisites: string[];
  resources: {
    title: string;
    type: string;
    url: string;
    difficulty: string;
    estimatedHours: number;
  }[];
}

export interface GeneratedRoadmap {
  roadmapId: string;
  targetCareerId: string;
  targetCareerName: string;
  overallProgress: number;
  steps: RoadmapStep[];
}

/**
 * Maps a skill to a logical milestone level (1-5):
 * 1: Foundations & Core Prerequisites
 * 2: Backend / Core Development & APIs
 * 3: Databases & Data Persistence
 * 4: Testing, Deployment & Cloud
 * 5: Advanced Architecture & Scaling
 */
function assignBaseMilestoneLevel(skill: {
  name: string;
  category: string;
  difficulty: string;
}): number {
  const name = skill.name.toLowerCase();
  const cat = (skill.category || '').toLowerCase();
  const diff = (skill.difficulty || '').toLowerCase();

  if (
    cat.includes('programming language') ||
    name === 'git' ||
    name === 'html' ||
    name === 'css' ||
    name === 'data structures & algorithms'
  ) {
    return 1;
  }

  if (cat.includes('database')) {
    return 3;
  }

  if (cat.includes('cloud') || cat.includes('devops') || name.includes('testing') || name.includes('ci/cd')) {
    return 4;
  }

  if (
    diff === 'advanced' ||
    name.includes('system design') ||
    name.includes('microservices') ||
    name.includes('distributed') ||
    name.includes('kubernetes')
  ) {
    return 5;
  }

  if (cat.includes('framework') || name.includes('api') || name.includes('authentication')) {
    return 2;
  }

  return diff === 'beginner' ? 1 : 2;
}

/**
 * Generates an adaptive, complete progressive learning roadmap for a target career.
 * - Includes all required & preferred career competencies plus missing prerequisite skills.
 * - Topologically orders skills by Knowledge Graph prerequisites.
 * - Marks already-acquired skills and previously completed roadmap items as 'completed'
 *   so progress is preserved and users are not asked to re-study known skills.
 */
export async function generateAdaptiveRoadmap(userId: string, targetCareerId: string): Promise<GeneratedRoadmap> {
  const career: any = await db.prepare('SELECT id, name, description FROM careers WHERE id = ?').get(targetCareerId);
  if (!career) {
    throw new Error('Career not found');
  }

  // 1. Fetch user's acquired skills
  const userSkills: any[] = await db.prepare(`
    SELECT s.id as skill_id, s.name
    FROM user_skills us
    JOIN skills s ON us.skill_id = s.id
    WHERE us.user_id = ?
  `).all(userId);
  const userSkillNames = new Set(userSkills.map((u) => u.name.toLowerCase().trim()));

  // 2. Fetch career required & preferred skills
  const careerSkills: any[] = await db.prepare(`
    SELECT s.id, s.name, s.category, s.difficulty, cs.required, cs.importance_weight
    FROM career_skills cs
    JOIN skills s ON cs.skill_id = s.id
    WHERE cs.career_id = ?
    ORDER BY cs.required DESC, cs.importance_weight DESC, s.name ASC
  `).all(targetCareerId);

  // Deduplicate career skills by lowercase name
  const skillByLowerName = new Map<string, any>();
  for (const cs of careerSkills) {
    const lower = cs.name.toLowerCase().trim();
    if (!skillByLowerName.has(lower)) {
      skillByLowerName.set(lower, {
        ...cs,
        isDirectCareerSkill: true,
      });
    }
  }

  // 3. Include transitive prerequisite skills from Knowledge Graph if missing from careerSkills
  const queue = Array.from(skillByLowerName.values()).map((s) => s.name);
  const visitedPrereqs = new Set<string>(queue.map((q) => q.toLowerCase().trim()));
  while (queue.length > 0) {
    const currName = queue.shift()!;
    const prereqs = await getSkillPrerequisites(currName);
    for (const pName of prereqs) {
      const lowerP = pName.toLowerCase().trim();
      if (visitedPrereqs.has(lowerP)) continue;
      visitedPrereqs.add(lowerP);

      const pSkillRow: any = await db.prepare(
        'SELECT id, name, category, difficulty FROM skills WHERE LOWER(name) = LOWER(?) LIMIT 1'
      ).get(pName);
      if (pSkillRow) {
        skillByLowerName.set(lowerP, {
          ...pSkillRow,
          required: 1,
          importance_weight: 0.85,
          isDirectCareerSkill: false,
        });
        queue.push(pSkillRow.name);
      }
    }
  }

  const allSkillNames = Array.from(skillByLowerName.values()).map((s) => s.name);

  // 4. Topological sorting based on Knowledge Graph prerequisite edges
  const sortedSkillNames = await sortSkillsByPrerequisites(allSkillNames);

  // 5. Compute prerequisite-respecting milestone levels
  const prereqMap = new Map<string, string[]>();
  const levelMap = new Map<string, number>();

  for (const sName of sortedSkillNames) {
    const skillData = skillByLowerName.get(sName.toLowerCase().trim());
    if (!skillData) continue;
    const prereqs = await getSkillPrerequisites(sName);
    prereqMap.set(sName, prereqs);

    let level = assignBaseMilestoneLevel(skillData);
    for (const prereqName of prereqs) {
      const prereqLevel = levelMap.get(prereqName);
      if (prereqLevel !== undefined && level < prereqLevel) {
        level = prereqLevel;
      }
    }
    levelMap.set(sName, level);
  }

  // Order steps by milestone level first, then topological order
  const orderedSkillNames = [...sortedSkillNames].sort((a, b) => {
    const lvlA = levelMap.get(a) || 1;
    const lvlB = levelMap.get(b) || 1;
    if (lvlA !== lvlB) return lvlA - lvlB;
    return sortedSkillNames.indexOf(a) - sortedSkillNames.indexOf(b);
  });

  // 6. Preserve existing roadmap & item completion progress inside a transaction
  const roadmapResult = await db.transaction(async (client) => {
    const existingRoadmapRes = await client.query(
      'SELECT id, overall_progress FROM roadmaps WHERE user_id = $1 AND target_career_id = $2 LIMIT 1',
      [userId, targetCareerId]
    );
    const roadmap = existingRoadmapRes.rows[0];
    const roadmapId = roadmap ? roadmap.id : crypto.randomUUID();

    const previousStatusMap = new Map<string, 'pending' | 'in_progress' | 'completed'>();
    if (roadmap) {
      const existingItemsRes = await client.query(
        'SELECT skill_id, status FROM roadmap_items WHERE roadmap_id = $1',
        [roadmapId]
      );
      for (const item of existingItemsRes.rows) {
        previousStatusMap.set(item.skill_id, item.status);
      }
      await client.query('DELETE FROM roadmap_items WHERE roadmap_id = $1', [roadmapId]);
    } else {
      await client.query(
        'INSERT INTO roadmaps (id, user_id, target_career_id, overall_progress) VALUES ($1, $2, $3, 0)',
        [roadmapId, userId, targetCareerId]
      );
    }

    const steps: RoadmapStep[] = [];
    const processedSkillIds = new Set<string>();

    for (let i = 0; i < orderedSkillNames.length; i++) {
      const sName = orderedSkillNames[i];
      const skillData = skillByLowerName.get(sName.toLowerCase().trim());
      if (!skillData || processedSkillIds.has(skillData.id)) continue;
      processedSkillIds.add(skillData.id);

      const prereqs = prereqMap.get(sName) || [];
      const level = levelMap.get(sName) || 1;
      const isAcquired = userSkillNames.has(sName.toLowerCase().trim());

      const estHours = skillData.difficulty === 'Advanced' ? 35 : skillData.difficulty === 'Intermediate' ? 20 : 12;
      const isRequired = skillData.required === 1 || Boolean(skillData.required);
      const reason = isAcquired
        ? `Already verified in your skill profile — prerequisite satisfied for ${career.name}.`
        : !skillData.isDirectCareerSkill
        ? `Foundational prerequisite required before advancing in ${career.name}.`
        : isRequired
        ? `Core requirement for ${career.name} (Weight: ${Math.round((skillData.importance_weight || 0.85) * 100)}%).`
        : `High-value specialization that strengthens your ${career.name} profile.`;

      const projectIdea = `Build a hands-on production module showcasing ${sName} with automated testing and documentation.`;

      const preservedStatus = previousStatusMap.get(skillData.id);
      const itemStatus: 'pending' | 'in_progress' | 'completed' =
        isAcquired || preservedStatus === 'completed'
          ? 'completed'
          : preservedStatus === 'in_progress'
          ? 'in_progress'
          : 'pending';

      const itemId = crypto.randomUUID();
      await client.query(
        `INSERT INTO roadmap_items (id, roadmap_id, skill_id, order_index, level, status, estimated_hours, reason, project_idea)
         VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9)`,
        [
          itemId,
          roadmapId,
          skillData.id,
          steps.length + 1,
          level,
          itemStatus,
          estHours,
          reason,
          projectIdea,
        ]
      );

      const resRows = await client.query(
        'SELECT title, type, url, difficulty, estimated_hours FROM learning_resources WHERE skill_id = $1',
        [skillData.id]
      );

      steps.push({
        id: itemId,
        skillId: skillData.id,
        skillName: skillData.name,
        category: skillData.category,
        level,
        status: itemStatus,
        isAcquired,
        estimatedHours: estHours,
        reason,
        projectIdea,
        prerequisites: prereqs,
        resources: resRows.rows.map((r) => ({
          title: r.title,
          type: r.type,
          url: r.url,
          difficulty: r.difficulty,
          estimatedHours: r.estimated_hours,
        })),
      });
    }

    const completedCount = steps.filter((s) => s.status === 'completed').length;
    const overallProgress = steps.length > 0 ? Math.round((completedCount / steps.length) * 100) : 100;

    await client.query(
      'UPDATE roadmaps SET overall_progress = $1, updated_at = CURRENT_TIMESTAMP WHERE id = $2',
      [overallProgress, roadmapId]
    );

    return {
      roadmapId,
      targetCareerId,
      targetCareerName: career.name,
      overallProgress,
      steps,
    };
  });

  return roadmapResult;
}
