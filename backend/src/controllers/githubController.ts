import { Response } from 'express';
import { AuthRequest } from '../middleware/auth';
import { analyzeGitHubProfile } from '../ai/githubAnalyzer';
import { getRateLimitStatus } from '../ai/githubRateLimiter';
import { db } from '../db/database';

export async function analyzeProfile(req: AuthRequest, res: Response) {
  try {
    const userId = req.user?.userId;
    if (!userId) return res.status(401).json({ error: 'Unauthorized' });

    const { username, forceRefresh } = req.body;
    if (!username || typeof username !== 'string' || !username.trim()) {
      return res.status(400).json({ error: 'GitHub username is required' });
    }

    const result = await analyzeGitHubProfile(userId, username.trim(), {
      forceRefresh: Boolean(forceRefresh),
    });

    const message = result.isCached
      ? result.isRateLimited
        ? 'GitHub API rate limit in effect. Displaying cached analysis.'
        : 'Displaying cached GitHub profile analysis.'
      : 'GitHub profile analyzed and skills synced';

    return res.json({
      message,
      data: result,
    });
  } catch (error: any) {
    const msg = error.message || '';
    const status = error.statusCode || (msg.includes('not found') ? 404 : msg.includes('rate limit') ? 429 : 500);
    return res.status(status).json({
      error: msg || 'GitHub analysis failed',
      resetTimeMs: error.resetTimeMs,
      minutesRemaining: error.minutesRemaining,
      rateLimit: getRateLimitStatus(),
    });
  }
}

export async function getStoredGitHubProfile(req: AuthRequest, res: Response) {
  try {
    const userId = req.user?.userId;
    if (!userId) return res.status(401).json({ error: 'Unauthorized' });

    const profile: any = await db.prepare('SELECT * FROM github_profiles WHERE user_id = ?').get(userId);

    if (!profile) {
      return res.status(404).json({ message: 'No GitHub profile linked yet' });
    }

    const evidences: any[] = await db.prepare(`
      SELECT ge.*, s.name as skill_name, s.category
      FROM github_evidences ge
      JOIN skills s ON ge.skill_id = s.id
      WHERE ge.github_profile_id = ?
    `).all(profile.id);

    const dataSource = profile.data_source || 'Demonstration Seed Data';
    const isDemo =
      dataSource.toLowerCase().includes('demonstration') ||
      dataSource.toLowerCase().includes('seed');
    const isLive = !isDemo && dataSource.includes('Live');
    const isCached = !isLive && !isDemo;

    return res.json({
      profile: {
        ...profile,
        dataSource,
        data_source: dataSource,
        isDemo,
        isLive,
        isCached,
        topLanguages: JSON.parse(profile.top_languages || '{}'),
      },
      evidences,
      rateLimit: getRateLimitStatus(),
    });
  } catch (error: any) {
    return res.status(500).json({ error: error.message || 'Failed to fetch GitHub profile' });
  }
}

export async function getRateLimitInfo(req: AuthRequest, res: Response) {
  try {
    return res.json({
      rateLimit: getRateLimitStatus(),
      tokenConfigured: Boolean(process.env.GITHUB_TOKEN?.trim()),
    });
  } catch (error: any) {
    return res.status(500).json({ error: error.message || 'Failed to get rate limit status' });
  }
}
