'use client';

import React, { useState, useEffect, Suspense } from 'react';
import { useSearchParams } from 'next/navigation';
import {
  Milestone,
  CheckCircle2,
  Clock,
  ExternalLink,
  BookOpen,
  FolderGit2,
  Sparkles,
  ArrowRight,
  Layers,
  ChevronDown,
  RefreshCw,
} from 'lucide-react';
import { roadmapApi, careerApi, ApiError } from '@/lib/api';
import { useAuth } from '@/components/AuthProvider';
import AuthGuard from '@/components/AuthGuard';
import SkillBadge from '@/components/SkillBadge';

function RoadmapContent() {
  const searchParams = useSearchParams();
  const careerIdParam = searchParams.get('careerId');
  const { isAuthenticated } = useAuth();

  const [careers, setCareers] = useState<any[]>([]);
  const [selectedCareerId, setSelectedCareerId] = useState<string>('');
  const [roadmap, setRoadmap] = useState<any>(null);
  const [loading, setLoading] = useState(true);
  const [regenerating, setRegenerating] = useState(false);

  useEffect(() => {
    let isMounted = true;
    async function init() {
      if (!isAuthenticated) {
        setLoading(false);
        return;
      }
      try {
        setLoading(true);
        const cRes = await careerApi.getAllCareers();
        if (!isMounted) return;
        setCareers(cRes.careers || []);

        const targetId = careerIdParam || cRes.careers[0]?.id || '';
        setSelectedCareerId(targetId);

        if (targetId) {
          const rRes = await roadmapApi.getActiveRoadmap(targetId);
          if (isMounted) {
            setRoadmap(rRes.roadmap);
          }
        }
      } catch (err: any) {
        if (isMounted) {
          if (err instanceof ApiError && err.status === 401) {
            // Handled by auth expired event
          } else {
            console.error('Failed to load roadmap:', err);
          }
        }
      } finally {
        if (isMounted) {
          setLoading(false);
        }
      }
    }
    init();
    return () => {
      isMounted = false;
    };
  }, [careerIdParam, isAuthenticated]);

  const handleCareerChange = async (cId: string) => {
    setSelectedCareerId(cId);
    setLoading(true);
    try {
      const rRes = await roadmapApi.getActiveRoadmap(cId);
      setRoadmap(rRes.roadmap);
    } catch (err) {
      console.error(err);
    } finally {
      setLoading(false);
    }
  };

  const handleRegenerateRoadmap = async () => {
    if (!selectedCareerId) return;
    setRegenerating(true);
    try {
      const rRes = await roadmapApi.generateRoadmap(selectedCareerId);
      setRoadmap(rRes.roadmap);
    } catch (err) {
      console.error(err);
    } finally {
      setRegenerating(false);
    }
  };

  const handleToggleStatus = async (itemId: string, currentStatus: string) => {
    const nextStatus = currentStatus === 'completed' ? 'pending' : 'completed';
    try {
      const res = await roadmapApi.updateItemStatus(itemId, nextStatus);

      // Update local state
      setRoadmap((prev: any) => {
        if (!prev) return prev;
        const updatedSteps = prev.steps.map((step: any) =>
          step.id === itemId ? { ...step, status: nextStatus } : step
        );
        return {
          ...prev,
          overallProgress: res.overallProgress,
          steps: updatedSteps,
        };
      });
    } catch (err) {
      console.error('Failed to update status:', err);
    }
  };

  // Group steps by level
  const groupedLevels = React.useMemo(() => {
    if (!roadmap?.steps) return {};
    const groups: Record<number, any[]> = {};
    roadmap.steps.forEach((step: any) => {
      const lvl = step.level || 1;
      if (!groups[lvl]) groups[lvl] = [];
      groups[lvl].push(step);
    });
    return groups;
  }, [roadmap]);

  const levelTitles: Record<number, string> = {
    1: 'Foundation & Core Prerequisites',
    2: 'Primary Frameworks & Architecture',
    3: 'Advanced Systems & Scaling',
    4: 'Cloud Infrastructure & Specialization',
  };

  return (
    <div className="p-8 pl-72 space-y-8 max-w-7xl mx-auto">
      {/* Header */}
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div className="space-y-1">
          <div className="inline-flex items-center gap-2 px-2.5 py-1 rounded-full bg-indigo-50 dark:bg-indigo-950 border border-indigo-200 dark:border-indigo-500/30 text-indigo-700 dark:text-indigo-300 text-xs font-semibold">
            <Milestone className="w-3.5 h-3.5 text-cyan-500 dark:text-cyan-400" />
            <span>Topological Prerequisite Ordering</span>
          </div>
          <h1 className="text-2xl font-black text-slate-900 dark:text-white">Adaptive Learning Roadmap</h1>
          <p className="text-xs text-slate-500 dark:text-slate-400">
            Personalized progressive milestone curriculum tailored specifically to your missing competencies.
          </p>
        </div>

        {/* Career Selector */}
        <div className="flex items-center gap-3">
          <select
            value={selectedCareerId}
            onChange={(e) => handleCareerChange(e.target.value)}
            className="bg-white dark:bg-slate-900 border border-slate-300 dark:border-slate-700/80 rounded-xl px-3.5 py-2 text-xs font-semibold text-slate-800 dark:text-slate-200 focus:outline-none focus:border-indigo-500 shadow-sm"
          >
            {careers.map((c) => (
              <option key={c.id} value={c.id}>
                {c.name} Roadmap
              </option>
            ))}
          </select>

          <button
            onClick={handleRegenerateRoadmap}
            disabled={regenerating}
            className="px-3.5 py-2 rounded-xl bg-slate-100 hover:bg-slate-200 dark:bg-slate-800 dark:hover:bg-slate-700 border border-slate-200 dark:border-slate-700 text-slate-700 dark:text-slate-300 text-xs font-semibold flex items-center gap-1.5 transition-colors disabled:opacity-50 shadow-sm"
          >
            <RefreshCw className={`w-3.5 h-3.5 ${regenerating ? 'animate-spin' : ''}`} />
            <span>Regenerate</span>
          </button>
        </div>
      </div>

      {loading ? (
        <div className="flex items-center justify-center min-h-[50vh]">
          <div className="w-8 h-8 border-3 border-indigo-500 border-t-transparent rounded-full animate-spin" />
        </div>
      ) : roadmap ? (
        <div className="space-y-8">
          {/* Progress Card */}
          <div className="p-6 rounded-2xl glass-panel border border-indigo-200 dark:border-indigo-500/20 bg-gradient-to-r from-indigo-50/50 via-white to-cyan-50/50 dark:from-indigo-950/40 dark:via-slate-900 dark:to-cyan-950/30 space-y-3">
            <div className="flex items-center justify-between">
              <div>
                <span className="text-xs text-cyan-600 dark:text-cyan-400 font-bold uppercase tracking-wider">
                  Roadmap Milestone Tracker
                </span>
                <h2 className="text-lg font-bold text-slate-900 dark:text-white">
                  Target Track: {roadmap.targetCareerName}
                </h2>
              </div>
              <div className="text-right">
                <span className="text-2xl font-black text-indigo-600 dark:text-indigo-400">{roadmap.overallProgress}%</span>
                <div className="text-[10px] text-slate-500 dark:text-slate-400 font-medium">Completed</div>
              </div>
            </div>

            <div className="w-full bg-slate-200 dark:bg-slate-800 h-2.5 rounded-full overflow-hidden">
              <div
                className="bg-gradient-to-r from-indigo-500 via-cyan-400 to-emerald-400 h-full rounded-full transition-all duration-500"
                style={{ width: `${roadmap.overallProgress}%` }}
              />
            </div>
          </div>

          {/* Progressive Levels */}
          <div className="space-y-8">
            {Object.entries(groupedLevels).map(([levelStr, steps]) => {
              const level = parseInt(levelStr);
              return (
                <div key={level} className="space-y-4">
                  <div className="flex items-center gap-3">
                    <div className="w-8 h-8 rounded-xl bg-indigo-100 dark:bg-indigo-600/30 border border-indigo-200 dark:border-indigo-500/40 text-indigo-700 dark:text-indigo-300 flex items-center justify-center text-xs font-black">
                      L{level}
                    </div>
                    <div>
                      <h3 className="text-sm font-bold text-slate-900 dark:text-white">
                        Level {level} — {levelTitles[level] || 'Advanced Specialization'}
                      </h3>
                      <p className="text-[11px] text-slate-500 dark:text-slate-400">
                        {steps.length} prerequisite modules in this milestone
                      </p>
                    </div>
                  </div>

                  <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
                    {(steps as any[]).map((step: any) => {
                      const isCompleted = step.status === 'completed';
                      return (
                        <div
                          key={step.id}
                          className={`p-5 rounded-2xl glass-panel border transition-all space-y-4 flex flex-col justify-between ${
                            isCompleted
                              ? 'border-emerald-300 dark:border-emerald-500/40 bg-emerald-50/50 dark:bg-emerald-950/10'
                              : 'border-slate-200 dark:border-slate-800/90'
                          }`}
                        >
                          <div className="space-y-3">
                            <div className="flex items-start justify-between gap-3">
                              <div className="space-y-1">
                                <div className="flex items-center gap-2">
                                  <h4 className="text-base font-bold text-slate-900 dark:text-white">{step.skillName}</h4>
                                  <span className="text-[10px] bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-400 px-2 py-0.5 rounded-full border border-slate-200 dark:border-slate-700">
                                    {step.category}
                                  </span>
                                </div>
                                <div className="flex items-center gap-2 text-[11px] text-slate-500 dark:text-slate-400">
                                  <Clock className="w-3.5 h-3.5 text-indigo-500 dark:text-indigo-400" />
                                  <span>Est. {step.estimatedHours} study hours</span>
                                </div>
                              </div>

                              <button
                                onClick={() => handleToggleStatus(step.id, step.status)}
                                className={`px-3 py-1.5 rounded-lg text-xs font-bold transition-all flex items-center gap-1.5 ${
                                  isCompleted
                                    ? 'bg-emerald-600 text-white shadow-md shadow-emerald-600/20'
                                    : 'bg-slate-100 hover:bg-slate-200 dark:bg-slate-800 dark:hover:bg-slate-700 text-slate-700 dark:text-slate-300 border border-slate-200 dark:border-slate-700 shadow-sm'
                                }`}
                              >
                                <CheckCircle2 className="w-3.5 h-3.5" />
                                <span>{isCompleted ? 'Completed' : 'Mark Done'}</span>
                              </button>
                            </div>

                            <p className="text-xs text-slate-600 dark:text-slate-200 leading-relaxed">{step.reason}</p>

                            {/* Practical Project Prompt */}
                            {step.projectIdea && (
                              <div className="p-3.5 rounded-xl bg-slate-50 dark:bg-slate-900/90 border border-slate-200 dark:border-slate-800 text-xs space-y-1">
                                <div className="font-bold text-cyan-700 dark:text-cyan-400 flex items-center gap-1.5">
                                  <FolderGit2 className="w-3.5 h-3.5" />
                                  <span>Suggested Practical Project</span>
                                </div>
                                <p className="text-[11px] text-slate-700 dark:text-slate-300 leading-relaxed">
                                  {step.projectIdea}
                                </p>
                              </div>
                            )}

                            {/* Learning Resources */}
                            {step.resources && step.resources.length > 0 && (
                              <div className="space-y-2 pt-2 border-t border-slate-200 dark:border-slate-800">
                                <div className="text-[10px] text-slate-600 dark:text-slate-400 font-bold uppercase tracking-wider flex items-center gap-1">
                                  <BookOpen className="w-3.5 h-3.5 text-indigo-500 dark:text-indigo-400" />
                                  <span>Curated Learning Resources</span>
                                </div>
                                <div className="space-y-1.5">
                                  {step.resources.map((res: any, rIdx: number) => (
                                    <a
                                      key={rIdx}
                                      href={res.url}
                                      target="_blank"
                                      rel="noopener noreferrer"
                                      className="flex items-center justify-between p-2.5 rounded-lg bg-slate-50 dark:bg-slate-950/60 hover:bg-slate-100 dark:hover:bg-slate-900 border border-slate-200 dark:border-slate-800 text-xs text-slate-800 dark:text-slate-200 hover:text-cyan-600 dark:hover:text-cyan-300 transition-colors group shadow-xs"
                                    >
                                      <span className="truncate max-w-[280px] font-medium">{res.title}</span>
                                      <ExternalLink className="w-3.5 h-3.5 text-slate-400 dark:text-slate-400 group-hover:text-cyan-500 dark:group-hover:text-cyan-400 shrink-0 ml-2" />
                                    </a>
                                  ))}
                                </div>
                              </div>
                            )}
                          </div>
                        </div>
                      );
                    })}
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      ) : (
        <div className="p-12 rounded-2xl glass-panel border border-slate-200 dark:border-slate-800 text-center space-y-3">
          <p className="text-xs text-slate-500 dark:text-slate-400">Select a career track to generate an adaptive roadmap.</p>
        </div>
      )}
    </div>
  );
}

export default function RoadmapPage() {
  return (
    <AuthGuard
      title="Adaptive Career Learning Roadmap"
      description="Sign in to generate tailored, prerequisite-ordered learning paths with topological sorting, curated tutorials, and project ideas."
      featureBadge="Learning Roadmaps"
    >
      <Suspense
        fallback={
          <div className="p-8 pl-72 flex items-center justify-center min-h-[80vh]">
            <div className="w-8 h-8 border-3 border-indigo-500 border-t-transparent rounded-full animate-spin" />
          </div>
        }
      >
        <RoadmapContent />
      </Suspense>
    </AuthGuard>
  );
}

