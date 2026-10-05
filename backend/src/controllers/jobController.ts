import { Response } from 'express';
import { AuthRequest } from '../middleware/auth';
import { extractSkillsFromText } from '../ai/skillExtractor';
import { matchSkillProfile } from '../ai/vectorMatcher';
import { generateXAIExplanation } from '../ai/explainableAI';
import { db } from '../db/database';
import crypto from 'crypto';

export async function analyzeJobDescription(req: AuthRequest, res: Response) {
  try {
    const { title, description, company } = req.body;

    if (!description || typeof description !== 'string') {
      return res.status(400).json({ error: 'Job description text is required' });
    }

    const extracted = extractSkillsFromText(description);
    const requiredSkills = extracted.filter((e) => e.confidence >= 0.85).map((e) => e.skill.name);
    const preferredSkills = extracted.filter((e) => e.confidence < 0.85).map((e) => e.skill.name);

    // Heuristic role & experience detection
    const lower = description.toLowerCase();
    let detectedExp = 'Entry';
    if (lower.includes('senior') || lower.includes('5+ years') || lower.includes('lead') || lower.includes('architect')) {
      detectedExp = 'Senior';
    } else if (lower.includes('2-4 years') || lower.includes('3+ years') || lower.includes('mid-level')) {
      detectedExp = 'Mid';
    }

    let detectedDomain = 'Software Engineering';
    if (lower.includes('fintech') || lower.includes('payment') || lower.includes('banking')) detectedDomain = 'Fintech';
    else if (lower.includes('e-commerce') || lower.includes('marketplace') || lower.includes('delivery')) detectedDomain = 'E-Commerce';
    else if (lower.includes('cloud') || lower.includes('devops') || lower.includes('infrastructure')) detectedDomain = 'Cloud & DevOps';
    else if (lower.includes('machine learning') || lower.includes('data science') || lower.includes('ai')) detectedDomain = 'AI & Data';

    // If user is authenticated, calculate live match
    let matchResult = null;
    let explanation = null;

    const userId = req.user?.userId;
    if (userId) {
      const userSkills: any[] = db.prepare(`
        SELECT s.name, s.category, us.proficiency, us.confidence, us.evidence_source
        FROM user_skills us
        JOIN skills s ON us.skill_id = s.id
        WHERE us.user_id = ?
      `).all(userId);

      const targetSkills = extracted.map((e) => ({
        name: e.skill.name,
        category: e.skill.category,
        required: e.confidence >= 0.85,
        importanceWeight: e.confidence,
      }));

      matchResult = matchSkillProfile(userSkills, targetSkills, undefined, description);
      explanation = generateXAIExplanation(title || 'Job Opportunity', matchResult);
    }

    return res.json({
      analyzedRole: {
        title: title || 'Analyzed Job Post',
        company: company || 'Custom Post',
        experienceLevel: detectedExp,
        domain: detectedDomain,
      },
      skills: {
        required: requiredSkills,
        preferred: preferredSkills,
        allExtracted: extracted,
      },
      matchResult,
      explanation,
    });
  } catch (error: any) {
    return res.status(500).json({ error: error.message || 'Job analysis failed' });
  }
}

export async function getAllJobs(req: AuthRequest, res: Response) {
  try {
    const userId = req.user?.userId;
    const jobs: any[] = db.prepare('SELECT * FROM jobs ORDER BY created_at DESC').all();

    let userSkills: any[] = [];
    if (userId) {
      userSkills = db.prepare(`
        SELECT s.name, s.category, us.proficiency, us.confidence, us.evidence_source
        FROM user_skills us
        JOIN skills s ON us.skill_id = s.id
        WHERE us.user_id = ?
      `).all(userId);
    }

    const formattedJobs = jobs.map((job) => {
      const jSkills: any[] = db.prepare(`
        SELECT s.name, s.category, js.required, js.importance_weight
        FROM job_skills js
        JOIN skills s ON js.skill_id = s.id
        WHERE js.job_id = ?
      `).all(job.id);

      const targetSkills = jSkills.map((js) => ({
        name: js.name,
        category: js.category,
        required: js.required === 1,
        importanceWeight: js.importance_weight,
      }));

      let compatibilityScore = null;
      let matchedCount = 0;
      let missingCount = targetSkills.length;

      if (userSkills.length > 0) {
        const matchRes = matchSkillProfile(userSkills, targetSkills);
        compatibilityScore = matchRes.overallScore;
        matchedCount = matchRes.matchedSkills.length;
        missingCount = matchRes.missingSkills.length;
      }

      return {
        id: job.id,
        title: job.title,
        company: job.company,
        location: job.location,
        description: job.description,
        experienceLevel: job.experience_level,
        domain: job.domain,
        salaryRange: job.salary_range,
        skills: {
          required: jSkills.filter((s) => s.required === 1).map((s) => s.name),
          preferred: jSkills.filter((s) => s.required === 0).map((s) => s.name),
        },
        compatibilityScore,
        matchedCount,
        missingCount,
      };
    });

    return res.json({ jobs: formattedJobs });
  } catch (error: any) {
    return res.status(500).json({ error: error.message || 'Failed to fetch jobs' });
  }
}

export async function getJobById(req: AuthRequest, res: Response) {
  try {
    const { id } = req.params;
    const job: any = db.prepare('SELECT * FROM jobs WHERE id = ?').get(id);

    if (!job) {
      return res.status(404).json({ error: 'Job not found' });
    }

    const jSkills: any[] = db.prepare(`
      SELECT s.id, s.name, s.category, s.difficulty, js.required, js.importance_weight
      FROM job_skills js
      JOIN skills s ON js.skill_id = s.id
      WHERE js.job_id = ?
    `).all(id);

    const userId = req.user?.userId;
    let matchResult = null;
    let explanation = null;

    if (userId) {
      const userSkills: any[] = db.prepare(`
        SELECT s.name, s.category, us.proficiency, us.confidence, us.evidence_source
        FROM user_skills us
        JOIN skills s ON us.skill_id = s.id
        WHERE us.user_id = ?
      `).all(userId);

      const targetSkills = jSkills.map((js) => ({
        name: js.name,
        category: js.category,
        required: js.required === 1,
        importanceWeight: js.importance_weight,
      }));

      matchResult = matchSkillProfile(userSkills, targetSkills);
      explanation = generateXAIExplanation(job.title, matchResult);
    }

    return res.json({
      job: {
        ...job,
        skills: jSkills,
      },
      matchResult,
      explanation,
    });
  } catch (error: any) {
    return res.status(500).json({ error: error.message || 'Failed to fetch job details' });
  }
}
