import fs from 'fs';
import path from 'path';
import { performance } from 'perf_hooks';
import { heldOutEvaluationDataset, HeldOutEvaluationPair } from './heldOutEvaluationDataset';
import { extractSkillsFromText } from '../ai/skillExtractor';
import { computeTfIdfSimilarity, matchSkillProfile } from '../ai/vectorMatcher';
import { computeSemanticOrTfIdfSimilarity, getEmbeddingPipeline } from '../ai/embeddingService';
import {
  calculateReciprocalRank,
  calculatePrecisionAtK,
  calculateRecallAtK,
  calculateNDCG,
  calculateClassificationMetrics,
  ClassificationMetrics,
  RankedItem,
} from './evaluationMetrics';

interface ModelPrediction {
  pairId: string;
  queryId: string;
  category: string;
  groundTruthBinary: 0 | 1;
  groundTruthGraded: number;
  skillScore: number;
  semanticSimilarity: number;
  overallScore: number;
  predictedBinary: 0 | 1;
  method: string;
  hybridWeightingApplied?: string;
  extractedSkillsCount: number;
  targetSkillsCount: number;
}

interface ModelEvaluationReport {
  modelId: string;
  modelName: string;
  description: string;
  classification: ClassificationMetrics;
  ranking: {
    mrr: number;
    pAt1: number;
    pAt3: number;
    rAt3: number;
    ndcgAt3: number;
    ndcgAt5: number;
  };
  categoryBreakdown: Record<string, { total: number; correct: number; accuracy: number; avgScore: number }>;
  falsePositives: {
    pairId: string;
    candidateName: string;
    jobTitle: string;
    category: string;
    skillScore: number;
    semanticSim: number;
    overallScore: number;
    errorOrigin: string;
  }[];
  falseNegatives: {
    pairId: string;
    candidateName: string;
    jobTitle: string;
    category: string;
    skillScore: number;
    semanticSim: number;
    overallScore: number;
    errorOrigin: string;
  }[];
  meanLatencyMs: number;
}

