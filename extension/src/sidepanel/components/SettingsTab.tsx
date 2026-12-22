import React, { useEffect, useState } from 'react';
import {
  CheckCircle2,
  GraduationCap,
  Loader2,
  Moon,
  Server,
  ShieldCheck,
  Sun,
  Trash2,
  AlertTriangle,
  XCircle,
} from 'lucide-react';
import type { AppSettings } from '../../types';
import {
  checkBackendHealth,
  ensureHostPermissionForUrl,
  normalizeBackendUrl,
  type BackendHealth,
} from '../../lib/api';
import { getStorageUsageBytes } from '../../lib/storage';
import { formatBytes } from '../../lib/utils';

interface SettingsTabProps {
  settings: AppSettings;
  onSaveSettings: (next: AppSettings) => void;
  onHealthChecked: (status: 'ready' | 'no-key' | 'offline') => void;
  onClearAllData: () => void;
}

export const SettingsTab: React.FC<SettingsTabProps> = ({
  settings,
  onSaveSettings,
  onHealthChecked,
  onClearAllData,
}) => {
  const [urlDraft, setUrlDraft] = useState(settings.backendUrl);
  const [testing, setTesting] = useState(false);
  const [health, setHealth] = useState<BackendHealth | null>(null);
  const [testError, setTestError] = useState<string | null>(null);
  const [storageBytes, setStorageBytes] = useState<number>(0);
  const [savedNotice, setSavedNotice] = useState(false);

  useEffect(() => {
    void getStorageUsageBytes().then(setStorageBytes);
  }, []);

  const flashSaved = () => {
    setSavedNotice(true);
    setTimeout(() => setSavedNotice(false), 1800);
  };

  const handleSaveAndTestBackend = async () => {
    const normalized = normalizeBackendUrl(urlDraft);
    setUrlDraft(normalized);
    setTesting(true);
    setTestError(null);
    setHealth(null);

    try {
      const granted = await ensureHostPermissionForUrl(normalized);
      if (!granted) {
        setTestError('Host permission was denied by Chrome for this backend URL.');
        onHealthChecked('offline');
        return;
      }

      onSaveSettings({ ...settings, backendUrl: normalized });
      const res = await checkBackendHealth(normalized);
      setHealth(res);
      onHealthChecked(res.geminiConfigured ? 'ready' : 'no-key');
      flashSaved();
    } catch (err) {
      setTestError(err instanceof Error ? err.message : 'Unable to reach backend server.');
      onHealthChecked('offline');
    } finally {
      setTesting(false);
    }
  };

  const updateProfile = <K extends keyof AppSettings['academicProfile']>(
    key: K,
    value: AppSettings['academicProfile'][K],
  ) => {
    onSaveSettings({
      ...settings,
      academicProfile: {
        ...settings.academicProfile,
        [key]: value,
      },
    });
  };

  return (
    <div className="space-y-3.5 animate-fade-in-up">
      {/* Backend connection */}
      <div className="pc-card p-3.5 space-y-2.5">
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-2">
            <Server className="h-4 w-4 text-purple-500" />
            <h3 className="text-xs font-bold text-slate-900 dark:text-white">
              AI Backend Connection
            </h3>
          </div>
          {savedNotice && (
            <span className="text-[10px] font-semibold text-emerald-500">Saved ✓</span>
          )}
        </div>

        <p className="text-[11px] text-slate-500 dark:text-slate-400 leading-relaxed">
          Your Gemini API key stays protected on the backend server — never inside the browser
          extension.
        </p>

        <input
          type="url"
          value={urlDraft}
          onChange={(e) => setUrlDraft(e.target.value)}
          placeholder="http://localhost:8787"
          className="pc-input font-mono text-[11px]"
        />

        <button
          type="button"
          onClick={() => void handleSaveAndTestBackend()}
          disabled={testing}
          className="pc-btn-primary w-full py-2"
        >
          {testing ? (
            <>
              <Loader2 className="h-3.5 w-3.5 animate-spin" />
              Testing Connection…
            </>
          ) : (
            'Save & Test Connection'
          )}
        </button>

        {health && (
          <div
            className={`flex items-start gap-2 rounded-xl border p-2.5 text-[11px] ${
              health.geminiConfigured
                ? 'border-emerald-500/35 bg-emerald-500/10 text-emerald-800 dark:text-emerald-200'
                : 'border-amber-500/35 bg-amber-500/10 text-amber-800 dark:text-amber-200'
            }`}
          >
            {health.geminiConfigured ? (
              <CheckCircle2 className="h-4 w-4 shrink-0 text-emerald-500 mt-0.5" />
            ) : (
              <AlertTriangle className="h-4 w-4 shrink-0 text-amber-500 mt-0.5" />
            )}
            <div>
              <div className="font-bold">
                {health.geminiConfigured
                  ? 'Connected · Gemini API Ready'
                  : 'Connected · GEMINI_API_KEY Not Set'}
              </div>
              <div className="text-[10px] opacity-80">
                Model: {health.model} · v{health.version}
              </div>
            </div>
          </div>
        )}

        {testError && (
          <div className="flex items-start gap-2 rounded-xl border border-rose-500/35 bg-rose-500/10 p-2.5 text-[11px] text-rose-700 dark:text-rose-200">
            <XCircle className="h-4 w-4 shrink-0 text-rose-500 mt-0.5" />
            <span>{testError}</span>
          </div>
        )}

        <details className="rounded-xl border border-purple-100 bg-purple-50/50 p-2.5 text-[11px] dark:border-obsidian-700 dark:bg-obsidian-900/60">
          <summary className="cursor-pointer font-semibold text-purple-700 dark:text-purple-300">
            Quick Backend Setup (MacBook)
          </summary>
          <ol className="mt-2 space-y-1.5 text-slate-600 dark:text-slate-300 list-decimal pl-4">
            <li>Extract <code className="font-mono text-[10px]">Placement-Copilot-Source-Code.zip</code></li>
            <li>Open Terminal inside <code className="font-mono text-[10px]">server/</code></li>
            <li>Copy <code className="font-mono text-[10px]">.env.example</code> to <code className="font-mono text-[10px]">.env</code> and paste your Gemini API key</li>
            <li>Run <code className="font-mono text-[10px]">npm install &amp;&amp; npm run build &amp;&amp; npm start</code></li>
            <li>Click &ldquo;Save &amp; Test Connection&rdquo; above</li>
          </ol>
        </details>
      </div>

      {/* Academic Profile for Eligibility */}
      <div className="pc-card p-3.5 space-y-2.5">
        <div className="flex items-center gap-2">
          <GraduationCap className="h-4 w-4 text-purple-500" />
          <h3 className="text-xs font-bold text-slate-900 dark:text-white">
            Academic Profile (Eligibility Checks)
          </h3>
        </div>
        <div className="grid grid-cols-2 gap-2">
          <div>
            <label className="pc-label text-[10px]">Degree</label>
            <input
              type="text"
              value={settings.academicProfile.degree ?? ''}
              onChange={(e) => updateProfile('degree', e.target.value)}
              placeholder="B.Tech"
              className="pc-input"
            />
          </div>
          <div>
            <label className="pc-label text-[10px]">Branch</label>
            <input
              type="text"
              value={settings.academicProfile.branch ?? ''}
              onChange={(e) => updateProfile('branch', e.target.value)}
              placeholder="CSE (AI & ML)"
              className="pc-input"
            />
          </div>
          <div>
            <label className="pc-label text-[10px]">CGPA (out of 10)</label>
            <input
              type="number"
              step="0.01"
              min="0"
              max="10"
              value={settings.academicProfile.cgpa ?? ''}
              onChange={(e) =>
                updateProfile('cgpa', e.target.value ? Number(e.target.value) : undefined)
              }
              placeholder="e.g. 8.2"
              className="pc-input"
            />
          </div>
          <div>
            <label className="pc-label text-[10px]">Grad Year</label>
            <input
              type="number"
              min="2020"
              max="2032"
              value={settings.academicProfile.graduationYear ?? ''}
              onChange={(e) =>
                updateProfile('graduationYear', e.target.value ? Number(e.target.value) : undefined)
              }
              placeholder="2026"
              className="pc-input"
            />
          </div>
          <div>
            <label className="pc-label text-[10px]">Active Backlogs</label>
            <input
              type="number"
              min="0"
              max="20"
              value={settings.academicProfile.activeBacklogs ?? 0}
              onChange={(e) =>
                updateProfile('activeBacklogs', e.target.value ? Number(e.target.value) : 0)
              }
              className="pc-input"
            />
          </div>
          <div>
            <label className="pc-label text-[10px]">10th / 12th %</label>
            <div className="flex gap-1">
              <input
                type="number"
                min="0"
                max="100"
                placeholder="10th"
                value={settings.academicProfile.tenthPercent ?? ''}
                onChange={(e) =>
                  updateProfile('tenthPercent', e.target.value ? Number(e.target.value) : undefined)
                }
                className="pc-input px-2"
              />
              <input
                type="number"
                min="0"
                max="100"
                placeholder="12th"
                value={settings.academicProfile.twelfthPercent ?? ''}
                onChange={(e) =>
                  updateProfile(
                    'twelfthPercent',
                    e.target.value ? Number(e.target.value) : undefined,
                  )
                }
                className="pc-input px-2"
              />
            </div>
          </div>
        </div>
      </div>

      {/* Appearance & Privacy */}
      <div className="pc-card p-3.5 space-y-3">
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-2">
            {settings.theme === 'dark' ? (
              <Moon className="h-4 w-4 text-purple-400" />
            ) : (
              <Sun className="h-4 w-4 text-amber-500" />
            )}
            <span className="text-xs font-bold text-slate-900 dark:text-white">Appearance</span>
          </div>
          <button
            type="button"
            onClick={() =>
              onSaveSettings({ ...settings, theme: settings.theme === 'dark' ? 'light' : 'dark' })
            }
            className="pc-btn-secondary py-1.5 text-[11px]"
          >
            {settings.theme === 'dark' ? 'Switch to Light' : 'Switch to Dark'}
          </button>
        </div>

        <label className="flex cursor-pointer items-start gap-2.5 border-t border-purple-100 pt-3 dark:border-obsidian-700/70">
          <input
            type="checkbox"
            checked={settings.alwaysAskConsent}
            onChange={(e) => onSaveSettings({ ...settings, alwaysAskConsent: e.target.checked })}
            className="mt-0.5 h-3.5 w-3.5 rounded border-purple-400 text-purple-600 focus:ring-purple-500"
          />
          <span className="text-[11px] leading-relaxed text-slate-600 dark:text-slate-300">
            <span className="inline-flex items-center gap-1 font-semibold text-slate-800 dark:text-slate-100">
              <ShieldCheck className="h-3.5 w-3.5 text-emerald-500" />
              Always ask consent
            </span>{' '}
            before sending resume data to the AI backend.
          </span>
        </label>

        <div className="flex items-center justify-between border-t border-purple-100 pt-3 dark:border-obsidian-700/70">
          <span className="text-[11px] text-slate-500 dark:text-slate-400">
            Local storage used: <strong>{formatBytes(storageBytes)}</strong>
          </span>
          <button
            type="button"
            onClick={() => {
              if (confirm('Delete all locally saved resumes, history, and settings?')) {
                onClearAllData();
              }
            }}
            className="inline-flex items-center gap-1 rounded-xl border border-rose-500/35 bg-rose-500/10 px-2.5 py-1.5 text-[11px] font-semibold text-rose-600 hover:bg-rose-500/20 dark:text-rose-300"
          >
            <Trash2 className="h-3 w-3" />
            Wipe Data
          </button>
        </div>
      </div>
    </div>
  );
};
