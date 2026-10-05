import React from 'react';
import { Check, X, Sparkles, Star } from 'lucide-react';

interface SkillBadgeProps {
  name: string;
  category?: string;
  status?: 'matched' | 'missing' | 'partially_matched' | 'neutral';
  proficiency?: number;
  confidence?: number;
  size?: 'sm' | 'md' | 'lg';
  showCategory?: boolean;
  onRemove?: () => void;
}

export default function SkillBadge({
  name,
  category,
  status = 'neutral',
  proficiency,
  confidence,
  size = 'md',
  showCategory = false,
  onRemove,
}: SkillBadgeProps) {
  const getCategoryColor = (cat?: string) => {
    switch (cat?.toLowerCase()) {
      case 'programming language':
        return 'border-blue-300 dark:border-blue-500/40 text-blue-800 dark:text-blue-200 bg-blue-50 dark:bg-blue-950/60';
      case 'framework':
        return 'border-cyan-300 dark:border-cyan-500/40 text-cyan-800 dark:text-cyan-200 bg-cyan-50 dark:bg-cyan-950/60';
      case 'database':
        return 'border-amber-300 dark:border-amber-500/40 text-amber-800 dark:text-amber-200 bg-amber-50 dark:bg-amber-950/60';
      case 'cloud/devops':
        return 'border-emerald-300 dark:border-emerald-500/40 text-emerald-800 dark:text-emerald-200 bg-emerald-50 dark:bg-emerald-950/60';
      case 'ai/ml':
        return 'border-purple-300 dark:border-purple-500/40 text-purple-800 dark:text-purple-200 bg-purple-50 dark:bg-purple-950/60';
      case 'concept':
        return 'border-rose-300 dark:border-rose-500/40 text-rose-800 dark:text-rose-200 bg-rose-50 dark:bg-rose-950/60';
      default:
        return 'border-slate-300 dark:border-slate-700 text-slate-800 dark:text-slate-200 bg-slate-100 dark:bg-slate-800/80';
    }
  };

  const getStatusStyles = () => {
    switch (status) {
      case 'matched':
        return 'bg-emerald-50/80 dark:bg-emerald-950/70 border-emerald-300 dark:border-emerald-500/50 text-emerald-800 dark:text-emerald-200 font-semibold';
      case 'missing':
        return 'bg-rose-50/80 dark:bg-rose-950/60 border-rose-300 dark:border-rose-500/40 text-rose-800 dark:text-rose-200 font-semibold';
      case 'partially_matched':
        return 'bg-amber-50/80 dark:bg-amber-950/60 border-amber-300 dark:border-amber-500/40 text-amber-800 dark:text-amber-200 font-semibold';
      default:
        return getCategoryColor(category);
    }
  };

  const sizeClasses = {
    sm: 'text-[11px] px-2.5 py-0.5 gap-1.5',
    md: 'text-xs px-2.5 py-1 gap-1.5',
    lg: 'text-sm px-3.5 py-1.5 gap-2',
  }[size];

  return (
    <span
      className={`inline-flex items-center rounded-lg border font-medium transition-all ${getStatusStyles()} ${sizeClasses}`}
    >
      {status === 'matched' && <Check className="w-3.5 h-3.5 text-emerald-600 dark:text-emerald-300 stroke-[3]" />}
      {status === 'missing' && <X className="w-3.5 h-3.5 text-rose-600 dark:text-rose-300 stroke-[2.5]" />}
      {status === 'partially_matched' && <Sparkles className="w-3.5 h-3.5 text-amber-600 dark:text-amber-300" />}

      <span>{name}</span>

      {showCategory && category && (
        <span className="text-[10px] text-slate-500 dark:text-slate-400 font-normal border-l border-slate-300 dark:border-slate-700 pl-1.5">
          {category}
        </span>
      )}

      {proficiency && (
        <span className="flex items-center text-[10px] text-amber-500 dark:text-amber-400 ml-0.5">
          <Star className="w-2.5 h-2.5 fill-amber-500 dark:fill-amber-400" />
          <span className="ml-0.5">{proficiency}/5</span>
        </span>
      )}

      {confidence !== undefined && (
        <span className="text-[10px] bg-slate-200 dark:bg-slate-800/80 px-1 py-0.2 rounded text-slate-700 dark:text-slate-400 font-mono">
          {Math.round(confidence * 100)}%
        </span>
      )}

      {onRemove && (
        <button
          onClick={(e) => {
            e.stopPropagation();
            onRemove();
          }}
          className="ml-1 text-slate-400 hover:text-rose-400 transition-colors"
        >
          <X className="w-3 h-3" />
        </button>
      )}
    </span>
  );
}
