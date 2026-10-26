import { performance } from 'perf_hooks';
import fs from 'fs';
import path from 'path';
import { evaluationDataset, EvaluationPair } from './evaluationDataset';
import { computeTfIdfSimilarity, matchSkillProfile } from '../ai/vectorMatcher';
import { computeSemanticOrTfIdfSimilarity, getEmbeddingPipeline } from '../ai/embeddingService';
import { extractSkillsFromText } from '../ai/skillExtractor';
import {
  calculateReciprocalRank,
  calculateNDCG,
  calculatePrecisionAtK,
  calculateRecallAtK,
  calculateClassificationMetrics,
  RankedItem,
  ClassificationMetrics,
} from './evaluationMetrics';

export interface MethodEvaluationSummary {
  name: string;
  mrr: number;
  pAt1: number;
  pAt3: number;
  rAt3: number;
  ndcgAt3: number;
  ndcgAt5: number;
  classification: ClassificationMetrics;
  meanLatencyMs: number;
}

export interface DetailedPairPrediction {
  id: string;
  queryId: string;
  category: string;
  groundTruthBinary: 0 | 1;
  groundTruthGraded: number;
  tfidf: {
    similarity: number;
    score: number;
    predictedPositive: boolean;
    latencyMs: number;
  };
  neural: {
    similarity: number;
    score: number;
    predictedPositive: boolean;
    latencyMs: number;
  };
  hybrid: {
    similarity: number;
    score: number;
    predictedPositive: boolean;
    latencyMs: number;
  };
}

