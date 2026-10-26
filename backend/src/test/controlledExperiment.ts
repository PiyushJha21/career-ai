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

export interface FormulaDefinition {
  id: string;
  name: string;
  description: string;
  computeScore: (skillMatchScore: number, semanticSim: number) => number;
}

export const FORMULAS: FormulaDefinition[] = [
  {
    id: 'formula_85_15',
    name: 'Baseline 85/15 Fixed',
    description: 'Existing production formula: 85% structured skill weight + 15% semantic similarity',
    computeScore: (skill, sim) => {
      if (sim <= 0) return skill;
      return Math.min(100, Math.max(0, Math.round(skill * 0.85 + sim * 100 * 0.15)));
    },
  },
  {
    id: 'formula_75_25',
    name: 'Alternative 75/25 Fixed',
    description: 'Fixed balance: 75% structured skill weight + 25% semantic similarity',
    computeScore: (skill, sim) => {
      if (sim <= 0) return skill;
      return Math.min(100, Math.max(0, Math.round(skill * 0.75 + sim * 100 * 0.25)));
    },
  },
  {
    id: 'formula_70_30',
    name: 'Alternative 70/30 Fixed',
    description: 'Fixed balance: 70% structured skill weight + 30% semantic similarity',
    computeScore: (skill, sim) => {
      if (sim <= 0) return skill;
      return Math.min(100, Math.max(0, Math.round(skill * 0.70 + sim * 100 * 0.30)));
    },
  },
  {
    id: 'formula_dynamic_rescue',
    name: 'Dynamic Semantic Rescue (DSR)',
    description: '75/25 default; dynamically elevates semantic weight to 55% when neural confidence is exceptionally high (sim >= 0.70) and candidate has core competency foundations (skill >= 50%)',
    computeScore: (skill, sim) => {
      if (sim <= 0) return skill;
      if (sim >= 0.70 && skill >= 50) {
        // High semantic confidence rescue for descriptive paraphrases
        return Math.min(100, Math.max(0, Math.round(skill * 0.45 + sim * 100 * 0.55)));
      }
      // Standard balanced hybrid
      return Math.min(100, Math.max(0, Math.round(skill * 0.75 + sim * 100 * 0.25)));
    },
  },
  {
    id: 'formula_dynamic_additive',
    name: 'Dynamic Confidence Boost (DCB)',
    description: '75/25 base + additive conceptual bonus (+7% when sim >= 0.70 and skill >= 50%)',
    computeScore: (skill, sim) => {
      if (sim <= 0) return skill;
      const base = skill * 0.75 + sim * 100 * 0.25;
      let bonus = 0;
      if (sim >= 0.70 && skill >= 50) {
        bonus = Math.round((sim - 0.65) * 100 * 0.75); // ~7% bonus at 0.742
      }
      return Math.min(100, Math.max(0, Math.round(base + bonus)));
    },
  },
];

