import natural from 'natural';

const TfIdf = natural.TfIdf;
const tokenizer = new natural.WordTokenizer();

export interface SkillMatchDetail {
  skillName: string;
  category: string;
  status: 'matched' | 'partially_matched' | 'missing';
  weight: number;
  userProficiency?: number;
  userConfidence?: number;
  evidenceSource?: string;
  similarityScore: number;
  prerequisiteSatisfied?: boolean;
}

export interface CompatibilityResult {
  overallScore: number; // 0 to 100
  skillMatchScore: number; // 0 to 100
  semanticTextSimilarity: number; // 0 to 1
  semanticMethod?: 'all-MiniLM-L6-v2' | 'tf-idf-fallback' | 'none';
  hybridWeightingApplied?: 'dynamic_semantic_rescue' | 'standard_75_25' | 'skill_only';
  isSparseDescription?: boolean;
  qualityWarning?: string;
  matchedSkills: SkillMatchDetail[];
  partialSkills: SkillMatchDetail[];
  missingSkills: SkillMatchDetail[];
  totalRequiredWeight: number;
  earnedWeight: number;
  categoryStrengths: Record<string, { earned: number; total: number; percentage: number }>;
}

/**
 * Calculates cosine similarity between two numeric vectors
 * Formula: (A · B) / (||A|| * ||B||)
 */
export function cosineSimilarity(vecA: number[], vecB: number[]): number {
  if (!vecA || !vecB || vecA.length !== vecB.length || vecA.length === 0) return 0;

  let dotProduct = 0;
  let normA = 0;
  let normB = 0;

  for (let i = 0; i < vecA.length; i++) {
    dotProduct += vecA[i] * vecB[i];
    normA += vecA[i] * vecA[i];
    normB += vecB[i] * vecB[i];
  }

  if (normA === 0 || normB === 0) return 0;
  return dotProduct / (Math.sqrt(normA) * Math.sqrt(normB));
}

/**
 * Preprocesses text: lowercases, strips punctuation, removes stopwords
 */
export function preprocessText(text: string): string[] {
  if (!text || typeof text !== 'string') return [];
  const tokens = tokenizer.tokenize(text.toLowerCase()) || [];
  return tokens.filter((t) => !natural.stopwords.includes(t) && t.length > 1);
}

/**
 * Computes lexical vector-space similarity between two texts using TF-IDF term weighting
 * and cosine normalization.
 * Note: This measures term/keyword frequency distribution overlap in vector space,
 * rather than deep language model semantic embeddings.
 * Formula: (vecA · vecB) / (||vecA||_2 * ||vecB||_2)
 */
export function computeTfIdfSimilarity(text1: string, text2: string): number {
  if (!text1?.trim() || !text2?.trim()) return 0;

  const tfidf = new TfIdf();
  tfidf.addDocument(preprocessText(text1));
  tfidf.addDocument(preprocessText(text2));

  const terms = new Set<string>();
  tfidf.listTerms(0).forEach((item) => terms.add(item.term));
  tfidf.listTerms(1).forEach((item) => terms.add(item.term));

  const termArray = Array.from(terms);
  if (termArray.length === 0) return 0;

  const vec1: number[] = [];
  const vec2: number[] = [];

  termArray.forEach((term) => {
    let score1 = 0;
    let score2 = 0;
    tfidf.tfidfs(term, (i, measure) => {
      if (i === 0) score1 = measure;
      if (i === 1) score2 = measure;
    });
    vec1.push(score1);
    vec2.push(score2);
  });

  const sim = cosineSimilarity(vec1, vec2);
  return parseFloat(Math.min(1.0, Math.max(0.0, sim)).toFixed(3));
}

/**
 * Matches a candidate's skill profile against target requirements.
 * Combines discrete weighted competency coverage with TF-IDF semantic text similarity.
 */
