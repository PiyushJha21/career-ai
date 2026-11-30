'use client';

import React, { useEffect, useState, useMemo, useCallback } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import {
  TrendingUp,
  Brain,
  Sparkles,
  Milestone,
  Briefcase,
  Network,
  FileText,
  ArrowRight,
  ShieldCheck,
  CheckCircle2,
  AlertCircle,
  HelpCircle,
  Layers,
  ChevronRight,
  PlusCircle,
  Award,
  GitBranch,
  BookOpen,
  Clock,
  ExternalLink,
  Target,
  RefreshCw,
  Zap,
  Check,
  GraduationCap,
  FolderGit2,
} from 'lucide-react';
import GithubIcon from '@/components/GithubIcon';
import {
  RadarChart,
  PolarGrid,
  PolarAngleAxis,
  PolarRadiusAxis,
  Radar,
  ResponsiveContainer,
  Tooltip as RechartsTooltip,
} from 'recharts';
import { useAuth } from '@/components/AuthProvider';
import AuthGuard from '@/components/AuthGuard';
import { authApi, careerApi, roadmapApi, skillsApi, ApiError } from '@/lib/api';
import SkillBadge from '@/components/SkillBadge';
import XAIModal from '@/components/XAIModal';

export default function DashboardPage() {
  return (
    <AuthGuard
      title="Personalized AI Career Intelligence"
      description="Access your comprehensive candidate dashboard, verified skills radar, job match recommendations, and active learning roadmaps."
      featureBadge="Candidate Dashboard"
    >
      <DashboardContent />
    </AuthGuard>
  );
}

