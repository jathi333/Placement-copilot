import React, { useState } from 'react';
import { AlertCircle, Crown, GitCompareArrows, Loader2 } from 'lucide-react';
import type { CompareResult, ExtractedJD, StoredResume } from '../../types';
import { getScoreColor } from '../../lib/utils';

interface CompareTabProps {
  resumes: StoredResume[];
  jd: ExtractedJD;
  comparing: boolean;
  compareResult: CompareResult | null;
  error: string | null;
  onRunCompare: (resumeIds: string[]) => void;
  onGoToResumes: () => void;
  onGoToAnalyze: () => void;
}

export const CompareTab: React.FC<CompareTabProps> = ({
  resumes,
  jd,
  comparing,
  compareResult,
  error,
  onRunCompare,
  onGoToResumes,
  onGoToAnalyze,
}) => {
  const [selectedIds, setSelectedIds] = useState<string[]>(() =>
    resumes.slice(0, 2).map((r) => r.id),
  );

  const toggleId = (id: string) => {
    setSelectedIds((prev) => {
      if (prev.includes(id)) return prev.filter((x) => x !== id);
      if (prev.length >= 4) return prev;
      return [...prev, id];
    });
  };

  if (resumes.length < 2) {
    return (
      <div className="pc-card flex flex-col items-center justify-center p-7 text-center animate-fade-in">
        <GitCompareArrows className="h-8 w-8 text-purple-400 mb-2.5" />
        <h3 className="text-sm font-bold text-slate-900 dark:text-white">
          Upload at Least 2 Resumes
        </h3>
        <p className="mt-1 text-xs text-slate-500 dark:text-slate-400 max-w-[260px]">
          Keep separate versions (e.g., AI/ML vs SDE) and compare which one scores best for each
          campus placement role.
        </p>
        <button type="button" onClick={onGoToResumes} className="pc-btn-primary mt-4">
          Upload Resumes
        </button>
      </div>
    );
  }

  const canCompare = selectedIds.length >= 2 && jd.text.trim().length >= 40 && !comparing;

  return (
    <div className="space-y-3.5 animate-fade-in-up">
      <div className="pc-card p-3.5 space-y-2.5">
        <div className="flex items-center justify-between">
          <span className="pc-label mb-0">Select 2–4 Resumes</span>
          <span className="text-[10px] font-semibold text-purple-600 dark:text-purple-400">
            {selectedIds.length} selected
          </span>
        </div>

        <div className="space-y-1.5">
          {resumes.map((r) => {
            const checked = selectedIds.includes(r.id);
            return (
              <label
                key={r.id}
                className={`flex cursor-pointer items-center gap-2.5 rounded-xl border px-3 py-2 text-xs transition ${
                  checked
                    ? 'border-purple-500/60 bg-purple-500/10 text-slate-900 dark:text-white'
                    : 'border-purple-100 bg-purple-50/30 text-slate-600 dark:border-obsidian-700 dark:bg-obsidian-900/50 dark:text-slate-300'
                }`}
              >
                <input
                  type="checkbox"
                  checked={checked}
                  onChange={() => toggleId(r.id)}
                  className="h-3.5 w-3.5 rounded border-purple-400 text-purple-600 focus:ring-purple-500"
                />
                <span className="flex-1 font-medium truncate">{r.name}</span>
                <span className="text-[10px] uppercase text-slate-400">{r.fileType}</span>
              </label>
            );
          })}
        </div>

        <div className="rounded-xl border border-purple-100 bg-purple-50/50 p-2.5 text-[11px] dark:border-obsidian-700 dark:bg-obsidian-900/60">
          {jd.text.trim().length >= 40 ? (
            <div className="flex items-center justify-between gap-2">
              <span className="truncate text-slate-700 dark:text-slate-200">
                <strong>JD:</strong> {jd.company || jd.title || 'Loaded'} (
                {jd.text.trim().split(/\s+/).length} words)
              </span>
              <button
                type="button"
                onClick={onGoToAnalyze}
                className="shrink-0 font-semibold text-purple-600 dark:text-purple-400"
              >
                Change
              </button>
            </div>
          ) : (
            <div className="flex items-center justify-between gap-2 text-amber-700 dark:text-amber-300">
              <span>No JD loaded yet.</span>
              <button type="button" onClick={onGoToAnalyze} className="font-semibold underline">
                Add JD
              </button>
            </div>
          )}
        </div>

        {error && (
          <div className="flex items-start gap-2 rounded-xl border border-rose-500/40 bg-rose-500/10 p-2.5 text-[11px] text-rose-700 dark:text-rose-200">
            <AlertCircle className="h-4 w-4 shrink-0 text-rose-500" />
            <span>{error}</span>
          </div>
        )}

        <button
          type="button"
          disabled={!canCompare}
          onClick={() => onRunCompare(selectedIds)}
          className="pc-btn-primary w-full"
        >
          {comparing ? (
            <>
              <Loader2 className="h-4 w-4 animate-spin" />
              Comparing Resumes…
            </>
          ) : (
            <>
              <GitCompareArrows className="h-4 w-4" />
              Compare Selected Resumes
            </>
          )}
        </button>
      </div>

      {/* Results */}
      {compareResult && (
        <div className="space-y-2.5 animate-fade-in">
          <div className="rounded-2xl border border-emerald-500/35 bg-emerald-500/10 p-3.5">
            <div className="flex items-center gap-2 text-xs font-bold text-emerald-700 dark:text-emerald-300 mb-1">
              <Crown className="h-4 w-4" />
              Best Match: {compareResult.winnerResumeName}
            </div>
            <p className="text-[11px] leading-relaxed text-slate-700 dark:text-slate-200">
              {compareResult.summary}
            </p>
          </div>

          {compareResult.rankings.map((item, idx) => {
            const colors = getScoreColor(item.overallScore);
            return (
              <div key={item.resumeId} className="pc-card p-3.5 space-y-2.5">
                <div className="flex items-center justify-between gap-2">
                  <div className="flex items-center gap-2 min-w-0">
                    <span className="flex h-6 w-6 shrink-0 items-center justify-center rounded-full bg-purple-600/20 text-[11px] font-bold text-purple-600 dark:text-purple-300">
                      #{idx + 1}
                    </span>
                    <h4 className="text-xs font-bold text-slate-900 dark:text-white truncate">
                      {item.resumeName}
                    </h4>
                  </div>
                  <span className={`rounded-full border px-2 py-0.5 text-xs font-extrabold ${colors.bg}`}>
                    {item.overallScore}%
                  </span>
                </div>

                <div className="grid grid-cols-5 gap-1.5 text-center">
                  {(
                    [
                      ['Skills', item.breakdown.technicalSkills],
                      ['Proj', item.breakdown.projectRelevance],
                      ['Exp', item.breakdown.experience],
                      ['Edu', item.breakdown.educationEligibility],
                      ['KW', item.breakdown.keywords],
                    ] as const
                  ).map(([label, val]) => (
                    <div
                      key={label}
                      className="rounded-lg bg-purple-50/70 py-1.5 dark:bg-obsidian-900/70"
                    >
                      <div className="text-[9px] font-semibold uppercase text-slate-400">
                        {label}
                      </div>
                      <div className="text-xs font-bold text-slate-900 dark:text-white">{val}</div>
                    </div>
                  ))}
                </div>

                <p className="text-[11px] text-slate-600 dark:text-slate-300 leading-relaxed">
                  {item.recommendationNote}
                </p>

                {item.topStrengths.length > 0 && (
                  <div className="text-[10px] text-emerald-700 dark:text-emerald-300">
                    <strong>Strengths:</strong> {item.topStrengths.join(' · ')}
                  </div>
                )}
                {item.biggestGaps.length > 0 && (
                  <div className="text-[10px] text-rose-700 dark:text-rose-300">
                    <strong>Gaps:</strong> {item.biggestGaps.join(' · ')}
                  </div>
                )}
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
};
