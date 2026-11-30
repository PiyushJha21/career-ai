import { Request, Response } from 'express';
import { AuthRequest } from '../middleware/auth';
import { db } from '../db/database';
import { getSkillKnowledgeGraph } from '../ai/knowledgeGraph';
import crypto from 'crypto';

export async function getAllSkills(req: Request, res: Response) {
  try {
    const skills: any[] = await db.prepare('SELECT * FROM skills ORDER BY category, name').all();
    const formatted = skills.map((s) => ({
      ...s,
      aliases: typeof s.aliases === 'string' ? JSON.parse(s.aliases || '[]') : (s.aliases || []),
    }));
    return res.json({ skills: formatted });
  } catch (error: any) {
    return res.status(500).json({ error: error.message || 'Failed to fetch skills' });
  }
}

export async function getSkillGraph(req: AuthRequest, res: Response) {
  try {
    const userId = req.user?.userId;
    const graphData = await getSkillKnowledgeGraph(userId);
    return res.json(graphData);
  } catch (error: any) {
    return res.status(500).json({ error: error.message || 'Failed to load skill graph' });
  }
}

export async function getUserSkills(req: AuthRequest, res: Response) {
  try {
    const userId = req.user?.userId;
    if (!userId) return res.status(401).json({ error: 'Unauthorized' });

    const skills: any[] = await db.prepare(`
      SELECT s.id, s.name, s.category, s.difficulty, us.proficiency, us.confidence, us.evidence_source
      FROM user_skills us
      JOIN skills s ON us.skill_id = s.id
      WHERE us.user_id = ?
      ORDER BY us.confidence DESC, s.name ASC
    `).all(userId);

    return res.json({ skills });
  } catch (error: any) {
    return res.status(500).json({ error: error.message || 'Failed to fetch user skills' });
  }
}

export async function addUserSkill(req: AuthRequest, res: Response) {
  try {
    const userId = req.user?.userId;
    if (!userId) return res.status(401).json({ error: 'Unauthorized' });

    const { skillName, proficiency, confidence, evidenceSource } = req.body;
    if (!skillName) return res.status(400).json({ error: 'Skill name is required' });

    // Lookup skill
    let skill: any = await db.prepare('SELECT id, name FROM skills WHERE LOWER(name) = LOWER(?)').get(skillName);
    if (!skill) {
      // Create new skill entry if custom
      const skillId = crypto.randomUUID();
      await db.prepare(`
        INSERT INTO skills (id, name, category, aliases, difficulty, description)
        VALUES (?, ?, 'Custom', '[]', 'Intermediate', 'User defined skill')
      `).run(skillId, skillName);
      skill = { id: skillId, name: skillName };
    }

    const userSkillId = crypto.randomUUID();
    await db.prepare(`
      INSERT INTO user_skills (id, user_id, skill_id, proficiency, confidence, evidence_source)
      VALUES (?, ?, ?, ?, ?, ?)
      ON CONFLICT(user_id, skill_id) DO UPDATE SET
        proficiency = excluded.proficiency,
        confidence = excluded.confidence,
        evidence_source = excluded.evidence_source
    `).run(
      userSkillId,
      userId,
      skill.id,
      proficiency || 3,
      confidence || 0.85,
      evidenceSource || 'manual'
    );

    return res.json({ message: 'Skill added to profile successfully', skill });
  } catch (error: any) {
    return res.status(500).json({ error: error.message || 'Failed to add user skill' });
  }
}

export async function removeUserSkill(req: AuthRequest, res: Response) {
  try {
    const userId = req.user?.userId;
    const { skillId } = req.params;

    if (!userId) return res.status(401).json({ error: 'Unauthorized' });

    await db.prepare('DELETE FROM user_skills WHERE user_id = ? AND skill_id = ?').run(userId, skillId);

    return res.json({ message: 'Skill removed from profile successfully' });
  } catch (error: any) {
    return res.status(500).json({ error: error.message || 'Failed to remove user skill' });
  }
}
