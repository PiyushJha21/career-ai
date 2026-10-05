'use client';

import React, { useState, useEffect, useMemo, useCallback } from 'react';
import Link from 'next/link';
import {
  Sparkles,
  ArrowRight,
  TrendingUp,
  Award,
  Briefcase,
  CheckCircle2,
  Zap,
  Plus,
  X,
  Layers,
  HelpCircle,
  Building,
  MapPin,
  RefreshCw,
  Flame,
  Search,
  Lock,
  UserCheck,
  AlertCircle,
  Sliders,
  Check,
  ChevronRight,
  Target,
} from 'lucide-react';
import { simulatorApi, skillsApi, careerApi, ApiError } from '@/lib/api';
import { useAuth } from '@/components/AuthProvider';
import SkillBadge from '@/components/SkillBadge';

export default function SimulatorPage() {
  const { user, isAuthenticated, isLoading: isAuthLoading, demoLogin } = useAuth();

  const [allSkills, setAllSkills] = useState<any[]>([]);
  const [userSkills, setUserSkills] = useState<any[]>([]);
  const [careers, setCareers] = useState<any[]>([]);
  const [selectedCareerId, setSelectedCareerId] = useState<string>('');
  const [simulatedSkills, setSimulatedSkills] = useState<string[]>(['Docker', 'AWS']);
  const [simulationResult, setSimulationResult] = useState<any>(null);
  const [loading, setLoading] = useState(false);
  const [simulating, setSimulating] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [searchQuery, setSearchQuery] = useState('');
  const [selectedCategory, setSelectedCategory] = useState<string>('All');
  const [isDemoSigningIn, setIsDemoSigningIn] = useState(false);

  // Fetch data only when authenticated
  const loadSimulatorData = useCallback(async () => {
    if (!isAuthenticated) return;

    try {
      setLoading(true);
      setError(null);

      const [skillsRes, userSkillsRes, careersRes] = await Promise.all([
        skillsApi.getAllSkills(),
        skillsApi.getUserSkills(),
        careerApi.getAllCareers(),
      ]);

      const skillsList = skillsRes.skills || [];
      const userSkillsList = userSkillsRes.skills || [];
      const careersList = careersRes.careers || [];

      setAllSkills(skillsList);
      setUserSkills(userSkillsList);
      setCareers(careersList);

      const defaultCareer = careersList[0]?.id || '';
      setSelectedCareerId(defaultCareer);

      // Default skills to simulate: choose skills user doesn't already have
      const existingNames = new Set(userSkillsList.map((s: any) => s.name));
      const initialSim = ['Docker', 'AWS'].filter((s) => !existingNames.has(s));
      const fallbackSim = initialSim.length > 0 ? initialSim : skillsList.filter((s: any) => !existingNames.has(s.name)).slice(0, 2).map((s: any) => s.name);
      
      setSimulatedSkills(fallbackSim);

      if (fallbackSim.length > 0) {
        const simRes = await simulatorApi.runSimulation(fallbackSim, defaultCareer);
        setSimulationResult(simRes);
      }
    } catch (err: any) {
      console.error('Failed to initialize simulator:', err);
      if (err instanceof ApiError && err.status === 401) {
        setError('Your session has expired. Please sign in again.');
      } else {
        setError(err.message || 'Failed to load simulator data. Please try again.');
      }
    } finally {
      setLoading(false);
    }
  }, [isAuthenticated]);

  useEffect(() => {
    if (!isAuthLoading && isAuthenticated) {
      loadSimulatorData();
    }
  }, [isAuthLoading, isAuthenticated, loadSimulatorData]);

  const userSkillNames = useMemo(() => new Set(userSkills.map((s) => s.name)), [userSkills]);

  // Skills available to simulate (not yet in user's profile)
  const availableToSimulate = useMemo(() => {
    return allSkills.filter((s) => !userSkillNames.has(s.name));
  }, [allSkills, userSkillNames]);

  // Find target career object
  const targetCareer = useMemo(() => {
    return careers.find((c) => c.id === selectedCareerId) || careers[0];
  }, [careers, selectedCareerId]);

  // Missing high-priority skill gaps for the selected career
  const careerSkillGaps = useMemo(() => {
    if (!targetCareer) return [];
    // Identify available skills matching target career recommendations
    return availableToSimulate.filter((s) => {
      const name = s.name.toLowerCase();
      if (targetCareer.name.toLowerCase().includes('backend') || targetCareer.name.toLowerCase().includes('cloud') || targetCareer.name.toLowerCase().includes('devops')) {
        return ['docker', 'aws', 'kubernetes', 'redis', 'graphql', 'ci/cd', 'microservices', 'postgresql'].includes(name);
      }
      if (targetCareer.name.toLowerCase().includes('frontend') || targetCareer.name.toLowerCase().includes('full stack')) {
        return ['typescript', 'next.js', 'tailwind css', 'redux', 'graphql', 'docker'].includes(name);
      }
      if (targetCareer.name.toLowerCase().includes('data') || targetCareer.name.toLowerCase().includes('ai') || targetCareer.name.toLowerCase().includes('machine')) {
        return ['python', 'tensorflow', 'pytorch', 'pandas', 'numpy', 'sql', 'docker', 'aws'].includes(name);
      }
      return true;
    }).slice(0, 6);
  }, [targetCareer, availableToSimulate]);

  // Run simulation calculation
  const triggerSimulation = async (skillsToSim: string[], careerId?: string) => {
    const cId = careerId || selectedCareerId;
    if (skillsToSim.length === 0) {
      setSimulationResult(null);
      return;
    }

    setSimulating(true);
    setError(null);
    try {
      const res = await simulatorApi.runSimulation(skillsToSim, cId);
      setSimulationResult(res);
    } catch (err: any) {
      console.error('Simulation calculation failed:', err);
      setError(err.message || 'Simulation calculation failed');
    } finally {
      setSimulating(false);
    }
  };

  const handleToggleSimSkill = (skillName: string) => {
    let nextSimSkills: string[];
    if (simulatedSkills.includes(skillName)) {
      nextSimSkills = simulatedSkills.filter((s) => s !== skillName);
    } else {
      nextSimSkills = [...simulatedSkills, skillName];
    }
    setSimulatedSkills(nextSimSkills);
    triggerSimulation(nextSimSkills, selectedCareerId);
  };

  const handleCareerChange = (cId: string) => {
    setSelectedCareerId(cId);
    if (simulatedSkills.length > 0) {
      triggerSimulation(simulatedSkills, cId);
    }
  };

  const handleDemoSignIn = async () => {
    try {
      setIsDemoSigningIn(true);
      await demoLogin();
    } catch (err) {
      console.error('Demo sign-in failed:', err);
    } finally {
      setIsDemoSigningIn(false);
    }
  };

  // Filter skills by category and search
  const filteredSkills = useMemo(() => {
    return availableToSimulate.filter((s) => {
      const matchesSearch = s.name.toLowerCase().includes(searchQuery.toLowerCase()) ||
        (s.category && s.category.toLowerCase().includes(searchQuery.toLowerCase()));
      const matchesCategory = selectedCategory === 'All' || s.category === selectedCategory;
      return matchesSearch && matchesCategory;
    });
  }, [availableToSimulate, searchQuery, selectedCategory]);

  // Unique categories
  const categories = useMemo(() => {
    const set = new Set<string>();
    availableToSimulate.forEach((s) => {
      if (s.category) set.add(s.category);
    });
    return ['All', ...Array.from(set)];
  }, [availableToSimulate]);

  // ==================== 1. LOADING AUTH STATE ====================
  if (isAuthLoading) {
    return (
      <div className="p-8 pl-72 flex items-center justify-center min-h-[75vh]">
        <div className="flex flex-col items-center gap-3 text-center">
          <div className="w-10 h-10 border-3 border-indigo-500 border-t-transparent rounded-full animate-spin" />
          <span className="text-xs text-muted-foreground font-medium">Initializing What-If Career Engine...</span>
        </div>
      </div>
    );
  }

  // ==================== 2. UNAUTHENTICATED GUEST STATE ====================
  if (!isAuthenticated) {
    return (
      <div className="p-8 pl-72 space-y-8 max-w-6xl mx-auto animate-in fade-in duration-300">
        {/* Hero Guest Banner */}
        <div className="p-8 sm:p-12 rounded-3xl glass-panel border border-cyan-300/40 dark:border-cyan-500/30 bg-gradient-to-br from-indigo-50/80 via-background to-cyan-50/80 dark:from-indigo-950/40 dark:via-[#0b1120] dark:to-cyan-950/40 space-y-6 relative overflow-hidden shadow-xl">
          <div className="space-y-3 relative z-10 max-w-2xl">
            <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-cyan-100 dark:bg-cyan-950 border border-cyan-300 dark:border-cyan-500/40 text-cyan-800 dark:text-cyan-300 text-xs font-semibold">
              <Sparkles className="w-3.5 h-3.5 text-cyan-600 dark:text-cyan-400 animate-pulse" />
              <span>Interactive AI Capability</span>
            </div>

            <h1 className="text-3xl sm:text-5xl font-black tracking-tight text-foreground">
              Unlock Your Career Simulation
            </h1>

            <p className="text-sm sm:text-base text-muted-foreground leading-relaxed">
              Sign in to simulate how acquiring new skills improves your job compatibility, salary potential, and career eligibility in real time.
            </p>
          </div>

          <div className="pt-2 flex flex-wrap items-center gap-3.5 relative z-10">
            <button
              onClick={handleDemoSignIn}
              disabled={isDemoSigningIn}
              className="px-6 py-3.5 rounded-xl bg-gradient-to-r from-indigo-600 via-indigo-500 to-cyan-500 hover:from-indigo-500 hover:to-cyan-400 text-white text-xs sm:text-sm font-bold shadow-lg shadow-indigo-600/30 transition-all flex items-center gap-2"
            >
              <Zap className="w-4 h-4 text-amber-300 fill-amber-300" />
              <span>{isDemoSigningIn ? 'Setting Up Demo Profile...' : '1-Click Demo Login (Piyush Kumar Jha)'}</span>
            </button>

            <Link
              href="/login?returnUrl=/simulator"
              className="px-6 py-3.5 rounded-xl bg-card hover:bg-muted border border-border text-foreground text-xs sm:text-sm font-bold transition-all flex items-center gap-1.5 shadow-xs"
            >
              <span>Sign In</span>
              <ArrowRight className="w-4 h-4" />
            </Link>

            <Link
              href="/register?returnUrl=/simulator"
              className="px-5 py-3.5 rounded-xl bg-muted/60 hover:bg-muted text-muted-foreground hover:text-foreground text-xs font-semibold transition-all"
            >
              Create Account
            </Link>
          </div>

          {/* Quick Preview Cards */}
          <div className="pt-8 border-t border-border grid grid-cols-1 md:grid-cols-3 gap-5 text-xs relative z-10">
            <div className="p-4 rounded-2xl bg-card/80 border border-border space-y-2">
              <div className="font-bold text-indigo-600 dark:text-indigo-400 flex items-center gap-1.5">
                <Sliders className="w-4 h-4" />
                <span>Multi-Skill Selection</span>
              </div>
              <p className="text-muted-foreground text-[11px] leading-relaxed">
                Choose hypothetical skills like Docker, AWS, Kubernetes, or TypeScript and test multi-skill synergies.
              </p>
            </div>

            <div className="p-4 rounded-2xl bg-card/80 border border-border space-y-2">
              <div className="font-bold text-cyan-600 dark:text-cyan-400 flex items-center gap-1.5">
                <Flame className="w-4 h-4" />
                <span>Real-Time Delta Scoring</span>
              </div>
              <p className="text-muted-foreground text-[11px] leading-relaxed">
                Watch compatibility jump dynamically (e.g. 72% → 84% [+12%]) calculated by true TF-IDF vector matching.
              </p>
            </div>

            <div className="p-4 rounded-2xl bg-card/80 border border-border space-y-2">
              <div className="font-bold text-emerald-600 dark:text-emerald-400 flex items-center gap-1.5">
                <Briefcase className="w-4 h-4" />
                <span>Job Market Unlock</span>
              </div>
              <p className="text-muted-foreground text-[11px] leading-relaxed">
                Discover realistic tech job openings from top Indian and global employers matching your simulated tier.
              </p>
            </div>
          </div>
        </div>
      </div>
    );
  }

  // ==================== 3. LOADING SIMULATOR DATA ====================
  if (loading) {
    return (
      <div className="p-8 pl-72 flex items-center justify-center min-h-[75vh]">
        <div className="flex flex-col items-center gap-4 text-center">
          <div className="w-10 h-10 border-3 border-cyan-400 border-t-transparent rounded-full animate-spin" />
          <div className="space-y-1">
            <h3 className="text-sm font-bold text-foreground">Loading Your Career Profile...</h3>
            <p className="text-xs text-muted-foreground">Evaluating {userSkills.length} skills against job market ontology</p>
          </div>
        </div>
      </div>
    );
  }

  // ==================== 4. AUTHENTICATED SIMULATOR VIEW ====================
  return (
    <div className="p-8 pl-72 space-y-8 max-w-7xl mx-auto animate-in fade-in duration-300">
      {/* Header */}
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div className="space-y-1">
          <div className="inline-flex items-center gap-2 px-2.5 py-1 rounded-full bg-cyan-50 dark:bg-gradient-to-r dark:from-indigo-950 dark:to-cyan-950 border border-cyan-200 dark:border-cyan-500/30 text-cyan-800 dark:text-cyan-300 text-xs font-semibold">
            <Sparkles className="w-3.5 h-3.5 text-cyan-600 dark:text-cyan-400 animate-pulse" />
            <span>AI Showstopper — Real-Time What-If Recalculation Engine</span>
          </div>
          <h1 className="text-2xl sm:text-3xl font-black text-foreground">What-If Career Simulator</h1>
          <p className="text-xs sm:text-sm text-muted-foreground">
            See how acquiring new skills can change your career compatibility, unlock high-paying jobs, and accelerate your trajectory.
          </p>
        </div>

        {/* Target Career Selector */}
        <div className="flex items-center gap-2.5 self-start md:self-auto bg-card p-2 rounded-2xl border border-border shadow-xs">
          <span className="text-xs text-muted-foreground font-semibold pl-2">Target Career:</span>
          <select
            value={selectedCareerId}
            onChange={(e) => handleCareerChange(e.target.value)}
            className="bg-muted/60 dark:bg-slate-900 border border-border rounded-xl px-3.5 py-2 text-xs font-bold text-foreground focus:outline-none focus:border-cyan-400 shadow-xs cursor-pointer"
          >
            {careers.map((c) => (
              <option key={c.id} value={c.id}>
                {c.name}
              </option>
            ))}
          </select>
        </div>
      </div>

      {/* Error Alert if any */}
      {error && (
        <div className="p-4 rounded-2xl bg-rose-500/10 border border-rose-500/30 text-rose-600 dark:text-rose-300 text-xs flex items-center justify-between">
          <div className="flex items-center gap-2">
            <AlertCircle className="w-4 h-4 shrink-0" />
            <span>{error}</span>
          </div>
          <button
            onClick={() => triggerSimulation(simulatedSkills, selectedCareerId)}
            className="px-3 py-1 bg-rose-500 text-white rounded-lg font-bold hover:bg-rose-600 transition-colors"
          >
            Retry
          </button>
        </div>
      )}

      {/* Current Profile Summary Card */}
      <div className="p-6 rounded-3xl glass-panel border border-border grid grid-cols-1 md:grid-cols-12 gap-6 items-center">
        <div className="md:col-span-4 space-y-2 border-b md:border-b-0 md:border-r border-border pb-4 md:pb-0 md:pr-6">
          <div className="text-[10px] font-bold text-muted-foreground uppercase tracking-wider">
            Current Profile ({user?.name || 'Piyush Kumar Jha'})
          </div>
          <div className="text-lg font-bold text-foreground">{targetCareer?.name || 'Target Career'}</div>
          <div className="text-xs text-muted-foreground">
            Target Domain: <span className="font-semibold text-foreground">{targetCareer?.domain || 'Tech'}</span> • Avg Salary: <span className="font-semibold text-emerald-600 dark:text-emerald-400">{targetCareer?.averageSalary || '₹14-26 LPA'}</span>
          </div>
        </div>

        <div className="md:col-span-8 space-y-2">
          <div className="flex items-center justify-between">
            <span className="text-xs font-bold text-foreground">Verified Acquired Skills ({userSkills.length})</span>
            <Link href="/resume" className="text-[11px] text-indigo-600 dark:text-indigo-400 font-semibold hover:underline">
              Manage in Resume Parser →
            </Link>
          </div>
          <div className="flex flex-wrap gap-1.5 max-h-20 overflow-y-auto pr-1">
            {userSkills.map((s: any) => (
              <span
                key={s.name || s.id}
                className="px-2.5 py-1 rounded-lg bg-muted border border-border text-foreground text-[11px] font-medium flex items-center gap-1"
              >
                <Check className="w-3 h-3 text-emerald-500" />
                <span>{s.name}</span>
              </span>
            ))}
          </div>
        </div>
      </div>

      {/* Interactive Simulation Dashboard (Before vs After) */}
      {simulationResult && (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
          {/* Left Hero Card: Before vs After Delta */}
          <div className="lg:col-span-8 p-6 sm:p-7 rounded-3xl glass-panel border border-cyan-300/60 dark:border-cyan-500/30 bg-gradient-to-r from-cyan-50/40 via-card to-indigo-50/40 dark:from-indigo-950/60 dark:via-[#0f172a] dark:to-cyan-950/40 space-y-6 relative overflow-hidden shadow-lg">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div>
                <span className="text-[10px] font-extrabold text-cyan-600 dark:text-cyan-400 uppercase tracking-wider">
                  Simulation Outcome
                </span>
                <h2 className="text-xl sm:text-2xl font-bold text-foreground">
                  {simulationResult.targetCareer?.name || targetCareer?.name} Compatibility
                </h2>
              </div>
              <div className="inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-full bg-emerald-500/10 border border-emerald-500/30 text-emerald-600 dark:text-emerald-400 text-xs font-black shadow-xs">
                <Flame className="w-4 h-4 fill-emerald-500 text-emerald-500" />
                <span>+{simulationResult.delta}% Improvement</span>
              </div>
            </div>

            {/* Score Comparison Bars */}
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-6 items-center">
              {/* Before Score */}
              <div className="p-5 rounded-2xl bg-muted/50 dark:bg-slate-900/80 border border-border space-y-2.5">
                <div className="flex items-center justify-between text-xs text-muted-foreground">
                  <span className="font-semibold uppercase tracking-wider text-[10px]">Current Baseline</span>
                  <span className="font-bold text-foreground text-xl">{simulationResult.beforeScore}%</span>
                </div>
                <div className="w-full bg-border h-3.5 rounded-full overflow-hidden">
                  <div
                    className="bg-indigo-600 dark:bg-indigo-500 h-full rounded-full transition-all duration-700"
                    style={{ width: `${simulationResult.beforeScore}%` }}
                  />
                </div>
                <div className="text-[11px] text-muted-foreground">Evaluated on your verified skills portfolio</div>
              </div>

              {/* After Score */}
              <div className="p-5 rounded-2xl bg-gradient-to-b from-cyan-500/10 to-card dark:from-cyan-950/50 dark:to-slate-900/80 border border-cyan-400 dark:border-cyan-500/50 space-y-2.5 glow-cyan shadow-sm">
                <div className="flex items-center justify-between text-xs text-cyan-800 dark:text-cyan-300">
                  <span className="font-bold flex items-center gap-1 uppercase tracking-wider text-[10px]">
                    <Sparkles className="w-3.5 h-3.5 text-cyan-600 dark:text-cyan-400" />
                    <span>After Learning New Skills</span>
                  </span>
                  <span className="font-black text-cyan-600 dark:text-cyan-300 text-2xl">{simulationResult.afterScore}%</span>
                </div>
                <div className="w-full bg-border h-3.5 rounded-full overflow-hidden">
                  <div
                    className="bg-gradient-to-r from-cyan-500 to-emerald-500 dark:from-cyan-400 dark:to-emerald-400 h-full rounded-full transition-all duration-700"
                    style={{ width: `${simulationResult.afterScore}%` }}
                  />
                </div>
                <div className="text-[11px] text-emerald-600 dark:text-emerald-400 font-semibold flex items-center gap-1">
                  <CheckCircle2 className="w-3.5 h-3.5 shrink-0" />
                  <span>Unlocks top-tier hiring bracket for target positions</span>
                </div>
              </div>
            </div>

            {/* AI Strategic Insight */}
            <div className="p-4 rounded-2xl bg-card border border-border text-xs text-foreground leading-relaxed shadow-xs">
              <div className="font-bold text-cyan-600 dark:text-cyan-400 mb-1 flex items-center gap-1.5">
                <Sparkles className="w-3.5 h-3.5" />
                <span>AI Strategic Insight & Explanation:</span>
              </div>
              <p className="text-muted-foreground">{simulationResult.strategicInsight}</p>
            </div>
          </div>

          {/* Right Card: Simulated Skills ROI Matrix */}
          <div className="lg:col-span-4 p-6 rounded-3xl glass-panel border border-border flex flex-col justify-between space-y-4">
            <div className="space-y-1">
              <h3 className="text-sm font-bold text-foreground flex items-center gap-2">
                <TrendingUp className="w-4 h-4 text-emerald-600 dark:text-emerald-400" />
                <span>Simulated Skills ROI Contribution</span>
              </h3>
              <p className="text-[11px] text-muted-foreground">
                Individual compatibility boost contributed per skill
              </p>
            </div>

            <div className="space-y-2.5 flex-1">
              {simulationResult.addedSkills && simulationResult.addedSkills.length > 0 ? (
                simulationResult.addedSkills.map((sk: any) => (
                  <div
                    key={sk.name}
                    className="p-3 rounded-xl bg-muted/40 border border-border flex items-center justify-between text-xs shadow-xs"
                  >
                    <div className="flex items-center gap-2">
                      <span className="w-2 h-2 rounded-full bg-cyan-500" />
                      <span className="font-bold text-foreground">{sk.name}</span>
                      <span className="text-[10px] text-muted-foreground">({sk.category})</span>
                    </div>
                    <span className="font-bold text-emerald-600 dark:text-emerald-400 bg-emerald-500/10 border border-emerald-500/30 px-2 py-0.5 rounded">
                      +{sk.roiContribution}%
                    </span>
                  </div>
                ))
              ) : (
                <div className="text-xs text-muted-foreground text-center py-6">
                  Select skills below to view individual ROI contribution
                </div>
              )}
            </div>

            <div className="text-[10px] text-muted-foreground text-center pt-2 border-t border-border">
              Calculated dynamically via vector weights and job requirements
            </div>
          </div>
        </div>
      )}

      {/* Recommended Skill Gaps For Target Career */}
      {careerSkillGaps.length > 0 && (
        <div className="p-5 rounded-2xl bg-indigo-50/50 dark:bg-indigo-950/20 border border-indigo-200 dark:border-indigo-500/20 space-y-3">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-2">
              <Target className="w-4 h-4 text-indigo-600 dark:text-indigo-400" />
              <span className="text-xs font-bold text-foreground">
                High-Impact Skill Gaps for {targetCareer?.name}:
              </span>
            </div>
            <span className="text-[11px] text-muted-foreground">Click to add directly to simulation</span>
          </div>

          <div className="flex flex-wrap gap-2">
            {careerSkillGaps.map((sk) => {
              const isSelected = simulatedSkills.includes(sk.name);
              return (
                <button
                  key={sk.id || sk.name}
                  onClick={() => handleToggleSimSkill(sk.name)}
                  className={`px-3 py-1.5 rounded-xl text-xs font-semibold border transition-all flex items-center gap-1.5 ${
                    isSelected
                      ? 'bg-indigo-600 text-white border-indigo-600 shadow-sm'
                      : 'bg-card text-foreground border-border hover:border-indigo-400 shadow-xs'
                  }`}
                >
                  {isSelected ? <Check className="w-3.5 h-3.5" /> : <Plus className="w-3.5 h-3.5 text-indigo-500" />}
                  <span>{sk.name}</span>
                  <span className="text-[10px] opacity-75 font-normal">({sk.category})</span>
                </button>
              );
            })}
          </div>
        </div>
      )}

      {/* Multi-Skill Interactive Selector */}
      <div className="p-6 sm:p-7 rounded-3xl glass-panel border border-border space-y-5">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 border-b border-border pb-4">
          <div>
            <h3 className="text-base font-bold text-foreground flex items-center gap-2">
              <Zap className="w-4 h-4 text-amber-500 fill-amber-500" />
              <span>Select Hypothetical Skills to Acquire</span>
            </h3>
            <p className="text-xs text-muted-foreground">
              Click any skill below to toggle simulation state ({simulatedSkills.length} selected)
            </p>
          </div>

          <div className="flex items-center gap-3">
            {simulatedSkills.length > 0 && (
              <button
                onClick={() => {
                  setSimulatedSkills([]);
                  setSimulationResult(null);
                }}
                className="text-xs text-muted-foreground hover:text-rose-600 dark:hover:text-rose-400 transition-colors"
              >
                Clear Selection
              </button>
            )}

            <button
              onClick={() => triggerSimulation(simulatedSkills, selectedCareerId)}
              disabled={simulating || simulatedSkills.length === 0}
              className="px-4 py-2 rounded-xl bg-gradient-to-r from-indigo-600 to-cyan-600 hover:from-indigo-500 hover:to-cyan-500 text-white text-xs font-bold shadow-md shadow-indigo-600/20 transition-all flex items-center gap-1.5"
            >
              <RefreshCw className={`w-3.5 h-3.5 ${simulating ? 'animate-spin' : ''}`} />
              <span>{simulating ? 'Calculating...' : 'Recalculate AI Match'}</span>
            </button>
          </div>
        </div>

        {/* Selected Skills Chips */}
        <div className="flex flex-wrap items-center gap-2 p-3.5 rounded-2xl bg-muted/40 border border-border min-h-[50px]">
          {simulatedSkills.length > 0 ? (
            simulatedSkills.map((s) => (
              <span
                key={s}
                onClick={() => handleToggleSimSkill(s)}
                className="cursor-pointer inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-gradient-to-r from-indigo-600 to-cyan-600 text-white text-xs font-bold shadow-md hover:opacity-85 transition-all"
              >
                <span>{s}</span>
                <X className="w-3.5 h-3.5 text-cyan-200" />
              </span>
            ))
          ) : (
            <span className="text-xs text-muted-foreground">
              No hypothetical skills selected. Click any skill badge below to simulate career improvement!
            </span>
          )}
        </div>

        {/* Search & Category Filter */}
        <div className="flex flex-col sm:flex-row items-center gap-3 pt-2">
          <div className="relative flex-1 w-full">
            <Search className="w-4 h-4 absolute left-3.5 top-1/2 -translate-y-1/2 text-muted-foreground" />
            <input
              type="text"
              placeholder="Search skills to simulate (e.g. Docker, Redis, Kubernetes)..."
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              className="w-full pl-10 pr-4 py-2 bg-card border border-border rounded-xl text-xs text-foreground placeholder-muted-foreground focus:outline-none focus:border-indigo-500"
            />
          </div>

          <div className="flex items-center gap-1.5 overflow-x-auto w-full sm:w-auto pb-1 sm:pb-0">
            {categories.slice(0, 5).map((cat) => (
              <button
                key={cat}
                onClick={() => setSelectedCategory(cat)}
                className={`px-3 py-1.5 rounded-xl text-xs font-semibold whitespace-nowrap transition-all ${
                  selectedCategory === cat
                    ? 'bg-foreground text-background shadow-xs'
                    : 'bg-card text-muted-foreground hover:text-foreground border border-border'
                }`}
              >
                {cat}
              </button>
            ))}
          </div>
        </div>

        {/* Available Skills Grid */}
        <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-6 gap-2.5 pt-2 max-h-72 overflow-y-auto pr-1">
          {filteredSkills.map((s) => {
            const isSelected = simulatedSkills.includes(s.name);
            return (
              <button
                key={s.id || s.name}
                onClick={() => handleToggleSimSkill(s.name)}
                className={`p-2.5 rounded-xl text-xs font-medium border transition-all flex items-center justify-between gap-1 text-left ${
                  isSelected
                    ? 'bg-cyan-50 dark:bg-cyan-500/20 border-cyan-400 text-cyan-950 dark:text-cyan-200 font-bold shadow-xs'
                    : 'bg-card border-border text-foreground hover:border-border hover:bg-muted/50'
                }`}
              >
                <span className="truncate">{s.name}</span>
                {isSelected ? (
                  <CheckCircle2 className="w-3.5 h-3.5 text-cyan-600 dark:text-cyan-400 shrink-0" />
                ) : (
                  <Plus className="w-3.5 h-3.5 text-muted-foreground shrink-0" />
                )}
              </button>
            );
          })}
        </div>
      </div>

      {/* Newly Unlocked Careers & Jobs Grid */}
      {simulationResult && (
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-8">
          {/* Unlocked Careers */}
          <div className="space-y-4">
            <div>
              <h3 className="text-base font-bold text-foreground flex items-center gap-2">
                <Award className="w-4 h-4 text-indigo-600 dark:text-indigo-400" />
                <span>Simulated Career Trajectory Impact</span>
              </h3>
              <p className="text-xs text-muted-foreground">Compatibility delta across multiple career paths</p>
            </div>

            <div className="space-y-3">
              {simulationResult.unlockedCareers?.slice(0, 5).map((c: any) => (
                <div
                  key={c.id}
                  className="p-4 rounded-2xl glass-panel border border-border flex items-center justify-between shadow-xs"
                >
                  <div>
                    <div className="text-xs font-bold text-foreground">{c.name}</div>
                    <div className="text-[11px] text-muted-foreground">
                      Baseline: {c.beforeScore}% → Simulated: {c.afterScore}%
                    </div>
                  </div>

                  <span className="text-xs font-black text-emerald-600 dark:text-emerald-400 bg-emerald-500/10 border border-emerald-500/30 px-2.5 py-1 rounded-xl">
                    +{c.delta}%
                  </span>
                </div>
              ))}
            </div>
          </div>

          {/* Newly Unlocked Jobs */}
          <div className="space-y-4">
            <div>
              <h3 className="text-base font-bold text-foreground flex items-center gap-2">
                <Briefcase className="w-4 h-4 text-cyan-600 dark:text-cyan-400" />
                <span>Newly Unlocked Job Openings ({simulationResult.unlockedJobs?.length || 0})</span>
              </h3>
              <p className="text-xs text-muted-foreground">
                Job positions where simulated compatibility exceeds the hiring threshold
              </p>
            </div>

            <div className="space-y-3">
              {simulationResult.unlockedJobs?.slice(0, 5).map((j: any) => (
                <div
                  key={j.id}
                  className="p-4 rounded-2xl glass-panel border border-border space-y-2 shadow-xs"
                >
                  <div className="flex items-start justify-between">
                    <div>
                      <div className="text-xs font-bold text-foreground">{j.title}</div>
                      <div className="text-[11px] text-indigo-600 dark:text-indigo-400 font-semibold flex items-center gap-1">
                        <Building className="w-3 h-3" />
                        <span>{j.company}</span>
                      </div>
                    </div>
                    <span className="text-xs font-black text-cyan-600 dark:text-cyan-300 bg-cyan-500/10 border border-cyan-500/30 px-2 py-0.5 rounded-lg">
                      {j.afterScore}% Match (+{j.delta}%)
                    </span>
                  </div>

                  <div className="flex items-center justify-between text-[11px] text-muted-foreground border-t border-border pt-1.5">
                    <span className="flex items-center gap-1">
                      <MapPin className="w-3 h-3 text-muted-foreground" />
                      <span>{j.location}</span>
                    </span>
                    <span className="font-mono text-foreground font-semibold">{j.salaryRange}</span>
                  </div>
                </div>
              ))}
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
