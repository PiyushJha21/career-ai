'use client';

import React, { useState } from 'react';
import Link from 'next/link';
import { usePathname } from 'next/navigation';
import {
  LayoutDashboard,
  FileText,
  Briefcase,
  TrendingUp,
  Network,
  Milestone,
  Sparkles,
  LogOut,
  UserCheck,
  Zap,
} from 'lucide-react';
import GithubIcon from './GithubIcon';
import { useAuth } from './AuthProvider';

const navItems = [
  { name: 'Dashboard', href: '/dashboard', icon: LayoutDashboard },
  { name: 'Resume & Projects', href: '/resume', icon: FileText },
  { name: 'Job Analyzer', href: '/jobs', icon: Briefcase },
  { name: 'Career Intelligence', href: '/careers', icon: TrendingUp },
  { name: 'Skill Knowledge Graph', href: '/graph', icon: Network },
  { name: 'Adaptive Roadmap', href: '/roadmap', icon: Milestone },
  { name: 'What-If Simulator', href: '/simulator', icon: Sparkles, highlight: true },
  { name: 'GitHub Evidence', href: '/github', icon: GithubIcon },
];

export default function Sidebar() {
  const pathname = usePathname();
  const { user, isAuthenticated, demoLogin, logout, isLoading } = useAuth();
  const [isDemoSigningIn, setIsDemoSigningIn] = useState(false);

  const handleDemoLogin = async () => {
    try {
      setIsDemoSigningIn(true);
      await demoLogin();
    } catch (err) {
      console.error('Sidebar demo login failed:', err);
    } finally {
      setIsDemoSigningIn(false);
    }
  };

  if (pathname === '/' || pathname === '/login' || pathname === '/register') {
    return null;
  }

  return (
    <aside className="w-64 min-h-screen bg-card/95 border-r border-border flex flex-col fixed left-0 top-0 z-40 backdrop-blur-xl transition-colors duration-200 shadow-sm dark:shadow-none">
      {/* Brand Header */}
      <div className="p-5 border-b border-border">
        <Link href="/dashboard" className="flex items-center gap-3 group">
          <div className="w-9 h-9 rounded-xl bg-gradient-to-tr from-indigo-600 via-indigo-500 to-cyan-400 flex items-center justify-center shadow-lg shadow-indigo-500/25 group-hover:scale-105 transition-transform">
            <Zap className="w-5 h-5 text-white fill-white" />
          </div>
          <div>
            <div className="font-bold text-base text-foreground tracking-tight flex items-center gap-0.5">
              <span>Career</span>
              <span className="text-cyan-500 dark:text-cyan-400 font-extrabold">.AI</span>
            </div>
            <div className="text-[9px] text-muted-foreground font-semibold tracking-wider uppercase">
              AI Career Intelligence Engine
            </div>
          </div>
        </Link>
      </div>

      {/* Navigation List */}
      <nav className="flex-1 p-3 space-y-1.5 overflow-y-auto">
        <div className="text-[10px] font-bold text-muted-foreground uppercase tracking-wider px-3 py-2">
          Platform Capabilities
        </div>
        {navItems.map((item) => {
          const Icon = item.icon;
          const isActive = pathname === item.href;
          return (
            <Link
              key={item.href}
              href={item.href}
              className={`flex items-center gap-3 px-3 py-2.5 rounded-lg text-sm font-medium transition-all group ${
                isActive
                  ? 'bg-gradient-to-r from-indigo-600 to-indigo-700 text-white shadow-md shadow-indigo-600/20 font-semibold'
                  : item.highlight
                  ? 'bg-indigo-50 dark:bg-indigo-950/40 text-indigo-700 dark:text-cyan-300 hover:bg-indigo-100 dark:hover:bg-indigo-900/50 border border-indigo-200 dark:border-indigo-500/20'
                  : 'text-muted-foreground hover:bg-muted hover:text-foreground'
              }`}
            >
              <Icon
                className={`w-4 h-4 transition-transform group-hover:scale-110 ${
                  isActive
                    ? 'text-white'
                    : item.highlight
                    ? 'text-indigo-600 dark:text-cyan-400 animate-pulse'
                    : 'text-muted-foreground group-hover:text-foreground'
                }`}
              />
              <span className="flex-1 truncate">{item.name}</span>
              {item.highlight && !isActive && (
                <span className="text-[10px] bg-gradient-to-r from-cyan-500 to-indigo-500 text-white font-bold px-1.5 py-0.5 rounded-full uppercase tracking-wider">
                  AI Sim
                </span>
              )}
            </Link>
          );
        })}
      </nav>

      {/* User / Demo Switcher Section */}
      <div className="p-3 border-t border-border bg-muted/30 transition-colors">
        {!isLoading && (
          isAuthenticated && user ? (
            <div className="space-y-2">
              <div className="flex items-center gap-2.5 p-2 rounded-lg bg-card border border-border shadow-xs">
                <div className="w-8 h-8 rounded-full bg-indigo-100 dark:bg-indigo-600/30 border border-indigo-200 dark:border-indigo-500/40 flex items-center justify-center text-indigo-600 dark:text-indigo-300 font-bold text-xs">
                  {user.name?.charAt(0) || 'P'}
                </div>
                <div className="flex-1 min-w-0">
                  <div className="text-xs font-semibold text-foreground truncate">{user.name}</div>
                  <div className="text-[11px] text-muted-foreground truncate">{user.email}</div>
                </div>
              </div>
              <button
                onClick={logout}
                className="w-full flex items-center justify-center gap-2 px-3 py-1.5 text-xs text-muted-foreground hover:text-rose-600 dark:hover:text-rose-400 hover:bg-rose-500/10 rounded-md transition-colors"
              >
                <LogOut className="w-3.5 h-3.5" />
                <span>Log out</span>
              </button>
            </div>
          ) : (
            <button
              onClick={handleDemoLogin}
              disabled={isDemoSigningIn}
              className="w-full flex items-center justify-center gap-2 py-2 px-3 bg-gradient-to-r from-indigo-600 to-cyan-600 hover:from-indigo-500 hover:to-cyan-500 text-white rounded-lg text-xs font-semibold shadow-md shadow-indigo-600/20 transition-all"
            >
              <UserCheck className="w-3.5 h-3.5" />
              <span>{isDemoSigningIn ? 'Authenticating...' : 'Load Demo (Piyush)'}</span>
            </button>
          )
        )}
      </div>
    </aside>
  );
}
