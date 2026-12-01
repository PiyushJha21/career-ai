'use client';

import React, { useEffect, useState } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import {
  Zap,
  Sparkles,
  ArrowRight,
  Brain,
  Network,
  Milestone,
  CheckCircle2,
  FileText,
  Briefcase,
  ChevronRight,
  Cpu,
  Layers,
  TrendingUp,
} from 'lucide-react';
import GithubIcon from '@/components/GithubIcon';
import ThemeToggle from '@/components/ThemeToggle';
import { useAuth } from '@/components/AuthProvider';

export default function LandingPage() {
  const router = useRouter();
  const { user, demoLogin, isAuthenticated } = useAuth();
  const [isDemoLoading, setIsDemoLoading] = useState(false);
  const [demoError, setDemoError] = useState<string | null>(null);

  // Redirect already-authenticated users to dashboard
  useEffect(() => {
    if (isAuthenticated) {
      router.push('/dashboard');
    }
  }, [isAuthenticated, router]);

  const handleDemoLogin = async () => {
    if (isDemoLoading) return; // Prevent duplicate requests
    setDemoError(null);
    try {
      setIsDemoLoading(true);
      await demoLogin('/dashboard');
    } catch (err: any) {
      const msg =
        err?.status === 503
          ? 'The database is temporarily unavailable. Please try again in a moment.'
          : err?.status === 404
          ? 'Demo account not found. Please contact the administrator.'
          : err?.message?.includes('fetch') || err?.status === 0
          ? 'Cannot reach the server. Please check your connection.'
          : 'Demo login failed. Please try again.';
      setDemoError(msg);
      console.error('[DemoLogin] Error:', err);
    } finally {
      setIsDemoLoading(false);
    }
  };

  const capabilities = [
    {
      icon: FileText,
      title: '1. Intelligent Resume & Project Parser',
      description:
        'Extracts skills, work experience, academic background, and project stacks from PDF, DOCX, and TXT files with NLP tokenization.',
      badge: 'NLP & Tokenization',
    },
    {
      icon: Brain,
      title: '2. AI Skill Extraction & Normalization',
      description:
        'Converts arbitrary aliases (e.g. "JS", "NodeJS", "postgres") into canonical ontology entities with category confidence scoring.',
      badge: 'Ontology Mapping',
    },
    {
      icon: Briefcase,
      title: '3. Job Description Analyzer',
      description:
        'Analyzes live job descriptions to extract required and preferred skills, experience levels, and domain requirements in real time.',
      badge: 'Requirement Mining',
    },
    {
      icon: TrendingUp,
      title: '4. Semantic Vector Skill Matching',
      description:
        'Calculates weighted compatibility scores using TF-IDF text similarity and multi-factor competency overlap rather than simple keyword matches.',
      badge: 'Vector Matcher',
    },
    {
      icon: Network,
      title: '5. Skill Knowledge Graph',
      description:
        'Maps 40+ skills with prerequisite, specialization, and framework relationships to ensure logical learning progression.',
      badge: 'Graph Ontology',
    },
    {
      icon: Milestone,
      title: '6. Adaptive Learning Roadmap',
      description:
        'Generates progressive multi-level curriculums based on topological prerequisite ordering, curated resources, and project ideas.',
      badge: 'Topological Sort',
    },
    {
      icon: Sparkles,
      title: '7. What-If Career Simulator',
      description:
        'Simulates the career impact of learning new skills in real time. Visualizes score improvement (+X%) and newly unlocked jobs.',
      badge: 'Showstopper AI Sim',
      highlight: true,
    },
    {
      icon: Cpu,
      title: '8. Explainable AI (XAI) Attribution',
      description:
        'Provides transparent mathematical explanations for every career and job recommendation with positive and negative feature weights.',
      badge: 'Transparent AI',
    },
  ];

  return (
    <div className="min-h-screen bg-background text-foreground flex flex-col selection:bg-indigo-500 selection:text-white transition-colors duration-200">
      {/* Top Hero Navigation */}
      <header className="border-b border-border bg-background/85 backdrop-blur-xl sticky top-0 z-50 transition-colors">
        <div className="max-w-7xl mx-auto px-6 h-18 flex items-center justify-between">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-xl bg-gradient-to-tr from-indigo-600 via-indigo-500 to-cyan-400 flex items-center justify-center shadow-lg shadow-indigo-500/25">
              <Zap className="w-5 h-5 text-white fill-white" />
            </div>
            <div>
              <div className="font-extrabold text-lg tracking-tight flex items-center gap-0.5 text-foreground">
                <span>Career</span>
                <span className="text-cyan-500 dark:text-cyan-400 font-extrabold">.AI</span>
              </div>
              <div className="text-[9px] text-muted-foreground font-semibold tracking-wider uppercase">
                AI Career Intelligence Engine
              </div>
            </div>
          </div>

          <div className="flex items-center gap-3">
            {/* Theme Toggle Button */}
            <ThemeToggle />

            <button
              onClick={handleDemoLogin}
              disabled={isDemoLoading}
              className="px-4 py-2 rounded-xl bg-card hover:bg-muted border border-border text-foreground text-xs font-semibold transition-all flex items-center gap-1.5 shadow-xs disabled:opacity-60 disabled:cursor-not-allowed"
            >
              <Zap className="w-3.5 h-3.5 text-amber-500 fill-amber-500" />
              <span>{isDemoLoading ? 'Authenticating...' : '1-Click Demo Login'}</span>
            </button>
            <Link
              href={user ? '/dashboard' : '/login'}
              className="px-5 py-2 rounded-xl bg-gradient-to-r from-indigo-600 to-cyan-500 hover:from-indigo-500 hover:to-cyan-400 text-white text-xs font-bold shadow-lg shadow-indigo-600/25 transition-all flex items-center gap-1.5"
            >
              <span>{user ? 'Enter Dashboard' : 'Get Started'}</span>
              <ArrowRight className="w-3.5 h-3.5" />
            </Link>
          </div>
        </div>
      </header>

      {/* Hero Section */}
      <section className="relative pt-20 pb-24 px-6 overflow-hidden">
        <div className="absolute inset-0 bg-[radial-gradient(ellipse_at_top,_var(--tw-gradient-stops))] from-indigo-900/10 dark:from-indigo-900/20 via-transparent to-transparent pointer-events-none" />

        <div className="max-w-5xl mx-auto text-center relative z-10 space-y-6">
          <div className="inline-flex items-center gap-2 px-3.5 py-1.5 rounded-full bg-indigo-50 dark:bg-indigo-950/80 border border-indigo-200 dark:border-indigo-500/30 text-indigo-700 dark:text-indigo-300 text-xs font-semibold shadow-inner">
            <Sparkles className="w-3.5 h-3.5 text-cyan-600 dark:text-cyan-400 animate-pulse" />
            <span>Beyond Simple Keyword Resumes — Real Machine Intelligence</span>
          </div>

          <h1 className="text-4xl sm:text-6xl font-black tracking-tight text-foreground leading-tight">
            AI-Powered <span className="bg-clip-text text-transparent bg-gradient-to-r from-indigo-600 via-cyan-500 to-emerald-500 dark:from-indigo-400 dark:via-cyan-300 dark:to-emerald-400">Career Intelligence</span> & What-If Simulator
          </h1>

          <p className="text-base sm:text-lg text-muted-foreground max-w-3xl mx-auto leading-relaxed">
            A comprehensive career analytics engine combining resume parsing, NLP skill extraction, semantic vector matching, prerequisite knowledge graphs, adaptive learning roadmaps, and real-time What-If simulations.
          </p>

          <div className="pt-4 flex flex-wrap items-center justify-center gap-4">
            {/* Demo Error Banner */}
            {demoError && (
              <div className="w-full flex items-center gap-3 px-4 py-3 rounded-xl bg-red-50 dark:bg-red-950/50 border border-red-200 dark:border-red-500/40 text-red-700 dark:text-red-300 text-xs font-medium">
                <span className="shrink-0">⚠️</span>
                <span>{demoError}</span>
                <button
                  onClick={() => setDemoError(null)}
                  className="ml-auto text-red-500 hover:text-red-700 dark:hover:text-red-200 text-base leading-none"
                  aria-label="Dismiss error"
                >
                  ×
                </button>
              </div>
            )}
            <button
              onClick={handleDemoLogin}
              disabled={isDemoLoading}
              className="px-6 py-3.5 rounded-xl bg-gradient-to-r from-indigo-600 via-indigo-500 to-cyan-500 hover:scale-105 transition-all text-white text-sm font-bold shadow-xl shadow-indigo-600/30 flex items-center gap-2 disabled:opacity-60 disabled:cursor-not-allowed disabled:hover:scale-100"
            >
              <Zap className="w-4 h-4 fill-white" />
              <span>{isDemoLoading ? 'Authenticating...' : 'Explore Demo Profile (Piyush Kumar Jha)'}</span>
            </button>
            <Link
              href="/simulator"
              className="px-6 py-3.5 rounded-xl bg-card hover:bg-muted border border-border text-foreground text-sm font-semibold transition-all flex items-center gap-2 shadow-xs"
            >
              <Sparkles className="w-4 h-4 text-cyan-600 dark:text-cyan-400" />
              <span>Try What-If Simulator</span>
            </Link>
          </div>

          {/* Quick Metrics Bar */}
          <div className="pt-12 grid grid-cols-2 md:grid-cols-4 gap-4 max-w-4xl mx-auto text-left">
            <div className="p-4 rounded-xl glass-panel">
              <div className="text-2xl font-black text-indigo-600 dark:text-indigo-400">40+</div>
              <div className="text-xs text-muted-foreground font-medium mt-0.5">Normalized Skills Ontology</div>
            </div>
            <div className="p-4 rounded-xl glass-panel">
              <div className="text-2xl font-black text-cyan-600 dark:text-cyan-400">30+</div>
              <div className="text-xs text-muted-foreground font-medium mt-0.5">Realistic Indian Tech Jobs</div>
            </div>
            <div className="p-4 rounded-xl glass-panel">
              <div className="text-2xl font-black text-emerald-600 dark:text-emerald-400">10+</div>
              <div className="text-xs text-muted-foreground font-medium mt-0.5">AI Career Intelligence Tracks</div>
            </div>
            <div className="p-4 rounded-xl glass-panel">
              <div className="text-2xl font-black text-pink-600 dark:text-pink-400">100%</div>
              <div className="text-xs text-muted-foreground font-medium mt-0.5">Explainable AI Attribution</div>
            </div>
          </div>
        </div>
      </section>

      {/* Feature Capabilities Grid */}
      <section className="py-20 px-6 max-w-7xl mx-auto w-full space-y-12">
        <div className="text-center space-y-3">
          <div className="text-xs font-bold text-indigo-600 dark:text-indigo-400 uppercase tracking-wider">
            Architecture & Pipeline
          </div>
          <h2 className="text-3xl font-extrabold text-foreground">8 Core Intelligence Capabilities</h2>
          <p className="text-xs text-muted-foreground max-w-2xl mx-auto">
            Engineered with a clean, extensible Node.js/TypeScript AI pipeline and interactive Next.js interfaces.
          </p>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
          {capabilities.map((cap, i) => {
            const Icon = cap.icon;
            return (
              <div
                key={i}
                className={`p-5 rounded-2xl glass-panel glass-panel-hover flex flex-col justify-between relative overflow-hidden ${
                  cap.highlight ? 'border-cyan-500/40 bg-gradient-to-b from-indigo-50/50 dark:from-indigo-950/50 to-card' : ''
                }`}
              >
                <div className="space-y-3">
                  <div className="flex items-center justify-between">
                    <div className="w-10 h-10 rounded-xl bg-indigo-100 dark:bg-indigo-600/20 border border-indigo-200 dark:border-indigo-500/30 flex items-center justify-center text-indigo-600 dark:text-indigo-400">
                      <Icon className="w-5 h-5" />
                    </div>
                    <span className="text-[10px] bg-muted text-muted-foreground font-semibold px-2 py-0.5 rounded-full border border-border">
                      {cap.badge}
                    </span>
                  </div>
                  <h3 className="text-sm font-bold text-foreground">{cap.title}</h3>
                  <p className="text-xs text-muted-foreground leading-relaxed">{cap.description}</p>
                </div>

                <div className="pt-4 mt-4 border-t border-border flex items-center justify-between text-xs text-indigo-600 dark:text-indigo-400 font-semibold">
                  <span>Explore Module</span>
                  <ChevronRight className="w-4 h-4" />
                </div>
              </div>
            );
          })}
        </div>
      </section>

      {/* AI Pipeline Flow Diagram */}
      <section className="py-16 px-6 max-w-6xl mx-auto w-full">
        <div className="p-8 rounded-3xl glass-panel border border-indigo-500/20 space-y-6">
          <div className="text-center space-y-2">
            <h3 className="text-2xl font-bold text-foreground">Full-Stack AI Data Pipeline</h3>
            <p className="text-xs text-muted-foreground">Deterministic NLP, Graph Traversals, and Vector Matching Workflow</p>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-4 gap-4 text-xs">
            <div className="p-4 rounded-xl bg-card border border-border space-y-1.5 shadow-xs">
              <div className="font-bold text-indigo-600 dark:text-indigo-400">1. Ingestion Layer</div>
              <p className="text-muted-foreground text-[11px]">PDF/DOCX raw parser, GitHub repo language scanner, and custom project inputs.</p>
            </div>
            <div className="p-4 rounded-xl bg-card border border-border space-y-1.5 shadow-xs">
              <div className="font-bold text-cyan-600 dark:text-cyan-400">2. NLP & Normalizer</div>
              <p className="text-muted-foreground text-[11px]">N-gram token matching, boundary regex, and alias normalization dictionary.</p>
            </div>
            <div className="p-4 rounded-xl bg-card border border-border space-y-1.5 shadow-xs">
              <div className="font-bold text-emerald-600 dark:text-emerald-400">3. Knowledge Graph & Match</div>
              <p className="text-muted-foreground text-[11px]">TF-IDF vector cosine similarity, category strengths, and prerequisite traversal.</p>
            </div>
            <div className="p-4 rounded-xl bg-card border border-border space-y-1.5 shadow-xs">
              <div className="font-bold text-pink-600 dark:text-pink-400">4. Simulation & XAI</div>
              <p className="text-muted-foreground text-[11px]">Adaptive multi-level roadmaps, What-If delta calculation, and attribution weights.</p>
            </div>
          </div>
        </div>
      </section>

      {/* Footer */}
      <footer className="border-t border-border bg-card/60 py-8 px-6 text-center text-xs text-muted-foreground mt-auto transition-colors">
        <div className="max-w-7xl mx-auto flex flex-col sm:flex-row items-center justify-between gap-4">
          <div className="flex items-center gap-2">
            <Zap className="w-4 h-4 text-cyan-500" />
            <span className="text-foreground font-semibold">Career.AI</span>
            <span>— AI Career Intelligence Engine</span>
          </div>
          <div>Built with Next.js, Express, PostgreSQL & Pure Node.js AI Engine</div>
        </div>
      </footer>
    </div>
  );
}
