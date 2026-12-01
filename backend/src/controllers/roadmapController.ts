import { Response } from 'express';
import crypto from 'crypto';
import { AuthRequest } from '../middleware/auth';
import { generateAdaptiveRoadmap } from '../ai/roadmapGenerator';
import { getSkillPrerequisites } from '../ai/knowledgeGraph';
import { db } from '../db/database';

export async function generateRoadmap(req: AuthRequest, res: Response) {
  try {
    const userId = req.user?.userId;
    if (!userId) return res.status(401).json({ error: 'Unauthorized' });

    let { careerId } = req.body;

    if (!careerId) {
      // Default to top career recommendation or Backend Developer
      const topCareer: any = await db.prepare('SELECT id FROM careers WHERE name LIKE ? LIMIT 1').get('%Backend%');
      careerId = topCareer ? topCareer.id : (await db.prepare('SELECT id FROM careers LIMIT 1').get() as any)?.id;
    }

    if (!careerId) {
      return res.status(404).json({ error: 'No career track found to generate roadmap' });
    }

    const roadmap = await generateAdaptiveRoadmap(userId, careerId);
    return res.json({ roadmap });
  } catch (error: any) {
    console.error('Error generating roadmap:', error);
    return res.status(500).json({ error: error.message || 'Failed to generate roadmap' });
  }
}

export async function getActiveRoadmap(req: AuthRequest, res: Response) {
  try {
    const userId = req.user?.userId;
    if (!userId) return res.status(401).json({ error: 'Unauthorized' });

    const { careerId } = req.query;

    let query = 'SELECT r.*, c.name as target_career_name FROM roadmaps r JOIN careers c ON r.target_career_id = c.id WHERE r.user_id = ?';
    const params: any[] = [userId];

    if (careerId) {
      query += ' AND r.target_career_id = ?';
      params.push(careerId);
    }
    query += ' ORDER BY r.created_at DESC LIMIT 1';

    const roadmap: any = await db.prepare(query).get(...params);

    if (!roadmap) {
      // Auto-generate one for specified career or top career
      let targetCareerId = (careerId as string) || null;
      if (!targetCareerId) {
        const defaultCareer: any = (await db.prepare('SELECT id FROM careers WHERE name LIKE ? LIMIT 1').get('%Backend%')) || (await db.prepare('SELECT id FROM careers LIMIT 1').get());
        targetCareerId = defaultCareer?.id;
      }
      if (targetCareerId) {
        const generated = await generateAdaptiveRoadmap(userId, targetCareerId);
        return res.json({ roadmap: generated });
      }
      return res.status(404).json({ message: 'No roadmap found' });
    }

    const items: any[] = await db.prepare(`
      SELECT ri.*, s.name as skill_name, s.category, s.difficulty
      FROM roadmap_items ri
      JOIN skills s ON ri.skill_id = s.id
      WHERE ri.roadmap_id = ?
      ORDER BY ri.order_index ASC
    `).all(roadmap.id);

    // If saved roadmap is empty (e.g. legacy empty generation), auto-generate fresh curriculum
    if (items.length === 0) {
      const generated = await generateAdaptiveRoadmap(userId, roadmap.target_career_id);
      return res.json({ roadmap: generated });
    }

    const userSkills: any[] = await db.prepare(
      'SELECT skill_id FROM user_skills WHERE user_id = ?'
    ).all(userId);
    const userSkillIds = new Set(userSkills.map((us) => us.skill_id));

    const formattedSteps = await Promise.all(
      items.map(async (item) => {
        const resources: any[] = await db.prepare(`
          SELECT title, type, url, difficulty, estimated_hours
          FROM learning_resources
          WHERE skill_id = ?
        `).all(item.skill_id);
        const prerequisites = await getSkillPrerequisites(item.skill_name);

        return {
          id: item.id,
          skillId: item.skill_id,
          skillName: item.skill_name,
          category: item.category,
          level: item.level,
          status: item.status,
          isAcquired: userSkillIds.has(item.skill_id),
          estimatedHours: item.estimated_hours,
          reason: item.reason,
          projectIdea: item.project_idea,
          prerequisites,
          resources,
        };
      })
    );

    const completedCount = formattedSteps.filter((s) => s.status === 'completed').length;
    const computedProgress = formattedSteps.length > 0 ? Math.round((completedCount / formattedSteps.length) * 100) : 100;

    return res.json({
      roadmap: {
        roadmapId: roadmap.id,
        targetCareerId: roadmap.target_career_id,
        targetCareerName: roadmap.target_career_name,
        overallProgress: computedProgress,
        steps: formattedSteps,
      },
    });
  } catch (error: any) {
    console.error('Error fetching active roadmap:', error);
    return res.status(500).json({ error: error.message || 'Failed to fetch roadmap' });
  }
}

export async function updateRoadmapItemStatus(req: AuthRequest, res: Response) {
  try {
    const userId = req.user?.userId;
    if (!userId) return res.status(401).json({ error: 'Unauthorized' });

    const { itemId } = req.params;
    const { status } = req.body; // 'pending', 'in_progress', 'completed'

    if (!['pending', 'in_progress', 'completed'].includes(status)) {
      return res.status(400).json({ error: 'Invalid status value' });
    }

    const item: any = await db.prepare(`
      SELECT ri.roadmap_id, ri.skill_id
      FROM roadmap_items ri
      JOIN roadmaps r ON ri.roadmap_id = r.id
      WHERE ri.id = ? AND r.user_id = ?
    `).get(itemId, userId);
    if (!item) {
      return res.status(404).json({ error: 'Roadmap item not found' });
    }

    await db.prepare('UPDATE roadmap_items SET status = ? WHERE id = ?').run(status, itemId);

    // If marked completed, safely add to user_skills without overwriting existing resume/github evidence
    if (status === 'completed') {
      await db.prepare(`
        INSERT INTO user_skills (id, user_id, skill_id, proficiency, confidence, evidence_source)
        VALUES (?, ?, ?, 4, 0.9, 'roadmap')
        ON CONFLICT(user_id, skill_id) DO UPDATE SET
          proficiency = GREATEST(user_skills.proficiency, EXCLUDED.proficiency),
          confidence = GREATEST(user_skills.confidence, EXCLUDED.confidence),
          evidence_source = CASE
            WHEN user_skills.evidence_source IS NULL OR TRIM(user_skills.evidence_source) = '' THEN 'roadmap'
            ELSE user_skills.evidence_source
          END
      `).run(crypto.randomUUID(), userId, item.skill_id);
    }

    // Recalculate overall progress
    const allItems: any[] = await db.prepare('SELECT status FROM roadmap_items WHERE roadmap_id = ?').all(item.roadmap_id);
    const completedCount = allItems.filter((i) => i.status === 'completed').length;
    const overallProgress = allItems.length > 0 ? Math.round((completedCount / allItems.length) * 100) : 0;

    await db.prepare('UPDATE roadmaps SET overall_progress = ?, updated_at = CURRENT_TIMESTAMP WHERE id = ?').run(overallProgress, item.roadmap_id);

    return res.json({
      message: 'Roadmap item updated',
      status,
      overallProgress,
      completedCount,
      totalCount: allItems.length,
    });
  } catch (error: any) {
    console.error('Error updating roadmap item status:', error);
    return res.status(500).json({ error: error.message || 'Failed to update roadmap item' });
  }
}