function DashboardContent() {
  const router = useRouter();
  const { user, isAuthenticated } = useAuth();
  const [profile, setProfile] = useState<any>(null);
  const [recommendations, setRecommendations] = useState<any[]>([]);
  const [roadmap, setRoadmap] = useState<any>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [togglingItemId, setTogglingItemId] = useState<string | null>(null);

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

  const loadDashboard = useCallback(async () => {
    if (!isAuthenticated) {
      setLoading(false);
      return;
    }
    try {
      setLoading(true);
      setError(null);
      const [profData, recData, roadData] = await Promise.all([
        authApi.getProfile(),
        careerApi.getRecommendations().catch(() => ({ recommendations: [] })),
        roadmapApi.getActiveRoadmap().catch(() => ({ roadmap: null })),
      ]);

      setProfile(profData);
      setRecommendations(recData?.recommendations || []);
      setRoadmap(roadData?.roadmap || null);
    } catch (err: any) {
      if (err instanceof ApiError && err.status === 401) {
        setError('Your session has expired or is invalid. Please sign in again.');
      } else {
        setError(err.message || 'Failed to load dashboard data');
      }
    } finally {
      setLoading(false);
    }
  }, [isAuthenticated]);

  useEffect(() => {
    loadDashboard();
  }, [loadDashboard]);

  // Handle milestone status toggle
  const handleToggleMilestone = async (item: any) => {
    const nextStatus = item.status === 'completed' ? 'pending' : 'completed';
    setTogglingItemId(item.id);
    try {
      await roadmapApi.updateItemStatus(item.id, nextStatus);
      // Reload profile and roadmap to reflect real-time skill & progress updates
      await loadDashboard();
    } catch (err) {
      console.error('Failed to update milestone status:', err);
    } finally {
      setTogglingItemId(null);
    }
  };

  // Profile completeness score & breakdown
  const completeness = useMemo(() => {
    if (!profile) return { score: 0, items: [] };

    const hasSkills = (profile.skills?.length || 0) >= 4;
    const hasGitHub = Boolean(profile.githubProfile);
    const hasProjects = (profile.projects?.length || 0) > 0;
    const hasEducation = (profile.education?.length || 0) > 0;

    const items = [
      { label: 'Resume & Verified Skills', completed: hasSkills, weight: 30, link: '/resume' },
      { label: 'GitHub Repository Evidence', completed: hasGitHub, weight: 25, link: '/github' },
      { label: 'Practical Project Stacks', completed: hasProjects, weight: 25, link: '/resume' },
      { label: 'Academic & Educational Background', completed: hasEducation, weight: 20, link: '/resume' },
    ];

    const score = items.reduce((acc, curr) => (curr.completed ? acc + curr.weight : acc), 0);
    return { score, items };
  }, [profile]);

  // Domain Competency Radar Computation
  const radarData = useMemo(() => {
    const categories: Record<string, { count: number; totalProf: number; skills: string[] }> = {
      'Web Backend': { count: 0, totalProf: 0, skills: [] },
      'Web Frontend': { count: 0, totalProf: 0, skills: [] },
      'Databases': { count: 0, totalProf: 0, skills: [] },
      'Cloud & DevOps': { count: 0, totalProf: 0, skills: [] },
      'Core CS & DSA': { count: 0, totalProf: 0, skills: [] },
      'AI & Data': { count: 0, totalProf: 0, skills: [] },
    };

    if (profile?.skills && profile.skills.length > 0) {
      profile.skills.forEach((s: any) => {
        const name = s.name.toLowerCase();
        const prof = s.proficiency || 3;

        if (['node.js', 'express.js', 'rest api', 'fastapi', 'spring boot', 'django', 'graphql'].includes(name)) {
          categories['Web Backend'].count++;
          categories['Web Backend'].totalProf += prof;
          categories['Web Backend'].skills.push(s.name);
        } else if (['react', 'next.js', 'tailwind css', 'html & css', 'vue.js', 'javascript', 'typescript'].includes(name)) {
          categories['Web Frontend'].count++;
          categories['Web Frontend'].totalProf += prof;
          categories['Web Frontend'].skills.push(s.name);
        } else if (['sql', 'postgresql', 'mysql', 'mongodb', 'redis'].includes(name)) {
          categories['Databases'].count++;
          categories['Databases'].totalProf += prof;
          categories['Databases'].skills.push(s.name);
        } else if (['docker', 'kubernetes', 'aws', 'linux', 'ci/cd', 'kafka'].includes(name)) {
          categories['Cloud & DevOps'].count++;
          categories['Cloud & DevOps'].totalProf += prof;
          categories['Cloud & DevOps'].skills.push(s.name);
        } else if (['data structures & algorithms', 'c++', 'java', 'go', 'system design', 'microservices', 'authentication & security', 'testing & qa'].includes(name)) {
          categories['Core CS & DSA'].count++;
          categories['Core CS & DSA'].totalProf += prof;
          categories['Core CS & DSA'].skills.push(s.name);
        } else if (['python', 'machine learning', 'deep learning', 'pandas', 'numpy', 'pytorch', 'tensorflow', 'natural language processing', 'data visualization'].includes(name)) {
          categories['AI & Data'].count++;
          categories['AI & Data'].totalProf += prof;
          categories['AI & Data'].skills.push(s.name);
        }
      });
    }

    return Object.entries(categories).map(([domain, data]) => ({
      domain,
      score: data.count > 0 ? Math.min(100, Math.round((data.totalProf / (data.count * 5)) * 100)) : 0,
      count: data.count,
      skills: data.skills,
    }));
  }, [profile]);

  if (loading) {
    return (
      <div className="p-8 pl-4 sm:pl-6 md:pl-72 flex items-center justify-center min-h-[80vh]">
        <div className="flex flex-col items-center gap-3 text-center">
          <div className="w-10 h-10 border-3 border-indigo-500 border-t-transparent rounded-full animate-spin" />
          <span className="text-xs text-muted-foreground font-semibold">
            Synthesizing AI Career Intelligence & Verified Evidence...
          </span>
        </div>
      </div>
    );
  }

  if (error || !profile) {
    return (
      <div className="p-8 pl-4 sm:pl-6 md:pl-72 space-y-6 max-w-3xl mx-auto">
        <div className="p-8 rounded-2xl glass-panel border border-border text-center space-y-4">
          <div className="w-12 h-12 rounded-2xl bg-indigo-500/10 text-indigo-500 flex items-center justify-center mx-auto">
            <AlertCircle className="w-6 h-6" />
          </div>
          <div className="space-y-1">
            <h2 className="text-lg font-bold text-foreground">Session Update Required</h2>
            <p className="text-xs text-muted-foreground max-w-md mx-auto">
              {error || 'Unable to load profile data. Please refresh or sign in to continue.'}
            </p>
          </div>
          <div className="flex justify-center gap-3 pt-2">
            <button
              onClick={() => loadDashboard()}
              className="px-4 py-2 rounded-xl bg-card hover:bg-muted border border-border text-foreground text-xs font-bold transition-all shadow-xs flex items-center gap-1.5"
            >
              <RefreshCw className="w-3.5 h-3.5" />
              <span>Retry Load</span>
            </button>
            <Link
              href="/login?returnUrl=/dashboard"
              className="px-4 py-2 rounded-xl bg-indigo-600 hover:bg-indigo-500 text-white text-xs font-bold transition-all shadow-md"
            >
              Sign In Again
            </Link>
          </div>
        </div>
      </div>
    );
  }

  const topRecommendation = recommendations[0];
  const userSkillsCount = profile?.skills?.length || 0;
  const verifiedSkillsCount = profile?.skills?.filter((s: any) => s.confidence >= 0.85).length || 0;
  const nextMilestone = roadmap?.steps?.find((s: any) => s.status !== 'completed') || roadmap?.steps?.[0];
  const displayName = profile?.user?.name || user?.name || 'Candidate';
  const userEducation = profile?.education?.[0];
  const hasUserCollege = Boolean(userEducation?.institution && userEducation.institution.trim().length > 0);
  const institutionName = hasUserCollege ? userEducation.institution.trim() : 'College not added';
  const educationField = userEducation?.field?.trim() || (hasUserCollege ? 'Computer Science & Engineering' : null);

  return (
    <div className="p-4 sm:p-6 md:p-8 pl-4 sm:pl-6 md:pl-72 space-y-8 max-w-7xl mx-auto transition-colors duration-200">
      {/* ==================== CANDIDATE PROFILE HEADER BANNER ==================== */}
      <div className="p-6 rounded-2xl bg-gradient-to-r from-indigo-950/40 via-card to-cyan-950/30 border border-indigo-500/20 glass-panel space-y-5 shadow-sm">
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
          <div className="space-y-1.5">
            <div className="flex flex-wrap items-center gap-2.5">
              <h1 className="text-2xl sm:text-3xl font-black text-foreground tracking-tight">
                Welcome back, {displayName}
              </h1>
              <span className="bg-emerald-500/10 border border-emerald-500/30 text-emerald-600 dark:text-emerald-400 text-[11px] font-bold px-2.5 py-0.5 rounded-full flex items-center gap-1">
                <ShieldCheck className="w-3.5 h-3.5" />
                Verified Candidate Profile
              </span>
            </div>
            <p className="text-xs text-muted-foreground flex flex-wrap items-center gap-2">
              {hasUserCollege ? (
                <span className="font-semibold text-foreground">{institutionName}</span>
              ) : (
                <Link
                  href="/resume"
                  title="Upload resume to add your college"
                  className="text-muted-foreground hover:text-indigo-500 dark:hover:text-cyan-400 italic transition-colors"
                >
                  {institutionName}
                </Link>
              )}
              {educationField && (
                <>
                  <span>•</span>
                  <span>{educationField}</span>
                </>
              )}
              <span>•</span>
              <span>
                {userSkillsCount > 0
                  ? `${userSkillsCount} skills extracted across ${profile?.projects?.length || 0} projects & repository proofs`
                  : 'Profile setup in progress'}
              </span>
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-3">
            <Link
              href="/simulator"
              className="px-4 py-2.5 rounded-xl bg-gradient-to-r from-indigo-600 to-cyan-500 hover:from-indigo-500 hover:to-cyan-400 text-white text-xs font-bold shadow-lg shadow-indigo-600/25 flex items-center gap-2 transition-all hover:scale-[1.02] active:scale-[0.98]"
            >
              <Sparkles className="w-3.5 h-3.5 text-cyan-200" />
              <span>Simulate Skill Impact</span>
            </Link>
            <Link
              href="/resume"
              className="px-4 py-2.5 rounded-xl bg-card hover:bg-muted border border-border text-foreground text-xs font-semibold transition-all flex items-center gap-2 shadow-xs"
            >
              <FileText className="w-3.5 h-3.5 text-indigo-500 dark:text-indigo-400" />
              <span>Upload Resume</span>
            </Link>
          </div>
        </div>

        {/* Profile Completeness Checklist Strip */}
        <div className="pt-4 border-t border-border flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div className="flex items-center gap-3 flex-1">
            <div className="text-xs font-bold text-foreground shrink-0 flex items-center gap-1.5">
              <span>Profile Completeness:</span>
              <span className="font-mono text-indigo-600 dark:text-cyan-400 font-extrabold">
                {completeness.score}%
              </span>
            </div>
            <div className="flex-1 max-w-xs bg-muted h-2 rounded-full overflow-hidden">
              <div
                className="bg-gradient-to-r from-indigo-500 via-cyan-400 to-emerald-400 h-full rounded-full transition-all duration-700"
                style={{ width: `${completeness.score}%` }}
              />
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-3 text-[11px]">
            {completeness.items.map((item, idx) => (
              <Link
                key={idx}
                href={item.link}
                className={`flex items-center gap-1.5 px-2.5 py-1 rounded-lg border transition-all ${
                  item.completed
                    ? 'bg-emerald-500/10 border-emerald-500/30 text-emerald-600 dark:text-emerald-400'
                    : 'bg-muted/40 border-border text-muted-foreground hover:text-foreground'
                }`}
              >
                {item.completed ? (
                  <CheckCircle2 className="w-3 h-3 text-emerald-500" />
                ) : (
                  <div className="w-2.5 h-2.5 rounded-full border border-muted-foreground" />
                )}
                <span>{item.label}</span>
              </Link>
            ))}
          </div>
        </div>
      </div>

      {/* ==================== KPI METRIC CARDS ==================== */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-5">
        {/* Top Match Readiness */}
        <div className="p-5 rounded-2xl glass-panel space-y-3">
          <div className="flex items-center justify-between">
            <span className="text-xs text-muted-foreground font-semibold uppercase tracking-wider">
              Top Match Readiness
            </span>
            <div className="p-2 rounded-lg bg-indigo-500/10 text-indigo-600 dark:text-indigo-400">
              <TrendingUp className="w-4 h-4" />
            </div>
          </div>
          <div className="flex items-baseline gap-2">
            {userSkillsCount > 0 && topRecommendation ? (
              <>
                <span className="text-3xl font-black text-foreground">
                  {topRecommendation.compatibilityScore}%
                </span>
                <span className="text-xs font-semibold text-emerald-600 dark:text-emerald-400 truncate">
                  {topRecommendation.careerName}
                </span>
              </>
            ) : (
              <>
                <span className="text-lg font-bold text-muted-foreground">Awaiting Assessment</span>
              </>
            )}
          </div>
          <div className="w-full bg-muted h-1.5 rounded-full overflow-hidden">
            <div
              className="bg-gradient-to-r from-indigo-500 to-cyan-400 h-full rounded-full transition-all duration-500"
              style={{ width: `${topRecommendation?.compatibilityScore || 0}%` }}
            />
          </div>
          <p className="text-[11px] text-muted-foreground">
            {userSkillsCount > 0
              ? 'Evaluated via semantic vector matching'
              : 'Upload resume to calculate career readiness'}
          </p>
        </div>

        {/* Extracted Skills */}
        <div className="p-5 rounded-2xl glass-panel space-y-3">
          <div className="flex items-center justify-between">
            <span className="text-xs text-muted-foreground font-semibold uppercase tracking-wider">
              Extracted Skills
            </span>
            <div className="p-2 rounded-lg bg-cyan-500/10 text-cyan-600 dark:text-cyan-400">
              <Brain className="w-4 h-4" />
            </div>
          </div>
          <div className="flex items-baseline gap-2">
            <span className="text-3xl font-black text-foreground">{userSkillsCount}</span>
            <span className="text-xs text-muted-foreground">Verified Competencies</span>
          </div>
          <div className="text-[11px] text-emerald-600 dark:text-emerald-400 font-medium flex items-center gap-1">
            <CheckCircle2 className="w-3 h-3" />
            <span>{verifiedSkillsCount} verified with ≥85% confidence</span>
          </div>
        </div>

        {/* Adaptive Roadmap */}
        <div className="p-5 rounded-2xl glass-panel space-y-3">
          <div className="flex items-center justify-between">
            <span className="text-xs text-muted-foreground font-semibold uppercase tracking-wider">
              Adaptive Roadmap
            </span>
            <div className="p-2 rounded-lg bg-purple-500/10 text-purple-600 dark:text-purple-400">
              <Milestone className="w-4 h-4" />
            </div>
          </div>
          <div className="flex items-baseline gap-2">
            <span className="text-3xl font-black text-foreground">{roadmap?.overallProgress || 0}%</span>
            <span className="text-xs text-muted-foreground truncate">
              {roadmap?.targetCareerName || 'In Progress'}
            </span>
          </div>
          <div className="w-full bg-muted h-1.5 rounded-full overflow-hidden">
            <div
              className="bg-gradient-to-r from-purple-500 to-pink-500 h-full rounded-full transition-all duration-500"
              style={{ width: `${roadmap?.overallProgress || 0}%` }}
            />
          </div>
          <p className="text-[11px] text-muted-foreground truncate">
            {roadmap?.steps ? `${roadmap.steps.length} structured learning milestones` : 'Ready to generate roadmap'}
          </p>
        </div>

        {/* GitHub Evidence */}
        <div className="p-5 rounded-2xl glass-panel space-y-3">
          <div className="flex items-center justify-between">
            <span className="text-xs text-muted-foreground font-semibold uppercase tracking-wider">
              GitHub Evidence
            </span>
            <div className="p-2 rounded-lg bg-emerald-500/10 text-emerald-600 dark:text-emerald-400">
              <GithubIcon className="w-4 h-4" />
            </div>
          </div>
          <div className="flex items-baseline gap-2">
            <span className="text-3xl font-black text-foreground">
              {profile?.githubProfile ? profile.githubProfile.totalRepos : 0}
            </span>
            <span className="text-xs text-muted-foreground">Public Repositories</span>
          </div>
          <div className="text-[11px] text-indigo-600 dark:text-indigo-300 font-medium">
            {profile?.githubProfile ? (
              <span className="text-emerald-600 dark:text-emerald-400">Language mining confirmed in codebases</span>
            ) : (
              <Link href="/github" className="text-cyan-500 hover:underline">
                Connect GitHub to verify proofs →
              </Link>
            )}
          </div>
        </div>
      </div>

      {/* ==================== MAIN GRID: CAREER RECOMMENDATIONS & RADAR ==================== */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
        {/* Left 2 Cols: Career Recommendations */}
        <div className="lg:col-span-2 space-y-4">
          <div className="flex items-center justify-between">
            <div>
              <h2 className="text-base font-bold text-foreground flex items-center gap-2">
                <Award className="w-4 h-4 text-indigo-600 dark:text-indigo-400" />
                <span>AI Recommended Career Paths</span>
              </h2>
              <p className="text-xs text-muted-foreground">
                Ranked by semantic vector matching, practical projects, and codebase proofs
              </p>
            </div>
            <Link
              href="/careers"
              className="text-xs text-indigo-600 dark:text-indigo-400 hover:underline font-semibold flex items-center gap-1"
            >
              <span>View All ({recommendations.length})</span>
              <ChevronRight className="w-3.5 h-3.5" />
            </Link>
          </div>

          <div className="space-y-3.5">
            {recommendations.slice(0, 4).map((rec, i) => (
              <div
                key={rec.careerId}
                className="p-5 rounded-2xl glass-panel glass-panel-hover space-y-4 border border-border"
              >
                <div className="flex items-start justify-between gap-4">
                  <div className="space-y-1">
                    <div className="flex flex-wrap items-center gap-2.5">
                      <span className="w-6 h-6 rounded-full bg-indigo-100 dark:bg-indigo-950 text-indigo-700 dark:text-indigo-300 border border-indigo-200 dark:border-indigo-500/30 flex items-center justify-center text-xs font-extrabold shrink-0">
                        #{i + 1}
                      </span>
                      <h3 className="text-base font-bold text-foreground">{rec.careerName}</h3>
                      <span className="text-[10px] bg-muted text-muted-foreground px-2.5 py-0.5 rounded-full border border-border font-semibold">
                        {rec.domain}
                      </span>
                    </div>
                    <p className="text-xs text-muted-foreground leading-relaxed max-w-xl">
                      {rec.description}
                    </p>
                  </div>

                  <div className="text-right shrink-0">
                    <div className="text-2xl font-black text-indigo-600 dark:text-indigo-400">
                      {rec.compatibilityScore}%
                    </div>
                    <div className="text-[10px] text-muted-foreground font-medium">Profile Compatibility</div>
                  </div>
                </div>

                {/* Skills Breakdown */}
                <div className="space-y-2 pt-3 border-t border-border">
                  <div className="flex flex-wrap items-center gap-1.5">
                    <span className="text-[11px] font-semibold text-emerald-600 dark:text-emerald-400 mr-1">
                      Matched:
                    </span>
                    {rec.matchedSkills.slice(0, 6).map((m: string) => (
                      <SkillBadge key={m} name={m} status="matched" size="sm" />
                    ))}
                  </div>

                  {rec.missingSkills.length > 0 && (
                    <div className="flex flex-wrap items-center gap-1.5">
                      <span className="text-[11px] font-semibold text-rose-600 dark:text-rose-400 mr-1">
                        Gaps to bridge:
                      </span>
                      {rec.missingSkills.slice(0, 4).map((miss: string) => (
                        <SkillBadge key={miss} name={miss} status="missing" size="sm" />
                      ))}
                    </div>
                  )}
                </div>

                {/* Actions & XAI Button */}
                <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pt-3 border-t border-border text-xs">
                  <span className="text-muted-foreground font-medium">{rec.averageSalary}</span>
                  <div className="flex items-center gap-2">
                    <button
                      onClick={() =>
                        setXaiModal({
                          isOpen: true,
                          title: rec.careerName,
                          score: rec.compatibilityScore,
                          explanation: rec.explanation,
                        })
                      }
                      className="px-3 py-1.5 rounded-xl bg-indigo-50 dark:bg-indigo-950/60 hover:bg-indigo-100 dark:hover:bg-indigo-900 border border-indigo-200 dark:border-indigo-500/30 text-indigo-700 dark:text-indigo-300 font-bold transition-all flex items-center gap-1.5 shadow-xs active:scale-95"
                    >
                      <Sparkles className="w-3.5 h-3.5 text-cyan-600 dark:text-cyan-400" />
                      <span>Why this score? (XAI)</span>
                    </button>
                    <Link
                      href={`/roadmap?careerId=${rec.careerId}`}
                      className="px-3.5 py-1.5 rounded-xl bg-gradient-to-r from-indigo-600 to-cyan-500 hover:from-indigo-500 hover:to-cyan-400 text-white font-bold transition-all flex items-center gap-1 shadow-md shadow-indigo-600/20 active:scale-95"
                    >
                      <span>Adaptive Roadmap</span>
                      <ChevronRight className="w-3.5 h-3.5" />
                    </Link>
                  </div>
                </div>
              </div>
            ))}
          </div>
        </div>

        {/* Right Col: Competency Radar Chart & Active Roadmap */}
        <div className="space-y-6">
          {/* Radar Chart */}
          <div className="p-5 rounded-2xl glass-panel space-y-4 border border-border">
            <div className="flex items-center justify-between">
              <h3 className="text-sm font-bold text-foreground flex items-center gap-2">
                <Brain className="w-4 h-4 text-cyan-600 dark:text-cyan-400" />
                <span>Domain Competency Radar</span>
              </h3>
              <Link
                href="/graph"
                className="text-xs text-indigo-600 dark:text-indigo-400 hover:underline font-semibold"
              >
                Explore Graph
              </Link>
            </div>

            <div className="w-full h-64">
              <ResponsiveContainer width="100%" height="100%">
                <RadarChart data={radarData} outerRadius="70%">
                  <PolarGrid stroke="#475569" className="dark:stroke-slate-700" />
                  <PolarAngleAxis
                    dataKey="domain"
                    tick={{ fill: '#cbd5e1', fontSize: 10, fontWeight: 600 }}
                  />
                  <PolarRadiusAxis
                    angle={30}
                    domain={[0, 100]}
                    stroke="#64748b"
                    tick={{ fill: '#94a3b8', fontSize: 9 }}
                  />
                  <Radar
                    name="Proficiency"
                    dataKey="score"
                    stroke="#818cf8"
                    fill="#6366f1"
                    fillOpacity={0.45}
                  />
                  <RechartsTooltip
                    content={({ active, payload }) => {
                      if (active && payload && payload.length) {
                        const data = payload[0].payload;
                        return (
                          <div className="p-2.5 rounded-xl bg-card/95 border border-border shadow-xl text-xs space-y-1">
                            <div className="font-bold text-foreground">{data.domain}</div>
                            <div className="text-indigo-600 dark:text-cyan-400 font-semibold font-mono">
                              Readiness: {data.score}% ({data.count} skills)
                            </div>
                            {data.skills?.length > 0 && (
                              <div className="text-[10px] text-muted-foreground truncate max-w-xs">
                                {data.skills.join(', ')}
                              </div>
                            )}
                          </div>
                        );
                      }
                      return null;
                    }}
                  />
                </RadarChart>
              </ResponsiveContainer>
            </div>
            <p className="text-[11px] text-muted-foreground text-center">
              Evaluated against 40+ canonical ontology competency nodes
            </p>
          </div>

          {/* Quick Active Roadmap Tracker */}
          <div className="p-5 rounded-2xl glass-panel space-y-4 border border-border">
            <div className="flex items-center justify-between">
              <h3 className="text-sm font-bold text-foreground flex items-center gap-2">
                <Milestone className="w-4 h-4 text-purple-600 dark:text-purple-400" />
                <span>Next Learning Milestone</span>
              </h3>
              <Link
                href="/roadmap"
                className="text-xs text-indigo-600 dark:text-indigo-400 hover:underline font-semibold"
              >
                View Roadmap
              </Link>
            </div>

            {nextMilestone ? (
              <div className="space-y-3">
                <div className="p-4 rounded-xl bg-muted/40 border border-border space-y-3">
                  <div className="flex items-start justify-between gap-3">
                    <div className="space-y-1">
                      <div className="flex items-center gap-2">
                        <span className="text-[10px] font-bold px-1.5 py-0.5 rounded bg-indigo-50 dark:bg-indigo-950 text-indigo-700 dark:text-indigo-300 border border-indigo-200 dark:border-indigo-500/30">
                          Level {nextMilestone.level}
                        </span>
                        <span className="text-sm font-bold text-foreground">
                          {nextMilestone.skillName}
                        </span>
                      </div>
                      <span className="text-[11px] text-muted-foreground block">
                        Target Track: {roadmap?.targetCareerName || 'In Progress'}
                      </span>
                    </div>

                    <span className="text-[10px] text-muted-foreground font-mono bg-card px-2 py-0.5 rounded border border-border shrink-0">
                      ~{nextMilestone.estimatedHours}h
                    </span>
                  </div>

                  <p className="text-xs text-muted-foreground leading-relaxed line-clamp-2">
                    {nextMilestone.reason}
                  </p>

                  <div className="flex items-center justify-between pt-2 border-t border-border text-xs">
                    <button
                      onClick={() => handleToggleMilestone(nextMilestone)}
                      disabled={togglingItemId === nextMilestone.id}
                      className={`px-3 py-1.5 rounded-lg border font-bold flex items-center gap-1.5 transition-all text-xs ${
                        nextMilestone.status === 'completed'
                          ? 'bg-emerald-500/10 border-emerald-500/30 text-emerald-600 dark:text-emerald-400'
                          : 'bg-indigo-600 hover:bg-indigo-500 text-white border-transparent shadow-xs'
                      }`}
                    >
                      {togglingItemId === nextMilestone.id ? (
                        <div className="w-3.5 h-3.5 border-2 border-white border-t-transparent rounded-full animate-spin" />
                      ) : nextMilestone.status === 'completed' ? (
                        <Check className="w-3.5 h-3.5" />
                      ) : (
                        <CheckCircle2 className="w-3.5 h-3.5" />
                      )}
                      <span>
                        {nextMilestone.status === 'completed' ? 'Completed' : 'Mark Completed'}
                      </span>
                    </button>

                    <Link
                      href={`/graph`}
                      className="text-muted-foreground hover:text-foreground font-semibold flex items-center gap-1"
                    >
                      <span>Inspect Graph</span>
                      <ChevronRight className="w-3 h-3" />
                    </Link>
                  </div>
                </div>
              </div>
            ) : (
              <div className="text-center py-6 space-y-2">
                <p className="text-xs text-muted-foreground">No active roadmap generated yet.</p>
                <Link
                  href="/roadmap"
                  className="inline-block px-3 py-1.5 rounded-lg bg-indigo-600 text-white text-xs font-bold shadow-xs"
                >
                  Generate Roadmap
                </Link>
              </div>
            )}
          </div>
        </div>
      </div>

      {/* ==================== EXPLAINABLE AI REASONING MODAL ==================== */}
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
