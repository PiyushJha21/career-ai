'use client';

import React, { useState, useEffect } from 'react';
import {
  Search,
  CheckCircle2,
  ShieldCheck,
  AlertCircle,
  Code,
  Star,
  GitBranch,
  RefreshCw,
  ExternalLink,
  Sparkles,
  Layers,
} from 'lucide-react';
import GithubIcon from '@/components/GithubIcon';
import { ResponsiveContainer, BarChart, Bar, XAxis, YAxis, Tooltip, Cell } from 'recharts';
import { githubApi, ApiError } from '@/lib/api';
import { useAuth } from '@/components/AuthProvider';
import AuthGuard from '@/components/AuthGuard';
import SkillBadge from '@/components/SkillBadge';
import { useTheme } from 'next-themes';

export default function GitHubEvidencePage() {
  return (
    <AuthGuard
      title="GitHub Skill Evidence Verifier"
      description="Sign in to analyze public GitHub repositories, scan programming languages and commit proofs, and link empirical evidence to your AI candidate profile."
      featureBadge="GitHub Empirical Proof"
    >
      <GitHubEvidenceContent />
    </AuthGuard>
  );
}

function GitHubEvidenceContent() {
  const { isAuthenticated } = useAuth();
  const [username, setUsername] = useState('piyushkumarjha');
  const [loading, setLoading] = useState(false);
  const [profileData, setProfileData] = useState<any>(null);
  const [error, setError] = useState<string | null>(null);
  const { resolvedTheme } = useTheme();
  const isDark = resolvedTheme !== 'light';

  useEffect(() => {
    let isMounted = true;
    async function loadStored() {
      if (!isAuthenticated) return;
      try {
        const res = await githubApi.getStoredProfile();
        if (res?.profile && isMounted) {
          setProfileData(res);
          setUsername(res.profile.username || 'piyushkumarjha');
        }
      } catch (err: any) {
        // Handled gracefully
      }
    }
    loadStored();
    return () => {
      isMounted = false;
    };
  }, [isAuthenticated]);

  const handleAnalyze = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!username.trim()) return;

    setLoading(true);
    setError(null);

    try {
      const res = await githubApi.analyzeProfile(username);
      setProfileData({
        profile: {
          username: res.data.username,
          avatar_url: res.data.avatarUrl,
          profile_url: res.data.profileUrl,
          total_repos: res.data.totalRepos,
          total_stars: res.data.totalStars,
          topLanguages: res.data.topLanguages,
          dataSource: res.data.dataSource,
          data_source: res.data.dataSource,
          analyzed_at: res.data.analyzedAt,
          isLive: res.data.isLive,
          isCached: res.data.isCached,
          isDemo: res.data.isDemo,
          isRateLimited: res.data.isRateLimited,
          rateLimit: res.data.rateLimit,
          notice: res.data.notice,
        },
        evidences: res.data.evidences.map((ev: any, idx: number) => ({
          id: idx,
          skill_name: ev.skillName,
          evidence: ev.evidence,
          confidence: ev.confidence,
        })),
      });
      setError(null);
    } catch (err: any) {
      setError(err.message || 'GitHub analysis failed');
    } finally {
      setLoading(false);
    }
  };

  const chartData = React.useMemo(() => {
    if (!profileData?.profile?.topLanguages) return [];
    return Object.entries(profileData.profile.topLanguages).map(([lang, pct]) => ({
      language: lang,
      percentage: pct,
    }));
  }, [profileData]);

  const COLORS = ['#3b82f6', '#06b6d4', '#8b5cf6', '#10b981', '#f59e0b', '#ec4899'];

  return (
    <div className="p-8 pl-72 space-y-8 max-w-7xl mx-auto">
      {/* Header */}
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 pt-2 md:pt-0">
        <div className="space-y-2">
          <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-indigo-50 dark:bg-indigo-950/80 border border-indigo-200 dark:border-indigo-500/40 text-indigo-700 dark:text-indigo-200 text-xs font-semibold">
            <GithubIcon className="w-3.5 h-3.5 text-cyan-500 dark:text-cyan-400" />
            <span>Public Repository Evidence Mining</span>
          </div>
          <h1 className="text-2xl sm:text-3xl font-black text-slate-900 dark:text-white tracking-tight">
            GitHub Source Code Intelligence
          </h1>
          <p className="text-xs sm:text-sm text-slate-600 dark:text-slate-300 font-normal leading-relaxed">
            Corroborate claimed competencies with real repository language distributions, commit activity, and framework patterns.
          </p>
        </div>
      </div>

      {/* Input Analyzer Form */}
      <div className="p-6 rounded-2xl glass-panel border border-slate-200 dark:border-slate-800 space-y-4 shadow-sm dark:shadow-xl">
        <form onSubmit={handleAnalyze} className="flex flex-col sm:flex-row items-center gap-3">
          <div className="relative flex-1 w-full">
            <GithubIcon className="w-4 h-4 absolute left-3.5 top-1/2 -translate-y-1/2 text-slate-400" />
            <input
              type="text"
              value={username}
              onChange={(e) => setUsername(e.target.value)}
              placeholder="Enter GitHub username (e.g. piyushkumarjha)"
              className="w-full pl-10 pr-4 py-2.5 bg-white dark:bg-slate-900/90 border border-slate-300 dark:border-slate-700 rounded-xl text-xs text-slate-900 dark:text-slate-100 placeholder-slate-400 dark:placeholder-slate-400 focus:outline-none focus:border-indigo-500 shadow-sm"
            />
          </div>

          <button
            type="submit"
            disabled={loading || !username.trim()}
            className="w-full sm:w-auto px-5 py-2.5 rounded-xl bg-gradient-to-r from-indigo-600 to-cyan-500 hover:from-indigo-500 hover:to-cyan-400 text-white text-xs font-bold transition-all disabled:opacity-50 flex items-center justify-center gap-2 shadow-lg shadow-indigo-600/25 shrink-0 active:scale-95"
          >
            {loading ? (
              <>
                <RefreshCw className="w-3.5 h-3.5 animate-spin" />
                <span>Scanning Repositories...</span>
              </>
            ) : (
              <>
                <Search className="w-3.5 h-3.5" />
                <span>Analyze GitHub Profile</span>
              </>
            )}
          </button>
        </form>

        {error && (
          <div className="p-3.5 rounded-xl bg-rose-50 dark:bg-rose-950/40 border border-rose-200 dark:border-rose-500/40 text-rose-700 dark:text-rose-300 text-xs flex items-start gap-2.5">
            <AlertCircle className="w-4 h-4 text-rose-500 shrink-0 mt-0.5" />
            <div className="space-y-0.5">
              <div className="font-semibold">Analysis Notice</div>
              <div className="text-slate-600 dark:text-slate-300">{error}</div>
            </div>
          </div>
        )}
      </div>

      {profileData?.profile ? (
        <div className="space-y-8">
          {/* Profile Overview Card */}
          <div className="p-6 rounded-3xl glass-panel border border-slate-200 dark:border-slate-800 flex flex-col md:flex-row items-center justify-between gap-6 shadow-sm">
            <div className="flex items-center gap-4">
              <div className="w-16 h-16 rounded-2xl bg-indigo-100 dark:bg-indigo-600/30 border border-indigo-200 dark:border-indigo-500/40 flex items-center justify-center text-indigo-700 dark:text-white font-extrabold text-2xl overflow-hidden shadow-lg">
                {profileData.profile.avatar_url ? (
                  <img
                    src={profileData.profile.avatar_url}
                    alt={profileData.profile.username}
                    className="w-full h-full object-cover"
                  />
                ) : (
                  profileData.profile.username?.charAt(0).toUpperCase()
                )}
              </div>
              <div className="space-y-1">
                <div className="flex items-center gap-2">
                  <h3 className="text-lg font-bold text-slate-900 dark:text-white">@{profileData.profile.username}</h3>
                  <a
                    href={profileData.profile.profile_url || `https://github.com/${profileData.profile.username}`}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="text-slate-400 hover:text-slate-900 dark:hover:text-white"
                  >
                    <ExternalLink className="w-3.5 h-3.5" />
                  </a>
                </div>
                <div className="flex items-center gap-4 text-xs text-slate-500 dark:text-slate-400">
                  <span className="flex items-center gap-1">
                    <GitBranch className="w-3.5 h-3.5 text-indigo-500 dark:text-indigo-400" />
                    <span>{profileData.profile.total_repos ?? 0} Repositories</span>
                  </span>
                  <span className="flex items-center gap-1">
                    <Star className="w-3.5 h-3.5 text-amber-500 dark:text-amber-400" />
                    <span>{profileData.profile.total_stars ?? 0} Stars</span>
                  </span>
                </div>
              </div>
            </div>

            {profileData.profile.isDemo || (profileData.profile.dataSource && profileData.profile.dataSource.toLowerCase().includes('demo')) ? (
              <div className="inline-flex items-center gap-2 px-3.5 py-1.5 rounded-full bg-amber-50 dark:bg-amber-500/10 border border-amber-300 dark:border-amber-500/30 text-amber-700 dark:text-amber-400 text-xs font-bold">
                <AlertCircle className="w-4 h-4" />
                <span>Demonstration Seed Data</span>
              </div>
            ) : profileData.profile.isCached || profileData.profile.isRateLimited || (!profileData.profile.isLive && profileData.profile.dataSource && !profileData.profile.dataSource.includes('Live')) ? (
              <div className="inline-flex items-center gap-2 px-3.5 py-1.5 rounded-full bg-amber-50 dark:bg-amber-500/10 border border-amber-300 dark:border-amber-500/30 text-amber-700 dark:text-amber-400 text-xs font-bold">
                <RefreshCw className="w-4 h-4 text-amber-500" />
                <span>Cached Profile ({profileData.profile.analyzed_at ? new Date(profileData.profile.analyzed_at).toLocaleDateString() : 'PostgreSQL'})</span>
              </div>
            ) : (
              <div className="inline-flex items-center gap-2 px-3.5 py-1.5 rounded-full bg-emerald-50 dark:bg-emerald-500/10 border border-emerald-200 dark:border-emerald-500/30 text-emerald-700 dark:text-emerald-400 text-xs font-bold">
                <ShieldCheck className="w-4 h-4" />
                <span>Live GitHub REST API Verified</span>
              </div>
            )}
          </div>

          {/* Rate Limit / Cached Notification Banner */}
          {(profileData.profile.isRateLimited || profileData.profile.notice) && (
            <div className="p-4 rounded-2xl bg-amber-50 dark:bg-amber-500/10 border border-amber-200 dark:border-amber-500/30 text-xs space-y-1.5 shadow-sm">
              <div className="flex items-center gap-2 font-bold text-amber-800 dark:text-amber-300">
                <AlertCircle className="w-4 h-4 text-amber-600 dark:text-amber-400 shrink-0" />
                <span>{profileData.profile.isRateLimited ? 'GitHub API Rate Limit Notice' : 'Data Freshness Notice'}</span>
                <span className="text-[10px] font-semibold px-2 py-0.5 rounded-full bg-amber-200/60 dark:bg-amber-500/20 text-amber-800 dark:text-amber-200">
                  {profileData.profile.isCached ? 'Cached Fallback Active' : 'Notice'}
                </span>
              </div>
              <p className="text-amber-700 dark:text-amber-300 pl-6">
                {profileData.profile.notice}
              </p>
              {!profileData.profile.rateLimit?.authenticated && (
                <p className="text-[11px] text-amber-600 dark:text-amber-400 pl-6">
                  💡 Tip: Set <code className="px-1 py-0.5 rounded bg-amber-100 dark:bg-amber-900/40 font-mono text-[10px]">GITHUB_TOKEN</code> in your backend <code className="font-mono text-[10px]">.env</code> to increase the rate limit from 60 to 5,000 requests/hour.
                </p>
              )}
            </div>
          )}

          {/* Grid: Language Distribution Chart & Verified Evidences */}
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-8">
            {/* Language Chart */}
            <div className="lg:col-span-5 p-6 rounded-2xl glass-panel border border-slate-200 dark:border-slate-800 space-y-4">
              <h3 className="text-sm font-bold text-slate-900 dark:text-white flex items-center gap-2">
                <Code className="w-4 h-4 text-indigo-500 dark:text-indigo-400" />
                <span>Codebase Language Distribution</span>
              </h3>

              <div className="w-full h-64">
                <ResponsiveContainer width="100%" height="100%">
                  <BarChart data={chartData} layout="vertical" margin={{ left: 10, right: 20 }}>
                    <XAxis type="number" domain={[0, 100]} stroke={isDark ? '#475569' : '#94a3b8'} tick={{ fontSize: 10 }} />
                    <YAxis dataKey="language" type="category" stroke={isDark ? '#94a3b8' : '#475569'} tick={{ fontSize: 11 }} width={80} />
                    <Tooltip
                      formatter={(val) => [`${val}%`, 'Codebase Share']}
                      contentStyle={{
                        backgroundColor: isDark ? '#0f172a' : '#ffffff',
                        borderColor: isDark ? '#334155' : '#e2e8f0',
                        color: isDark ? '#f8fafc' : '#0f172a',
                        borderRadius: '0.75rem',
                        boxShadow: '0 4px 6px -1px rgba(0, 0, 0, 0.1)',
                      }}
                    />
                    <Bar dataKey="percentage" radius={[0, 4, 4, 0]}>
                      {chartData.map((_, index) => (
                        <Cell key={`cell-${index}`} fill={COLORS[index % COLORS.length]} />
                      ))}
                    </Bar>
                  </BarChart>
                </ResponsiveContainer>
              </div>
            </div>

            {/* Verified Evidences */}
            <div className="lg:col-span-7 p-6 rounded-2xl glass-panel border border-slate-200 dark:border-slate-800 space-y-4">
              <h3 className="text-sm font-bold text-slate-900 dark:text-white flex items-center gap-2">
                <CheckCircle2 className="w-4 h-4 text-emerald-600 dark:text-emerald-400" />
                <span>Verified Competency Evidences</span>
              </h3>

              <div className="space-y-3">
                {profileData.evidences?.map((ev: any, idx: number) => (
                  <div
                    key={idx}
                    className="p-3.5 rounded-xl bg-slate-50 dark:bg-slate-900/60 border border-slate-200 dark:border-slate-800 flex items-start justify-between gap-3 text-xs shadow-sm"
                  >
                    <div className="space-y-1">
                      <div className="flex items-center gap-2">
                        <span className="font-bold text-slate-900 dark:text-white">{ev.skill_name || ev.skillName}</span>
                        <span className="text-[10px] font-mono text-emerald-700 dark:text-emerald-400 bg-emerald-50 dark:bg-emerald-950 px-1.5 py-0.2 rounded border border-emerald-200 dark:border-emerald-500/20">
                          {Math.round((ev.confidence || 0.8) * 100)}% Confidence
                        </span>
                      </div>
                      <p className="text-[11px] text-slate-600 dark:text-slate-300 leading-relaxed">{ev.evidence}</p>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          </div>
        </div>
      ) : (
        <div className="p-12 rounded-2xl glass-panel border border-slate-200 dark:border-slate-800 text-center space-y-3">
          <p className="text-xs text-slate-500 dark:text-slate-400">Click "Analyze GitHub Profile" above to scan repository activity.</p>
        </div>
      )}
    </div>
  );
}