async function runHeldOutBenchmark() {
  console.log('========================================================================================');
  console.log('🔬 HELD-OUT INDEPENDENT EVALUATION: 100 RESUME-TO-JOB PAIRS');
  console.log('   Comparing Baseline TF-IDF vs Pure all-MiniLM-L6-v2 vs 75/25 Fixed vs Dynamic Semantic Rescue');
  console.log('========================================================================================\n');

  // Initialize neural model
  const tInit0 = performance.now();
  await getEmbeddingPipeline();
  const initLatency = parseFloat((performance.now() - tInit0).toFixed(2));
  console.log(`⚡ Sentence Transformer ONNX pipeline initialized in ${initLatency} ms.\n`);

  console.log(`📊 Processing ${heldOutEvaluationDataset.length} pairs across 20 candidate queries...`);

  // Pre-calculate raw component inputs for all 100 pairs once to guarantee fair comparison
  interface RawPairData {
    pair: HeldOutEvaluationPair;
    extractedSkills: { name: string; category?: string; proficiency: number; confidence: number }[];
    tfidfSim: number;
    neuralSim: number;
    baseSkillMatchScore: number;
  }

  const rawDataList: RawPairData[] = [];
  const queryIds = Array.from(new Set(heldOutEvaluationDataset.map((p) => p.queryId)));

  for (let i = 0; i < heldOutEvaluationDataset.length; i++) {
    const pair = heldOutEvaluationDataset[i];
    const extracted = extractSkillsFromText(pair.resumeText).map((e) => ({
      name: e.skill.name,
      category: e.skill.category,
      proficiency: 4,
      confidence: e.confidence,
    }));

    const tfidfSim = computeTfIdfSimilarity(pair.resumeText, pair.jobText);
    const neuralRes = await computeSemanticOrTfIdfSimilarity(pair.resumeText, pair.jobText);
    const matchRes = matchSkillProfile(extracted, pair.targetSkills, pair.resumeText, pair.jobText, 0, 'none');

    rawDataList.push({
      pair,
      extractedSkills: extracted,
      tfidfSim,
      neuralSim: neuralRes.similarity,
      baseSkillMatchScore: matchRes.skillMatchScore,
    });
  }

  console.log('✅ All 100 pairs extracted and neural vectors computed.\n');

  // Define the 4 evaluation models
  const MODELS = [
    {
      id: 'tfidf_baseline',
      name: 'TF-IDF Baseline',
      desc: 'Lexical TF-IDF text similarity + structured skill profile (standard 75/25 weighting)',
      scoreFn: (data: RawPairData) => {
        if (data.tfidfSim <= 0) return data.baseSkillMatchScore;
        return Math.min(100, Math.max(0, Math.round(data.baseSkillMatchScore * 0.75 + data.tfidfSim * 100 * 0.25)));
      },
      simFn: (data: RawPairData) => data.tfidfSim,
      method: 'tf-idf-fallback',
      weighting: 'standard_75_25',
    },
    {
      id: 'pure_neural',
      name: 'Pure all-MiniLM-L6-v2',
      desc: 'Dense neural vector cosine similarity only (no structured skill weights)',
      scoreFn: (data: RawPairData) => Math.min(100, Math.max(0, Math.round(data.neuralSim * 100))),
      simFn: (data: RawPairData) => data.neuralSim,
      method: 'all-MiniLM-L6-v2',
      weighting: 'neural_only',
    },
    {
      id: 'hybrid_75_25',
      name: 'Standard 75/25 Hybrid',
      desc: 'Fixed weighting: 75% structured skill score + 25% dense neural cosine similarity',
      scoreFn: (data: RawPairData) => {
        if (data.neuralSim <= 0) return data.baseSkillMatchScore;
        return Math.min(100, Math.max(0, Math.round(data.baseSkillMatchScore * 0.75 + data.neuralSim * 100 * 0.25)));
      },
      simFn: (data: RawPairData) => data.neuralSim,
      method: 'all-MiniLM-L6-v2',
      weighting: 'standard_75_25',
    },
    {
      id: 'dynamic_semantic_rescue',
      name: 'Dynamic Semantic Rescue (DSR)',
      desc: 'Production DSR: 75/25 default; dynamically shifts to 45/55 when neural sim >= 0.70 & skill >= 50%; calibrated for sparse job descriptions',
      scoreFn: (data: RawPairData) => {
        const res = matchSkillProfile(
          data.extractedSkills,
          data.pair.targetSkills,
          data.pair.resumeText,
          data.pair.jobText,
          data.neuralSim,
          'all-MiniLM-L6-v2'
        );
        return res.overallScore;
      },
      simFn: (data: RawPairData) => data.neuralSim,
      method: 'all-MiniLM-L6-v2',
      weighting: 'dynamic_semantic_rescue',
    },
  ];

  const reports: ModelEvaluationReport[] = [];

  for (const model of MODELS) {
    const t0 = performance.now();
    const predictions: ModelPrediction[] = [];

    for (const d of rawDataList) {
      const overallScore = model.scoreFn(d);
      const isDsrActive = model.id === 'dynamic_semantic_rescue' && d.neuralSim >= 0.70 && d.baseSkillMatchScore >= 50;

      predictions.push({
        pairId: d.pair.id,
        queryId: d.pair.queryId,
        category: d.pair.category,
        groundTruthBinary: d.pair.groundTruthBinary,
        groundTruthGraded: d.pair.groundTruthGraded,
        skillScore: d.baseSkillMatchScore,
        semanticSimilarity: model.simFn(d),
        overallScore,
        predictedBinary: overallScore >= 65 ? 1 : 0,
        method: model.method,
        hybridWeightingApplied: isDsrActive ? 'dynamic_semantic_rescue' : model.weighting,
        extractedSkillsCount: d.extractedSkills.length,
        targetSkillsCount: d.pair.targetSkills.length,
      });
    }

    const elapsed = performance.now() - t0;
    const meanLatencyMs = parseFloat((elapsed / rawDataList.length).toFixed(3));

    // Compute Classification Metrics
    const pairsForClass = predictions.map((p) => ({ score: p.overallScore, groundTruthBinary: p.groundTruthBinary }));
    const classMetrics = calculateClassificationMetrics(pairsForClass, 65);

    // Compute Ranked IR Metrics (MRR, P@K, R@K, nDCG@K) grouped by queryId
    const rrList: number[] = [];
    const p1List: number[] = [];
    const p3List: number[] = [];
    const r3List: number[] = [];
    const ndcg3List: number[] = [];
    const ndcg5List: number[] = [];

    for (const qId of queryIds) {
      const qPreds = predictions.filter((p) => p.queryId === qId);
      const ranked: RankedItem[] = [...qPreds]
        .sort((a, b) => b.overallScore - a.overallScore)
        .map((r) => ({
          id: r.pairId,
          score: r.overallScore,
          groundTruthBinary: r.groundTruthBinary,
          groundTruthGraded: r.groundTruthGraded,
        }));

      rrList.push(calculateReciprocalRank(ranked));
      p1List.push(calculatePrecisionAtK(ranked, 1));
      p3List.push(calculatePrecisionAtK(ranked, 3));
      r3List.push(calculateRecallAtK(ranked, 3));
      ndcg3List.push(calculateNDCG(ranked, 3));
      ndcg5List.push(calculateNDCG(ranked, 5));
    }

    const mean = (arr: number[]) => arr.reduce((a, b) => a + b, 0) / arr.length;

    // Category breakdown
    const categories = ['exact_match', 'paraphrase', 'partial_match', 'hard_negative', 'irrelevant'];
    const categoryBreakdown: Record<string, { total: number; correct: number; accuracy: number; avgScore: number }> = {};

    for (const cat of categories) {
      const catPreds = predictions.filter((p) => p.category === cat);
      const correct = catPreds.filter((p) => p.predictedBinary === p.groundTruthBinary).length;
      const avgScore = catPreds.reduce((sum, p) => sum + p.overallScore, 0) / Math.max(1, catPreds.length);

      categoryBreakdown[cat] = {
        total: catPreds.length,
        correct,
        accuracy: parseFloat((correct / Math.max(1, catPreds.length)).toFixed(4)),
        avgScore: parseFloat(avgScore.toFixed(1)),
      };
    }

    // False Positives & Negatives error inspection
    const falsePositives = predictions
      .filter((p) => p.groundTruthBinary === 0 && p.predictedBinary === 1)
      .map((p) => {
        const pair = heldOutEvaluationDataset.find((h) => h.id === p.pairId)!;
        let errorOrigin = 'Unknown';
        if (p.skillScore >= 65) errorOrigin = 'Skill Extraction / Over-overlap';
        else if (p.semanticSimilarity >= 0.70) errorOrigin = 'Semantic Embedding False Proximity';
        else errorOrigin = 'Threshold Boundary Sensitivity';

        return {
          pairId: p.pairId,
          candidateName: pair.candidateName,
          jobTitle: pair.jobTitle,
          category: p.category,
          skillScore: p.skillScore,
          semanticSim: p.semanticSimilarity,
          overallScore: p.overallScore,
          errorOrigin,
        };
      });

    const falseNegatives = predictions
      .filter((p) => p.groundTruthBinary === 1 && p.predictedBinary === 0)
      .map((p) => {
        const pair = heldOutEvaluationDataset.find((h) => h.id === p.pairId)!;
        let errorOrigin = 'Unknown';
        if (p.skillScore === 0) errorOrigin = 'Skill Extractor / Domain Ontology Gap (0 skills matched)';
        else if (p.skillScore < 50 && p.semanticSimilarity < 0.70) errorOrigin = 'Low Semantic + Lexical Divergence';
        else if (p.overallScore >= 55 && p.overallScore < 65) errorOrigin = 'Near-Miss Under Threshold (60-64%)';
        else errorOrigin = 'Lexical Vocabulary Mismatch';

        return {
          pairId: p.pairId,
          candidateName: pair.candidateName,
          jobTitle: pair.jobTitle,
          category: p.category,
          skillScore: p.skillScore,
          semanticSim: p.semanticSimilarity,
          overallScore: p.overallScore,
          errorOrigin,
        };
      });

    reports.push({
      modelId: model.id,
      modelName: model.name,
      description: model.desc,
      classification: classMetrics,
      ranking: {
        mrr: parseFloat(mean(rrList).toFixed(4)),
        pAt1: parseFloat(mean(p1List).toFixed(4)),
        pAt3: parseFloat(mean(p3List).toFixed(4)),
        rAt3: parseFloat(mean(r3List).toFixed(4)),
        ndcgAt3: parseFloat(mean(ndcg3List).toFixed(4)),
        ndcgAt5: parseFloat(mean(ndcg5List).toFixed(4)),
      },
      categoryBreakdown,
      falsePositives,
      falseNegatives,
      meanLatencyMs,
    });
  }

  // Print Comparison Table
  console.log('📊 OVERALL EVALUATION COMPARISON TABLE (100 HELD-OUT PAIRS, THRESHOLD >= 65%):\n');
  console.log(
    'Model Name                     | Prec.  | Recall | F1     | Acc.   | MRR    | nDCG@3 | nDCG@5 | TP | FP | TN | FN'
  );
  console.log(
    '-------------------------------+--------+--------+--------+--------+--------+--------+--------+----+----+----+----'
  );

  for (const r of reports) {
    const padName = r.modelName.padEnd(30, ' ');
    const prec = r.classification.precision.toFixed(4).padStart(6, ' ');
    const rec = r.classification.recall.toFixed(4).padStart(6, ' ');
    const f1 = r.classification.f1.toFixed(4).padStart(6, ' ');
    const acc = r.classification.accuracy.toFixed(4).padStart(6, ' ');
    const mrr = r.ranking.mrr.toFixed(4).padStart(6, ' ');
    const ndcg3 = r.ranking.ndcgAt3.toFixed(4).padStart(6, ' ');
    const ndcg5 = r.ranking.ndcgAt5.toFixed(4).padStart(6, ' ');
    const tp = String(r.classification.tp).padStart(2, ' ');
    const fp = String(r.classification.fp).padStart(2, ' ');
    const tn = String(r.classification.tn).padStart(2, ' ');
    const fn = String(r.classification.fn).padStart(2, ' ');

    console.log(`${padName} | ${prec} | ${rec} | ${f1} | ${acc} | ${mrr} | ${ndcg3} | ${ndcg5} | ${tp} | ${fp} | ${tn} | ${fn}`);
  }
  console.log(
    '-------------------------------+--------+--------+--------+--------+--------+--------+--------+----+----+----+----\n'
  );

  // Print Category Breakdown Table
  console.log('📑 PERFORMANCE BREAKDOWN BY EVALUATION CATEGORY:\n');
  console.log('Category         | TF-IDF Baseline | Pure Neural     | 75/25 Hybrid    | Dynamic Rescue (DSR)');
  console.log('-----------------+-----------------+-----------------+-----------------+---------------------');

  const catNames: Record<string, string> = {
    exact_match: 'Exact Matches (20)',
    paraphrase: 'Paraphrases (20) ',
    partial_match: 'Partial Match (20)',
    hard_negative: 'Hard Negative (20)',
    irrelevant: 'Unrelated (20)   ',
  };

  for (const cat of ['exact_match', 'paraphrase', 'partial_match', 'hard_negative', 'irrelevant']) {
    const catLabel = catNames[cat].padEnd(16, ' ');
    const scores = reports.map((r) => {
      const b = r.categoryBreakdown[cat];
      return `${(b.accuracy * 100).toFixed(0)}% (avg ${b.avgScore}%)`.padStart(15, ' ');
    });
    console.log(`${catLabel} | ${scores.join(' | ')}`);
  }
  console.log('-----------------+-----------------+-----------------+-----------------+---------------------\n');

  // Detailed Error Inspection for DSR
  const dsrReport = reports.find((r) => r.modelId === 'dynamic_semantic_rescue')!;
  console.log('🔍 IN-DEPTH ERROR INSPECTION FOR DYNAMIC SEMANTIC RESCUE (DSR):\n');
  console.log(`Total False Positives: ${dsrReport.falsePositives.length}`);
  for (const fp of dsrReport.falsePositives) {
    console.log(`  ❌ FP: [${fp.pairId}] ${fp.candidateName} -> "${fp.jobTitle}" (Category: ${fp.category})`);
    console.log(`     Score: ${fp.overallScore}% (Skill: ${fp.skillScore}%, Neural Sim: ${fp.semanticSim}) | Root Cause: ${fp.errorOrigin}`);
  }

  console.log(`\nTotal False Negatives: ${dsrReport.falseNegatives.length}`);
  for (const fn of dsrReport.falseNegatives) {
    console.log(`  ⚠️ FN: [${fn.pairId}] ${fn.candidateName} -> "${fn.jobTitle}" (Category: ${fn.category})`);
    console.log(`     Score: ${fn.overallScore}% (Skill: ${fn.skillScore}%, Neural Sim: ${fn.semanticSim}) | Root Cause: ${fn.errorOrigin}`);
  }

  // Save report to JSON
  const outputPath = path.resolve(__dirname, '../../heldout_evaluation_results.json');
  fs.writeFileSync(
    outputPath,
    JSON.stringify(
      {
        timestamp: new Date().toISOString(),
        datasetSize: heldOutEvaluationDataset.length,
        queriesCount: queryIds.length,
        models: reports,
      },
      null,
      2
    ),
    'utf-8'
  );

  console.log(`\n💾 Complete held-out benchmark results saved to: ${outputPath}\n`);
}

runHeldOutBenchmark().catch((err) => {
  console.error('Fatal held-out evaluation error:', err);
  process.exit(1);
});
