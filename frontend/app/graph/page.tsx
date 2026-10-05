'use client';

import React, { useState, useEffect } from 'react';
import Link from 'next/link';
import {
  Network,
  Sparkles,
  Layers,
  ArrowRight,
  GitBranch,
  ShieldCheck,
  Compass,
  Cpu,
  TrendingUp,
} from 'lucide-react';
import { skillsApi, ApiError } from '@/lib/api';
import KnowledgeGraphViewer from '@/components/KnowledgeGraphViewer';

export default function SkillGraphPage() {
  const [graphData, setGraphData] = useState<{ nodes: any[]; edges: any[] }>({ nodes: [], edges: [] });
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    let isMounted = true;
    async function loadGraph() {
      try {
        setLoading(true);
        setError(null);
        const data = await skillsApi.getSkillGraph();
        if (isMounted) {
          setGraphData(data);
        }
      } catch (err: any) {
        if (isMounted) {
          if (err instanceof ApiError && err.status === 401) {
            // Handled gracefully
          } else {
            console.error('Failed to load skill graph:', err);
            setError('Unable to load graph dataset. Please verify connection.');
          }
        }
      } finally {
        if (isMounted) {
          setLoading(false);
        }
      }
    }
    loadGraph();
    return () => {
      isMounted = false;
    };
  }, []);

  const acquiredCount = graphData.nodes.filter((n) => n.isUserSkill).length;

  return (
    <div className="p-4 sm:p-6 md:p-8 pl-4 sm:pl-6 md:pl-72 space-y-6 max-w-7xl mx-auto transition-colors duration-200">
      {/* Header Section */}
      <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4">
        <div className="space-y-1.5">
          <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-indigo-50 dark:bg-indigo-950/80 border border-indigo-200 dark:border-indigo-500/40 text-indigo-700 dark:text-indigo-300 text-xs font-semibold">
            <Network className="w-3.5 h-3.5 text-cyan-500 dark:text-cyan-400" />
            <span>Ontology & Relationship Mapping Engine</span>
          </div>
          <h1 className="text-2xl sm:text-3xl font-black text-foreground tracking-tight">
            Interactive Skill Knowledge Graph
          </h1>
          <p className="text-xs sm:text-sm text-muted-foreground max-w-2xl leading-relaxed">
            Explore 40+ structured skills, prerequisite dependency chains, and real-time candidate profile coverage.
          </p>
        </div>

        {/* Global Stats & Action */}
        <div className="flex flex-wrap items-center gap-3">
          <div className="flex items-center gap-2 p-2.5 rounded-xl bg-card border border-border shadow-xs text-xs font-semibold">
            <span className="text-muted-foreground">Profile Coverage:</span>
            <span className="text-emerald-600 dark:text-emerald-400 font-bold font-mono">
              {acquiredCount} / {graphData.nodes.length} Acquired
            </span>
          </div>

          <Link
            href="/simulator"
            className="px-4 py-2.5 rounded-xl bg-gradient-to-r from-indigo-600 to-cyan-500 hover:from-indigo-500 hover:to-cyan-400 text-white text-xs font-bold shadow-md shadow-indigo-600/20 transition-all flex items-center gap-2"
          >
            <Sparkles className="w-3.5 h-3.5" />
            <span>Simulate Skill Impact</span>
          </Link>
        </div>
      </div>

      {/* Interactive Legend Bar */}
      <div className="flex flex-wrap items-center justify-between gap-3 p-3 rounded-2xl glass-panel border border-border text-xs">
        <div className="flex flex-wrap items-center gap-4">
          <span className="text-[11px] font-bold text-muted-foreground uppercase tracking-wider">
            Graph Legend:
          </span>
          <div className="flex items-center gap-1.5">
            <span className="w-2.5 h-2.5 rounded-full bg-emerald-500 ring-2 ring-emerald-500/30" />
            <span className="text-foreground font-medium">Acquired in Profile</span>
          </div>
          <div className="flex items-center gap-1.5">
            <span className="w-2.5 h-2.5 rounded-full bg-blue-500" />
            <span className="text-muted-foreground font-medium">Languages</span>
          </div>
          <div className="flex items-center gap-1.5">
            <span className="w-2.5 h-2.5 rounded-full bg-cyan-500" />
            <span className="text-muted-foreground font-medium">Frameworks</span>
          </div>
          <div className="flex items-center gap-1.5">
            <span className="w-2.5 h-2.5 rounded-full bg-amber-500" />
            <span className="text-muted-foreground font-medium">Databases</span>
          </div>
          <div className="flex items-center gap-1.5">
            <span className="w-2.5 h-2.5 rounded-full bg-purple-500" />
            <span className="text-muted-foreground font-medium">Cloud & DevOps</span>
          </div>
          <div className="flex items-center gap-1.5">
            <span className="w-2.5 h-2.5 rounded-full bg-pink-500" />
            <span className="text-muted-foreground font-medium">AI & Data</span>
          </div>
          <div className="flex items-center gap-1.5">
            <span className="w-2.5 h-2.5 rounded-full bg-slate-500" />
            <span className="text-muted-foreground font-medium">Core Concepts</span>
          </div>
        </div>

        <div className="hidden sm:flex items-center gap-2 text-[11px] text-muted-foreground font-mono">
          <span>{graphData.nodes.length} Nodes</span>
          <span>•</span>
          <span>{graphData.edges.length} Directed Relationships</span>
        </div>
      </div>

      {/* Main Graph Viewer Container */}
      {loading ? (
        <div className="flex items-center justify-center min-h-[60vh] rounded-2xl glass-panel border border-border">
          <div className="flex flex-col items-center gap-3">
            <div className="w-9 h-9 border-3 border-indigo-500 border-t-transparent rounded-full animate-spin" />
            <span className="text-xs text-muted-foreground font-medium">Building Semantic Knowledge Graph...</span>
          </div>
        </div>
      ) : error ? (
        <div className="p-8 rounded-2xl glass-panel border border-rose-500/30 text-center space-y-3">
          <p className="text-xs text-rose-500 font-semibold">{error}</p>
        </div>
      ) : (
        <div className="space-y-4">
          <KnowledgeGraphViewer
            nodes={graphData.nodes}
            edges={graphData.edges}
            height="720px"
          />

          {/* Bottom Helpful Navigation Tips */}
          <div className="p-4 rounded-2xl glass-panel border border-border text-xs text-muted-foreground flex flex-col sm:flex-row sm:items-center justify-between gap-3">
            <div className="flex items-center gap-2">
              <span className="text-base">💡</span>
              <span>
                <strong className="text-foreground">Interactive Navigation:</strong> Click any node to open its Inspector panel, drag nodes to customize positions, scroll to zoom, and drag the canvas to pan.
              </span>
            </div>

            <div className="flex items-center gap-2 shrink-0">
              <Link
                href="/roadmap"
                className="text-xs text-indigo-600 dark:text-indigo-400 hover:underline font-semibold flex items-center gap-1"
              >
                <span>View in Adaptive Roadmap</span>
                <ArrowRight className="w-3.5 h-3.5" />
              </Link>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
