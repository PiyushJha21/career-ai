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
  contextTextTarget?: string
): CompatibilityResult {
  const userMap = new Map<string, (typeof userSkills)[0]>();
  userSkills.forEach((us) => userMap.set(us.name.toLowerCase().trim(), us));

  const matchedSkills: SkillMatchDetail[] = [];
  const partialSkills: SkillMatchDetail[] = [];
  const missingSkills: SkillMatchDetail[] = [];

  let totalWeight = 0;
  let earnedWeight = 0;

  const categoryStrengths: Record<string, { earned: number; total: number; percentage: number }> = {};

  for (const target of targetSkills) {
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

  // Calculate TF-IDF semantic cosine similarity if narrative texts are provided
  let semanticTextSimilarity = 0;
  if (contextTextUser && contextTextTarget) {
    semanticTextSimilarity = computeTfIdfSimilarity(contextTextUser, contextTextTarget);
  }

  // Composite Normalized Score
  const skillMatchScore = totalWeight > 0 ? Math.round((earnedWeight / totalWeight) * 100) : 0;
  
  let rawScore = skillMatchScore;
  if (semanticTextSimilarity > 0) {
    // 85% structured skill weight + 15% semantic document text similarity
    rawScore = Math.round(skillMatchScore * 0.85 + semanticTextSimilarity * 100 * 0.15);
  }

  const overallScore = Math.min(100, Math.max(0, rawScore));

  return {
    overallScore,
    skillMatchScore,
    semanticTextSimilarity,
    matchedSkills,
    partialSkills,
    missingSkills,
    totalRequiredWeight: parseFloat(totalWeight.toFixed(2)),
    earnedWeight: parseFloat(earnedWeight.toFixed(2)),
    categoryStrengths,
  };
}
