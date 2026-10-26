import {
  calculateReciprocalRank,
  calculateDCG,
  calculateNDCG,
  calculatePrecisionAtK,
  calculateRecallAtK,
  calculateClassificationMetrics,
  RankedItem,
} from './evaluationMetrics';

function testMetrics() {
  console.log('================================================================');
  console.log('🧪 Running Verification for Evaluation Metrics Calculation Logic');
  console.log('================================================================\n');

  let passed = 0;
  let failed = 0;

  function assert(cond: boolean, name: string, detail?: string) {
    if (cond) {
      passed++;
      console.log(`  ✅ Passed: ${name}${detail ? ` (${detail})` : ''}`);
    } else {
      failed++;
      console.error(`  ❌ Failed: ${name}${detail ? ` (${detail})` : ''}`);
    }
  }

  // 1. Reciprocal Rank Tests
  // Ideal: First item is relevant -> RR = 1.0
  const idealList: RankedItem[] = [
    { id: '1', score: 95, groundTruthBinary: 1, groundTruthGraded: 3 },
    { id: '2', score: 80, groundTruthBinary: 1, groundTruthGraded: 2 },
    { id: '3', score: 40, groundTruthBinary: 0, groundTruthGraded: 0 },
  ];
  assert(calculateReciprocalRank(idealList) === 1.0, 'MRR: Rank 1 relevant item yields RR = 1.0');

  // Second item is relevant -> RR = 0.5
  const secondList: RankedItem[] = [
    { id: '1', score: 95, groundTruthBinary: 0, groundTruthGraded: 0 },
    { id: '2', score: 80, groundTruthBinary: 1, groundTruthGraded: 3 },
    { id: '3', score: 40, groundTruthBinary: 0, groundTruthGraded: 0 },
  ];
  assert(calculateReciprocalRank(secondList) === 0.5, 'MRR: Rank 2 relevant item yields RR = 0.5');

  // No relevant item -> RR = 0.0
  const emptyRelList: RankedItem[] = [
    { id: '1', score: 95, groundTruthBinary: 0, groundTruthGraded: 0 },
    { id: '2', score: 80, groundTruthBinary: 0, groundTruthGraded: 0 },
  ];
  assert(calculateReciprocalRank(emptyRelList) === 0.0, 'MRR: List with zero relevant items yields RR = 0.0');

  // 2. Precision@K and Recall@K Tests
  // List with 2 relevant items total
  // Top 1: 1 relevant -> P@1 = 1/1 = 1.0
  assert(calculatePrecisionAtK(idealList, 1) === 1.0, 'P@K: P@1 calculates correctly (1.0)');
  // Top 3: 2 relevant, 1 non-relevant -> P@3 = 2/3 = 0.6667
  assert(Math.abs(calculatePrecisionAtK(idealList, 3) - 0.6667) < 0.001, 'P@K: P@3 calculates correctly (0.6667)');
  // Recall@3: Total relevant = 2, Top 3 has 2 -> R@3 = 2/2 = 1.0
  assert(calculateRecallAtK(idealList, 3) === 1.0, 'R@K: R@3 calculates correctly (1.0)');
  // Recall@1: Total relevant = 2, Top 1 has 1 -> R@1 = 1/2 = 0.5
  assert(calculateRecallAtK(idealList, 1) === 0.5, 'R@K: R@1 calculates correctly (0.5)');

  // 3. nDCG Tests
  // For ideal ordering, nDCG must be exactly 1.0
  const perfectRanked: RankedItem[] = [
    { id: '1', score: 90, groundTruthBinary: 1, groundTruthGraded: 3 },
    { id: '2', score: 80, groundTruthBinary: 1, groundTruthGraded: 2 },
    { id: '3', score: 70, groundTruthBinary: 0, groundTruthGraded: 1 },
    { id: '4', score: 20, groundTruthBinary: 0, groundTruthGraded: 0 },
  ];
  assert(calculateNDCG(perfectRanked, 3) === 1.0, 'nDCG: Perfectly ranked list yields nDCG = 1.0');

  // Inverted ranking: Worst item first, best item last -> nDCG < 1.0
  const invertedRanked: RankedItem[] = [
    { id: '4', score: 90, groundTruthBinary: 0, groundTruthGraded: 0 },
    { id: '3', score: 80, groundTruthBinary: 0, groundTruthGraded: 1 },
    { id: '2', score: 70, groundTruthBinary: 1, groundTruthGraded: 2 },
    { id: '1', score: 20, groundTruthBinary: 1, groundTruthGraded: 3 },
  ];
  const invertedNdcg = calculateNDCG(invertedRanked, 3);
  assert(invertedNdcg < 0.70 && invertedNdcg > 0, 'nDCG: Inverted ranking yields significantly degraded nDCG (< 0.70)');

  // 4. Binary Classification Metrics Tests
  const classPairs: { score: number; groundTruthBinary: 0 | 1 }[] = [
    { score: 85, groundTruthBinary: 1 }, // TP (>= 65)
    { score: 75, groundTruthBinary: 1 }, // TP (>= 65)
    { score: 70, groundTruthBinary: 0 }, // FP (>= 65)
    { score: 50, groundTruthBinary: 0 }, // TN (< 65)
    { score: 40, groundTruthBinary: 0 }, // TN (< 65)
    { score: 60, groundTruthBinary: 1 }, // FN (< 65)
  ];

  // At threshold = 65:
  // Predicted Positives (>=65): 3 items (scores 85, 75, 70).
  // TP = 2 (85, 75), FP = 1 (70).
  // Predicted Negatives (<65): 3 items (scores 50, 40, 60).
  // TN = 2 (50, 40), FN = 1 (60).
  // Precision = 2 / 3 = 0.6667
  // Recall = 2 / 3 = 0.6667
  // F1 = 0.6667
  // Accuracy = (2 + 2) / 6 = 4/6 = 0.6667
  const cm = calculateClassificationMetrics(classPairs, 65);
  assert(cm.tp === 2, 'Classification: TP is exactly 2');
  assert(cm.fp === 1, 'Classification: FP is exactly 1');
  assert(cm.tn === 2, 'Classification: TN is exactly 2');
  assert(cm.fn === 1, 'Classification: FN is exactly 1');
  assert(Math.abs(cm.precision - 0.6667) < 0.001, 'Classification: Precision matches formula (0.6667)');
  assert(Math.abs(cm.recall - 0.6667) < 0.001, 'Classification: Recall matches formula (0.6667)');
  assert(Math.abs(cm.f1 - 0.6667) < 0.001, 'Classification: F1 score matches formula (0.6667)');
  assert(Math.abs(cm.accuracy - 0.6667) < 0.001, 'Classification: Accuracy matches formula (0.6667)');

  console.log(`\n🏁 Evaluation Logic Tests: ${passed} passed, ${failed} failed.`);
  if (failed > 0) process.exit(1);
}

testMetrics();
