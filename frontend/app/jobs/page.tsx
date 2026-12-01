'use client';

import React, { useState, useEffect, useMemo } from 'react';
import {
  Briefcase,
  Search,
  Sparkles,
  MapPin,
  Building,
  CheckCircle2,
  XCircle,
  Filter,
  DollarSign,
  ArrowRight,
  TrendingUp,
  Cpu,
  Layers,
  AlertCircle,
  RefreshCw,
} from 'lucide-react';
import { jobApi } from '@/lib/api';
import SkillBadge from '@/components/SkillBadge';
import XAIModal from '@/components/XAIModal';

export default function JobsPage() {
  const [jobs, setJobs] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [jobsError, setJobsError] = useState<string | null>(null);
  const [searchTerm, setSearchTerm] = useState('');
  const [selectedDomain, setSelectedDomain] = useState('all');
  const [selectedExp, setSelectedExp] = useState('all');

  // Custom JD Analyzer States
  const [customTitle, setCustomTitle] = useState('');
  const [customJD, setCustomJD] = useState('');
  const [analyzing, setAnalyzing] = useState(false);
  const [analyzeError, setAnalyzeError] = useState<string | null>(null);
  const [analyzedResult, setAnalyzedResult] = useState<any>(null);

  // XAI Modal State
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

  const loadJobs = async () => {
    try {
      setLoading(true);
      setJobsError(null);
      const res = await jobApi.getAllJobs();
      setJobs(Array.isArray(res?.jobs) ? res.jobs : []);
    } catch (err: any) {
      console.error('Failed to load jobs:', err);
      setJobsError(err?.message || 'Unable to load job postings from the server.');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadJobs();
  }, []);

  const domains = useMemo(() => {
    const list = new Set(jobs.map((j) => j.domain).filter(Boolean));
    return ['all', ...Array.from(list)];
  }, [jobs]);

  const filteredJobs = useMemo(() => {
    const query = searchTerm.trim().toLowerCase();
    return jobs.filter((j) => {
      const matchSearch =
        !query ||
        (j.title || '').toLowerCase().includes(query) ||
        (j.company || '').toLowerCase().includes(query) ||
        (j.location || '').toLowerCase().includes(query);
      const matchDomain = selectedDomain === 'all' || j.domain === selectedDomain;
      const matchExp = selectedExp === 'all' || j.experienceLevel === selectedExp;
      return matchSearch && matchDomain && matchExp;
    });
  }, [jobs, searchTerm, selectedDomain, selectedExp]);

  const handleAnalyzeCustomJD = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!customJD.trim()) return;

    setAnalyzing(true);
    setAnalyzeError(null);
    try {
      const res = await jobApi.analyzeJobDescription(customTitle || 'Custom Job Requirement', customJD);
      setAnalyzedResult(res);
    } catch (err: any) {
      console.error(err);
      setAnalyzeError(err?.message || 'Failed to analyze job description.');
    } finally {
      setAnalyzing(false);
    }
  };

  const handleLoadSampleJD = () => {
    setCustomTitle('Senior Backend Platform Engineer (Fintech)');
    setCustomJD(
      'Looking for an experienced Backend Platform Engineer with strong expertise in Node.js, Express.js, TypeScript, and SQL database design. Must have hands-on experience building scalable REST microservices, implementing Redis in-memory caching, containerizing services with Docker, and orchestrating deployments on AWS. Knowledge of PostgreSQL and JWT authentication security is highly preferred.'
    );
  };

  return (
    <div className="p-8 pl-72 space-y-8 max-w-7xl mx-auto">
      {/* Header */}
      <div className="space-y-2">
        <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-indigo-50 dark:bg-indigo-950/80 border border-indigo-200 dark:border-indigo-500/40 text-indigo-700 dark:text-indigo-200 text-xs font-semibold">
          <Sparkles className="w-3.5 h-3.5 text-cyan-500 dark:text-cyan-400" />
          <span>Job Description NLP Mining & Matching</span>
        </div>
        <h1 className="text-2xl sm:text-3xl font-black text-slate-900 dark:text-white tracking-tight">
          Job Intelligence & Compatibility Matcher
        </h1>
        <p className="text-xs sm:text-sm text-slate-600 dark:text-slate-300 font-normal leading-relaxed">
          Paste any job description to extract requirements or explore 30+ pre-seeded realistic Indian tech postings with real-time semantic compatibility.
        </p>
      </div>

      {/* Custom JD Analyzer Card */}
      <div className="p-6 rounded-2xl glass-panel border border-indigo-200 dark:border-indigo-500/20 bg-gradient-to-r from-white via-slate-50 to-indigo-50/30 dark:from-slate-900 dark:via-[#0f172a] dark:to-slate-950 space-y-5 shadow-sm dark:shadow-xl">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 border-b border-slate-200 dark:border-slate-800 pb-4">
          <div className="flex items-center gap-3">
            <div className="w-9 h-9 rounded-xl bg-gradient-to-tr from-indigo-600 to-cyan-500 flex items-center justify-center text-white font-bold shadow-md shadow-indigo-500/20">
              <Cpu className="w-5 h-5" />
            </div>
            <div>
              <h3 className="text-sm font-bold text-slate-900 dark:text-white">Live Job Description Analyzer</h3>
              <p className="text-[11px] text-slate-500 dark:text-slate-300">Extracts skills, classifies weights, and computes instant match</p>
            </div>
          </div>
          <button
            onClick={handleLoadSampleJD}
            className="px-3 py-1.5 rounded-lg bg-slate-100 hover:bg-slate-200 dark:bg-slate-800 dark:hover:bg-slate-700 text-xs text-slate-800 dark:text-slate-200 font-bold transition-colors flex items-center gap-1.5 self-start border border-slate-200 dark:border-slate-700 shadow-xs"
          >
            <Sparkles className="w-3.5 h-3.5 text-amber-500 dark:text-amber-400" />
            <span>Load Sample JD</span>
          </button>
        </div>

        <form onSubmit={handleAnalyzeCustomJD} className="space-y-4">
          <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
            <div className="md:col-span-1">
              <input
                type="text"
                value={customTitle}
                onChange={(e) => setCustomTitle(e.target.value)}
                placeholder="Job Title (e.g. Backend Engineer)"
                className="w-full p-2.5 bg-white dark:bg-slate-900/90 border border-slate-300 dark:border-slate-700 rounded-xl text-xs text-slate-900 dark:text-slate-100 placeholder-slate-400 dark:placeholder-slate-400 focus:outline-none focus:border-indigo-500 shadow-sm"
              />
            </div>
            <div className="md:col-span-2">
              <textarea
                rows={3}
                value={customJD}
                onChange={(e) => setCustomJD(e.target.value)}
                placeholder="Paste full job description text here..."
                className="w-full p-2.5 bg-white dark:bg-slate-900/90 border border-slate-300 dark:border-slate-700 rounded-xl text-xs text-slate-900 dark:text-slate-100 placeholder-slate-400 dark:placeholder-slate-400 focus:outline-none focus:border-indigo-500 font-mono leading-relaxed shadow-sm"
              />
            </div>
          </div>

          <button
            type="submit"
            disabled={!customJD.trim() || analyzing}
            className="px-5 py-2.5 rounded-xl bg-gradient-to-r from-indigo-600 to-cyan-500 hover:from-indigo-500 hover:to-cyan-400 text-white text-xs font-bold transition-all disabled:opacity-50 flex items-center gap-2 shadow-lg shadow-indigo-600/25 active:scale-95"
          >
            <Sparkles className="w-3.5 h-3.5" />
            <span>{analyzing ? 'Extracting & Matching...' : 'Analyze Job Requirements'}</span>
          </button>

          {analyzeError && (
            <div className="p-3 rounded-lg bg-rose-50 dark:bg-rose-950/40 border border-rose-200 dark:border-rose-500/40 text-rose-700 dark:text-rose-300 text-xs flex items-center gap-2">
              <AlertCircle className="w-4 h-4 shrink-0" />
              <span>{analyzeError}</span>
            </div>
          )}
        </form>

        {/* Analyzed Custom Result Drawer */}
        {analyzedResult && (
          <div className="mt-4 p-5 rounded-xl bg-slate-50 dark:bg-slate-950/80 border border-slate-200 dark:border-slate-800 space-y-4 animate-in fade-in">
            <div className="flex items-center justify-between">
              <div>
                <span className="text-[10px] font-bold text-cyan-600 dark:text-cyan-400 uppercase tracking-wider">
                  Analysis Outcome
                </span>
                <h4 className="text-sm font-bold text-slate-900 dark:text-white">
                  {analyzedResult.analyzedRole.title} ({analyzedResult.analyzedRole.experienceLevel} Level)
                </h4>
              </div>

              {analyzedResult.matchResult && (
                <div className="flex items-center gap-3">
                  <div className="text-right">
                    <div className="text-xl font-black text-indigo-600 dark:text-indigo-400">
                      {analyzedResult.matchResult.overallScore}%
                    </div>
                    <div className="text-[10px] text-slate-600 dark:text-slate-300 font-semibold uppercase">Profile Compatibility</div>
                  </div>
                  {analyzedResult.explanation && (
                    <button
                      onClick={() =>
                        setXaiModal({
                          isOpen: true,
                          title: analyzedResult.analyzedRole.title,
                          score: analyzedResult.matchResult.overallScore,
                          explanation: analyzedResult.explanation,
                        })
                      }
                      className="px-3 py-1.5 rounded-lg bg-indigo-50 dark:bg-indigo-950 border border-indigo-200 dark:border-indigo-500/30 text-indigo-700 dark:text-indigo-200 text-xs font-bold hover:bg-indigo-100 dark:hover:bg-indigo-900"
                    >
                      Why this score? (XAI)
                    </button>
                  )}
                </div>
              )}
            </div>

            <div className="space-y-2">
              <div className="flex flex-wrap items-center gap-1.5">
                <span className="text-xs font-bold text-emerald-700 dark:text-emerald-300 mr-1">Required Skills:</span>
                {analyzedResult.skills.required.map((s: string) => (
                  <SkillBadge key={s} name={s} status="matched" size="sm" />
                ))}
              </div>

              {analyzedResult.skills.preferred.length > 0 && (
                <div className="flex flex-wrap items-center gap-1.5">
                  <span className="text-xs font-bold text-cyan-700 dark:text-cyan-300 mr-1">Preferred Skills:</span>
                  {analyzedResult.skills.preferred.map((s: string) => (
                    <SkillBadge key={s} name={s} status="partially_matched" size="sm" />
                  ))}
                </div>
              )}
            </div>
          </div>
        )}
      </div>

      {/* Catalog Search and Filters */}
      <div className="flex flex-wrap items-center justify-between gap-4 p-4 rounded-xl glass-panel border border-slate-200 dark:border-slate-800 shadow-xs">
        <div className="relative flex-1 min-w-[260px]">
          <Search className="w-4 h-4 absolute left-3.5 top-1/2 -translate-y-1/2 text-slate-400" />
          <input
            type="text"
            placeholder="Search roles, companies (e.g. Swiggy, Razorpay, Flipkart, TCS)..."
            value={searchTerm}
            onChange={(e) => setSearchTerm(e.target.value)}
            className="w-full pl-10 pr-3.5 py-2 bg-white dark:bg-slate-900/90 border border-slate-300 dark:border-slate-700 rounded-lg text-xs text-slate-900 dark:text-slate-100 placeholder-slate-400 dark:placeholder-slate-400 focus:outline-none focus:border-indigo-500 shadow-sm"
          />
        </div>

        <div className="flex items-center gap-3">
          <select
            value={selectedDomain}
            onChange={(e) => setSelectedDomain(e.target.value)}
            className="bg-white dark:bg-slate-900 border border-slate-300 dark:border-slate-700 rounded-lg px-3 py-2 text-xs font-medium text-slate-800 dark:text-slate-200 focus:outline-none focus:border-indigo-500 shadow-sm"
          >
            {domains.map((d) => (
              <option key={d} value={d}>
                {d === 'all' ? 'All Domains' : d}
              </option>
            ))}
          </select>

          <select
            value={selectedExp}
            onChange={(e) => setSelectedExp(e.target.value)}
            className="bg-white dark:bg-slate-900 border border-slate-300 dark:border-slate-700 rounded-lg px-3 py-2 text-xs font-medium text-slate-800 dark:text-slate-200 focus:outline-none focus:border-indigo-500 shadow-sm"
          >
            <option value="all">All Experience Levels</option>
            <option value="Entry">Entry Level</option>
            <option value="Mid">Mid Level</option>
            <option value="Senior">Senior Level</option>
          </select>
        </div>
      </div>

      {/* Job Catalog Grid */}
      {loading ? (
        <div className="p-10 rounded-2xl glass-panel border border-slate-200 dark:border-slate-800 flex items-center justify-center gap-3 text-xs text-slate-600 dark:text-slate-300">
          <RefreshCw className="w-4 h-4 animate-spin text-indigo-500" />
          <span>Loading job postings from PostgreSQL...</span>
        </div>
      ) : jobsError ? (
        <div className="p-6 rounded-2xl bg-rose-50 dark:bg-rose-950/30 border border-rose-200 dark:border-rose-500/40 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div className="flex items-start gap-3 text-rose-700 dark:text-rose-300">
            <AlertCircle className="w-5 h-5 shrink-0 mt-0.5" />
            <div className="space-y-1">
              <div className="text-sm font-bold">Failed to Load Job Listings</div>
              <p className="text-xs">{jobsError}</p>
            </div>
          </div>
          <button
            onClick={loadJobs}
            className="px-4 py-2 rounded-lg bg-rose-600 hover:bg-rose-500 text-white text-xs font-bold transition-colors flex items-center gap-1.5 self-start sm:self-auto"
          >
            <RefreshCw className="w-3.5 h-3.5" />
            <span>Retry</span>
          </button>
        </div>
      ) : filteredJobs.length === 0 ? (
        <div className="p-10 rounded-2xl glass-panel border border-slate-200 dark:border-slate-800 text-center space-y-3">
          <Briefcase className="w-8 h-8 text-slate-400 mx-auto" />
          <div className="text-sm font-bold text-slate-800 dark:text-slate-200">
            {jobs.length === 0 ? 'No job postings found' : 'No job postings match your current filters'}
          </div>
          <p className="text-xs text-slate-500 dark:text-slate-400">
            {jobs.length === 0
              ? 'No job records were returned by the backend catalog.'
              : 'Try clearing your search query or resetting the domain and experience filters.'}
          </p>
          {jobs.length > 0 && (
            <button
              onClick={() => {
                setSearchTerm('');
                setSelectedDomain('all');
                setSelectedExp('all');
              }}
              className="px-4 py-2 rounded-lg bg-indigo-600 hover:bg-indigo-500 text-white text-xs font-bold transition-colors"
            >
              Reset Filters
            </button>
          )}
        </div>
      ) : (
        <div className="space-y-4">
          <div className="text-xs text-slate-500 dark:text-slate-400 font-medium">
            Showing {filteredJobs.length} of {jobs.length} job postings
          </div>
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
            {filteredJobs.map((job) => (
              <div
                key={job.id}
                className="p-5 rounded-2xl glass-panel glass-panel-hover border border-slate-200 dark:border-slate-700/80 dark:bg-slate-900/80 flex flex-col justify-between space-y-4 shadow-sm dark:shadow-xl"
              >
                <div className="space-y-3">
                  <div className="flex items-start justify-between gap-2">
                    <div>
                      <h3 className="text-base font-bold text-slate-900 dark:text-white line-clamp-1">{job.title}</h3>
                      <div className="text-xs text-indigo-600 dark:text-indigo-400 font-bold flex items-center gap-1 mt-0.5">
                        <Building className="w-3.5 h-3.5" />
                        <span>{job.company}</span>
                      </div>
                    </div>

                    {job.compatibilityScore !== null && job.compatibilityScore !== undefined && (
                      <div className="text-right shrink-0">
                        <span
                          className={`text-xs font-bold px-2.5 py-1 rounded-lg border ${
                            job.compatibilityScore >= 75
                              ? 'bg-emerald-50 dark:bg-emerald-950/70 border-emerald-300 dark:border-emerald-500/50 text-emerald-800 dark:text-emerald-200'
                              : job.compatibilityScore >= 50
                              ? 'bg-amber-50 dark:bg-amber-950/70 border-amber-300 dark:border-amber-500/50 text-amber-800 dark:text-amber-200'
                              : 'bg-rose-50 dark:bg-rose-950/70 border-rose-300 dark:border-rose-500/50 text-rose-800 dark:text-rose-200'
                          }`}
                        >
                          {job.compatibilityScore}% Match
                        </span>
                      </div>
                    )}
                  </div>

                  <div className="flex flex-wrap items-center gap-2 text-xs text-slate-600 dark:text-slate-300">
                    <span className="flex items-center gap-1">
                      <MapPin className="w-3.5 h-3.5 text-indigo-500 dark:text-indigo-400" />
                      <span>{job.location}</span>
                    </span>
                    <span>•</span>
                    <span className="text-slate-800 dark:text-slate-200 font-semibold">{job.experienceLevel} Level</span>
                  </div>

                  <p className="text-xs text-slate-600 dark:text-slate-300 line-clamp-3 leading-relaxed font-normal">{job.description}</p>

                  {/* Skills required */}
                  <div className="space-y-1.5 pt-2 border-t border-slate-200 dark:border-slate-800">
                    <div className="text-[10px] text-slate-600 dark:text-slate-300 font-bold uppercase tracking-wider">Required Skills:</div>
                    <div className="flex flex-wrap gap-1">
                      {(job.skills?.required || []).map((s: string) => (
                        <SkillBadge key={s} name={s} status="neutral" size="sm" />
                      ))}
                    </div>
                  </div>
                </div>

                <div className="pt-3 border-t border-slate-200 dark:border-slate-800/80 flex items-center justify-between text-xs">
                  <span className="text-xs font-bold text-slate-900 dark:text-emerald-300 font-mono">
                    {job.salaryRange || 'Competitive'}
                  </span>
                  <span className="text-[11px] text-indigo-600 dark:text-indigo-300 font-bold bg-indigo-50 dark:bg-indigo-950/80 px-2 py-0.5 rounded-md border border-indigo-200 dark:border-indigo-500/30">
                    Live Opportunity
                  </span>
                </div>
              </div>
            ))}
          </div>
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
