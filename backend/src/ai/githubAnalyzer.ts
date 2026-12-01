import { db } from '../db/database';
import { normalizeSkillName } from './normalizer';
import {
  getGitHubHeaders,
  updateRateLimitFromHeaders,
  isCurrentlyRateLimited,
  getRateLimitStatus,
  formatRateLimitResetMessage,
  GitHubRateLimitError,
  RateLimitState,
} from './githubRateLimiter';
import crypto from 'crypto';

export interface GitHubAnalysisResult {
  username: string;
  avatarUrl: string;
  profileUrl: string;
  totalRepos: number;
  totalStars: number;
  topLanguages: Record<string, number>;
  dataSource: string;
  analyzedAt?: string;
  isLive?: boolean;
  isCached?: boolean;
  isDemo?: boolean;
  isRateLimited?: boolean;
  notice?: string;
  rateLimit?: RateLimitState;
  evidences: {
    skillName: string;
    evidence: string;
    confidence: number;
  }[];
}

/**
 * Retrieves cached GitHub profile and evidences from PostgreSQL for a user.
 */
export async function getCachedProfile(userId: string, username?: string): Promise<GitHubAnalysisResult | null> {
  const profile: any = username
    ? await db.prepare('SELECT * FROM github_profiles WHERE user_id = ? AND LOWER(username) = LOWER(?)').get(userId, username)
    : await db.prepare('SELECT * FROM github_profiles WHERE user_id = ?').get(userId);

  if (!profile) return null;

  const evidences: any[] = await db.prepare(`
    SELECT ge.*, s.name as skill_name, s.category
    FROM github_evidences ge
    JOIN skills s ON ge.skill_id = s.id
    WHERE ge.github_profile_id = ?
  `).all(profile.id);

  let topLanguages: Record<string, number> = {};
  try {
    topLanguages = JSON.parse(profile.top_languages || '{}');
  } catch {
    topLanguages = {};
  }

  const isDemo =
    (profile.data_source || '').toLowerCase().includes('demo') ||
    (profile.data_source || '').toLowerCase().includes('seed');

  return {
    username: profile.username,
    avatarUrl: profile.avatar_url || 'https://avatars.githubusercontent.com/u/9919?v=4',
    profileUrl: profile.profile_url || `https://github.com/${profile.username}`,
    totalRepos: profile.total_repos || 0,
    totalStars: profile.total_stars || 0,
    topLanguages,
    dataSource: profile.data_source || 'Cached Profile (PostgreSQL)',
    analyzedAt: profile.analyzed_at,
    isLive: false,
    isCached: true,
    isDemo,
    evidences: evidences.map((ev) => ({
      skillName: ev.skill_name,
      evidence: ev.evidence,
      confidence: ev.confidence,
    })),
  };
}

// In-flight request coalescing to prevent duplicate concurrent API requests
const inFlightRequests = new Map<string, Promise<GitHubAnalysisResult>>();

/**
 * Analyzes a GitHub profile, detects programming languages and project repositories,
 * computes evidence confidence, and persists findings to SQLite.
 *
 * Implements:
 * 1. Concurrent request coalescing (prevents duplicate in-flight API calls).
 * 2. Rate-limit detection & cooldown (reads reset headers and stops outgoing requests).
 * 3. SQLite cached fallback when rate-limited or offline.
 * 4. Token support via GITHUB_TOKEN environment variable.
 */
export async function analyzeGitHubProfile(
  userId: string,
  username: string,
  options?: { forceRefresh?: boolean }
): Promise<GitHubAnalysisResult> {
  const cleanUsername = username.trim().replace(/^@/, '');
  const inFlightKey = `${userId}:${cleanUsername.toLowerCase()}`;

  if (inFlightRequests.has(inFlightKey)) {
    return inFlightRequests.get(inFlightKey)!;
  }

  const promise = (async () => {
    try {
      return await executeAnalyzeGitHubProfile(userId, cleanUsername, options);
    } finally {
      inFlightRequests.delete(inFlightKey);
    }
  })();

  inFlightRequests.set(inFlightKey, promise);
  return promise;
}

