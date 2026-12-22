import { checkTerms } from '../../lib/quick';
import React from 'react';
import {
  AlertCircle,
  Globe,
  Loader2,
  Sparkles,
  Upload,
  FileText,
  X,
  ClipboardPaste,
  CheckCircle2,
} from 'lucide-react';
import type { ExtractedJD, StoredResume } from '../../types';
import { formatBytes } from '../../lib/utils';

interface AnalyzeTabProps {
  resumes: StoredResume[];
  selectedResumeId: string;
  onSelectResume: (id: string) => void;
  jd: ExtractedJD;
  onUpdateJD: (jd: ExtractedJD) => void;
  extracting: boolean;
  onExtractActiveTab: () => void;
  analyzing: boolean;
  error: string | null;
  onDismissError: () => void;
  onRunAnalysis: () => void;
  onGoToResumes: () => void;
  onGoToSettings: () => void;
  backendStatus: 'unknown' | 'ready' | 'no-key' | 'offline';
}

export const AnalyzeTab: React.FC<AnalyzeTabProps> = ({
  resumes,
  selectedResumeId,
  onSelectResume,
  jd,
  onUpdateJD,
  extracting,
  onExtractActiveTab,
  analyzing,
  error,
  onDismissError,
  onRunAnalysis,
  onGoToResumes,
  onGoToSettings,
  backendStatus,
}) => {
  const selectedResume = resumes.find((r) => r.id === selectedResumeId);
  const quick = React.useMemo(() => selectedResume && jd.text.trim().length >= 40
    ? checkTerms(selectedResume.text, jd.text) : null, [selectedResume, jd.text]);
  const canAnalyze = Boolean(selectedResume) && jd.text.trim().length >= 40 && !analyzing;

  const sourceLabel: Record<ExtractedJD['source'], string> = {
    selection: 'Selected Text',
    'json-ld': 'Structured JD',
    'site-selector': 'Auto-Detected',
    heuristic: 'Page Scan',
    manual: 'Manual Paste',
  };

  return (
    <div className="space-y-3.5 animate-fade-in-up">
      {/* Backend status callout if not ready */}
      {backendStatus !== 'ready' && (
        <button
          type="button"
          onClick={onGoToSettings}
          className={`w-full flex items-center gap-2.5 rounded-xl border px-3 py-2 text-left text-[11px] transition ${
            backendStatus === 'no-key'
              ? 'border-amber-500/40 bg-amber-500/10 text-amber-800 dark:text-amber-200 hover:bg-amber-500/15'
              : backendStatus === 'offline'
                ? 'border-rose-500/40 bg-rose-500/10 text-rose-800 dark:text-rose-200 hover:bg-rose-500/15'
                : 'border-purple-200 bg-purple-50 text-purple-800 dark:border-obsidian-700 dark:bg-obsidian-850 dark:text-slate-300'
          }`}
        >
          <AlertCircle className="h-4 w-4 shrink-0" />
          <span className="flex-1 leading-snug">
            {backendStatus === 'no-key' &&
              'Backend is running, but GEMINI_API_KEY is missing. Tap to view setup guide.'}
            {backendStatus === 'offline' &&
              'AI backend offline. Start server/ or configure your backend URL in Settings.'}
            {backendStatus === 'unknown' &&
              'Configure your AI backend URL in Settings to verify Gemini connectivity.'}
          </span>
        </button>
      )}

      {/* Resume selector card */}
      <div className="pc-card p-3.5">
        <div className="flex items-center justify-between mb-2">
          <span className="pc-label mb-0">1. Select Resume</span>
          <button
            type="button"
            onClick={onGoToResumes}
            className="text-[11px] font-semibold text-purple-600 hover:text-purple-500 dark:text-purple-400 inline-flex items-center gap-1"
          >
            <Upload className="h-3 w-3" />
            Manage
          </button>
        </div>

        {resumes.length === 0 ? (
          <div className="pc-card-subtle flex flex-col items-center justify-center gap-2 p-4 text-center">
            <FileText className="h-6 w-6 text-purple-400" />
            <p className="text-xs text-slate-600 dark:text-slate-300">
              No resume saved yet. Upload a PDF or DOCX resume locally to begin.
            </p>
            <button type="button" onClick={onGoToResumes} className="pc-btn-secondary">
              <Upload className="h-3.5 w-3.5" />
              Upload Resume
            </button>
          </div>
        ) : (
          <div className="space-y-2">
            <select
              value={selectedResumeId}
              onChange={(e) => onSelectResume(e.target.value)}
              className="pc-input font-medium"
            >
              {resumes.map((r) => (
                <option key={r.id} value={r.id}>
                  {r.name} ({r.fileType.toUpperCase()} · {r.wordCount} words)
                </option>
              ))}
            </select>
            {selectedResume && (
              <div className="flex items-center justify-between text-[10px] text-slate-500 dark:text-slate-400 px-0.5">
                <span className="inline-flex items-center gap-1">
                  <CheckCircle2 className="h-3 w-3 text-emerald-500" />
                  Stored locally · {selectedResume.fileName}
                </span>
                <span>{formatBytes(selectedResume.fileSize)}</span>
              </div>
            )}
          </div>
        )}
      </div>

      {/* Job description card */}
      <div className="pc-card p-3.5 space-y-2.5">
        <div className="flex items-center justify-between gap-2">
          <span className="pc-label mb-0">2. Job Description</span>
          <div className="flex items-center gap-1.5">
            {jd.text && (
              <span className="rounded-full bg-purple-100 px-2 py-0.5 text-[10px] font-semibold text-purple-700 dark:bg-purple-500/20 dark:text-purple-300">
                {sourceLabel[jd.source]}
              </span>
            )}
            {jd.text && (
              <button
                type="button"
                onClick={() =>
                  onUpdateJD({
                    title: '',
                    company: '',
                    location: '',
                    text: '',
                    url: '',
                    source: 'manual',
                    extractedAt: new Date().toISOString(),
                  })
                }
                title="Clear JD"
                className="rounded-lg p-1 text-slate-400 hover:bg-rose-500/10 hover:text-rose-400 transition"
              >
                <X className="h-3.5 w-3.5" />
              </button>
            )}
          </div>
        </div>

        <button
          type="button"
          onClick={onExtractActiveTab}
          disabled={extracting}
          className="pc-btn-secondary w-full border-purple-300/80 dark:border-purple-500/40"
        >
          {extracting ? (
            <>
              <Loader2 className="h-3.5 w-3.5 animate-spin" />
              Extracting JD from active tab…
            </>
          ) : (
            <>
              <Globe className="h-3.5 w-3.5 text-purple-600 dark:text-purple-400" />
              Extract JD from Active Webpage
            </>
          )}
        </button>

        <div className="grid grid-cols-2 gap-2">
          <div>
            <input
              type="text"
              placeholder="Company (optional)"
              value={jd.company}
              onChange={(e) => onUpdateJD({ ...jd, company: e.target.value })}
              className="pc-input"
            />
          </div>
          <div>
            <input
              type="text"
              placeholder="Role title (optional)"
              value={jd.title}
              onChange={(e) => onUpdateJD({ ...jd, title: e.target.value })}
              className="pc-input"
            />
          </div>
        </div>

        <div className="relative">
          <textarea
            rows={8}
            placeholder="Paste the full job description here (or click 'Extract JD from Active Webpage' above). Tip: Highlight text on a tricky portal first for exact extraction."
            value={jd.text}
            onChange={(e) =>
              onUpdateJD({
                ...jd,
                text: e.target.value,
                source: 'manual',
                extractedAt: new Date().toISOString(),
              })
            }
            className="pc-input resize-y leading-relaxed min-h-[150px]"
          />
          <div className="mt-1 flex items-center justify-between text-[10px] text-slate-400">
            <span className="inline-flex items-center gap-1">
              <ClipboardPaste className="h-3 w-3" />
              {jd.text.trim().length < 40
                ? 'Paste at least 40 characters'
                : `${jd.text.trim().split(/\s+/).length} words ready`}
            </span>
            <span>{jd.text.length.toLocaleString()} chars</span>
          </div>
        </div>
      </div>

      {quick && (
        <section className="rounded-2xl border border-teal-500/40 bg-teal-500/5 p-4 text-xs leading-relaxed space-y-2">
          <div className="flex items-center justify-between font-semibold">
            <span>Quick check</span><span className="text-teal-700 dark:text-teal-300">On this device</span>
          </div>
          <div>Keyword scan only. This does not assess eligibility or proficiency.</div>
          {quick.found.length + quick.review.length === 0 ?
            <p>No tracked terms detected. Check the job requirements manually.</p> :
            <>
              <p><strong>In both ({quick.found.length})</strong> · {quick.found.join(', ') || 'None detected'}</p>
              <p><strong>Review ({quick.review.length})</strong> · {quick.review.join(', ') || 'No additional tracked terms'}</p>
              {quick.review.length > 0 && <p>Check the JD for “{quick.review[0]}”. If you used it, describe where and what you did.</p>}
            </>}
          {error?.startsWith('AI report unavailable') && <p role="status" className="border-t border-teal-500/30 pt-2">{error}</p>}
        </section>
      )}
      {/* Error banner */}
      {error && !(quick && error.startsWith('AI report unavailable')) && (
        <div className="flex items-start gap-2 rounded-xl border border-rose-500/40 bg-rose-500/10 p-3 text-xs text-rose-700 dark:text-rose-200 animate-fade-in">
          <AlertCircle className="h-4 w-4 shrink-0 mt-0.5 text-rose-500" />
          <div className="flex-1 leading-relaxed break-words">{error}</div>
          <button
            type="button"
            onClick={onDismissError}
            className="rounded p-0.5 hover:bg-rose-500/20"
          >
            <X className="h-3.5 w-3.5" />
          </button>
        </div>
      )}

      {/* Primary Analyze button */}
      <button
        type="button"
        onClick={onRunAnalysis}
        disabled={!canAnalyze}
        className="pc-btn-primary w-full py-3 text-sm"
      >
        {analyzing ? (
          <>
            <Loader2 className="h-4 w-4 animate-spin" />
            Preparing full report…
          </>
        ) : (
          <>
            <Sparkles className="h-4 w-4" />
            Get AI Report &amp; LaTeX
          </>
        )}
      </button>

      {/* Weights legend */}
      <div className="flex flex-wrap items-center justify-center gap-x-2.5 gap-y-1 px-1 text-[10px] text-slate-500 dark:text-slate-400">
        <span>Skills 35%</span>
        <span>·</span>
        <span>Projects 25%</span>
        <span>·</span>
        <span>Experience 15%</span>
        <span>·</span>
        <span>Education 15%</span>
        <span>·</span>
        <span>Keywords 10%</span>
      </div>
    </div>
  );
};
