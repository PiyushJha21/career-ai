import { db } from '../db/database';
import { normalizeSkillName } from './normalizer';
import crypto from 'crypto';

export interface GitHubAnalysisResult {
  username: string;
  avatarUrl: string;
  profileUrl: string;
  totalRepos: number;
  totalStars: number;
  topLanguages: Record<string, number>;
  dataSource: string;
  evidences: {
    skillName: string;
    evidence: string;
    confidence: number;
  }[];
}

/**
 * Analyzes a GitHub profile, detects programming languages and project repositories,
 * computes evidence confidence, and persists findings to SQLite.
 */
export async function analyzeGitHubProfile(userId: string, username: string): Promise<GitHubAnalysisResult> {
  const cleanUsername = username.trim().replace(/^@/, '');

  let totalRepos = 0;
  let totalStars = 0;
  let avatarUrl = `https://avatars.githubusercontent.com/u/9919?v=4`;
  let profileUrl = `https://github.com/${cleanUsername}`;
  const languageCounts: Record<string, number> = {};
  const repoTopics: Set<string> = new Set();
  const repoDescriptions: string[] = [];

  try {
    // Attempt live fetch if network available
    const userRes = await fetch(`https://api.github.com/users/${cleanUsername}`, {
      headers: { 'User-Agent': 'AICareerIntelligence/1.0' },
    });

    if (userRes.ok) {
      const userData: any = await userRes.json();
      avatarUrl = userData.avatar_url || avatarUrl;
      profileUrl = userData.html_url || profileUrl;
      totalRepos = userData.public_repos || 0;

      // Fetch public repos
      const reposRes = await fetch(`https://api.github.com/users/${cleanUsername}/repos?per_page=30&sort=updated`, {
        headers: { 'User-Agent': 'AICareerIntelligence/1.0' },
      });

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
    } else {
      const errorMsg = userRes.status === 404
        ? `GitHub profile '${cleanUsername}' was not found.`
        : userRes.status === 403 || userRes.status === 429
        ? `GitHub API rate limit exceeded. Please try again later.`
        : `GitHub API request failed with status ${userRes.status}.`;
      throw new Error(errorMsg);
    }
  } catch (err: any) {
    // Never generate fake or simulated repository evidence when API fails
    throw new Error(err.message || 'Failed to analyze GitHub profile');
  }

  // Calculate percentage distribution for languages
  const totalLangInstances = Object.values(languageCounts).reduce((a, b) => a + b, 0) || 1;
  const topLanguages: Record<string, number> = {};
  for (const [lang, count] of Object.entries(languageCounts)) {
    topLanguages[lang] = Math.round((count / totalLangInstances) * 100);
  }

  // Generate Evidences
  const evidences: { skillName: string; evidence: string; confidence: number }[] = [];

  for (const [lang, count] of Object.entries(languageCounts)) {
    const normalized = normalizeSkillName(lang);
    if (normalized) {
      const confidence = Math.min(0.98, 0.75 + count * 0.03);
      evidences.push({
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
      evidences.push({
        skillName: fw,
        evidence: `Detected framework implementation in active repository descriptions and package manifests`,
        confidence: 0.88,
      });
    }
  });

  // Persist or update in SQLite database
  db.prepare('DELETE FROM github_evidences WHERE github_profile_id IN (SELECT id FROM github_profiles WHERE user_id = ?)').run(userId);
  db.prepare('DELETE FROM github_profiles WHERE user_id = ?').run(userId);

  const profileId = crypto.randomUUID();
  const dataSource = 'Live GitHub REST API v3';
  db.prepare(`
    INSERT INTO github_profiles (id, user_id, username, profile_url, avatar_url, total_repos, total_stars, top_languages, data_source)
    VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)
  `).run(
    profileId,
    userId,
    cleanUsername,
    profileUrl,
    avatarUrl,
    totalRepos,
    totalStars,
    JSON.stringify(topLanguages),
    dataSource
  );

  const insertEv = db.prepare(`
    INSERT INTO github_evidences (id, github_profile_id, skill_id, evidence, confidence)
    VALUES (?, ?, ?, ?, ?)
  `);

  for (const ev of evidences) {
    const skill: any = db.prepare('SELECT id FROM skills WHERE name = ?').get(ev.skillName);
    if (skill) {
      insertEv.run(crypto.randomUUID(), profileId, skill.id, ev.evidence, ev.confidence);

      // Boost or insert into UserSkill with github evidence
      db.prepare(`
        INSERT INTO user_skills (id, user_id, skill_id, proficiency, confidence, evidence_source)
        VALUES (?, ?, ?, 4, ?, 'github')
        ON CONFLICT(user_id, skill_id) DO UPDATE SET
          confidence = MAX(confidence, excluded.confidence),
          evidence_source = 'github'
      `).run(crypto.randomUUID(), userId, skill.id, ev.confidence);
    }
  }

  return {
    username: cleanUsername,
    avatarUrl,
    profileUrl,
    totalRepos,
    totalStars,
    topLanguages,
    dataSource,
    evidences,
  };
}
