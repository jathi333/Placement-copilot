import React, { useState } from 'react';
import {
  AlertTriangle,
  CheckCircle2,
  Code2,
  Download,
  FileCode2,
  FileJson,
  FileText,
  GraduationCap,
  HelpCircle,
  Lightbulb,
  ListChecks,
  Rocket,
  ShieldAlert,
  Sparkles,
  XCircle,
} from 'lucide-react';
import type { AnalysisResult, Priority, ProjectAction } from '../../types';
import { CircularScore } from './CircularScore';
import { ScoreBreakdown } from './ScoreBreakdown';
import { CopyButton } from './CopyButton';
import { exportAnalysis } from '../../lib/report';
import { getScoreColor } from '../../lib/utils';

interface ResultsTabProps {
  analysis: AnalysisResult | null;
  resumeName: string;
  onGoToAnalyze: () => void;
}

type PriorityFilter = 'all' | Priority;
type SectionTab = 'overview' | 'changes' | 'projects' | 'bullets' | 'eligibility' | 'latex';

const PRIORITY_BADGE: Record<Priority, string> = {
  critical: 'bg-rose-500/15 text-rose-600 border-rose-500/35 dark:text-rose-300',
  important: 'bg-amber-500/15 text-amber-700 border-amber-500/35 dark:text-amber-300',
  optional: 'bg-purple-500/15 text-purple-700 border-purple-500/35 dark:text-purple-300',
};

const ACTION_BADGE: Record<ProjectAction, string> = {
  KEEP: 'bg-emerald-500/15 text-emerald-700 border-emerald-500/35 dark:text-emerald-300',
  IMPROVE: 'bg-amber-500/15 text-amber-700 border-amber-500/35 dark:text-amber-300',
  REPLACE: 'bg-orange-500/15 text-orange-700 border-orange-500/35 dark:text-orange-300',
  REMOVE: 'bg-rose-500/15 text-rose-700 border-rose-500/35 dark:text-rose-300',
};

