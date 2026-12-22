import React, { useRef, useState } from 'react';
import {
  CheckCircle2,
  Eye,
  EyeOff,
  FileText,
  GitCompareArrows,
  Loader2,
  Trash2,
  Upload,
  AlertCircle,
} from 'lucide-react';
import type { StoredResume } from '../../types';
import { parseResumeFile } from '../../lib/parsers';
import { createId, formatBytes, formatRelativeDate } from '../../lib/utils';

interface ResumesTabProps {
  resumes: StoredResume[];
  selectedResumeId: string;
  onAddResume: (resume: StoredResume) => void;
  onDeleteResume: (id: string) => void;
  onSelectDefault: (id: string) => void;
  onGoToCompare: () => void;
}

export const ResumesTab: React.FC<ResumesTabProps> = ({
  resumes,
  selectedResumeId,
  onAddResume,
  onDeleteResume,
  onSelectDefault,
  onGoToCompare,
}) => {
  const inputRef = useRef<HTMLInputElement>(null);
  const [dragging, setDragging] = useState(false);
  const [uploading, setUploading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [previewId, setPreviewId] = useState<string | null>(null);

  const handleFiles = async (files: FileList | null) => {
    if (!files || files.length === 0) return;
    setError(null);
    setUploading(true);
    try {
      for (const file of Array.from(files)) {
        const parsed = await parseResumeFile(file);
        const cleanName = file.name.replace(/\.(pdf|docx|txt)$/i, '');
        onAddResume({
          id: createId('res'),
          name: cleanName,
          fileName: file.name,
          fileType: parsed.fileType,
          fileSize: file.size,
          text: parsed.text,
          pageCount: parsed.pageCount,
          wordCount: parsed.wordCount,
          uploadedAt: new Date().toISOString(),
        });
      }
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to parse resume file.');
    } finally {
      setUploading(false);
      if (inputRef.current) inputRef.current.value = '';
    }
  };

  return (
    <div className="space-y-3.5 animate-fade-in-up">
      {/* Dropzone */}
      <div
        onDragOver={(e) => {
          e.preventDefault();
          setDragging(true);
        }}
        onDragLeave={() => setDragging(false)}
        onDrop={(e) => {
          e.preventDefault();
          setDragging(false);
          void handleFiles(e.dataTransfer.files);
        }}
        onClick={() => inputRef.current?.click()}
        className={`pc-card cursor-pointer border-2 border-dashed p-5 text-center transition-all ${
          dragging
            ? 'border-purple-500 bg-purple-500/10 scale-[1.01]'
            : 'border-purple-300/80 hover:border-purple-500 dark:border-obsidian-600 dark:hover:border-purple-500/70'
        }`}
      >
        <input
          ref={inputRef}
          type="file"
          accept=".pdf,.docx,.txt,application/pdf,application/vnd.openxmlformats-officedocument.wordprocessingml.document"
          multiple
          className="hidden"
          onChange={(e) => void handleFiles(e.target.files)}
        />
        {uploading ? (
          <div className="flex flex-col items-center gap-2 py-2">
            <Loader2 className="h-7 w-7 animate-spin text-purple-500" />
            <p className="text-xs font-semibold text-purple-600 dark:text-purple-300">
              Extracting text locally with PDF.js / Mammoth.js…
            </p>
          </div>
        ) : (
          <div className="flex flex-col items-center gap-1.5">
            <div className="flex h-10 w-10 items-center justify-center rounded-2xl bg-purple-600/15 text-purple-600 dark:bg-purple-500/20 dark:text-purple-300">
              <Upload className="h-5 w-5" />
            </div>
            <p className="text-xs font-bold text-slate-900 dark:text-white">
              Upload PDF or DOCX Resume
            </p>
            <p className="text-[11px] text-slate-500 dark:text-slate-400">
              Drag &amp; drop or click to browse · Parsed &amp; saved 100% locally
            </p>
          </div>
        )}
      </div>

      {error && (
        <div className="flex items-start gap-2 rounded-xl border border-rose-500/40 bg-rose-500/10 p-3 text-xs text-rose-700 dark:text-rose-200">
          <AlertCircle className="h-4 w-4 shrink-0 mt-0.5 text-rose-500" />
          <span>{error}</span>
        </div>
      )}

      {/* Compare banner */}
      {resumes.length >= 2 && (
        <button
          type="button"
          onClick={onGoToCompare}
          className="w-full flex items-center justify-between rounded-xl border border-purple-400/35 bg-purple-500/10 px-3.5 py-2.5 text-left text-xs font-semibold text-purple-800 dark:text-purple-200 hover:bg-purple-500/15 transition"
        >
          <span className="inline-flex items-center gap-2">
            <GitCompareArrows className="h-4 w-4 text-purple-500" />
            Compare your {resumes.length} resumes against a JD
          </span>
          <span className="text-[11px] text-purple-600 dark:text-purple-400">Open →</span>
        </button>
      )}

      {/* Saved Resumes list */}
      <div className="space-y-2">
        <span className="pc-label mb-1">Saved Resumes ({resumes.length})</span>
        {resumes.length === 0 ? (
          <div className="pc-card p-5 text-center text-xs text-slate-500 dark:text-slate-400">
            Upload one or more resume versions (e.g., AI/ML, Full-Stack, SDE) to compare and analyze.
          </div>
        ) : (
          resumes.map((r) => {
            const isActive = r.id === selectedResumeId;
            const isPreview = previewId === r.id;
            return (
              <div
                key={r.id}
                className={`pc-card p-3 space-y-2 ${
                  isActive ? 'border-purple-500/70 ring-1 ring-purple-500/25' : ''
                }`}
              >
                <div className="flex items-start gap-2.5">
                  <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-purple-600/15 text-purple-600 dark:bg-purple-500/20 dark:text-purple-300">
                    <FileText className="h-4 w-4" />
                  </div>
                  <div className="min-w-0 flex-1">
                    <div className="flex items-center gap-1.5">
                      <h4 className="text-xs font-bold text-slate-900 dark:text-white truncate">
                        {r.name}
                      </h4>
                      <span className="rounded bg-purple-100 px-1.5 py-0.5 text-[9px] font-bold uppercase text-purple-700 dark:bg-obsidian-700 dark:text-purple-300">
                        {r.fileType}
                      </span>
                    </div>
                    <p className="text-[10px] text-slate-500 dark:text-slate-400 mt-0.5">
                      {r.wordCount} words{r.pageCount ? ` · ${r.pageCount}p` : ''} ·{' '}
                      {formatBytes(r.fileSize)} · {formatRelativeDate(r.uploadedAt)}
                    </p>
                  </div>
                </div>

                <div className="flex items-center gap-1.5">
                  <button
                    type="button"
                    onClick={() => onSelectDefault(r.id)}
                    className={`flex-1 inline-flex items-center justify-center gap-1 rounded-lg px-2.5 py-1.5 text-[11px] font-semibold transition ${
                      isActive
                        ? 'bg-emerald-500/15 text-emerald-700 border border-emerald-500/35 dark:text-emerald-300'
                        : 'border border-purple-200 bg-white text-slate-700 hover:bg-purple-50 dark:border-obsidian-600 dark:bg-obsidian-800 dark:text-slate-200 dark:hover:bg-obsidian-700'
                    }`}
                  >
                    <CheckCircle2 className="h-3.5 w-3.5" />
                    {isActive ? 'Selected' : 'Use for Analysis'}
                  </button>
                  <button
                    type="button"
                    onClick={() => setPreviewId(isPreview ? null : r.id)}
                    className="pc-btn-secondary px-2.5 py-1.5 text-[11px]"
                    title="Preview extracted text"
                  >
                    {isPreview ? <EyeOff className="h-3.5 w-3.5" /> : <Eye className="h-3.5 w-3.5" />}
                  </button>
                  <button
                    type="button"
                    onClick={() => onDeleteResume(r.id)}
                    className="rounded-xl border border-rose-500/30 bg-rose-500/10 p-1.5 text-rose-500 hover:bg-rose-500/20 transition"
                    title="Delete resume"
                  >
                    <Trash2 className="h-3.5 w-3.5" />
                  </button>
                </div>

                {isPreview && (
                  <pre className="max-h-56 overflow-auto rounded-xl border border-purple-100 bg-purple-50/50 p-2.5 font-mono text-[10px] leading-relaxed text-slate-700 whitespace-pre-wrap dark:border-obsidian-700 dark:bg-obsidian-950 dark:text-slate-300 animate-fade-in">
                    {r.text}
                  </pre>
                )}
              </div>
            );
          })
        )}
      </div>
    </div>
  );
};