async function runEvaluation() {
  console.log('========================================================================================');
  console.log('🔬 AI MODEL EVALUATION: RESUME-TO-JOB MATCHING BENCHMARK');
  console.log('   Evaluating TF-IDF Baseline vs. all-MiniLM-L6-v2 Neural vs. Hybrid Scoring');
  console.log('========================================================================================\n');

  console.log('📋 Dataset Summary:');
  console.log(`   Total Labeled Pairs: ${evaluationDataset.length}`);
  console.log(`   Candidate Queries: 4 distinct profiles`);
  console.log(`   Categories: exact_match (4), paraphrase (4), partial_match (4), hard_negative (4), irrelevant (4)`);
  console.log(`   Ground Truth: 8 Relevant (Binary 1), 12 Non-Relevant (Binary 0)`);
  console.log(`   Relevance Threshold: Score >= 65% (Platform Interview-Readiness Threshold)\n`);

  // Measure model initialization latency
  console.log('⏱️ Measuring all-MiniLM-L6-v2 Model Initialization Time...');
  const tInitStart = performance.now();
  await getEmbeddingPipeline();
  const tInitEnd = performance.now();
  const initTimeMs = parseFloat((tInitEnd - tInitStart).toFixed(2));
  console.log(`   Model Initialization Time: ${initTimeMs} ms\n`);

  const detailedPredictions: DetailedPairPrediction[] = [];
  const tfidfLatencies: number[] = [];
  const neuralLatencies: number[] = [];
  const hybridLatencies: number[] = [];

  // Grouped items by query for ranking evaluation
  const queryRankings: Record<string, { tfidf: RankedItem[]; neural: RankedItem[]; hybrid: RankedItem[] }> = {};

  for (const pair of evaluationDataset) {
    if (!queryRankings[pair.queryId]) {
      queryRankings[pair.queryId] = { tfidf: [], neural: [], hybrid: [] };
    }

    const candidateSkills = extractSkillsFromText(pair.resumeText).map((e) => ({
      name: e.skill.name,
      category: e.skill.category,
      proficiency: 4,
      confidence: e.confidence,
    }));

    // 1. Method 1: TF-IDF Baseline
    const t0 = performance.now();
    const tfidfSim = computeTfIdfSimilarity(pair.resumeText, pair.jobText);
    const tfidfMatch = matchSkillProfile(candidateSkills, pair.targetSkills, pair.resumeText, pair.jobText, tfidfSim, 'tf-idf-fallback');
    const t1 = performance.now();
    const tfidfLatency = parseFloat((t1 - t0).toFixed(2));
    tfidfLatencies.push(tfidfLatency);

    // 2. Method 2: all-MiniLM-L6-v2 Pure Neural Cosine Similarity
    const t2 = performance.now();
    const neuralRes = await computeSemanticOrTfIdfSimilarity(pair.resumeText, pair.jobText);
    const neuralSim = neuralRes.similarity;
    const neuralScore = Math.round(neuralSim * 100);
    const t3 = performance.now();
    const neuralLatency = parseFloat((t3 - t2).toFixed(2));
    neuralLatencies.push(neuralLatency);

    // 3. Method 3: Existing Hybrid Scoring (85% Skill Match + 15% Neural Cosine)
    const t4 = performance.now();
    const hybridMatch = matchSkillProfile(candidateSkills, pair.targetSkills, pair.resumeText, pair.jobText, neuralSim, 'all-MiniLM-L6-v2');
    const t5 = performance.now();
    const hybridLatency = parseFloat((t5 - t4).toFixed(2));
    hybridLatencies.push(hybridLatency);

    detailedPredictions.push({
      id: pair.id,
      queryId: pair.queryId,
      category: pair.category,
      groundTruthBinary: pair.groundTruthBinary,
      groundTruthGraded: pair.groundTruthGraded,
      tfidf: {
        similarity: tfidfSim,
        score: tfidfMatch.overallScore,
        predictedPositive: tfidfMatch.overallScore >= 65,
        latencyMs: tfidfLatency,
      },
      neural: {
        similarity: neuralSim,
        score: neuralScore,
        predictedPositive: neuralScore >= 65,
        latencyMs: neuralLatency,
      },
      hybrid: {
        similarity: neuralSim,
        score: hybridMatch.overallScore,
        predictedPositive: hybridMatch.overallScore >= 65,
        latencyMs: hybridLatency,
      },
    });

    queryRankings[pair.queryId].tfidf.push({
      id: pair.id,
      score: tfidfMatch.overallScore,
      groundTruthBinary: pair.groundTruthBinary,
      groundTruthGraded: pair.groundTruthGraded,
    });

    queryRankings[pair.queryId].neural.push({
      id: pair.id,
      score: neuralScore,
      groundTruthBinary: pair.groundTruthBinary,
      groundTruthGraded: pair.groundTruthGraded,
    });

    queryRankings[pair.queryId].hybrid.push({
      id: pair.id,
      score: hybridMatch.overallScore,
      groundTruthBinary: pair.groundTruthBinary,
      groundTruthGraded: pair.groundTruthGraded,
    });
  }

  // Compute Ranking Metrics across Queries
  const queryIds = Object.keys(queryRankings);
  const tfidfRRs: number[] = [];
  const neuralRRs: number[] = [];
  const hybridRRs: number[] = [];

  const tfidfP1s: number[] = [], neuralP1s: number[] = [], hybridP1s: number[] = [];
  const tfidfP3s: number[] = [], neuralP3s: number[] = [], hybridP3s: number[] = [];
  const tfidfR3s: number[] = [], neuralR3s: number[] = [], hybridR3s: number[] = [];
  const tfidfNdcg3s: number[] = [], neuralNdcg3s: number[] = [], hybridNdcg3s: number[] = [];
  const tfidfNdcg5s: number[] = [], neuralNdcg5s: number[] = [], hybridNdcg5s: number[] = [];

  for (const qId of queryIds) {
    const qData = queryRankings[qId];

    // Sort descending by score
    const tfidfSorted = [...qData.tfidf].sort((a, b) => b.score - a.score);
    const neuralSorted = [...qData.neural].sort((a, b) => b.score - a.score);
    const hybridSorted = [...qData.hybrid].sort((a, b) => b.score - a.score);

    tfidfRRs.push(calculateReciprocalRank(tfidfSorted));
    neuralRRs.push(calculateReciprocalRank(neuralSorted));
    hybridRRs.push(calculateReciprocalRank(hybridSorted));

    tfidfP1s.push(calculatePrecisionAtK(tfidfSorted, 1));
    neuralP1s.push(calculatePrecisionAtK(neuralSorted, 1));
    hybridP1s.push(calculatePrecisionAtK(hybridSorted, 1));

    tfidfP3s.push(calculatePrecisionAtK(tfidfSorted, 3));
    neuralP3s.push(calculatePrecisionAtK(neuralSorted, 3));
    hybridP3s.push(calculatePrecisionAtK(hybridSorted, 3));

    tfidfR3s.push(calculateRecallAtK(tfidfSorted, 3));
    neuralR3s.push(calculateRecallAtK(neuralSorted, 3));
    hybridR3s.push(calculateRecallAtK(hybridSorted, 3));

    tfidfNdcg3s.push(calculateNDCG(tfidfSorted, 3));
    neuralNdcg3s.push(calculateNDCG(neuralSorted, 3));
    hybridNdcg3s.push(calculateNDCG(hybridSorted, 3));

    tfidfNdcg5s.push(calculateNDCG(tfidfSorted, 5));
    neuralNdcg5s.push(calculateNDCG(neuralSorted, 5));
    hybridNdcg5s.push(calculateNDCG(hybridSorted, 5));
  }

  const avg = (arr: number[]) => parseFloat((arr.reduce((a, b) => a + b, 0) / arr.length).toFixed(4));

  // Compute Classification Metrics at Interview Threshold 65%
  const tfidfClassPairs = detailedPredictions.map((d) => ({ score: d.tfidf.score, groundTruthBinary: d.groundTruthBinary }));
  const neuralClassPairs = detailedPredictions.map((d) => ({ score: d.neural.score, groundTruthBinary: d.groundTruthBinary }));
  const hybridClassPairs = detailedPredictions.map((d) => ({ score: d.hybrid.score, groundTruthBinary: d.groundTruthBinary }));

  const tfidfCM = calculateClassificationMetrics(tfidfClassPairs, 65);
  const neuralCM = calculateClassificationMetrics(neuralClassPairs, 65);
  const hybridCM = calculateClassificationMetrics(hybridClassPairs, 65);

  const meanTfidfLatency = avg(tfidfLatencies);
  const meanNeuralLatency = avg(neuralLatencies);
  const meanHybridLatency = avg(hybridLatencies);

  const summary: Record<string, MethodEvaluationSummary> = {
    tfidf: {
      name: 'TF-IDF Baseline (Lexical Fallback)',
      mrr: avg(tfidfRRs),
      pAt1: avg(tfidfP1s),
      pAt3: avg(tfidfP3s),
      rAt3: avg(tfidfR3s),
      ndcgAt3: avg(tfidfNdcg3s),
      ndcgAt5: avg(tfidfNdcg5s),
      classification: tfidfCM,
      meanLatencyMs: meanTfidfLatency,
    },
    neural: {
      name: 'all-MiniLM-L6-v2 (Pure Neural Cosine)',
      mrr: avg(neuralRRs),
      pAt1: avg(neuralP1s),
      pAt3: avg(neuralP3s),
      rAt3: avg(neuralR3s),
      ndcgAt3: avg(neuralNdcg3s),
      ndcgAt5: avg(neuralNdcg5s),
      classification: neuralCM,
      meanLatencyMs: meanNeuralLatency,
    },
    hybrid: {
      name: 'Existing Hybrid Model (85% Skill + 15% Neural)',
      mrr: avg(hybridRRs),
      pAt1: avg(hybridP1s),
      pAt3: avg(hybridP3s),
      rAt3: avg(hybridR3s),
      ndcgAt3: avg(hybridNdcg3s),
      ndcgAt5: avg(hybridNdcg5s),
      classification: hybridCM,
      meanLatencyMs: meanHybridLatency,
    },
  };

  // =========================================================================================
  // PRINT COMPARISON TABLE
  // =========================================================================================
  console.log('========================================================================================');
  console.log('📊 BENCHMARK COMPARISON TABLE (Ranked IR & Binary Classification)');
  console.log('========================================================================================');
  console.log('Metric                       | TF-IDF Baseline    | Pure all-MiniLM-L6-v2 | Existing Hybrid');
  console.log('-----------------------------+--------------------+-----------------------+-----------------');
  console.log(`Mean Reciprocal Rank (MRR)   | ${summary.tfidf.mrr.toFixed(4).padEnd(18)} | ${summary.neural.mrr.toFixed(4).padEnd(21)} | ${summary.hybrid.mrr.toFixed(4)}`);
  console.log(`Precision@1 (P@1)            | ${summary.tfidf.pAt1.toFixed(4).padEnd(18)} | ${summary.neural.pAt1.toFixed(4).padEnd(21)} | ${summary.hybrid.pAt1.toFixed(4)}`);
  console.log(`Precision@3 (P@3)            | ${summary.tfidf.pAt3.toFixed(4).padEnd(18)} | ${summary.neural.pAt3.toFixed(4).padEnd(21)} | ${summary.hybrid.pAt3.toFixed(4)}`);
  console.log(`Recall@3 (R@3)               | ${summary.tfidf.rAt3.toFixed(4).padEnd(18)} | ${summary.neural.rAt3.toFixed(4).padEnd(21)} | ${summary.hybrid.rAt3.toFixed(4)}`);
  console.log(`nDCG@3                       | ${summary.tfidf.ndcgAt3.toFixed(4).padEnd(18)} | ${summary.neural.ndcgAt3.toFixed(4).padEnd(21)} | ${summary.hybrid.ndcgAt3.toFixed(4)}`);
  console.log(`nDCG@5                       | ${summary.tfidf.ndcgAt5.toFixed(4).padEnd(18)} | ${summary.neural.ndcgAt5.toFixed(4).padEnd(21)} | ${summary.hybrid.ndcgAt5.toFixed(4)}`);
  console.log('-----------------------------+--------------------+-----------------------+-----------------');
  console.log(`Classification (Thresh >=65%)|                    |                       |`);
  console.log(`  True Positives (TP)        | ${String(summary.tfidf.classification.tp).padEnd(18)} | ${String(summary.neural.classification.tp).padEnd(21)} | ${summary.hybrid.classification.tp}`);
  console.log(`  False Positives (FP)       | ${String(summary.tfidf.classification.fp).padEnd(18)} | ${String(summary.neural.classification.fp).padEnd(21)} | ${summary.hybrid.classification.fp}`);
  console.log(`  True Negatives (TN)        | ${String(summary.tfidf.classification.tn).padEnd(18)} | ${String(summary.neural.classification.tn).padEnd(21)} | ${summary.hybrid.classification.tn}`);
  console.log(`  False Negatives (FN)       | ${String(summary.tfidf.classification.fn).padEnd(18)} | ${String(summary.neural.classification.fn).padEnd(21)} | ${summary.hybrid.classification.fn}`);
  console.log(`  Precision                  | ${summary.tfidf.classification.precision.toFixed(4).padEnd(18)} | ${summary.neural.classification.precision.toFixed(4).padEnd(21)} | ${summary.hybrid.classification.precision.toFixed(4)}`);
  console.log(`  Recall                     | ${summary.tfidf.classification.recall.toFixed(4).padEnd(18)} | ${summary.neural.classification.recall.toFixed(4).padEnd(21)} | ${summary.hybrid.classification.recall.toFixed(4)}`);
  console.log(`  F1-Score                   | ${summary.tfidf.classification.f1.toFixed(4).padEnd(18)} | ${summary.neural.classification.f1.toFixed(4).padEnd(21)} | ${summary.hybrid.classification.f1.toFixed(4)}`);
  console.log(`  Accuracy                   | ${summary.tfidf.classification.accuracy.toFixed(4).padEnd(18)} | ${summary.neural.classification.accuracy.toFixed(4).padEnd(21)} | ${summary.hybrid.classification.accuracy.toFixed(4)}`);
  console.log('-----------------------------+--------------------+-----------------------+-----------------');
  console.log(`Mean Latency per Pair        | ${(summary.tfidf.meanLatencyMs.toFixed(2) + ' ms').padEnd(18)} | ${(summary.neural.meanLatencyMs.toFixed(2) + ' ms').padEnd(21)} | ${summary.hybrid.meanLatencyMs.toFixed(2)} ms`);
  console.log(`Initialization Latency       | ${('0.00 ms (N/A)').padEnd(18)} | ${(initTimeMs.toFixed(2) + ' ms').padEnd(21)} | ${initTimeMs.toFixed(2)} ms`);
  console.log('========================================================================================\n');

  // =========================================================================================
  // PRINT PER-EXAMPLE PREDICTIONS TABLE
  // =========================================================================================
  console.log('📋 PER-EXAMPLE PREDICTIONS & SCORE BREAKDOWN');
  console.log('========================================================================================================');
  console.log('ID               | Category       | Truth | TF-IDF Sim (Score) | Neural Sim (Score) | Hybrid Score | Status');
  console.log('-----------------+----------------+-------+--------------------+--------------------+--------------+--------');

  for (const d of detailedPredictions) {
    const truthStr = d.groundTruthBinary === 1 ? '1 (Rel)' : '0 (Non)';
    const tfidfStr = `${d.tfidf.similarity.toFixed(3)} (${d.tfidf.score}%)`;
    const neuralStr = `${d.neural.similarity.toFixed(3)} (${d.neural.score}%)`;
    const hybridStr = `${d.hybrid.score}%`;

    let status = 'MATCH';
    if (d.hybrid.predictedPositive && d.groundTruthBinary === 0) status = 'FP ⚠️';
    else if (!d.hybrid.predictedPositive && d.groundTruthBinary === 1) status = 'FN ⚠️';
    else status = 'CORRECT ✅';

    console.log(
      `${d.id.padEnd(16)} | ${d.category.padEnd(14)} | ${truthStr.padEnd(5)} | ${tfidfStr.padEnd(18)} | ${neuralStr.padEnd(18)} | ${hybridStr.padEnd(12)} | ${status}`
    );
  }
  console.log('========================================================================================================\n');

  // =========================================================================================
  // ANALYSIS: PARAPHRASES & HARD NEGATIVES
  // =========================================================================================
  console.log('🔍 DEEP-DIVE ANALYSIS BY EVALUATION CATEGORY:\n');

  const paraphrases = detailedPredictions.filter((d) => d.category === 'paraphrase');
  console.log('1. Conceptual Paraphrases (Low Lexical Overlap, High Semantic Alignment):');
  for (const p of paraphrases) {
    console.log(`   - [${p.id}]: Ground Truth = 1 (Relevant)`);
    console.log(`     TF-IDF Cosine Similarity:       ${p.tfidf.similarity.toFixed(3)} (Composite Score: ${p.tfidf.score}%) -> Predicted: ${p.tfidf.predictedPositive ? 'Pass' : 'FAIL ❌'}`);
    console.log(`     all-MiniLM-L6-v2 Cosine Sim:    ${p.neural.similarity.toFixed(3)} (Composite Score: ${p.neural.score}%) -> Predicted: ${p.neural.predictedPositive ? 'Pass' : 'FAIL ❌'}`);
    console.log(`     Hybrid Composite Score:         ${p.hybrid.score}% -> Predicted: ${p.hybrid.predictedPositive ? 'Pass ✅' : 'FAIL ❌'}`);
  }

  const hardNegatives = detailedPredictions.filter((d) => d.category === 'hard_negative');
  console.log('\n2. Hard Negatives (Related Surface Vocabulary, Different Role Requirements):');
  for (const hn of hardNegatives) {
    console.log(`   - [${hn.id}]: Ground Truth = 0 (Irrelevant)`);
    console.log(`     TF-IDF Cosine Similarity:       ${hn.tfidf.similarity.toFixed(3)} (Composite Score: ${hn.tfidf.score}%) -> Predicted: ${hn.tfidf.predictedPositive ? 'FALSE ALARM ❌' : 'Correctly Rejected ✅'}`);
    console.log(`     all-MiniLM-L6-v2 Cosine Sim:    ${hn.neural.similarity.toFixed(3)} (Composite Score: ${hn.neural.score}%) -> Predicted: ${hn.neural.predictedPositive ? 'FALSE ALARM ❌' : 'Correctly Rejected ✅'}`);
    console.log(`     Hybrid Composite Score:         ${hn.hybrid.score}% -> Predicted: ${hn.hybrid.predictedPositive ? 'FALSE ALARM ❌' : 'Correctly Rejected ✅'}`);
  }

  const falsePositives = detailedPredictions.filter((d) => d.hybrid.predictedPositive && d.groundTruthBinary === 0);
  const falseNegatives = detailedPredictions.filter((d) => !d.hybrid.predictedPositive && d.groundTruthBinary === 1);

  console.log('\n3. Error Attribution (Hybrid Method):');
  console.log(`   Total False Positives: ${falsePositives.length}`);
  falsePositives.forEach((fp) => console.log(`     - [${fp.id}] Category: ${fp.category}, Score: ${fp.hybrid.score}%, Reason: Predicted >= 65% on non-interview pair`));
  console.log(`   Total False Negatives: ${falseNegatives.length}`);
  falseNegatives.forEach((fn) => console.log(`     - [${fn.id}] Category: ${fn.category}, Score: ${fn.hybrid.score}%, Reason: Predicted < 65% on qualified candidate pair`));

  // =========================================================================================
  // SAVE MACHINE-READABLE RESULTS
  // =========================================================================================
  const outputFilePath = path.join(__dirname, '../../evaluation_results.json');
  const machineReadableData = {
    timestamp: new Date().toISOString(),
    dataset: {
      totalPairs: evaluationDataset.length,
      numQueries: queryIds.length,
      relevantCount: evaluationDataset.filter((p) => p.groundTruthBinary === 1).length,
      irrelevantCount: evaluationDataset.filter((p) => p.groundTruthBinary === 0).length,
      categories: ['exact_match', 'paraphrase', 'partial_match', 'hard_negative', 'irrelevant'],
      provenance: 'Curated 20-pair synthetic benchmark representing 4 diverse software domains; labels established independently of model scores.',
    },
    system: {
      neuralModel: 'sentence-transformers/all-MiniLM-L6-v2 (ONNX runtime on CPU)',
      embeddingDimensions: 384,
      baselineModel: 'TF-IDF Lexical Vectorizer + Jaro-Winkler Partial Matching',
      hybridFormula: 'Math.round(SkillMatchScore * 0.85 + NeuralCosineSimilarity * 100 * 0.15)',
      relevanceThreshold: 65,
    },
    performance: {
      modelInitTimeMs: initTimeMs,
      summary,
    },
    detailedPredictions,
  };

  fs.writeFileSync(outputFilePath, JSON.stringify(machineReadableData, null, 2), 'utf-8');
  console.log(`\n💾 Machine-readable evaluation results saved to: ${outputFilePath}`);
  console.log('========================================================================================\n');
}

runEvaluation().catch((err) => {
  console.error('Fatal evaluation runner error:', err);
  process.exit(1);
});