export const ResultsTab: React.FC<ResultsTabProps> = ({
  analysis,
  resumeName,
  onGoToAnalyze,
}) => {
  const [subTab, setSubTab] = useState<SectionTab>('overview');
  const [priorityFilter, setPriorityFilter] = useState<PriorityFilter>('all');

  if (!analysis) {
    return (
      <div className="pc-card flex flex-col items-center justify-center p-8 text-center animate-fade-in">
        <div className="mb-3 flex h-12 w-12 items-center justify-center rounded-2xl bg-purple-600/15 text-purple-500">
          <Sparkles className="h-6 w-6" />
        </div>
        <h3 className="text-sm font-bold text-slate-900 dark:text-white">
          No Analysis Yet
        </h3>
        <p className="mt-1.5 max-w-[260px] text-xs text-slate-500 dark:text-slate-400 leading-relaxed">
          Select a resume and extract or paste a job description to get your honest, weighted match
          analysis.
        </p>
        <button type="button" onClick={onGoToAnalyze} className="pc-btn-primary mt-4">
          Start Analysis
        </button>
      </div>
    );
  }

  const scoreColors = getScoreColor(analysis.overallScore);
  const filteredChanges =
    priorityFilter === 'all'
      ? analysis.sectionChanges
      : analysis.sectionChanges.filter((c) => c.priority === priorityFilter);

  const subTabs: Array<{ id: SectionTab; label: string; count?: number }> = [
    { id: 'overview', label: 'Overview' },
    { id: 'changes', label: 'Changes', count: analysis.sectionChanges.length },
    { id: 'projects', label: 'Projects', count: analysis.projectRecommendations.length },
    { id: 'bullets', label: 'Bullets', count: analysis.optimizedBullets.length },
    { id: 'eligibility', label: 'Eligibility' },
    { id: 'latex', label: 'LaTeX' },
  ];

  const eligIcon =
    analysis.eligibility.status === 'ELIGIBLE' ? (
      <CheckCircle2 className="h-4 w-4 text-emerald-500" />
    ) : analysis.eligibility.status === 'INELIGIBLE' ? (
      <XCircle className="h-4 w-4 text-rose-500" />
    ) : (
      <HelpCircle className="h-4 w-4 text-amber-500" />
    );

  return (
    <div className="space-y-3 animate-fade-in-up">
      {/* Top Score Summary Card */}
      <div className="pc-card p-3.5 relative overflow-hidden">
        <div className="absolute -right-8 -top-8 h-28 w-28 rounded-full bg-purple-600/15 blur-2xl pointer-events-none" />
        <div className="flex items-center gap-3.5 relative">
          <CircularScore score={analysis.overallScore} size={96} strokeWidth={8} label="MATCH" />
          <div className="min-w-0 flex-1">
            <div className="flex flex-wrap items-center gap-1.5 mb-1">
              <span
                className={`rounded-full border px-2 py-0.5 text-[10px] font-bold ${scoreColors.bg}`}
              >
                {analysis.verdict}
              </span>
              <span className="inline-flex items-center gap-1 rounded-full border border-purple-200 bg-purple-50 px-2 py-0.5 text-[10px] font-semibold text-purple-700 dark:border-obsidian-600 dark:bg-obsidian-800 dark:text-slate-300">
                {eligIcon}
                {analysis.eligibility.status.replace('_', ' ')}
              </span>
            </div>
            <h2 className="text-sm font-bold text-slate-900 dark:text-white truncate">
              {analysis.jobMeta.role}
            </h2>
            <p className="text-[11px] text-slate-500 dark:text-slate-400 truncate">
              {analysis.jobMeta.company} · {resumeName}
            </p>
            <div className="mt-2 flex flex-wrap gap-1.5">
              <button
                type="button"
                onClick={() => exportAnalysis(analysis, resumeName, 'html')}
                className="inline-flex items-center gap-1 rounded-lg border border-purple-200 bg-purple-50/70 px-2 py-1 text-[10px] font-semibold text-purple-800 hover:bg-purple-100 dark:border-obsidian-600 dark:bg-obsidian-800 dark:text-purple-300 dark:hover:bg-obsidian-700"
              >
                <Download className="h-3 w-3" /> HTML
              </button>
              <button
                type="button"
                onClick={() => exportAnalysis(analysis, resumeName, 'md')}
                className="inline-flex items-center gap-1 rounded-lg border border-purple-200 bg-purple-50/70 px-2 py-1 text-[10px] font-semibold text-purple-800 hover:bg-purple-100 dark:border-obsidian-600 dark:bg-obsidian-800 dark:text-purple-300 dark:hover:bg-obsidian-700"
              >
                <FileText className="h-3 w-3" /> MD
              </button>
              <button
                type="button"
                onClick={() => exportAnalysis(analysis, resumeName, 'json')}
                className="inline-flex items-center gap-1 rounded-lg border border-purple-200 bg-purple-50/70 px-2 py-1 text-[10px] font-semibold text-purple-800 hover:bg-purple-100 dark:border-obsidian-600 dark:bg-obsidian-800 dark:text-purple-300 dark:hover:bg-obsidian-700"
              >
                <FileJson className="h-3 w-3" /> JSON
              </button>
            </div>
          </div>
        </div>
        <p className="mt-3 text-[11px] leading-relaxed text-slate-600 dark:text-slate-300 border-t border-purple-100 dark:border-obsidian-700/70 pt-2.5">
          {analysis.honestSummary}
        </p>
      </div>

      {/* Section Sub-Nav */}
      <div className="flex gap-1 overflow-x-auto pb-1 no-scrollbar">
        {subTabs.map((t) => (
          <button
            key={t.id}
            type="button"
            onClick={() => setSubTab(t.id)}
            className={`shrink-0 rounded-xl px-2.5 py-1.5 text-[11px] font-semibold transition ${
              subTab === t.id
                ? 'bg-purple-600 text-white shadow-sm shadow-purple-700/30'
                : 'border border-purple-200/70 bg-white text-slate-600 hover:bg-purple-50 dark:border-obsidian-700 dark:bg-obsidian-850 dark:text-slate-300 dark:hover:bg-obsidian-800'
            }`}
          >
            {t.label}
            {t.count !== undefined && (
              <span
                className={`ml-1 rounded-full px-1.5 py-0.5 text-[9px] ${
                  subTab === t.id
                    ? 'bg-white/20 text-white'
                    : 'bg-purple-100 text-purple-700 dark:bg-obsidian-700 dark:text-purple-300'
                }`}
              >
                {t.count}
              </span>
            )}
          </button>
        ))}
      </div>

      {/* OVERVIEW */}
      {subTab === 'overview' && (
        <div className="space-y-3 animate-fade-in">
          <div className="pc-card p-3.5">
            <h3 className="pc-label mb-2.5">Weighted Breakdown (Tap row for details)</h3>
            <ScoreBreakdown breakdown={analysis.breakdown} />
          </div>

          <div className="pc-card p-3.5 space-y-3">
            <div>
              <div className="flex items-center justify-between mb-1.5">
                <span className="text-[11px] font-bold text-emerald-600 dark:text-emerald-400">
                  Matching Skills ({analysis.matchingSkills.length})
                </span>
                {analysis.matchingSkills.length > 0 && (
                  <CopyButton
                    text={analysis.matchingSkills.map((s) => s.name).join(', ')}
                    label="Copy"
                  />
                )}
              </div>
              <div className="flex flex-wrap gap-1.5">
                {analysis.matchingSkills.length === 0 ? (
                  <span className="text-[11px] text-slate-400">None explicitly matched.</span>
                ) : (
                  analysis.matchingSkills.map((s, i) => (
                    <span
                      key={`${s.name}-${i}`}
                      title={s.evidence || s.category}
                      className="rounded-full border border-emerald-500/35 bg-emerald-500/15 px-2.5 py-0.5 text-[11px] font-medium text-emerald-700 dark:text-emerald-300"
                    >
                      {s.name}
                    </span>
                  ))
                )}
              </div>
            </div>

            <div className="border-t border-purple-100 dark:border-obsidian-700/70 pt-3">
              <div className="flex items-center justify-between mb-1.5">
                <span className="text-[11px] font-bold text-rose-600 dark:text-rose-400">
                  Missing Skills ({analysis.missingSkills.length})
                </span>
                {analysis.missingSkills.length > 0 && (
                  <CopyButton
                    text={analysis.missingSkills.map((s) => s.name).join(', ')}
                    label="Copy"
                  />
                )}
              </div>
              <div className="flex flex-wrap gap-1.5">
                {analysis.missingSkills.length === 0 ? (
                  <span className="text-[11px] text-emerald-500">No critical missing skills!</span>
                ) : (
                  analysis.missingSkills.map((s, i) => (
                    <span
                      key={`${s.name}-${i}`}
                      title={`${s.importance ?? 'important'} · ${s.evidence || ''}`}
                      className="rounded-full border border-rose-500/35 bg-rose-500/15 px-2.5 py-0.5 text-[11px] font-medium text-rose-700 dark:text-rose-300"
                    >
                      {s.name}
                    </span>
                  ))
                )}
              </div>
            </div>
          </div>

          {/* Keywords */}
          {(analysis.missingKeywords.length > 0 || analysis.matchingKeywords.length > 0) && (
            <div className="pc-card p-3.5 space-y-2">
              <div className="flex items-center justify-between">
                <span className="pc-label mb-0">ATS Keywords Gap</span>
                {analysis.missingKeywords.length > 0 && (
                  <CopyButton text={analysis.missingKeywords.join(', ')} label="Copy Missing" />
                )}
              </div>
              <div className="flex flex-wrap gap-1">
                {analysis.matchingKeywords.map((kw, i) => (
                  <span
                    key={`mk-${i}`}
                    className="rounded-md bg-emerald-500/10 px-1.5 py-0.5 text-[10px] font-medium text-emerald-700 dark:text-emerald-300"
                  >
                    + {kw}
                  </span>
                ))}
                {analysis.missingKeywords.map((kw, i) => (
                  <span
                    key={`xk-${i}`}
                    className="rounded-md bg-rose-500/10 px-1.5 py-0.5 text-[10px] font-medium text-rose-700 dark:text-rose-300"
                  >
                    − {kw}
                  </span>
                ))}
              </div>
            </div>
          )}

          {/* Integrity Notes */}
          <div className="rounded-xl border border-purple-300/60 bg-purple-50/70 p-3 text-[11px] dark:border-purple-500/30 dark:bg-purple-950/30">
            <div className="flex items-center gap-1.5 font-bold text-purple-800 dark:text-purple-300 mb-1">
              <ShieldAlert className="h-3.5 w-3.5" />
              Honesty &amp; Grounding Notes
            </div>
            <ul className="space-y-1 text-slate-600 dark:text-slate-300">
              {analysis.integrityNotes.map((n, i) => (
                <li key={i}>• {n}</li>
              ))}
            </ul>
            <p className="mt-2 text-[10px] text-slate-400">
              Model: {analysis.modelUsed} · Analyzed {new Date(analysis.analyzedAt).toLocaleString()}
            </p>
          </div>
        </div>
      )}

      {/* SECTION-BY-SECTION SIDE-BY-SIDE CHANGES */}
      {subTab === 'changes' && (
        <div className="space-y-2.5 animate-fade-in">
          <div className="flex flex-wrap gap-1.5">
            {(['all', 'critical', 'important', 'optional'] as PriorityFilter[]).map((p) => (
              <button
                key={p}
                type="button"
                onClick={() => setPriorityFilter(p)}
                className={`rounded-full border px-2.5 py-1 text-[10px] font-semibold uppercase tracking-wide transition ${
                  priorityFilter === p
                    ? 'border-purple-500 bg-purple-600 text-white'
                    : 'border-purple-200 bg-white text-slate-600 dark:border-obsidian-700 dark:bg-obsidian-850 dark:text-slate-300'
                }`}
              >
                {p}
              </button>
            ))}
          </div>

          {filteredChanges.length === 0 ? (
            <div className="pc-card p-5 text-center text-xs text-slate-400">
              No changes match this priority filter.
            </div>
          ) : (
            filteredChanges.map((ch) => (
              <div key={ch.id} className="pc-card p-3 space-y-2.5">
                <div className="flex items-start justify-between gap-2">
                  <div className="min-w-0">
                    <div className="flex flex-wrap items-center gap-1.5 mb-0.5">
                      <span
                        className={`rounded border px-1.5 py-0.5 text-[9px] font-bold uppercase ${PRIORITY_BADGE[ch.priority]}`}
                      >
                        {ch.priority}
                      </span>
                      <span className="text-[10px] font-semibold uppercase tracking-wide text-purple-600 dark:text-purple-400">
                        {ch.section}
                      </span>
                    </div>
                    <h4 className="text-xs font-bold text-slate-900 dark:text-white leading-snug">
                      {ch.title}
                    </h4>
                  </div>
                  <CopyButton text={ch.suggestedReplacement} label="Copy" />
                </div>

                {/* Side-by-side comparison */}
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                  <div className="rounded-xl border border-rose-500/25 bg-rose-500/5 p-2.5">
                    <div className="text-[9px] font-bold uppercase tracking-wider text-rose-600 dark:text-rose-400 mb-1">
                      Current
                    </div>
                    <p className="text-[11px] leading-relaxed text-slate-700 dark:text-slate-300 whitespace-pre-wrap">
                      {ch.currentContent}
                    </p>
                  </div>
                  <div className="rounded-xl border border-emerald-500/25 bg-emerald-500/5 p-2.5">
                    <div className="text-[9px] font-bold uppercase tracking-wider text-emerald-600 dark:text-emerald-400 mb-1">
                      Suggested Replacement
                    </div>
                    <p className="text-[11px] leading-relaxed text-slate-800 dark:text-slate-100 whitespace-pre-wrap">
                      {ch.suggestedReplacement}
                    </p>
                  </div>
                </div>

                <div className="text-[11px] text-slate-500 dark:text-slate-400 leading-relaxed">
                  <span className="font-semibold text-slate-700 dark:text-slate-300">Why: </span>
                  {ch.reason}
                  {ch.impact && (
                    <span className="ml-1.5 text-purple-600 dark:text-purple-400">
                      ({ch.impact})
                    </span>
                  )}
                </div>
              </div>
            ))
          )}
        </div>
      )}

      {/* PROJECT RECOMMENDATIONS */}
      {subTab === 'projects' && (
        <div className="space-y-2.5 animate-fade-in">
          {analysis.projectRecommendations.length === 0 ? (
            <div className="pc-card p-5 text-center text-xs text-slate-400">
              No projects detected in the uploaded resume.
            </div>
          ) : (
            analysis.projectRecommendations.map((p, idx) => (
              <div key={`${p.projectName}-${idx}`} className="pc-card p-3.5 space-y-2">
                <div className="flex items-start justify-between gap-2">
                  <div className="min-w-0">
                    <div className="flex items-center gap-1.5 mb-0.5">
                      <Rocket className="h-3.5 w-3.5 text-purple-500 shrink-0" />
                      <h4 className="text-xs font-bold text-slate-900 dark:text-white truncate">
                        {p.projectName}
                      </h4>
                    </div>
                    <div className="flex items-center gap-2">
                      <span
                        className={`rounded border px-1.5 py-0.5 text-[9px] font-bold ${ACTION_BADGE[p.action]}`}
                      >
                        {p.action}
                      </span>
                      <span className="text-[10px] font-semibold text-slate-500 dark:text-slate-400">
                        Relevance: {p.relevanceScore}/100
                      </span>
                    </div>
                  </div>
                  <CopyButton
                    text={[
                      `${p.projectName} — ${p.action} (${p.relevanceScore}/100)`,
                      p.reason,
                      ...p.suggestedImprovements.map((s) => `- ${s}`),
                      p.suggestedReplacementIdea ? `Replacement Idea: ${p.suggestedReplacementIdea}` : '',
                    ]
                      .filter(Boolean)
                      .join('\n')}
                  />
                </div>
                <p className="text-[11px] leading-relaxed text-slate-600 dark:text-slate-300">
                  {p.reason}
                </p>
                {p.suggestedImprovements.length > 0 && (
                  <ul className="space-y-1 rounded-xl bg-purple-50/60 p-2.5 text-[11px] text-slate-700 dark:bg-obsidian-900/70 dark:text-slate-300">
                    {p.suggestedImprovements.map((tip, i) => (
                      <li key={i}>• {tip}</li>
                    ))}
                  </ul>
                )}
                {p.suggestedReplacementIdea && (
                  <div className="flex items-start gap-2 rounded-xl border border-purple-400/35 bg-purple-500/10 p-2.5 text-[11px] text-purple-900 dark:text-purple-200">
                    <Lightbulb className="h-3.5 w-3.5 shrink-0 mt-0.5 text-purple-500" />
                    <div>
                      <span className="font-bold">Project idea to build (do not fake): </span>
                      {p.suggestedReplacementIdea}
                    </div>
                  </div>
                )}
              </div>
            ))
          )}
        </div>
      )}

      {/* OPTIMIZED BULLETS */}
      {subTab === 'bullets' && (
        <div className="space-y-2.5 animate-fade-in">
          {analysis.optimizedBullets.length > 0 && (
            <div className="flex justify-end">
              <CopyButton
                text={analysis.optimizedBullets.map((b) => `• ${b.optimizedBullet}`).join('\n')}
                label="Copy All Bullets"
                size="sm"
              />
            </div>
          )}
          {analysis.optimizedBullets.map((b) => (
            <div key={b.id} className="pc-card p-3 space-y-2">
              <div className="flex items-center justify-between gap-2">
                <div className="flex items-center gap-1.5 min-w-0">
                  <ListChecks className="h-3.5 w-3.5 text-purple-500 shrink-0" />
                  <span className="text-[11px] font-bold text-slate-800 dark:text-slate-100 truncate">
                    {b.section}
                  </span>
                  <span
                    className={`rounded border px-1.5 py-0.5 text-[9px] font-bold uppercase ${PRIORITY_BADGE[b.priority]}`}
                  >
                    {b.priority}
                  </span>
                </div>
                <CopyButton text={b.optimizedBullet} label="Copy" />
              </div>
              <div className="rounded-lg border border-rose-500/20 bg-rose-500/5 px-2.5 py-2 text-[11px] text-slate-600 dark:text-slate-400">
                <span className="font-bold text-rose-500 mr-1">Before:</span>
                {b.originalBullet}
              </div>
              <div className="rounded-lg border border-emerald-500/25 bg-emerald-500/5 px-2.5 py-2 text-[11px] text-slate-900 dark:text-slate-100">
                <span className="font-bold text-emerald-500 mr-1">After:</span>
                {b.optimizedBullet}
              </div>
              <p className="text-[10px] text-slate-500 dark:text-slate-400">{b.rationale}</p>
              {b.placeholdersUsed && b.placeholdersUsed.length > 0 && (
                <div className="flex items-center gap-1.5 text-[10px] text-amber-600 dark:text-amber-300">
                  <AlertTriangle className="h-3 w-3 shrink-0" />
                  Fill honestly before submitting: {b.placeholdersUsed.join(', ')}
                </div>
              )}
            </div>
          ))}
        </div>
      )}

      {/* ELIGIBILITY */}
      {subTab === 'eligibility' && (
        <div className="pc-card p-3.5 space-y-3 animate-fade-in">
          <div className="flex items-center justify-between gap-2">
            <div className="flex items-center gap-2">
              <GraduationCap className="h-5 w-5 text-purple-500" />
              <div>
                <h3 className="text-xs font-bold text-slate-900 dark:text-white">
                  Academic Eligibility
                </h3>
                <p className="text-[10px] text-slate-500 dark:text-slate-400">
                  Status: {analysis.eligibility.status.replace('_', ' ')}
                </p>
              </div>
            </div>
            {eligIcon}
          </div>
          <p className="text-[11px] leading-relaxed text-slate-600 dark:text-slate-300">
            {analysis.eligibility.summary}
          </p>
          <div className="space-y-1.5">
            {analysis.eligibility.criteria.map((c, i) => (
              <div
                key={i}
                className="flex items-start justify-between gap-2 rounded-xl border border-purple-100 bg-purple-50/40 p-2.5 text-[11px] dark:border-obsidian-700 dark:bg-obsidian-900/60"
              >
                <div className="min-w-0">
                  <div className="font-bold text-slate-800 dark:text-slate-100">{c.label}</div>
                  <div className="text-[10px] text-slate-500 dark:text-slate-400">
                    Req: {c.required} · You: {c.candidateValue}
                  </div>
                  {c.note && (
                    <div className="text-[10px] text-slate-500 dark:text-slate-400 mt-0.5">
                      {c.note}
                    </div>
                  )}
                </div>
                <span
                  className={`shrink-0 rounded-md px-1.5 py-0.5 text-[9px] font-bold ${
                    c.status === 'PASS'
                      ? 'bg-emerald-500/15 text-emerald-600 dark:text-emerald-300'
                      : c.status === 'FAIL'
                        ? 'bg-rose-500/15 text-rose-600 dark:text-rose-300'
                        : 'bg-amber-500/15 text-amber-700 dark:text-amber-300'
                  }`}
                >
                  {c.status}
                </span>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* OVERLEAF LATEX */}
      {subTab === 'latex' && (
        <div className="pc-card p-3.5 space-y-2.5 animate-fade-in">
          <div className="flex items-center justify-between gap-2">
            <div className="flex items-center gap-1.5">
              <Code2 className="h-4 w-4 text-purple-500" />
              <h3 className="text-xs font-bold text-slate-900 dark:text-white">
                Overleaf-Ready LaTeX
              </h3>
            </div>
            <div className="flex items-center gap-1.5">
              <CopyButton text={analysis.latexResume} label="Copy LaTeX" size="sm" />
              <button
                type="button"
                onClick={() => exportAnalysis(analysis, resumeName, 'tex')}
                className="pc-btn-secondary py-1.5 px-2.5 text-[11px]"
              >
                <FileCode2 className="h-3.5 w-3.5" />
                .tex
              </button>
            </div>
          </div>
          <p className="text-[11px] text-slate-500 dark:text-slate-400">
            Paste directly into a blank Overleaf project (pdfLaTeX compiler). Check and replace any{' '}
            <code className="rounded bg-purple-500/15 px-1 py-0.5 text-[10px] text-purple-600 dark:text-purple-300">
              [placeholders]
            </code>{' '}
            honestly before downloading your PDF.
          </p>
          <pre className="max-h-[420px] overflow-auto rounded-xl border border-obsidian-700 bg-obsidian-950 p-3 font-mono text-[10.5px] leading-relaxed text-purple-100 select-all">
            {analysis.latexResume || '% No LaTeX code was generated for this analysis.'}
          </pre>
        </div>
      )}
    </div>
  );
};