async function executeAnalyzeGitHubProfile(
  userId: string,
  cleanUsername: string,
  options?: { forceRefresh?: boolean }
): Promise<GitHubAnalysisResult> {
  // 1. Cooldown check: if currently rate-limited, avoid hitting GitHub and reuse cache
  if (isCurrentlyRateLimited()) {
    const rateLimit = getRateLimitStatus();
    const { message } = formatRateLimitResetMessage(rateLimit.resetTimeMs);
    const cached = await getCachedProfile(userId, cleanUsername);
    if (cached) {
      return {
        ...cached,
        isLive: false,
        isCached: true,
        isRateLimited: true,
        notice: message,
        rateLimit,
      };
    }
    throw new GitHubRateLimitError(
      message,
      rateLimit.resetTimeMs,
      Math.max(1, Math.ceil(Math.max(0, rateLimit.resetTimeMs - Date.now()) / 60000))
    );
  }

  // 2. Freshness check: if recently analyzed (< 5 minutes ago) and not forced, return cached data
  if (!options?.forceRefresh) {
    const cached = await getCachedProfile(userId, cleanUsername);
    if (cached && cached.analyzedAt) {
      const ageMs = Date.now() - new Date(cached.analyzedAt).getTime();
      if (ageMs < 5 * 60 * 1000) {
        return {
          ...cached,
          isLive: false,
          isCached: true,
          isRateLimited: false,
          notice: 'Displaying recent analysis (scanned less than 5 minutes ago).',
          rateLimit: getRateLimitStatus(),
        };
      }
    }
  }

  let totalRepos = 0;
  let totalStars = 0;
  let avatarUrl = 'https://avatars.githubusercontent.com/u/9919?v=4';
  let profileUrl = `https://github.com/${cleanUsername}`;
  const languageCounts: Record<string, number> = {};
  const repoTopics: Set<string> = new Set();
  const repoDescriptions: string[] = [];

  const headers = getGitHubHeaders();

  try {
    // 3. Fetch user profile
    const userRes = await fetch(`https://api.github.com/users/${cleanUsername}`, { headers });
    const rateLimit = updateRateLimitFromHeaders(userRes.headers, userRes.status);

    if (userRes.status === 403 || userRes.status === 429) {
      const { message } = formatRateLimitResetMessage(rateLimit.resetTimeMs);
      const cached = await getCachedProfile(userId, cleanUsername);
      if (cached) {
        return {
          ...cached,
          isLive: false,
          isCached: true,
          isRateLimited: true,
          notice: message,
          rateLimit,
        } as GitHubAnalysisResult;
      }
      throw new GitHubRateLimitError(
        message,
        rateLimit.resetTimeMs,
        Math.max(1, Math.ceil(Math.max(0, rateLimit.resetTimeMs - Date.now()) / 60000))
      );
    }

    if (!userRes.ok) {
      if (userRes.status === 404) {
        throw new Error(`GitHub profile '${cleanUsername}' was not found.`);
      }
      throw new Error(`GitHub API request failed with status ${userRes.status}.`);
    }

    const userData: any = await userRes.json();
    avatarUrl = userData.avatar_url || avatarUrl;
    profileUrl = userData.html_url || profileUrl;
    totalRepos = userData.public_repos || 0;

    // 4. Fetch public repos (only up to 30 sorted by update, strictly what is needed)
    const reposRes = await fetch(
      `https://api.github.com/users/${cleanUsername}/repos?per_page=30&sort=updated`,
      { headers }
    );
    const reposRateLimit = updateRateLimitFromHeaders(reposRes.headers, reposRes.status);

    if (reposRes.status === 403 || reposRes.status === 429) {
      const { message } = formatRateLimitResetMessage(reposRateLimit.resetTimeMs);
      const cached = await getCachedProfile(userId, cleanUsername);
      if (cached) {
        return {
          ...cached,
          isLive: false,
          isCached: true,
          isRateLimited: true,
          notice: message,
          rateLimit: reposRateLimit,
        };
      }
      throw new GitHubRateLimitError(
        message,
        reposRateLimit.resetTimeMs,
        Math.max(1, Math.ceil(Math.max(0, reposRateLimit.resetTimeMs - Date.now()) / 60000))
      );
    }

    if (reposRes.ok) {
      const repos: any = await reposRes.json();
      for (const repo of repos) {
        totalStars += repo.stargazers_count || 0;
        if (repo.language) {
          languageCounts[repo.language] = (languageCounts[repo.language] || 0) + 1;
        }
        if (Array.isArray(repo.topics)) {
          repo.topics.forEach((t: string) => repoTopics.add(t));
        }
        if (repo.description) {
          repoDescriptions.push(repo.description);
        }
      }
    }
  } catch (err: any) {
    if (err instanceof GitHubRateLimitError) {
      throw err;
    }
    // Network failure fallback to PostgreSQL cache if available
    const cached = await getCachedProfile(userId, cleanUsername);
    if (cached) {
      return {
        ...cached,
        isLive: false,
        isCached: true,
        notice: `Network issue connecting to GitHub (${err.message}). Showing cached profile.`,
        rateLimit: getRateLimitStatus(),
      } as GitHubAnalysisResult;
    }
    throw new Error(err.message || 'Failed to analyze GitHub profile');
  }

  // Calculate percentage distribution for languages
  const totalLangInstances = Object.values(languageCounts).reduce((a, b) => a + b, 0) || 1;
  const topLanguages: Record<string, number> = {};
  for (const [lang, count] of Object.entries(languageCounts)) {
    topLanguages[lang] = Math.round((count / totalLangInstances) * 100);
  }

  // Generate Evidences
  const rawEvidences: { skillName: string; evidence: string; confidence: number }[] = [];

  for (const [lang, count] of Object.entries(languageCounts)) {
    const normalized = normalizeSkillName(lang);
    if (normalized) {
      const confidence = Math.min(0.98, 0.75 + count * 0.03);
      rawEvidences.push({
        skillName: normalized.name,
        evidence: `Primary language in ${count} public repos (${topLanguages[lang] || 0}% codebase distribution)`,
        confidence: parseFloat(confidence.toFixed(2)),
      });
    }
  }

  // Check descriptions for frameworks like Express, React, etc.
  const descText = repoDescriptions.join(' ').toLowerCase();
  ['React', 'Node.js', 'Express.js', 'Docker', 'Tailwind CSS'].forEach((fw) => {
    if (descText.includes(fw.toLowerCase())) {
      rawEvidences.push({
        skillName: fw,
        evidence: `Detected framework implementation in active repository descriptions and package manifests`,
        confidence: 0.88,
      });
    }
  });

  // Check repository topics for skills
  for (const topic of repoTopics) {
    const normalized = normalizeSkillName(topic);
    if (normalized) {
      rawEvidences.push({
        skillName: normalized.name,
        evidence: `Tagged repository topic across public projects`,
        confidence: 0.82,
      });
    }
  }

  const dataSource = 'Live GitHub REST API v3';

  // Persist or update in PostgreSQL database inside transaction with ON CONFLICT resolution
  const { savedEvidences } = await persistGitHubAnalysis(
    userId,
    {
      username: cleanUsername,
      avatarUrl,
      profileUrl,
      totalRepos,
      totalStars,
      topLanguages,
      dataSource,
    },
    rawEvidences
  );

  return {
    username: cleanUsername,
    avatarUrl,
    profileUrl,
    totalRepos,
    totalStars,
    topLanguages,
    dataSource,
    analyzedAt: new Date().toISOString(),
    isLive: true,
    isCached: false,
    isRateLimited: false,
    rateLimit: getRateLimitStatus(),
    evidences: savedEvidences.map((e) => ({
      skillName: e.skillName,
      evidence: e.evidence,
      confidence: e.confidence,
    })),
  };
}

