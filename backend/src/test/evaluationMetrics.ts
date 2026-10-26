/**
 * Information Retrieval (IR) and Binary Classification Evaluation Metrics
 * Implemented mathematically for reproducible benchmarking.
 */

export interface RankedItem {
  id: string;
  score: number;
  groundTruthBinary: 0 | 1;
  groundTruthGraded: number; // e.g. 0 to 3
}

export interface ClassificationMetrics {
  threshold: number;
  tp: number;
  fp: number;
  tn: number;
  fn: number;
  precision: number;
  recall: number;
  f1: number;
  accuracy: number;
}

export interface QueryRankingMetrics {
  mrr: number;
  pAt1: number;
  pAt3: number;
  rAt3: number;
  ndcgAt3: number;
  ndcgAt5: number;
}

/**
 * Calculates Mean Reciprocal Rank (MRR) for a sorted list of items.
 * MRR = 1 / rank of first relevant item (where groundTruthBinary === 1)
 */
export function calculateReciprocalRank(sortedItems: RankedItem[]): number {
  for (let rank = 1; rank <= sortedItems.length; rank++) {
    if (sortedItems[rank - 1].groundTruthBinary === 1) {
      return 1 / rank;
    }
  }
  return 0;
}

/**
 * Calculates Discounted Cumulative Gain at rank K (DCG@K)
 * Formula: sum_{i=1}^K (2^{rel_i} - 1) / log2(i + 1)
 */
export function calculateDCG(items: { groundTruthGraded: number }[], k: number): number {
  const limit = Math.min(items.length, k);
  let dcg = 0;
  for (let i = 0; i < limit; i++) {
    const rel = items[i].groundTruthGraded;
    const numerator = Math.pow(2, rel) - 1;
    const denominator = Math.log2(i + 2); // i=0 -> log2(2) = 1
    dcg += numerator / denominator;
  }
  return dcg;
}

/**
 * Calculates Normalized Discounted Cumulative Gain at rank K (nDCG@K)
 * nDCG@K = DCG@K / IDCG@K (Ideal DCG)
 */
export function calculateNDCG(sortedItems: RankedItem[], k: number): number {
  const dcg = calculateDCG(sortedItems, k);

  // Ideal ranking: items sorted descending by ground truth graded relevance
  const idealSorted = [...sortedItems].sort((a, b) => b.groundTruthGraded - a.groundTruthGraded);
  const idcg = calculateDCG(idealSorted, k);

  if (idcg === 0) return 0;
  return parseFloat((dcg / idcg).toFixed(4));
}

/**
 * Calculates Precision at rank K (P@K)
 * P@K = (# of relevant items in top-K) / K
 */
export function calculatePrecisionAtK(sortedItems: RankedItem[], k: number): number {
  if (k <= 0) return 0;
  const topK = sortedItems.slice(0, k);
  const relevantCount = topK.filter((item) => item.groundTruthBinary === 1).length;
  return parseFloat((relevantCount / k).toFixed(4));
}

/**
 * Calculates Recall at rank K (R@K)
 * R@K = (# of relevant items in top-K) / (total # of relevant items)
 */
export function calculateRecallAtK(sortedItems: RankedItem[], k: number): number {
  const totalRelevant = sortedItems.filter((item) => item.groundTruthBinary === 1).length;
  if (totalRelevant === 0) return 1.0;
  const topK = sortedItems.slice(0, k);
  const relevantInTopK = topK.filter((item) => item.groundTruthBinary === 1).length;
  return parseFloat((relevantInTopK / totalRelevant).toFixed(4));
}

/**
 * Calculates Binary Classification Metrics at a fixed score threshold
 */
export function calculateClassificationMetrics(
  pairs: { score: number; groundTruthBinary: 0 | 1 }[],
  threshold: number
): ClassificationMetrics {
  let tp = 0;
  let fp = 0;
  let tn = 0;
  let fn = 0;

  for (const p of pairs) {
    const predictedPositive = p.score >= threshold;
    const actualPositive = p.groundTruthBinary === 1;

    if (predictedPositive && actualPositive) tp++;
    else if (predictedPositive && !actualPositive) fp++;
    else if (!predictedPositive && !actualPositive) tn++;
    else if (!predictedPositive && actualPositive) fn++;
  }

  const precision = tp + fp > 0 ? parseFloat((tp / (tp + fp)).toFixed(4)) : 0;
  const recall = tp + fn > 0 ? parseFloat((tp / (tp + fn)).toFixed(4)) : 0;
  const f1 = precision + recall > 0 ? parseFloat(((2 * precision * recall) / (precision + recall)).toFixed(4)) : 0;
  const total = tp + fp + tn + fn;
  const accuracy = total > 0 ? parseFloat(((tp + tn) / total).toFixed(4)) : 0;

  return {
    threshold,
    tp,
    fp,
    tn,
    fn,
    precision,
    recall,
    f1,
    accuracy,
  };
}
