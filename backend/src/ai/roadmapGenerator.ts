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
 * Generates an adaptive learning roadmap tailored to user's missing skills for a target career
 */
export async function generateAdaptiveRoadmap(userId: string, targetCareerId: string): Promise<GeneratedRoadmap> {
  const career: any = await db.prepare('SELECT id, name, description FROM careers WHERE id = ?').get(targetCareerId);
  if (!career) {
    throw new Error('Career not found');
  }

  // Get user skills
  const userSkills: any[] = await db.prepare(`
    SELECT s.id as skill_id, s.name
    FROM user_skills us
    JOIN skills s ON us.skill_id = s.id
    WHERE us.user_id = ?
  `).all(userId);
  const userSkillNames = new Set(userSkills.map((u) => u.name.toLowerCase().trim()));

  // Get career required & preferred skills
  const careerSkills: any[] = await db.prepare(`
    SELECT s.id, s.name, s.category, s.difficulty, cs.required, cs.importance_weight
    FROM career_skills cs
    JOIN skills s ON cs.skill_id = s.id
    WHERE cs.career_id = ?
  `).all(targetCareerId);

  // Identify missing skills without duplicates
  const seenSkillNames = new Set<string>();
  const missingSkills = careerSkills.filter((cs) => {
    const lower = cs.name.toLowerCase().trim();
    if (userSkillNames.has(lower) || seenSkillNames.has(lower)) {
      return false;
    }
    seenSkillNames.add(lower);
    return true;
  });
  const missingSkillNames = missingSkills.map((m) => m.name);

  // Topological sorting based on Knowledge Graph
  const sortedMissingSkillNames = await sortSkillsByPrerequisites(missingSkillNames);

  // Clear existing roadmap for this career or create new
  let roadmap: any = await db.prepare('SELECT id, overall_progress FROM roadmaps WHERE user_id = ? AND target_career_id = ?').get(userId, targetCareerId);
  let roadmapId = roadmap ? roadmap.id : crypto.randomUUID();

  // Preserve existing item progress before cleaning up old records
  const previousStatusMap = new Map<string, 'pending' | 'in_progress' | 'completed'>();
  if (roadmap) {
    const existingItems: any[] = await db.prepare('SELECT skill_id, status FROM roadmap_items WHERE roadmap_id = ?').all(roadmapId);
    for (const item of existingItems) {
      previousStatusMap.set(item.skill_id, item.status);
    }
    // Clean old items to regenerate fresh adaptive roadmap with topological order
    await db.prepare('DELETE FROM roadmap_items WHERE roadmap_id = ?').run(roadmapId);
  } else {
    await db.prepare(`
      INSERT INTO roadmaps (id, user_id, target_career_id, overall_progress)
      VALUES (?, ?, ?, 0)
    `).run(roadmapId, userId, targetCareerId);
  }

  const steps: RoadmapStep[] = [];
  const insertItem = db.prepare(`
    INSERT INTO roadmap_items (id, roadmap_id, skill_id, order_index, level, status, estimated_hours, reason, project_idea)
    VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)
  `);

  let currentLevel = 1;
  let itemsInCurrentLevel = 0;
  const processedSkillIds = new Set<string>();

  for (let i = 0; i < sortedMissingSkillNames.length; i++) {
    const sName = sortedMissingSkillNames[i];
    const skillData = careerSkills.find((cs) => cs.name === sName);
    if (!skillData || processedSkillIds.has(skillData.id)) continue;
    processedSkillIds.add(skillData.id);

    // Prerequisite lookups
    const prereqs = await getSkillPrerequisites(sName);

    // Group 2 items per progressive level
    if (itemsInCurrentLevel >= 2) {
      currentLevel++;
      itemsInCurrentLevel = 0;
    }
    itemsInCurrentLevel++;

    const estHours = skillData.difficulty === 'Advanced' ? 35 : skillData.difficulty === 'Intermediate' ? 20 : 12;
    const isRequired = skillData.required === 1 || Boolean(skillData.required);
    const reason = isRequired
      ? `Crucial foundational requirement for ${career.name} (Weight: ${Math.round(skillData.importance_weight * 100)}%)`
      : `High-value differentiator that elevates competitive profile for ${career.name}`;

    const projectIdea = `Build a hands-on production module showcasing ${sName} with automated testing and documentation.`;

    // Preserve previously completed or in_progress status across regenerations
    const preservedStatus = previousStatusMap.get(skillData.id);
    const itemStatus: 'pending' | 'in_progress' | 'completed' = 
      (preservedStatus === 'completed' || preservedStatus === 'in_progress') ? preservedStatus : 'pending';

    const itemId = crypto.randomUUID();
    await insertItem.run(
      itemId,
      roadmapId,
      skillData.id,
      i + 1,
      currentLevel,
      itemStatus,
      estHours,
      reason,
      projectIdea
    );

    // Get curated learning resources
    const resources: any[] = await db.prepare(`
      SELECT title, type, url, difficulty, estimated_hours
      FROM learning_resources
      WHERE skill_id = ?
    `).all(skillData.id);

    steps.push({
      id: itemId,
      skillId: skillData.id,
      skillName: skillData.name,
      category: skillData.category,
      level: currentLevel,
      status: itemStatus,
      estimatedHours: estHours,
      reason,
      projectIdea,
      prerequisites: prereqs,
      resources: resources.map((r) => ({
        title: r.title,
        type: r.type,
        url: r.url,
        difficulty: r.difficulty,
        estimatedHours: r.estimated_hours,
      })),
    });
  }

  // Calculate actual progress based on completed items
  const completedCount = steps.filter((s) => s.status === 'completed').length;
  const overallProgress = steps.length > 0 ? Math.round((completedCount / steps.length) * 100) : 100;

  // Persist updated progress
  await db.prepare('UPDATE roadmaps SET overall_progress = ?, updated_at = CURRENT_TIMESTAMP WHERE id = ?').run(overallProgress, roadmapId);

  return {
    roadmapId,
    targetCareerId,
    targetCareerName: career.name,
    overallProgress,
    steps,
  };
}