async function runControlledExperiment() {
  console.log('========================================================================================');
  console.log('🔬 CONTROLLED EXPERIMENT: HYBRID WEIGHTING OPTIMIZATION');
  console.log('   Comparing Baseline 85/15 vs 75/25 vs 70/30 vs Dynamic Weighting Approaches');
  console.log('========================================================================================\n');

  // Pre-load embedding model
  await getEmbeddingPipeline();

  interface PairEval {
    pair: EvaluationPair;
    skillScore: number;
    neuralSim: number;
    tfidfSim: number;
  }

  const evaluatedPairs: PairEval[] = [];

  console.log('⚡ Computing raw structured skill scores and neural embeddings for all 20 pairs...');
  for (const pair of evaluationDataset) {
    const candidateSkills = extractSkillsFromText(pair.resumeText).map((e) => ({
      name: e.skill.name,
      category: e.skill.category,
      proficiency: 4,
      confidence: e.confidence,
    }));

    const tfidfSim = computeTfIdfSimilarity(pair.resumeText, pair.jobText);
    const neuralRes = await computeSemanticOrTfIdfSimilarity(pair.resumeText, pair.jobText);
    const matchRes = matchSkillProfile(candidateSkills, pair.targetSkills, pair.resumeText, pair.jobText, neuralRes.similarity, 'all-MiniLM-L6-v2');

    evaluatedPairs.push({
      pair,
      skillScore: matchRes.skillMatchScore,
      neuralSim: neuralRes.similarity,
      tfidfSim,
    });
  }

  // Evaluate each formula
  interface ExperimentFormulaResult {
    formula: FormulaDefinition;
    scores: { pairId: string; score: number; groundTruthBinary: 0 | 1; groundTruthGraded: number; category: string }[];
    classification: ClassificationMetrics;
    mrr: number;
    pAt1: number;
    pAt3: number;
    rAt3: number;
    ndcgAt3: number;
    ndcgAt5: number;
    falsePositives: { pairId: string; category: string; score: number }[];
    falseNegatives: { pairId: string; category: string; score: number }[];
  }

  const formulaResults: ExperimentFormulaResult[] = [];
  const queryIds = Array.from(new Set(evaluationDataset.map((p) => p.queryId)));

  for (const formula of FORMULAS) {
    const scores = evaluatedPairs.map((ep) => {
      const score = formula.computeScore(ep.skillScore, ep.neuralSim);
      return {
        pairId: ep.pair.id,
        queryId: ep.pair.queryId,
        category: ep.pair.category,
        score,
        groundTruthBinary: ep.pair.groundTruthBinary,
        groundTruthGraded: ep.pair.groundTruthGraded,
      };
    });

    const cm = calculateClassificationMetrics(scores, 65);

    // Group by query for ranking metrics
    const rrs: number[] = [];
    const p1s: number[] = [];
    const p3s: number[] = [];
    const r3s: number[] = [];
    const ndcg3s: number[] = [];
    const ndcg5s: number[] = [];

    for (const qId of queryIds) {
      const qScores = scores.filter((s) => s.queryId === qId).map((s) => ({
        id: s.pairId,
        score: s.score,
        groundTruthBinary: s.groundTruthBinary,
        groundTruthGraded: s.groundTruthGraded,
      }));

      const sorted = [...qScores].sort((a, b) => b.score - a.score);

      rrs.push(calculateReciprocalRank(sorted));
      p1s.push(calculatePrecisionAtK(sorted, 1));
      p3s.push(calculatePrecisionAtK(sorted, 3));
      r3s.push(calculateRecallAtK(sorted, 3));
      ndcg3s.push(calculateNDCG(sorted, 3));
      ndcg5s.push(calculateNDCG(sorted, 5));
    }

    const avg = (arr: number[]) => parseFloat((arr.reduce((a, b) => a + b, 0) / arr.length).toFixed(4));

    const falsePositives = scores
      .filter((s) => s.score >= 65 && s.groundTruthBinary === 0)
      .map((s) => ({ pairId: s.pairId, category: s.category, score: s.score }));

    const falseNegatives = scores
      .filter((s) => s.score < 65 && s.groundTruthBinary === 1)
      .map((s) => ({ pairId: s.pairId, category: s.category, score: s.score }));

    formulaResults.push({
      formula,
      scores,
      classification: cm,
      mrr: avg(rrs),
      pAt1: avg(p1s),
      pAt3: avg(p3s),
      rAt3: avg(r3s),
      ndcgAt3: avg(ndcg3s),
      ndcgAt5: avg(ndcg5s),
      falsePositives,
      falseNegatives,
    });
  }

  // =========================================================================================
  // PRINT FORMULA COMPARISON TABLE
  // =========================================================================================
  console.log('📊 FORMULA COMPARISON TABLE (Relevance Threshold >= 65%):\n');
  console.log(
    'Formula Name                  | Prec.  | Recall | F1     | Acc.   | MRR    | nDCG@3 | nDCG@5 | TP | FP | TN | FN'
  );
  console.log(
    '------------------------------+--------+--------+--------+--------+--------+--------+--------+----+----+----+----'
  );

  for (const fr of formulaResults) {
    const c = fr.classification;
    console.log(
      `${fr.formula.name.padEnd(29)} | ${c.precision.toFixed(4)} | ${c.recall.toFixed(4)} | ${c.f1.toFixed(4)} | ${c.accuracy.toFixed(4)} | ${fr.mrr.toFixed(4)} | ${fr.ndcgAt3.toFixed(4)} | ${fr.ndcgAt5.toFixed(4)} | ${String(c.tp).padStart(2)} | ${String(c.fp).padStart(2)} | ${String(c.tn).padStart(2)} | ${String(c.fn).padStart(2)}`
    );
  }
  console.log('------------------------------+--------+--------+--------+--------+--------+--------+--------+----+----+----+----\n');

  // =========================================================================================
  // DETAILED SCORE PER PAIR ACROSS FORMULAS
  // =========================================================================================
  console.log('📋 DETAILED SCORE PER PAIR ACROSS FORMULAS:\n');
  console.log('Pair ID                 | Truth | Skill | Neural | 85/15 | 75/25 | 70/30 | Dyn Rescue | Dyn Boost');
  console.log('------------------------+-------+-------+--------+-------+-------+-------+------------+----------');

  for (const ep of evaluatedPairs) {
    const pId = ep.pair.id.padEnd(23);
    const truthStr = ep.pair.groundTruthBinary === 1 ? '1 (Rel)' : '0 (Non)';
    const skillStr = `${ep.skillScore}%`.padStart(5);
    const neuralStr = ep.neuralSim.toFixed(3);

    const s85 = FORMULAS[0].computeScore(ep.skillScore, ep.neuralSim);
    const s75 = FORMULAS[1].computeScore(ep.skillScore, ep.neuralSim);
    const s70 = FORMULAS[2].computeScore(ep.skillScore, ep.neuralSim);
    const sDsr = FORMULAS[3].computeScore(ep.skillScore, ep.neuralSim);
    const sDcb = FORMULAS[4].computeScore(ep.skillScore, ep.neuralSim);

    console.log(
      `${pId} | ${truthStr.padEnd(5)} | ${skillStr} | ${neuralStr}  | ${String(s85).padStart(3)}%  | ${String(s75).padStart(3)}%  | ${String(s70).padStart(3)}%  | ${String(sDsr).padStart(4)}%      | ${String(sDcb).padStart(4)}%`
    );
  }
  console.log('------------------------+-------+-------+--------+-------+-------+-------+------------+----------\n');

  // =========================================================================================
  // INSPECTION OF FALSE POSITIVES AND FALSE NEGATIVES
  // =========================================================================================
  console.log('🔍 IN-DEPTH INSPECTION OF FALSE POSITIVES & FALSE NEGATIVES:\n');

  for (const fr of formulaResults) {
    console.log(`📌 Formula: ${fr.formula.name} (${fr.formula.description})`);
    console.log(`   - False Positives (${fr.falsePositives.length}):`);
    if (fr.falsePositives.length === 0) {
      console.log('     None. (100% precision maintained, zero false alarms on negative/partial/hard-negative pairs)');
    } else {
      for (const fp of fr.falsePositives) {
        console.log(`     ⚠️ [${fp.pairId}] Category: ${fp.category}, Predicted Score: ${fp.score}% (Ground Truth = 0)`);
      }
    }

    console.log(`   - False Negatives (${fr.falseNegatives.length}):`);
    if (fr.falseNegatives.length === 0) {
      console.log('     None! (100% recall achieved on all qualified candidate pairs)');
    } else {
      for (const fn of fr.falseNegatives) {
        console.log(`     ⚠️ [${fn.pairId}] Category: ${fn.category}, Predicted Score: ${fn.score}% (Ground Truth = 1, Threshold = 65%)`);
      }
    }
    console.log('');
  }

  // =========================================================================================
  // THRESHOLD SENSITIVITY ANALYSIS
  // =========================================================================================
  console.log('📈 THRESHOLD SENSITIVITY ANALYSIS (Comparing Precision & Recall across Thresholds 55% to 75%):\n');
  const thresholds = [55, 60, 65, 70, 75];

  console.log('Formula               | Metric | Thresh=55% | Thresh=60% | Thresh=65% | Thresh=70% | Thresh=75%');
  console.log('----------------------+--------+------------+------------+------------+------------+-----------');

  for (const fr of formulaResults) {
    const fScores = fr.scores.map((s) => ({ score: s.score, groundTruthBinary: s.groundTruthBinary }));
    const pRow: string[] = [];
    const rRow: string[] = [];

    for (const t of thresholds) {
      const cm = calculateClassificationMetrics(fScores, t);
      pRow.push(cm.precision.toFixed(2));
      rRow.push(cm.recall.toFixed(2));
    }

    console.log(`${fr.formula.name.padEnd(21)} | Prec.  | ${pRow.join('       | ')}`);
    console.log(`${''.padEnd(21)} | Recall | ${rRow.join('       | ')}`);
    console.log('----------------------+--------+------------+------------+------------+------------+-----------');
  }

  // Save experiment report to machine-readable JSON
  const expOutputPath = path.join(__dirname, '../../experiment_results.json');
  const expResults = {
    timestamp: new Date().toISOString(),
    datasetSize: evaluationDataset.length,
    formulasTested: formulaResults.map((fr) => ({
      id: fr.formula.id,
      name: fr.formula.name,
      description: fr.formula.description,
      classification: fr.classification,
      ranking: {
        mrr: fr.mrr,
        pAt1: fr.pAt1,
        pAt3: fr.pAt3,
        rAt3: fr.rAt3,
        ndcgAt3: fr.ndcgAt3,
        ndcgAt5: fr.ndcgAt5,
      },
      falsePositives: fr.falsePositives,
      falseNegatives: fr.falseNegatives,
    })),
  };

  fs.writeFileSync(expOutputPath, JSON.stringify(expResults, null, 2), 'utf-8');
  console.log(`\n💾 Experiment results saved to: ${expOutputPath}`);
  console.log('========================================================================================\n');
}

runControlledExperiment().catch((err) => {
  console.error('Fatal controlled experiment runner error:', err);
  process.exit(1);
});