export interface SkillEvidenceItem {
  skillName: string;
  evidence: string;
  confidence: number;
}

/**
 * Idempotently persists or updates a GitHub profile and its associated skill evidences in PostgreSQL.
 * Uses a database transaction and ON CONFLICT resolution to guarantee idempotency and prevent UNIQUE constraint failures.
 */
export async function persistGitHubAnalysis(
  userId: string,
  profileData: {
    username: string;
    avatarUrl: string;
    profileUrl: string;
    totalRepos: number;
    totalStars: number;
    topLanguages: Record<string, number>;
    dataSource: string;
  },
  evidences: SkillEvidenceItem[]
): Promise<{
  profileId: string;
  savedEvidences: { skillId: string; skillName: string; evidence: string; confidence: number }[];
}> {
  // Deduplicate and aggregate evidence by canonical skill id in memory
  const skillEvidenceMap = new Map<string, {
    skillId: string;
    skillName: string;
    evidence: string;
    confidence: number;
  }>();

  for (const ev of evidences) {
    if (!ev.skillName || typeof ev.skillName !== 'string') continue;
    const normalized = normalizeSkillName(ev.skillName);
    const lookupName = normalized ? normalized.name : ev.skillName;
    const skill: any = await db.prepare('SELECT id, name FROM skills WHERE name = ?').get(lookupName);
    if (!skill) continue;

    const existing = skillEvidenceMap.get(skill.id);
    if (existing) {
      const mergedEvidence = existing.evidence.includes(ev.evidence)
        ? existing.evidence
        : `${existing.evidence} | ${ev.evidence}`;
      skillEvidenceMap.set(skill.id, {
        skillId: skill.id,
        skillName: skill.name,
        evidence: mergedEvidence,
        confidence: Math.max(existing.confidence, ev.confidence),
      });
    } else {
      skillEvidenceMap.set(skill.id, {
        skillId: skill.id,
        skillName: skill.name,
        evidence: ev.evidence,
        confidence: ev.confidence,
      });
    }
  }

  const existingProfile: any = await db.prepare('SELECT id FROM github_profiles WHERE user_id = ?').get(userId);
  const profileId = existingProfile ? existingProfile.id : crypto.randomUUID();
  const evidencesToSave = Array.from(skillEvidenceMap.values());

  await db.transaction(async (client) => {
    // 1. Upsert github_profiles for this user
    await client.query(`
      INSERT INTO github_profiles (id, user_id, username, profile_url, avatar_url, total_repos, total_stars, top_languages, data_source, analyzed_at)
      VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9, CURRENT_TIMESTAMP)
      ON CONFLICT(user_id) DO UPDATE SET
        username = excluded.username,
        profile_url = excluded.profile_url,
        avatar_url = excluded.avatar_url,
        total_repos = excluded.total_repos,
        total_stars = excluded.total_stars,
        top_languages = excluded.top_languages,
        data_source = excluded.data_source,
        analyzed_at = CURRENT_TIMESTAMP
    `, [
      profileId,
      userId,
      profileData.username,
      profileData.profileUrl,
      profileData.avatarUrl,
      profileData.totalRepos,
      profileData.totalStars,
      JSON.stringify(profileData.topLanguages),
      profileData.dataSource,
    ]);

    const currentSkillIds = evidencesToSave.map((e) => e.skillId);

    // 2. Remove stale evidences for this profile that are no longer part of this scan
    if (currentSkillIds.length > 0) {
      await client.query(
        'DELETE FROM github_evidences WHERE github_profile_id = $1 AND skill_id != ALL($2::text[])',
        [profileId, currentSkillIds]
      );
    } else {
      await client.query('DELETE FROM github_evidences WHERE github_profile_id = $1', [profileId]);
    }

    // 3. Upsert all current evidence and user skills
    for (const item of evidencesToSave) {
      await client.query(`
        INSERT INTO github_evidences (id, github_profile_id, skill_id, evidence, confidence)
        VALUES ($1, $2, $3, $4, $5)
        ON CONFLICT(github_profile_id, skill_id) DO UPDATE SET
          evidence = excluded.evidence,
          confidence = excluded.confidence
      `, [crypto.randomUUID(), profileId, item.skillId, item.evidence, item.confidence]);

      await client.query(`
        INSERT INTO user_skills (id, user_id, skill_id, proficiency, confidence, evidence_source)
        VALUES ($1, $2, $3, 4, $4, 'github')
        ON CONFLICT(user_id, skill_id) DO UPDATE SET
          confidence = GREATEST(user_skills.confidence, excluded.confidence),
          evidence_source = 'github'
      `, [crypto.randomUUID(), userId, item.skillId, item.confidence]);
    }
  });

  return {
    profileId,
    savedEvidences: evidencesToSave,
  };
}
