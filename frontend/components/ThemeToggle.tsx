'use client';

import React, { useState, useEffect, useRef } from 'react';
import { useTheme } from 'next-themes';
import { Sun, Moon, Laptop, ChevronDown } from 'lucide-react';

export default function ThemeToggle() {
  const { theme, setTheme } = useTheme();
  const [mounted, setMounted] = useState(false);
  const [isOpen, setIsOpen] = useState(false);
  const dropdownRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    setMounted(true);
  }, []);

  useEffect(() => {
    function handleClickOutside(event: MouseEvent) {
      if (dropdownRef.current && !dropdownRef.current.contains(event.target as Node)) {
        setIsOpen(false);
      }
    }
    document.addEventListener('mousedown', handleClickOutside);
    return () => document.removeEventListener('mousedown', handleClickOutside);
  }, []);

  if (!mounted) {
    return (
      <div className="w-9 h-9 rounded-xl border border-border bg-card flex items-center justify-center opacity-60">
        <Moon className="w-4 h-4 text-muted-foreground" />
      </div>
    );
  }

  const currentIcon = () => {
    if (theme === 'light') return <Sun className="w-4 h-4 text-amber-500 transition-transform rotate-0" />;
    if (theme === 'dark') return <Moon className="w-4 h-4 text-cyan-400 transition-transform rotate-0" />;
    return <Laptop className="w-4 h-4 text-indigo-400 transition-transform rotate-0" />;
  };

  return (
    <div className="relative inline-block text-left" ref={dropdownRef}>
      <button
        onClick={() => setIsOpen(!isOpen)}
        className="flex items-center gap-1.5 px-2.5 py-1.5 rounded-xl border border-border bg-card/80 hover:bg-card text-foreground shadow-sm transition-all duration-200 hover:scale-105 active:scale-95"
        title="Switch Theme"
        aria-label="Toggle theme"
      >
        {currentIcon()}
        <ChevronDown className="w-3 h-3 text-muted-foreground transition-transform duration-200" />
      </button>

      {isOpen && (
        <div className="absolute right-0 mt-2 w-36 rounded-xl border border-border bg-card/95 backdrop-blur-xl shadow-xl z-50 py-1 text-xs font-medium animate-in fade-in slide-in-from-top-2 duration-150">
          <button
            onClick={() => {
              setTheme('light');
              setIsOpen(false);
            }}
            className={`w-full flex items-center gap-2 px-3 py-2 text-left transition-colors ${
              theme === 'light'
                ? 'bg-primary/10 text-primary font-bold'
                : 'text-foreground/80 hover:bg-muted/60 hover:text-foreground'
            }`}
          >
            <Sun className="w-3.5 h-3.5 text-amber-500" />
            <span>Light</span>
          </button>
          <button
            onClick={() => {
              setTheme('dark');
              setIsOpen(false);
            }}
            className={`w-full flex items-center gap-2 px-3 py-2 text-left transition-colors ${
              theme === 'dark'
                ? 'bg-primary/10 text-primary font-bold'
                : 'text-foreground/80 hover:bg-muted/60 hover:text-foreground'
            }`}
          >
            <Moon className="w-3.5 h-3.5 text-cyan-400" />
            <span>Dark</span>
          </button>
          <button
            onClick={() => {
              setTheme('system');
              setIsOpen(false);
            }}
            className={`w-full flex items-center gap-2 px-3 py-2 text-left transition-colors ${
              theme === 'system'
                ? 'bg-primary/10 text-primary font-bold'
                : 'text-foreground/80 hover:bg-muted/60 hover:text-foreground'
            }`}
          >
            <Laptop className="w-3.5 h-3.5 text-indigo-400" />
            <span>System</span>
          </button>
        </div>
      )}
    </div>
  );
}
