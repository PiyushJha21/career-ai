import { Response } from 'express';
import { AuthRequest } from '../middleware/auth';
import { getCareerRecommendations } from '../ai/careerMatcher';
import { db } from '../db/database';

export async function getRecommendations(req: AuthRequest, res: Response) {
  try {
    const userId = req.user?.userId;
    if (!userId) return res.status(401).json({ error: 'Unauthorized' });

    const recommendations = await getCareerRecommendations(userId);
    return res.json({ recommendations });
  } catch (error: any) {
    return res.status(500).json({ error: error.message || 'Failed to generate recommendations' });
  }
}

export async function getAllCareers(req: AuthRequest, res: Response) {
  try {
    const careers: any[] = await db.prepare('SELECT * FROM careers').all();

    const formatted = await Promise.all(
      careers.map(async (c) => {
        const skills: any[] = await db.prepare(`
          SELECT s.name, s.category, cs.required, cs.importance_weight
          FROM career_skills cs
          JOIN skills s ON cs.skill_id = s.id
          WHERE cs.career_id = ?
        `).all(c.id);

        return {
          ...c,
          skills,
        };
      })
    );

    return res.json({ careers: formatted });
  } catch (error: any) {
    return res.status(500).json({ error: error.message || 'Failed to fetch careers' });
  }
}
