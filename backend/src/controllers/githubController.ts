import { Response } from 'express';
import { AuthRequest } from '../middleware/auth';
import { analyzeGitHubProfile } from '../ai/githubAnalyzer';
import { db } from '../db/database';

export async function analyzeProfile(req: AuthRequest, res: Response) {
  try {
    const userId = req.user?.userId;
    if (!userId) return res.status(401).json({ error: 'Unauthorized' });

    const { username } = req.body;
    if (!username) return res.status(400).json({ error: 'GitHub username is required' });

    const result = await analyzeGitHubProfile(userId, username);
    return res.json({
      message: 'GitHub profile analyzed and skills synced',
      data: result,
    });
  } catch (error: any) {
    return res.status(500).json({ error: error.message || 'GitHub analysis failed' });
  }
}

export async function getStoredGitHubProfile(req: AuthRequest, res: Response) {
  try {
    const userId = req.user?.userId;
    if (!userId) return res.status(401).json({ error: 'Unauthorized' });

    const profile: any = db.prepare('SELECT * FROM github_profiles WHERE user_id = ?').get(userId);

    if (!profile) {
      return res.status(404).json({ message: 'No GitHub profile linked yet' });
    }

    const evidences: any[] = db.prepare(`
      SELECT ge.*, s.name as skill_name, s.category
      FROM github_evidences ge
      JOIN skills s ON ge.skill_id = s.id
      WHERE ge.github_profile_id = ?
    `).all(profile.id);

    return res.json({
      profile: {
        ...profile,
        topLanguages: JSON.parse(profile.top_languages || '{}'),
      },
      evidences,
    });
  } catch (error: any) {
    return res.status(500).json({ error: error.message || 'Failed to fetch GitHub profile' });
  }
}
