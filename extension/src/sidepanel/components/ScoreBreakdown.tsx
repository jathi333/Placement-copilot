import React, { useEffect, useState } from 'react';
import { ChevronDown, ChevronUp } from 'lucide-react';
import type { AnalysisResult, CategoryScore } from '../../types';

interface ScoreBreakdownProps {
  breakdown: AnalysisResult['breakdown'];
}

const ITEMS: Array<{
  key: keyof AnalysisResult['breakdown'];
  label: string;
  barClass: string;
}> = [
  { key: 'technicalSkills', label: 'Technical Skills', barClass: 'from-purple-600 to-fuchsia-500' },
  { key: 'projectRelevance', label: 'Project Relevance', barClass: 'from-violet-600 to-purple-400' },
  { key: 'experience', label: 'Experience', barClass: 'from-indigo-600 to-violet-400' },
  { key: 'educationEligibility', label: 'Education & Eligibility', barClass: 'from-emerald-600 to-teal-400' },
  { key: 'keywords', label: 'ATS Keywords', barClass: 'from-fuchsia-600 to-pink-400' },
];

const Row: React.FC<{
  label: string;
  data: CategoryScore;
  barClass: string;
  delayMs: number;
}> = ({ label, data, barClass, delayMs }) => {
  const [width, setWidth] = useState(0);
  const [open, setOpen] = useState(false);

  useEffect(() => {
    const t = setTimeout(() => setWidth(data.score), 60 + delayMs);
    return () => clearTimeout(t);
  }, [data.score, delayMs]);

  return (
    <div className="rounded-xl border border-purple-100/80 bg-purple-50/40 p-2.5 dark:border-obsidian-700/70 dark:bg-obsidian-900/50">
      <button
        type="button"
        onClick={() => setOpen((v) => !v)}
        className="w-full text-left"
      >
        <div className="flex items-center justify-between gap-2 mb-1.5">
          <div className="flex items-center gap-1.5 min-w-0">
            <span className="text-xs font-semibold text-slate-800 dark:text-slate-100 truncate">
              {label}
            </span>
            <span className="rounded-md bg-purple-200/60 px-1.5 py-0.5 text-[9px] font-bold text-purple-800 dark:bg-purple-500/20 dark:text-purple-300">
              {data.weight}%
            </span>
          </div>
          <div className="flex items-center gap-1.5 shrink-0">
            <span className="text-xs font-bold text-slate-900 dark:text-white">
              {data.score}
              <span className="text-[10px] font-normal text-slate-400">/100</span>
            </span>
            <span className="text-[10px] text-purple-600 dark:text-purple-400">
              (+{data.weightedContribution})
            </span>
            {open ? (
              <ChevronUp className="h-3.5 w-3.5 text-slate-400" />
            ) : (
              <ChevronDown className="h-3.5 w-3.5 text-slate-400" />
            )}
          </div>
        </div>
        <div className="h-2 w-full overflow-hidden rounded-full bg-purple-200/60 dark:bg-obsidian-700">
          <div
            className={`h-full rounded-full bg-gradient-to-r ${barClass}`}
            style={{
              width: `${width}%`,
              transition: 'width 750ms cubic-bezier(0.22, 1, 0.36, 1)',
            }}
          />
        </div>
      </button>

      {open && (
        <div className="mt-2.5 space-y-1.5 border-t border-purple-200/60 pt-2 text-[11px] dark:border-obsidian-700/70 animate-fade-in">
          <p className="text-slate-600 dark:text-slate-300 leading-relaxed">{data.explanation}</p>
          {data.strengths.length > 0 && (
            <div>
              <span className="font-semibold text-emerald-600 dark:text-emerald-400">Strengths: </span>
              <span className="text-slate-600 dark:text-slate-300">{data.strengths.join(' · ')}</span>
            </div>
          )}
          {data.gaps.length > 0 && (
            <div>
              <span className="font-semibold text-rose-600 dark:text-rose-400">Gaps: </span>
              <span className="text-slate-600 dark:text-slate-300">{data.gaps.join(' · ')}</span>
            </div>
          )}
        </div>
      )}
    </div>
  );
};

export const ScoreBreakdown: React.FC<ScoreBreakdownProps> = ({ breakdown }) => {
  return (
    <div className="space-y-2">
      {ITEMS.map((item, idx) => (
        <Row
          key={item.key}
          label={item.label}
          data={breakdown[item.key]}
          barClass={item.barClass}
          delayMs={idx * 70}
        />
      ))}
    </div>
  );
};
