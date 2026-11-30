import { Response } from 'express';
import { AuthRequest } from '../middleware/auth';
import { extractSkillsFromText } from '../ai/skillExtractor';
import { matchSkillProfile, matchSkillProfileAsync, cosineSimilarity } from '../ai/vectorMatcher';
import { getOrComputeJobEmbedding, getOrComputeResumeEmbedding } from '../ai/embeddingService';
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
      const userSkills: any[] = await db.prepare(`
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

      // Look up candidate's latest resume text for neural semantic embedding comparison
      const latestResume: any = await db.prepare('SELECT extracted_text FROM resumes WHERE user_id = ? ORDER BY created_at DESC LIMIT 1').get(userId);
      const userResumeText = latestResume?.extracted_text || '';

      matchResult = await matchSkillProfileAsync(userSkills, targetSkills, userResumeText, description);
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
    const jobs: any[] = await db.prepare('SELECT * FROM jobs ORDER BY created_at DESC').all();

    let userSkills: any[] = [];
    let userEmbedding: number[] | null = null;
    let userResumeText: string | undefined = undefined;

    if (userId) {
      userSkills = await db.prepare(`
        SELECT s.name, s.category, us.proficiency, us.confidence, us.evidence_source
        FROM user_skills us
        JOIN skills s ON us.skill_id = s.id
        WHERE us.user_id = ?
      `).all(userId);

      const latestResume: any = await db.prepare('SELECT id, extracted_text FROM resumes WHERE user_id = ? ORDER BY created_at DESC LIMIT 1').get(userId);
      if (latestResume) {
        userResumeText = latestResume.extracted_text;
        userEmbedding = await getOrComputeResumeEmbedding(latestResume.id, latestResume.extracted_text);
      }
    }

    const formattedJobs = await Promise.all(
      jobs.map(async (job) => {
        const jSkills: any[] = await db.prepare(`
          SELECT s.name, s.category, js.required, js.importance_weight
          FROM job_skills js
          JOIN skills s ON js.skill_id = s.id
          WHERE js.job_id = ?
        `).all(job.id);

        const targetSkills = jSkills.map((js) => ({
          name: js.name,
          category: js.category,
          required: js.required === 1 || Boolean(js.required),
          importanceWeight: js.importance_weight,
        }));

        let compatibilityScore = null;
        let matchedCount = 0;
        let missingCount = targetSkills.length;
        let semanticSimilarity = 0;
        let semanticMethod: 'all-MiniLM-L6-v2' | 'tf-idf-fallback' | 'none' = 'none';
        let hybridWeightingApplied: 'dynamic_semantic_rescue' | 'standard_75_25' | 'skill_only' = 'skill_only';
        let isSparseDescription = targetSkills.length < 3;
        let qualityWarning: string | undefined = undefined;

        if (userSkills.length > 0) {
          let simScore: number | undefined = undefined;

          if (userEmbedding && job.description) {
            const jobVec = await getOrComputeJobEmbedding(job.id, job.description);
            if (jobVec && jobVec.length === userEmbedding.length) {
              simScore = cosineSimilarity(userEmbedding, jobVec);
              semanticMethod = 'all-MiniLM-L6-v2';
              semanticSimilarity = parseFloat(Math.min(1.0, Math.max(0.0, simScore)).toFixed(3));
            }
          }

          const matchRes = matchSkillProfile(
            userSkills,
            targetSkills,
            userResumeText,
            job.description,
            simScore,
            semanticMethod
          );

          compatibilityScore = matchRes.overallScore;
          matchedCount = matchRes.matchedSkills.length;
          missingCount = matchRes.missingSkills.length;
          semanticSimilarity = matchRes.semanticTextSimilarity;
          semanticMethod = matchRes.semanticMethod || 'none';
          hybridWeightingApplied = matchRes.hybridWeightingApplied || 'skill_only';
          isSparseDescription = matchRes.isSparseDescription ?? isSparseDescription;
          qualityWarning = matchRes.qualityWarning;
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
            required: jSkills.filter((s) => s.required === 1 || Boolean(s.required)).map((s) => s.name),
            preferred: jSkills.filter((s) => s.required === 0 || !s.required).map((s) => s.name),
          },
          compatibilityScore,
          matchedCount,
          missingCount,
          semanticSimilarity,
          semanticMethod,
          hybridWeightingApplied,
          isSparseDescription,
          qualityWarning,
        };
      })
    );

    return res.json({ jobs: formattedJobs });
  } catch (error: any) {
    return res.status(500).json({ error: error.message || 'Failed to fetch jobs' });
  }
}

export async function getJobById(req: AuthRequest, res: Response) {
  try {
    const { id } = req.params;
    const job: any = await db.prepare('SELECT * FROM jobs WHERE id = ?').get(id);

    if (!job) {
      return res.status(404).json({ error: 'Job not found' });
    }

    const jSkills: any[] = await db.prepare(`
      SELECT s.id, s.name, s.category, s.difficulty, js.required, js.importance_weight
      FROM job_skills js
      JOIN skills s ON js.skill_id = s.id
      WHERE js.job_id = ?
    `).all(id);

    const userId = req.user?.userId;
    let matchResult = null;
    let explanation = null;

    if (userId) {
      const userSkills: any[] = await db.prepare(`
        SELECT s.name, s.category, us.proficiency, us.confidence, us.evidence_source
        FROM user_skills us
        JOIN skills s ON us.skill_id = s.id
        WHERE us.user_id = ?
      `).all(userId);

      const targetSkills = jSkills.map((js) => ({
        name: js.name,
        category: js.category,
        required: js.required === 1 || Boolean(js.required),
        importanceWeight: js.importance_weight,
      }));

      let simScore: number | undefined = undefined;
      let semMethod: 'all-MiniLM-L6-v2' | 'tf-idf-fallback' | 'none' = 'none';

      const latestResume: any = await db.prepare('SELECT id, extracted_text FROM resumes WHERE user_id = ? ORDER BY created_at DESC LIMIT 1').get(userId);
      if (latestResume && job.description) {
        const [uVec, jVec] = await Promise.all([
          getOrComputeResumeEmbedding(latestResume.id, latestResume.extracted_text),
          getOrComputeJobEmbedding(job.id, job.description),
        ]);
        if (uVec && jVec && uVec.length === jVec.length) {
          simScore = cosineSimilarity(uVec, jVec);
          semMethod = 'all-MiniLM-L6-v2';
        }
      }

      matchResult = matchSkillProfile(
        userSkills,
        targetSkills,
        latestResume?.extracted_text,
        job.description,
        simScore,
        semMethod
      );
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