export function matchSkillProfile(
  userSkills: {
    name: string;
    category?: string;
    proficiency?: number;
    confidence?: number;
    evidenceSource?: string;
  }[],
  targetSkills: {
    name: string;
    category?: string;
    required: boolean;
    importanceWeight: number;
  }[],
  contextTextUser?: string,
  contextTextTarget?: string,
  semanticSimilarityOverride?: number,
  semanticMethod?: 'all-MiniLM-L6-v2' | 'tf-idf-fallback' | 'none'
): CompatibilityResult {
  const userMap = new Map<string, (typeof userSkills)[0]>();
  userSkills.forEach((us) => {
    const rawKey = us.name.toLowerCase().trim();
    userMap.set(rawKey, us);
    try {
      const { normalizeSkillName } = require('./normalizer');
      const canonical = normalizeSkillName(us.name);
      if (canonical) {
        userMap.set(canonical.name.toLowerCase().trim(), us);
      }
    } catch {}
  });

  // Deduplicate target skills by canonical/normalized key
  const uniqueTargetSkills: typeof targetSkills = [];
  const seenTargets = new Set<string>();
  for (const target of targetSkills) {
    const k = target.name.toLowerCase().trim();
    if (!seenTargets.has(k)) {
      seenTargets.add(k);
      uniqueTargetSkills.push(target);
    }
  }

  const matchedSkills: SkillMatchDetail[] = [];
  const partialSkills: SkillMatchDetail[] = [];
  const missingSkills: SkillMatchDetail[] = [];

  let totalWeight = 0;
  let earnedWeight = 0;

  const categoryStrengths: Record<string, { earned: number; total: number; percentage: number }> = {};

  for (const target of uniqueTargetSkills) {
    const key = target.name.toLowerCase().trim();
    // Required skills get a 1.25x weighting multiplier
    const rawWeight = target.importanceWeight || 1.0;
    const weight = target.required ? rawWeight * 1.25 : rawWeight;
    const cat = target.category || 'General';

    if (!categoryStrengths[cat]) {
      categoryStrengths[cat] = { earned: 0, total: 0, percentage: 0 };
    }
    categoryStrengths[cat].total += weight;
    totalWeight += weight;

    if (userMap.has(key)) {
      const uSkill = userMap.get(key)!;
      const proficiencyMult = (uSkill.proficiency || 3) / 5; // 0.6 to 1.0
      const confidenceMult = uSkill.confidence || 0.85;

      // Formula: Weight * (0.50 Base + 0.30 Proficiency + 0.20 Confidence)
      const score = weight * (0.5 + 0.3 * proficiencyMult + 0.2 * confidenceMult);
      earnedWeight += score;
      categoryStrengths[cat].earned += score;

      matchedSkills.push({
        skillName: target.name,
        category: cat,
        status: 'matched',
        weight: parseFloat(weight.toFixed(2)),
        userProficiency: uSkill.proficiency || 3,
        userConfidence: uSkill.confidence || 0.85,
        evidenceSource: uSkill.evidenceSource || 'profile',
        similarityScore: 1.0,
      });
    } else {
      // Check for partial / fuzzy match
      let foundPartial = false;
      for (const [uName, uSkill] of userMap.entries()) {
        const sim = natural.JaroWinklerDistance(key, uName);
        if (sim > 0.82) {
          const partialEarned = weight * 0.5 * sim;
          earnedWeight += partialEarned;
          categoryStrengths[cat].earned += partialEarned;

          partialSkills.push({
            skillName: target.name,
            category: cat,
            status: 'partially_matched',
            weight: parseFloat(weight.toFixed(2)),
            userProficiency: uSkill.proficiency || 2,
            userConfidence: 0.6,
            evidenceSource: `Related: ${uSkill.name}`,
            similarityScore: parseFloat(sim.toFixed(2)),
          });
          foundPartial = true;
          break;
        }
      }

      if (!foundPartial) {
        missingSkills.push({
          skillName: target.name,
          category: cat,
          status: 'missing',
          weight: parseFloat(weight.toFixed(2)),
          similarityScore: 0,
        });
      }
    }
  }

  // Calculate category readiness percentages
  Object.keys(categoryStrengths).forEach((cat) => {
    const item = categoryStrengths[cat];
    item.percentage = item.total > 0 ? Math.round((item.earned / item.total) * 100) : 0;
  });

  // Calculate semantic text similarity (dense neural vector or TF-IDF fallback)
  let semanticTextSimilarity = 0;
  let resolvedMethod: 'all-MiniLM-L6-v2' | 'tf-idf-fallback' | 'none' = semanticMethod || 'none';

  if (typeof semanticSimilarityOverride === 'number') {
    semanticTextSimilarity = parseFloat(Math.min(1.0, Math.max(0.0, semanticSimilarityOverride)).toFixed(3));
    if (!semanticMethod) resolvedMethod = 'all-MiniLM-L6-v2';
  } else if (contextTextUser && contextTextTarget) {
    semanticTextSimilarity = computeTfIdfSimilarity(contextTextUser, contextTextTarget);
    resolvedMethod = 'tf-idf-fallback';
  }

  // Composite Normalized Score
  const skillMatchScore = totalWeight > 0 ? Math.round((earnedWeight / totalWeight) * 100) : 0;
  
  // Job Description Quality Validation
  // Identifies descriptions with sparse technical requirements (< 3 skills).
  // Sparse postings are not automatically rejected, but return quality warnings
  // and calibrate candidate scores against broader semantic context so a solitary
  // keyword match in a divergent role does not trigger false positive qualification.
  const isSparseDescription = uniqueTargetSkills.length < 3;
  let qualityWarning: string | undefined = undefined;

  if (uniqueTargetSkills.length === 0) {
    qualityWarning = 'Job description contains insufficient specific technical requirements for structured matching.';
  } else if (uniqueTargetSkills.length === 1) {
    qualityWarning = 'Sparse job description with only 1 identified skill requirement. Candidate score calibrated against semantic context to avoid single-skill overestimation.';
  } else if (uniqueTargetSkills.length === 2) {
    qualityWarning = 'Sparse job description with only 2 identified skill requirements. Recommendations should be verified against full job posting.';
  }

  let rawScore = skillMatchScore;
  let hybridWeightingApplied: 'dynamic_semantic_rescue' | 'standard_75_25' | 'skill_only' = 'skill_only';

  if (semanticTextSimilarity > 0) {
    // Calibrate sparse descriptions against semantic role context
    // to keep seniority/domain relevance distinct from raw single-skill presence.
    let effectiveSkillScore = skillMatchScore;

    if (uniqueTargetSkills.length === 1) {
      if (semanticTextSimilarity < 0.65) {
        // High skill match on a 1-skill posting with divergent role context (< 0.65)
        // indicates candidate has a solitary keyword but does not align with the actual role/seniority.
        const semanticScale = Math.min(1.0, Math.max(0.30, semanticTextSimilarity / 0.65));
        effectiveSkillScore = Math.round(skillMatchScore * semanticScale);
      }
    } else if (uniqueTargetSkills.length === 2) {
      if (semanticTextSimilarity < 0.50) {
        const semanticScale = Math.min(1.0, Math.max(0.50, semanticTextSimilarity / 0.50));
        effectiveSkillScore = Math.round(skillMatchScore * semanticScale);
      }
    }

    // Dynamic Semantic Rescue (DSR):
    // Evaluates whether candidate demonstrates foundational competency (effectiveSkillScore >= 50%)
    // accompanied by high conceptual/semantic alignment (semanticTextSimilarity >= 0.70).
    // In such cases, semantic weight is elevated to 55% to rescue valid conceptual paraphrases
    // from vocabulary mismatch penalties.
    // In all other cases, balanced standard weights of 75% skill + 25% semantic text similarity are applied.
    if (semanticTextSimilarity >= 0.70 && effectiveSkillScore >= 50) {
      rawScore = Math.round(effectiveSkillScore * 0.45 + semanticTextSimilarity * 100 * 0.55);
      hybridWeightingApplied = 'dynamic_semantic_rescue';
    } else {
      rawScore = Math.round(effectiveSkillScore * 0.75 + semanticTextSimilarity * 100 * 0.25);
      hybridWeightingApplied = 'standard_75_25';
    }

    // Guardrail: A candidate cannot be labeled a strong role match (>= 65%)
    // solely because they possess the 1 skill in a sparse job description when semantic alignment is weak (< 0.65).
    if (uniqueTargetSkills.length === 1 && semanticTextSimilarity < 0.65) {
      rawScore = Math.min(64, rawScore);
    }
  } else {
    // If no semantic text is available and description is sparse (1 skill)
    if (uniqueTargetSkills.length === 1) {
      rawScore = Math.min(60, skillMatchScore);
    }
  }

  const overallScore = Math.min(100, Math.max(0, rawScore));

  return {
    overallScore,
    skillMatchScore,
    semanticTextSimilarity,
    semanticMethod: resolvedMethod,
    hybridWeightingApplied,
    isSparseDescription,
    qualityWarning,
    matchedSkills,
    partialSkills,
    missingSkills,
    totalRequiredWeight: parseFloat(totalWeight.toFixed(2)),
    earnedWeight: parseFloat(earnedWeight.toFixed(2)),
    categoryStrengths,
  };
}

/**
 * Asynchronously matches skill profile using dense all-MiniLM-L6-v2 embeddings when text is provided,
 * falling back automatically to TF-IDF if the neural model is unavailable.
 */
export async function matchSkillProfileAsync(
  userSkills: Parameters<typeof matchSkillProfile>[0],
  targetSkills: Parameters<typeof matchSkillProfile>[1],
  contextTextUser?: string,
  contextTextTarget?: string
): Promise<CompatibilityResult> {
  let sim = 0;
  let method: 'all-MiniLM-L6-v2' | 'tf-idf-fallback' | 'none' = 'none';

  if (contextTextUser && contextTextTarget) {
    try {
      const { computeSemanticOrTfIdfSimilarity } = await import('./embeddingService.js');
      const res = await computeSemanticOrTfIdfSimilarity(contextTextUser, contextTextTarget);
      sim = res.similarity;
      method = res.method;
    } catch {
      sim = computeTfIdfSimilarity(contextTextUser, contextTextTarget);
      method = 'tf-idf-fallback';
    }
  }

  return matchSkillProfile(
    userSkills,
    targetSkills,
    contextTextUser,
    contextTextTarget,
    sim,
    method
  );
}
