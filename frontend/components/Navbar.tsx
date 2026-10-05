'use client';

import React from 'react';
import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { Cpu, Sparkles, UserCheck } from 'lucide-react';
import { useAuth } from './AuthProvider';
import ThemeToggle from './ThemeToggle';

export default function Navbar() {
  const pathname = usePathname();
  const { user, isAuthenticated, demoLogin, isLoading } = useAuth();

  if (pathname === '/' || pathname === '/login' || pathname === '/register') {
    return null;
  }

  return (
    <header className="h-16 border-b border-border bg-card/85 backdrop-blur-xl sticky top-0 z-30 flex items-center justify-between px-6 pl-72 transition-colors duration-200">
      <div className="flex items-center gap-3">
        <div className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full bg-emerald-500/10 border border-emerald-500/30 text-emerald-600 dark:text-emerald-400 text-xs font-semibold">
          <span className="w-1.5 h-1.5 rounded-full bg-emerald-500 dark:bg-emerald-400 animate-pulse" />
          AI Core Active
        </div>
        <div className="hidden md:flex items-center gap-2 text-xs text-muted-foreground">
          <Cpu className="w-3.5 h-3.5 text-indigo-500 dark:text-indigo-400" />
          <span>NLP Semantic Vector Engine & Knowledge Graph</span>
        </div>
      </div>

      <div className="flex items-center gap-3">
        {/* Theme Toggle */}
        <ThemeToggle />

        {!isLoading && (
          isAuthenticated && user ? (
            <div className="flex items-center gap-3">
              <Link
                href="/simulator"
                className="hidden sm:flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-indigo-50 dark:bg-indigo-600/20 hover:bg-indigo-100 dark:hover:bg-indigo-600/30 border border-indigo-200 dark:border-indigo-500/30 text-indigo-600 dark:text-indigo-300 text-xs font-semibold transition-all"
              >
                <Sparkles className="w-3.5 h-3.5 text-cyan-500 dark:text-cyan-400" />
                <span>Simulate Career</span>
              </Link>
              <div className="flex items-center gap-2.5 pl-2 border-l border-border">
                <div className="w-8 h-8 rounded-full bg-gradient-to-tr from-indigo-600 to-cyan-500 flex items-center justify-center text-white font-bold text-xs shadow-md">
                  {user.name?.charAt(0) || 'P'}
                </div>
                <div className="hidden lg:block text-left">
                  <div className="text-xs font-semibold text-foreground">{user.name}</div>
                  <div className="text-[10px] text-muted-foreground">Verified Candidate</div>
                </div>
              </div>
            </div>
          ) : (
            <div className="flex items-center gap-2">
              <button
                onClick={() => demoLogin()}
                className="hidden sm:inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-card hover:bg-muted border border-border text-foreground text-xs font-semibold transition-all shadow-xs"
              >
                <UserCheck className="w-3.5 h-3.5 text-amber-500" />
                <span>1-Click Demo</span>
              </button>
              <Link
                href={`/login?returnUrl=${encodeURIComponent(pathname)}`}
                className="px-3.5 py-1.5 rounded-lg bg-indigo-600 hover:bg-indigo-500 text-white text-xs font-semibold shadow-md shadow-indigo-600/20 transition-all"
              >
                Sign In
              </Link>
            </div>
          )
        )}
      </div>
    </header>
  );
}
