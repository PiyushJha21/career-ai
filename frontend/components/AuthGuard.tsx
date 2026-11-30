'use client';

import React, { useState } from 'react';
import Link from 'next/link';
import { usePathname } from 'next/navigation';
import {
  Lock,
  Zap,
  Sparkles,
  ArrowRight,
  ShieldCheck,
  CheckCircle2,
  Cpu,
  Layers,
} from 'lucide-react';
import { useAuth } from './AuthProvider';

interface AuthGuardProps {
  children: React.ReactNode;
  title?: string;
  description?: string;
  featureBadge?: string;
  previewContent?: React.ReactNode;
}

export default function AuthGuard({
  children,
  title = 'Unlock Your Career Intelligence',
  description = 'Sign in to access personalized analytics, skill gap evaluations, and AI What-If simulations.',
  featureBadge = 'Authentication Required',
  previewContent,
}: AuthGuardProps) {
  const { isAuthenticated, isLoading, demoLogin } = useAuth();
  const pathname = usePathname();
  const [isDemoSigningIn, setIsDemoSigningIn] = useState(false);

  if (isLoading) {
    return (
      <div className="p-8 pl-72 flex items-center justify-center min-h-[70vh]">
        <div className="flex flex-col items-center gap-4 text-center">
          <div className="w-10 h-10 border-3 border-indigo-500 border-t-transparent rounded-full animate-spin" />
          <div className="space-y-1">
            <h3 className="text-sm font-bold text-foreground">Verifying Session...</h3>
            <p className="text-xs text-muted-foreground">Connecting to Career.AI intelligence engine</p>
          </div>
        </div>
      </div>
    );
  }

  if (isAuthenticated) {
    return <>{children}</>;
  }

  const handleDemoClick = async () => {
    try {
      setIsDemoSigningIn(true);
      await demoLogin();
    } catch (err) {
      console.error('Demo login failed:', err);
    } finally {
      setIsDemoSigningIn(false);
    }
  };

  return (
    <div className="p-8 pl-72 space-y-8 max-w-5xl mx-auto animate-in fade-in duration-300">
      {/* Hero Guest Card */}
      <div className="p-8 sm:p-10 rounded-3xl glass-panel border border-indigo-200 dark:border-indigo-500/30 bg-gradient-to-br from-indigo-50/70 via-background to-cyan-50/60 dark:from-indigo-950/40 dark:via-[#090d16] dark:to-cyan-950/30 space-y-6 relative overflow-hidden shadow-xl">
        {/* Glow Accent */}
        <div className="absolute top-0 right-0 w-96 h-96 bg-indigo-500/10 dark:bg-indigo-500/15 rounded-full blur-3xl pointer-events-none" />

        <div className="space-y-3 relative z-10 max-w-2xl">
          <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-indigo-100 dark:bg-indigo-950 border border-indigo-300 dark:border-indigo-500/40 text-indigo-800 dark:text-indigo-300 text-xs font-semibold">
            <Lock className="w-3.5 h-3.5 text-indigo-600 dark:text-indigo-400" />
            <span>{featureBadge}</span>
          </div>

          <h1 className="text-3xl sm:text-4xl font-black tracking-tight text-foreground">
            {title}
          </h1>

          <p className="text-sm text-muted-foreground leading-relaxed">
            {description}
          </p>
        </div>

        {/* Action Buttons */}
        <div className="pt-2 flex flex-wrap items-center gap-3.5 relative z-10">
          <button
            onClick={handleDemoClick}
            disabled={isDemoSigningIn}
            className="px-5 py-3 rounded-xl bg-gradient-to-r from-indigo-600 via-indigo-500 to-cyan-500 hover:from-indigo-500 hover:to-cyan-400 text-white text-xs font-bold shadow-lg shadow-indigo-600/30 transition-all flex items-center gap-2"
          >
            <Zap className="w-4 h-4 text-amber-300 fill-amber-300" />
            <span>{isDemoSigningIn ? 'Setting Up Session...' : '1-Click Demo Login (Piyush Kumar Jha)'}</span>
          </button>

          <Link
            href={`/login?returnUrl=${encodeURIComponent(pathname)}`}
            className="px-5 py-3 rounded-xl bg-card hover:bg-muted border border-border text-foreground text-xs font-bold transition-all flex items-center gap-1.5 shadow-xs"
          >
            <span>Sign In</span>
            <ArrowRight className="w-3.5 h-3.5" />
          </Link>

          <Link
            href={`/register?returnUrl=${encodeURIComponent(pathname)}`}
            className="px-5 py-3 rounded-xl bg-muted/60 hover:bg-muted text-muted-foreground hover:text-foreground text-xs font-semibold transition-all"
          >
            Create Account
          </Link>
        </div>

        {/* Feature Highlights Grid */}
        <div className="pt-6 border-t border-border grid grid-cols-1 sm:grid-cols-3 gap-4 relative z-10 text-xs">
          <div className="flex items-start gap-2.5">
            <CheckCircle2 className="w-4 h-4 text-emerald-500 shrink-0 mt-0.5" />
            <div>
              <div className="font-bold text-foreground">Real Database Profile</div>
              <div className="text-[11px] text-muted-foreground">Pre-seeded with 12 verified skills, verified education, and projects.</div>
            </div>
          </div>

          <div className="flex items-start gap-2.5">
            <CheckCircle2 className="w-4 h-4 text-cyan-500 shrink-0 mt-0.5" />
            <div>
              <div className="font-bold text-foreground">Live AI Recalculation</div>
              <div className="text-[11px] text-muted-foreground">Deterministic vector matching and real-time skill ROI metrics.</div>
            </div>
          </div>

          <div className="flex items-start gap-2.5">
            <CheckCircle2 className="w-4 h-4 text-indigo-500 shrink-0 mt-0.5" />
            <div>
              <div className="font-bold text-foreground">Zero Friction Access</div>
              <div className="text-[11px] text-muted-foreground">Instant 1-click authentication without registration hurdles.</div>
            </div>
          </div>
        </div>
      </div>

      {previewContent && (
        <div className="space-y-4">
          <div className="text-xs font-bold text-muted-foreground uppercase tracking-wider">
            Feature Preview & Overview
          </div>
          {previewContent}
        </div>
      )}
    </div>
  );
}
