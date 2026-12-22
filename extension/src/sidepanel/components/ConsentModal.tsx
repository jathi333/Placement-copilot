import React from 'react';
import { ShieldCheck, X } from 'lucide-react';

interface ConsentModalProps {
  open: boolean;
  actionLabel: string;
  resumeNames: string[];
  backendUrl: string;
  onConfirm: (rememberForSession: boolean) => void;
  onCancel: () => void;
}

export const ConsentModal: React.FC<ConsentModalProps> = ({
  open,
  actionLabel,
  resumeNames,
  backendUrl,
  onConfirm,
  onCancel,
}) => {
  const [remember, setRemember] = React.useState(false);
  if (!open) return null;

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/70 p-4 backdrop-blur-sm animate-fade-in">
      <div className="w-full max-w-sm rounded-2xl border border-purple-500/40 bg-white p-5 shadow-2xl dark:bg-obsidian-850">
        <div className="flex items-start justify-between gap-3">
          <div className="flex items-center gap-2.5">
            <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-purple-600/15 text-purple-600 dark:bg-purple-500/20 dark:text-purple-300">
              <ShieldCheck className="h-5 w-5" />
            </div>
            <div>
              <h3 className="text-sm font-bold text-slate-900 dark:text-white">
                AI Data Consent
              </h3>
              <p className="text-[11px] text-slate-500 dark:text-slate-400">
                Your privacy comes first
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={onCancel}
            className="rounded-lg p-1 text-slate-400 hover:bg-slate-100 dark:hover:bg-obsidian-700"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        <div className="mt-4 space-y-2.5 text-xs text-slate-600 dark:text-slate-300 leading-relaxed">
          <p>
            To run <strong className="text-slate-900 dark:text-white">{actionLabel}</strong>, the
            extracted text from the following data will be sent to your configured backend and
            processed by Google Gemini API:
          </p>
          <ul className="space-y-1 rounded-xl border border-purple-100 bg-purple-50/60 p-2.5 text-[11px] dark:border-obsidian-700 dark:bg-obsidian-900/70">
            <li>
              • <strong>Resumes:</strong> {resumeNames.join(', ')}
            </li>
            <li>
              • <strong>Job Description &amp; Academic Profile</strong> (CGPA, branch, year, backlogs)
            </li>
            <li className="break-all">
              • <strong>Backend URL:</strong>{' '}
              <span className="font-mono text-[10px] text-purple-600 dark:text-purple-300">
                {backendUrl}
              </span>
            </li>
          </ul>
          <p className="text-[11px] text-slate-500 dark:text-slate-400">
            Resumes remain stored locally on your device. No passwords or browser cookies are ever
            collected.
          </p>
        </div>

        <label className="mt-3 flex cursor-pointer items-center gap-2 text-[11px] text-slate-600 dark:text-slate-300">
          <input
            type="checkbox"
            checked={remember}
            onChange={(e) => setRemember(e.target.checked)}
            className="h-3.5 w-3.5 rounded border-purple-400 text-purple-600 focus:ring-purple-500"
          />
          Don&apos;t ask again during this session
        </label>

        <div className="mt-4 flex gap-2">
          <button type="button" onClick={onCancel} className="pc-btn-secondary flex-1">
            Cancel
          </button>
          <button
            type="button"
            onClick={() => onConfirm(remember)}
            className="pc-btn-primary flex-1"
          >
            Allow &amp; Continue
          </button>
        </div>
      </div>
    </div>
  );
};
