'use client';

import React, { useState, useEffect } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import {
  TrendingUp,
  Sparkles,
  ChevronRight,
  ShieldCheck,
  CheckCircle2,
  AlertTriangle,
  Milestone,
  DollarSign,
  Cpu,
  Layers,
  ArrowRight,
  AlertCircle,
  RefreshCw,
  Upload,
} from 'lucide-react';
import { careerApi, ApiError } from '@/lib/api';
import { useAuth } from '@/components/AuthProvider';
import AuthGuard from '@/components/AuthGuard';
import SkillBadge from '@/components/SkillBadge';
import XAIModal from '@/components/XAIModal';

export default function CareersPage() {
  return (
    <AuthGuard
      title="AI Career Intelligence & Matching"
      description="Sign in to evaluate your verified skills portfolio against high-paying career paths with explainable AI attribution weights."
      featureBadge="Career Matches"
    >
      <CareersContent />
    </AuthGuard>
  );
}

function CareersContent() {
  const router = useRouter();
  const { isAuthenticated } = useAuth();
  const [recommendations, setRecommendations] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [xaiModal, setXaiModal] = useState<{
    isOpen: boolean;
    title: string;
    score: number;
    explanation: any;
  }>({
    isOpen: false,
    title: '',
    score: 0,
    explanation: null,
  });

  const loadCareers = async () => {
    if (!isAuthenticated) {
      setLoading(false);
      return;
    }
    try {
      setLoading(true);
      setError(null);
      const res = await careerApi.getRecommendations();
      setRecommendations(Array.isArray(res?.recommendations) ? res.recommendations : []);
    } catch (err: any) {
      if (err instanceof ApiError && err.status === 401) {
        // Handled by auth expired event
      } else {
        console.error('Failed to load career recommendations:', err);
        setError(err?.message || 'Unable to load career recommendations from the server.');
      }
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadCareers();
  }, [isAuthenticated]);

  return (
    <div className="p-4 sm:p-6 md:p-8 pl-4 sm:pl-6 md:pl-72 space-y-8 max-w-7xl mx-auto">
      {/* Header */}
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 pt-2 md:pt-0">
        <div className="space-y-2">
          <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-indigo-50 dark:bg-indigo-950/80 border border-indigo-200 dark:border-indigo-500/40 text-indigo-700 dark:text-indigo-200 text-xs font-semibold">
            <Sparkles className="w-3.5 h-3.5 text-cyan-500 dark:text-cyan-400" />
            <span>Multi-Factor AI Career Matching</span>
          </div>
          <h1 className="text-2xl sm:text-3xl font-black text-slate-900 dark:text-white tracking-tight">
            Career Intelligence & Trajectories
          </h1>
          <p className="text-xs sm:text-sm text-slate-600 dark:text-slate-300 font-normal max-w-2xl leading-relaxed">
            Ranked career recommendations evaluated against your verified skills, projects, and GitHub repository proof.
          </p>
        </div>

        <Link
          href="/simulator"
          className="px-4 py-2.5 rounded-xl bg-gradient-to-r from-indigo-600 to-cyan-500 hover:from-indigo-500 hover:to-cyan-400 hover:scale-[1.02] active:scale-[0.98] transition-all text-white text-xs font-bold shadow-lg shadow-indigo-600/25 flex items-center gap-2 self-start md:self-auto shrink-0"
        >
          <Sparkles className="w-4 h-4 text-cyan-200" />
          <span>Launch What-If Simulator</span>
        </Link>
      </div>

      {loading ? (
        <div className="p-12 rounded-2xl glass-panel border border-slate-200 dark:border-slate-800 flex flex-col items-center justify-center gap-3 min-h-[40vh]">
          <div className="w-9 h-9 border-3 border-indigo-500 border-t-transparent rounded-full animate-spin" />
          <p className="text-xs text-slate-600 dark:text-slate-300 font-medium">
            Evaluating career trajectories against your verified skills...
          </p>
        </div>
      ) : error ? (
        <div className="p-6 rounded-2xl bg-rose-50 dark:bg-rose-950/30 border border-rose-200 dark:border-rose-500/40 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div className="flex items-start gap-3 text-rose-700 dark:text-rose-300">
            <AlertCircle className="w-5 h-5 shrink-0 mt-0.5" />
            <div className="space-y-1">
              <div className="text-sm font-bold">Failed to Load Career Recommendations</div>
              <p className="text-xs">{error}</p>
            </div>
          </div>
          <button
            onClick={loadCareers}
            className="px-4 py-2 rounded-lg bg-rose-600 hover:bg-rose-500 text-white text-xs font-bold transition-colors flex items-center gap-1.5 self-start sm:self-auto"
          >
            <RefreshCw className="w-3.5 h-3.5" />
            <span>Retry</span>
          </button>
        </div>
      ) : recommendations.length === 0 ? (
        <div className="p-10 rounded-2xl glass-panel border border-slate-200 dark:border-slate-800 text-center space-y-4">
          <TrendingUp className="w-9 h-9 text-indigo-500 dark:text-indigo-400 mx-auto" />
          <div className="space-y-1">
            <h2 className="text-base font-bold text-slate-900 dark:text-white">
              No Career Recommendations Available Yet
            </h2>
            <p className="text-xs text-slate-600 dark:text-slate-400 max-w-md mx-auto">
              Upload your resume or add verified skills so the Career Intelligence engine can evaluate compatibility across career paths.
            </p>
          </div>
          <div className="flex flex-wrap items-center justify-center gap-3 pt-1">
            <Link
              href="/resume"
              className="px-4 py-2 rounded-xl bg-gradient-to-r from-indigo-600 to-cyan-500 hover:from-indigo-500 hover:to-cyan-400 text-white text-xs font-bold flex items-center gap-1.5 shadow-md"
            >
              <Upload className="w-3.5 h-3.5" />
              <span>Upload Resume</span>
            </Link>
            <button
              onClick={loadCareers}
              className="px-4 py-2 rounded-xl bg-slate-100 hover:bg-slate-200 dark:bg-slate-800 dark:hover:bg-slate-700 text-slate-800 dark:text-slate-200 text-xs font-bold flex items-center gap-1.5 border border-slate-200 dark:border-slate-700"
            >
              <RefreshCw className="w-3.5 h-3.5" />
              <span>Refresh</span>
            </button>
          </div>
        </div>
      ) : (
        <div className="space-y-6">
          {recommendations.every((r) => (r.matchedSkills?.length || 0) === 0) && (
            <div className="p-4 rounded-xl bg-amber-50 dark:bg-amber-950/30 border border-amber-200 dark:border-amber-500/40 flex flex-col sm:flex-row sm:items-center justify-between gap-3 text-xs text-amber-800 dark:text-amber-200">
              <span>
                You don&apos;t have any verified skills yet. Upload a resume or analyze your GitHub profile to personalize your match scores.
              </span>
              <Link
                href="/resume"
                className="px-3 py-1.5 rounded-lg bg-amber-600 hover:bg-amber-500 text-white font-bold shrink-0 self-start sm:self-auto"
              >
                Upload Resume
              </Link>
            </div>
          )}

          {recommendations.map((rec, index) => (
            <div
              key={rec.careerId}
              className="p-5 sm:p-6 rounded-2xl glass-panel glass-panel-hover border border-slate-200 dark:border-slate-700/80 dark:bg-slate-900/80 space-y-5 shadow-sm dark:shadow-xl"
            >
              {/* Top Header */}
              <div className="flex flex-col sm:flex-row sm:items-start justify-between gap-4">
                <div className="space-y-2 flex-1">
                  <div className="flex flex-wrap items-center gap-2.5">
                    <span className="w-7 h-7 rounded-full bg-indigo-100 dark:bg-indigo-500/20 border border-indigo-300 dark:border-indigo-500/50 text-indigo-700 dark:text-indigo-200 flex items-center justify-center text-xs font-extrabold shrink-0">
                      #{index + 1}
                    </span>
                    <h2 className="text-lg sm:text-xl font-extrabold text-slate-900 dark:text-white tracking-tight">
                      {rec.careerName}
                    </h2>
                    <span className="text-xs bg-slate-100 dark:bg-slate-800 text-slate-700 dark:text-slate-200 px-2.5 py-0.5 rounded-full border border-slate-200 dark:border-slate-700 font-semibold">
                      {rec.domain}
                    </span>
                  </div>
                  <p className="text-xs sm:text-sm text-slate-600 dark:text-slate-300 leading-relaxed max-w-3xl font-normal">
                    {rec.description}
                  </p>
                </div>

                {/* Compatibility Score Widget */}
                <div className="flex sm:flex-col items-center sm:items-end justify-between sm:justify-center gap-1 px-4 py-3 sm:px-3 sm:py-2 rounded-xl bg-slate-100 dark:bg-slate-800/80 sm:bg-transparent border sm:border-0 border-slate-200 dark:border-slate-700 shrink-0">
                  <div className="text-2xl sm:text-3xl font-black text-indigo-600 dark:text-indigo-400 tracking-tight">
                    {rec.compatibilityScore}%
                  </div>
                  <div className="text-[11px] sm:text-xs text-slate-600 dark:text-slate-300 font-semibold tracking-wide uppercase sm:text-right">
                    Profile Compatibility
                  </div>
                </div>
              </div>

              {/* Skills Analysis */}
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4 pt-3 border-t border-slate-200 dark:border-slate-800">
                {/* Matched Competencies */}
                <div className="space-y-2.5 p-4 rounded-xl bg-emerald-50/70 dark:bg-emerald-950/30 border border-emerald-200/80 dark:border-emerald-500/30">
                  <div className="text-xs font-bold text-emerald-800 dark:text-emerald-300 flex items-center gap-1.5 uppercase tracking-wider">
                    <CheckCircle2 className="w-4 h-4 text-emerald-600 dark:text-emerald-400" />
                    <span>Matched Competencies ({(rec.matchedSkills || []).length})</span>
                  </div>
                  <div className="flex flex-wrap gap-1.5">
                    {(rec.matchedSkills || []).length > 0 ? (
                      (rec.matchedSkills || []).map((m: string) => (
                        <SkillBadge key={m} name={m} status="matched" size="sm" />
                      ))
                    ) : (
                      <span className="text-xs text-slate-500 dark:text-slate-400">
                        No matching verified skills yet
                      </span>
                    )}
                  </div>
                </div>

                {/* Competency Gaps */}
                <div className="space-y-2.5 p-4 rounded-xl bg-rose-50/70 dark:bg-rose-950/30 border border-rose-200/80 dark:border-rose-500/30">
                  <div className="text-xs font-bold text-rose-800 dark:text-rose-300 flex items-center gap-1.5 uppercase tracking-wider">
                    <AlertTriangle className="w-4 h-4 text-rose-600 dark:text-rose-400" />
                    <span>Competency Gaps to Target ({(rec.missingSkills || []).length})</span>
                  </div>
                  <div className="flex flex-wrap gap-1.5">
                    {(rec.missingSkills || []).length > 0 ? (
                      (rec.missingSkills || []).map((m: string) => (
                        <SkillBadge key={m} name={m} status="missing" size="sm" />
                      ))
                    ) : (
                      <span className="text-xs font-semibold text-emerald-700 dark:text-emerald-300 flex items-center gap-1">
                        <CheckCircle2 className="w-3.5 h-3.5 text-emerald-500" />
                        All core competencies fulfilled!
                      </span>
                    )}
                  </div>
                </div>
              </div>

              {/* Footer & Actions */}
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 pt-3 border-t border-slate-200 dark:border-slate-800 text-xs">
                <div className="flex flex-wrap items-center gap-2">
                  <span className="text-slate-600 dark:text-slate-300 font-medium">Industry Salary Range:</span>
                  <span className="text-slate-900 dark:text-emerald-300 font-bold font-mono px-2.5 py-1 rounded-lg bg-slate-100 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 tracking-tight">
                    {rec.averageSalary || 'Competitive'}
                  </span>
                </div>

                <div className="flex items-center gap-2.5">
                  <button
                    onClick={() =>
                      setXaiModal({
                        isOpen: true,
                        title: rec.careerName,
                        score: rec.compatibilityScore,
                        explanation: rec.explanation,
                      })
                    }
                    className="px-3.5 py-2 rounded-xl bg-indigo-50 hover:bg-indigo-100 dark:bg-indigo-950/90 dark:hover:bg-indigo-900 border border-indigo-200 dark:border-indigo-500/40 text-indigo-700 dark:text-indigo-200 font-bold transition-all flex items-center gap-1.5 shadow-sm active:scale-95"
                  >
                    <Sparkles className="w-3.5 h-3.5 text-cyan-600 dark:text-cyan-400" />
                    <span>Explainable AI (XAI)</span>
                  </button>

                  <Link
                    href={`/roadmap?careerId=${rec.careerId}`}
                    className="px-4 py-2 rounded-xl bg-gradient-to-r from-indigo-600 to-cyan-500 hover:from-indigo-500 hover:to-cyan-400 text-white font-bold transition-all shadow-md shadow-indigo-600/25 flex items-center gap-1.5 active:scale-95"
                  >
                    <Milestone className="w-3.5 h-3.5 text-white" />
                    <span>Generate Adaptive Roadmap</span>
                  </Link>
                </div>
              </div>
            </div>
          ))}
        </div>
      )}

      {/* XAI Modal */}
      <XAIModal
        isOpen={xaiModal.isOpen}
        onClose={() => setXaiModal({ ...xaiModal, isOpen: false })}
        title={xaiModal.title}
        score={xaiModal.score}
        explanation={xaiModal.explanation}
      />
    </div>
  );
}
