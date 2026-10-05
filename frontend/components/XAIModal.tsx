'use client';

import React from 'react';
import { X, CheckCircle2, AlertTriangle, Cpu, Scale } from 'lucide-react';

interface XAIModalProps {
  isOpen: boolean;
  onClose: () => void;
  title: string;
  score: number;
  explanation: {
    overallScore?: number;
    summary: string;
    positiveFactors: { factor: string; impact: string; evidence: string }[];
    negativeFactors: { factor: string; impact: string; recommendation: string }[];
    breakdown?: {
      coreSkillsEarned: number;
      projectEvidenceBonus: number;
      gitHubEvidenceBonus: number;
      missingSkillsPenalty: number;
    };
    transparencyFormula?: string;
  } | null;
}

export default function XAIModal({ isOpen, onClose, title, score, explanation }: XAIModalProps) {
  if (!isOpen || !explanation) return null;

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/60 dark:bg-black/80 backdrop-blur-md animate-in fade-in duration-200">
      <div className="relative w-full max-w-2xl bg-card text-foreground border border-border rounded-2xl shadow-2xl overflow-hidden flex flex-col max-h-[90vh]">
        {/* Header */}
        <div className="p-5 border-b border-border bg-muted/40 flex items-center justify-between">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-xl bg-indigo-500/10 border border-indigo-500/20 flex items-center justify-center text-indigo-600 dark:text-indigo-400">
              <Cpu className="w-5 h-5" />
            </div>
            <div>
              <div className="flex items-center gap-2">
                <h3 className="text-base font-bold text-foreground">Explainable AI (XAI) Reasoning</h3>
                <span className="text-[11px] bg-indigo-50 dark:bg-indigo-950 text-indigo-700 dark:text-indigo-300 border border-indigo-200 dark:border-indigo-500/30 px-2 py-0.5 rounded-full font-semibold">
                  Transparent Model
                </span>
              </div>
              <p className="text-xs text-muted-foreground">Attribution breakdown for {title}</p>
            </div>
          </div>
          <button
            onClick={onClose}
            className="p-1.5 text-muted-foreground hover:text-foreground rounded-lg hover:bg-muted transition-colors"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Modal Body */}
        <div className="p-6 overflow-y-auto space-y-6">
          {/* Executive Summary Card */}
          <div className="p-4 rounded-xl bg-gradient-to-r from-indigo-50 dark:from-indigo-950/40 via-card to-cyan-50 dark:to-cyan-950/30 border border-indigo-500/20 flex items-center gap-4">
            <div className="relative flex items-center justify-center w-16 h-16 rounded-full bg-indigo-500/10 border-2 border-indigo-500 text-indigo-600 dark:text-white font-extrabold text-xl shadow-lg shadow-indigo-500/20">
              {score}%
            </div>
            <div className="flex-1">
              <div className="text-xs font-semibold text-cyan-600 dark:text-cyan-400 uppercase tracking-wider mb-1">
                AI Compatibility Evaluation
              </div>
              <p className="text-xs text-foreground/90 leading-relaxed">{explanation.summary}</p>
            </div>
          </div>

          {/* Positive Attribution Factors */}
          <div className="space-y-2.5">
            <div className="flex items-center gap-2 text-xs font-bold text-emerald-600 dark:text-emerald-400 uppercase tracking-wider">
              <CheckCircle2 className="w-4 h-4" />
              <span>Positive Feature Contributions</span>
            </div>
            <div className="space-y-2">
              {explanation.positiveFactors.map((pos, idx) => (
                <div
                  key={idx}
                  className="p-3.5 rounded-xl bg-emerald-500/10 border border-emerald-500/30 flex items-start justify-between gap-3 text-xs"
                >
                  <div className="space-y-0.5">
                    <div className="font-bold text-slate-900 dark:text-slate-100">{pos.factor}</div>
                    <div className="text-slate-600 dark:text-slate-300 text-[11px] leading-relaxed">{pos.evidence}</div>
                  </div>
                  <span className="font-bold text-emerald-800 dark:text-emerald-200 bg-emerald-500/20 px-2.5 py-1 rounded-lg border border-emerald-500/30 whitespace-nowrap shrink-0">
                    {pos.impact}
                  </span>
                </div>
              ))}
            </div>
          </div>

          {/* Negative Attribution Factors (Gaps) */}
          {explanation.negativeFactors.length > 0 && (
            <div className="space-y-2.5">
              <div className="flex items-center gap-2 text-xs font-bold text-rose-700 dark:text-rose-400 uppercase tracking-wider">
                <AlertTriangle className="w-4 h-4" />
                <span>Identified Skill Competency Gaps</span>
              </div>
              <div className="space-y-2">
                {explanation.negativeFactors.map((neg, idx) => (
                  <div
                    key={idx}
                    className="p-3.5 rounded-xl bg-rose-500/10 border border-rose-500/30 flex items-start justify-between gap-3 text-xs"
                  >
                    <div className="space-y-0.5">
                      <div className="font-bold text-slate-900 dark:text-slate-100">{neg.factor}</div>
                      <div className="text-slate-600 dark:text-slate-300 text-[11px] leading-relaxed">{neg.recommendation}</div>
                    </div>
                    <span className="font-bold text-rose-800 dark:text-rose-200 bg-rose-500/20 px-2.5 py-1 rounded-lg border border-rose-500/30 whitespace-nowrap shrink-0">
                      {neg.impact}
                    </span>
                  </div>
                ))}
              </div>
            </div>
          )}

          {/* Transparent Scoring Formula */}
          <div className="p-4 rounded-xl bg-muted/40 border border-border space-y-2">
            <div className="flex items-center gap-2 text-xs font-semibold text-foreground">
              <Scale className="w-4 h-4 text-indigo-500 dark:text-indigo-400" />
              <span>Scoring Weight Mathematical Formula</span>
            </div>
            <code className="block p-2.5 rounded bg-card text-[11px] font-mono text-cyan-600 dark:text-cyan-300 border border-border break-all">
              {explanation.transparencyFormula ||
                'Compatibility = (Weighted_Skill_Match * 0.85) + (TF-IDF_Semantic_Similarity * 0.15)'}
            </code>
          </div>
        </div>

        {/* Footer */}
        <div className="p-4 border-t border-border bg-muted/40 flex justify-end">
          <button
            onClick={onClose}
            className="px-4 py-2 bg-card hover:bg-muted border border-border text-foreground text-xs font-semibold rounded-lg transition-colors"
          >
            Close Explanation
          </button>
        </div>
      </div>
    </div>
  );
}
