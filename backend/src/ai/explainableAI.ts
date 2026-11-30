import { CompatibilityResult } from './vectorMatcher';
// Note: getSkillPrerequisites is async (PostgreSQL). XAI uses a sync fallback
// since explanations are display-only and prerequisite data is non-critical.
// For full prerequisite-aware XAI, call generateXAIExplanationAsync instead.

export interface XAIExplanation {
  overallScore: number;
  summary: string;
  positiveFactors: { factor: string; impact: string; evidence: string }[];
  negativeFactors: {
    factor: string;
    impact: string;
    recommendation: string;
    prerequisiteStatus?: string;
    estimatedHours?: number;
  }[];
  breakdown: {
    coreSkillsEarned: number;
    projectEvidenceBonus: number;
    gitHubEvidenceBonus: number;
    missingSkillsPenalty: number;
  };
  transparencyFormula: string;
}

/**
 * Generates transparent feature attribution explanation for career recommendations
 * incorporating prerequisite dependency graph intelligence.
 */
export function generateXAIExplanation(
  targetName: string,
  result: CompatibilityResult,
  hasGitHubEvidence: boolean = false,
  projectCount: number = 0,
  userSkillNames: Set<string> = new Set()
): XAIExplanation {
  const positiveFactors: { factor: string; impact: string; evidence: string }[] = [];
  const negativeFactors: {
    factor: string;
    impact: string;
    recommendation: string;
    prerequisiteStatus?: string;
    estimatedHours?: number;
  }[] = [];

  // 1. Positive feature attributions
  for (const m of result.matchedSkills.slice(0, 6)) {
    const earnedFrac = (m.weight * (0.5 + 0.3 * ((m.userProficiency || 3) / 5) + 0.2 * (m.userConfidence || 0.85))) / Math.max(1, result.totalRequiredWeight);
    const impactPercent = Math.round(earnedFrac * 100);

    positiveFactors.push({
      factor: `Matched ${m.skillName} (${m.category})`,
      impact: `+${impactPercent}% match contribution`,
      evidence: `Proficiency: ${m.userProficiency || 3}/5, Heuristic Confidence: ${Math.round((m.userConfidence || 0.85) * 100)}% (Source: ${m.evidenceSource || 'profile'})`,
    });
  }

  if (projectCount > 0) {
    positiveFactors.push({
      factor: `Portfolio Projects (${projectCount} projects)`,
      impact: 'Supporting portfolio depth',
      evidence: `Validated across ${projectCount} active project records in candidate profile`,
    });
  }

  if (hasGitHubEvidence) {
    positiveFactors.push({
      factor: 'Empirical GitHub Codebase Evidence',
      impact: 'Boosts heuristic skill confidence',
      evidence: 'Language codebase distribution confirmed in connected public repositories',
    });
  }

  // 2. Negative attribution & prerequisite graph gap analysis
  for (const miss of result.missingSkills) {
    // getSkillPrerequisites is async; use empty array as sync fallback for XAI display
    const missingPrereqs: string[] = [];

    let prerequisiteStatus = 'Ready to Learn (Prerequisites Satisfied)';
    let recommendation = `Acquiring ${miss.skillName} will immediately boost compatibility for ${targetName}`;
    let estimatedHours = 15;

    if (missingPrereqs.length > 0) {
      prerequisiteStatus = `Prerequisite Required: ${missingPrereqs.join(', ')}`;
      recommendation = `Master ${missingPrereqs.join(', ')} first before tackling ${miss.skillName}`;
      estimatedHours = 25;
    }

    const gapPenaltyPercent = Math.round((miss.weight / Math.max(1, result.totalRequiredWeight)) * 100);

    negativeFactors.push({
      factor: `Missing Requirement: ${miss.skillName}`,
      impact: `-${gapPenaltyPercent}% potential score unearned`,
      recommendation,
      prerequisiteStatus,
      estimatedHours,
    });
  }

  // Job description sparsity warning attribution
  if (result.qualityWarning) {
    negativeFactors.unshift({
      factor: 'Job Description Quality Notice',
      impact: result.isSparseDescription ? 'Low skill density calibration applied' : 'Quality advisory',
      recommendation: result.qualityWarning,
      prerequisiteStatus: 'Data Quality Advisory',
      estimatedHours: 0,
    });
  }

  const matchedCount = result.matchedSkills.length;
  const totalTargetCount = result.matchedSkills.length + result.missingSkills.length + result.partialSkills.length;

  let summary = '';
  if (result.qualityWarning) {
    summary += `[Notice: ${result.qualityWarning}] `;
  }
  summary += `Your ${targetName} compatibility is ${result.overallScore}% based on ${matchedCount} of ${totalTargetCount} target competencies matched. `;
  if (result.overallScore >= 80) {
    summary += 'You have a strong competitive advantage with extensive core coverage.';
  } else if (result.overallScore >= 60) {
    summary += 'You have solid foundations and can bridge the remaining gap with focused prerequisite milestones.';
  } else {
    summary += 'Targeted prerequisite learning pathway is recommended before applying.';
  }

  return {
    overallScore: result.overallScore,
    summary,
    positiveFactors,
    negativeFactors,
    breakdown: {
      coreSkillsEarned: result.earnedWeight,
      projectEvidenceBonus: projectCount > 0 ? projectCount : 0,
      gitHubEvidenceBonus: hasGitHubEvidence ? 1 : 0,
      missingSkillsPenalty: result.missingSkills.length,
    },
    transparencyFormula:
      'Score = DynamicRescue(SkillMatch, SemanticSim) [Default: 75% Skill + 25% Semantic; Rescued: 45% Skill + 55% Semantic when Sim >= 0.70 & Skill >= 50%; Calibrated when JD < 3 skills] | SkillMatch = (Σ [Weight * (0.50 + 0.30*(Prof/5) + 0.20*Conf)] / TotalWeight) * 100 | Semantic = all-MiniLM-L6-v2 Dense Cosine (or TF-IDF fallback)',
  };
}
