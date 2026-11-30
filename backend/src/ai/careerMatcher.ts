import { db } from '../db/database';
import { matchSkillProfile } from './vectorMatcher';
import { generateXAIExplanation, XAIExplanation } from './explainableAI';

export interface CareerRecommendation {
  careerId: string;
  careerName: string;
  description: string;
  averageSalary: string;
  domain: string;
  compatibilityScore: number;
  matchedSkills: string[];
  missingSkills: string[];
  partialSkills: string[];
  explanation: XAIExplanation;
}

/**
 * Evaluates user's skill profile against all career tracks using weighted vector matching
 * and prerequisite dependency graph intelligence.
 */
export async function getCareerRecommendations(userId: string): Promise<CareerRecommendation[]> {
  // 1. Fetch user skills
  const userSkills: any[] = await db.prepare(`
    SELECT s.name, s.category, us.proficiency, us.confidence, us.evidence_source
    FROM user_skills us
    JOIN skills s ON us.skill_id = s.id
    WHERE us.user_id = ?
  `).all(userId);

  const formattedUserSkills = userSkills.map((us) => ({
    name: us.name,
    category: us.category,
    proficiency: us.proficiency,
    confidence: us.confidence,
    evidenceSource: us.evidence_source,
  }));

  const userSkillNames = new Set(userSkills.map((s) => s.name.toLowerCase()));

  // Check project count & GitHub evidence
  const projectCount = ((await db.prepare('SELECT COUNT(*) as count FROM projects WHERE user_id = ?').get(userId)) as any)?.count || 0;
  const ghProfile = await db.prepare('SELECT id FROM github_profiles WHERE user_id = ?').get(userId);

  // 2. Fetch all careers
  const careers: any[] = await db.prepare('SELECT id, name, description, average_salary, domain FROM careers').all();
  const recommendations: CareerRecommendation[] = [];

  for (const c of careers) {
    const careerSkills: any[] = await db.prepare(`
      SELECT s.name, s.category, cs.required, cs.importance_weight
      FROM career_skills cs
      JOIN skills s ON cs.skill_id = s.id
      WHERE cs.career_id = ?
    `).all(c.id);

    const targetSkills = careerSkills.map((cs) => ({
      name: cs.name,
      category: cs.category,
      required: cs.required === 1 || Boolean(cs.required),
      importanceWeight: cs.importance_weight,
    }));

    const matchResult = matchSkillProfile(formattedUserSkills, targetSkills);
    const explanation = generateXAIExplanation(c.name, matchResult, !!ghProfile, projectCount, userSkillNames);

    recommendations.push({
      careerId: c.id,
      careerName: c.name,
      description: c.description,
      averageSalary: c.average_salary,
      domain: c.domain,
      compatibilityScore: matchResult.overallScore,
      matchedSkills: matchResult.matchedSkills.map((m) => m.skillName),
      missingSkills: matchResult.missingSkills.map((m) => m.skillName),
      partialSkills: matchResult.partialSkills.map((m) => m.skillName),
      explanation,
    });
  }

  // Rank by highest compatibility
  return recommendations.sort((a, b) => b.compatibilityScore - a.compatibilityScore);
}
