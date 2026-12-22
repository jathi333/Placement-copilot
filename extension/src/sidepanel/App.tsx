import { friendly } from '../lib/quick';
import React, { useCallback, useEffect, useState } from 'react';
import {
  BarChart3,
  Clock,
  FileText,
  GitCompareArrows,
  Moon,
  Settings,
  Sparkles,
  Sun,
} from 'lucide-react';
import type {
  AnalysisResult,
  AppSettings,
  CompareResult,
  ExtractedJD,
  HistoryItem,
  StoredResume,
  TabId,
} from '../types';
import {
  DEFAULT_SETTINGS,
  clearAllLocalData,
  loadHistory,
  loadResumes,
  loadSettings,
  saveHistory,
  saveResumes,
  saveSettings,
} from '../lib/storage';
import {
  checkBackendHealth,
  extractJobFromActiveTab,
  requestAnalysis,
  requestComparison,
} from '../lib/api';
import { createId } from '../lib/utils';
import { AnalyzeTab } from './components/AnalyzeTab';
import { ResultsTab } from './components/ResultsTab';
import { ResumesTab } from './components/ResumesTab';
import { CompareTab } from './components/CompareTab';
import { HistoryTab } from './components/HistoryTab';
import { SettingsTab } from './components/SettingsTab';
import { ConsentModal } from './components/ConsentModal';

const EMPTY_JD: ExtractedJD = {
  title: '',
  company: '',
  location: '',
  text: '',
  url: '',
  source: 'manual',
  extractedAt: new Date().toISOString(),
};

type PendingAction =
  | { kind: 'analyze' }
  | { kind: 'compare'; resumeIds: string[] }
  | null;

export default function App() {
  const [tab, setTab] = useState<TabId>('analyze');
  const [settings, setSettings] = useState<AppSettings>(DEFAULT_SETTINGS);
  const [resumes, setResumes] = useState<StoredResume[]>([]);
  const [selectedResumeId, setSelectedResumeId] = useState<string>('');
  const [history, setHistory] = useState<HistoryItem[]>([]);
  const [jd, setJd] = useState<ExtractedJD>(EMPTY_JD);
  const [activeResult, setActiveResult] = useState<AnalysisResult | null>(null);
  const [activeResultResumeName, setActiveResultResumeName] = useState<string>('');
  const [compareResult, setCompareResult] = useState<CompareResult | null>(null);

  const [extracting, setExtracting] = useState(false);
  const [analyzing, setAnalyzing] = useState(false);
  const [comparing, setComparing] = useState(false);
  const [analyzeError, setAnalyzeError] = useState<string | null>(null);
  const [compareError, setCompareError] = useState<string | null>(null);
  const [backendStatus, setBackendStatus] = useState<'unknown' | 'ready' | 'no-key' | 'offline'>(
    'unknown',
  );
  const [toast, setToast] = useState<string | null>(null);

  const [sessionConsentGranted, setSessionConsentGranted] = useState(false);
  const [pendingAction, setPendingAction] = useState<PendingAction>(null);

  const showToast = useCallback((msg: string) => {
    setToast(msg);
    setTimeout(() => setToast((cur) => (cur === msg ? null : cur)), 2600);
  }, []);

  // Load persisted data on mount
  useEffect(() => {
    (async () => {
      const [loadedSettings, loadedResumes, loadedHistory] = await Promise.all([
        loadSettings(),
        loadResumes(),
        loadHistory(),
      ]);
      setSettings(loadedSettings);
      setResumes(loadedResumes);
      setHistory(loadedHistory);
      const def = loadedResumes.find((r) => r.isDefault) ?? loadedResumes[0];
      if (def) setSelectedResumeId(def.id);

      // Silent backend health check
      try {
        const health = await checkBackendHealth(loadedSettings.backendUrl);
        setBackendStatus(health.geminiConfigured ? 'ready' : 'no-key');
      } catch {
        setBackendStatus('offline');
      }
    })();
  }, []);

  // Sync dark/light class on <html>
  useEffect(() => {
    const root = document.documentElement;
    if (settings.theme === 'dark') root.classList.add('dark');
    else root.classList.remove('dark');
  }, [settings.theme]);

  const handleUpdateSettings = async (next: AppSettings) => {
    setSettings(next);
    await saveSettings(next);
  };

  const handleAddResume = async (resume: StoredResume) => {
    const next = [resume, ...resumes];
    setResumes(next);
    setSelectedResumeId(resume.id);
    await saveResumes(next);
    showToast(`Saved "${resume.name}" locally`);
  };

  const handleDeleteResume = async (id: string) => {
    const next = resumes.filter((r) => r.id !== id);
    setResumes(next);
    if (selectedResumeId === id) {
      setSelectedResumeId(next[0]?.id ?? '');
    }
    await saveResumes(next);
    showToast('Resume deleted');
  };

  const handleSelectDefault = async (id: string) => {
    const next = resumes.map((r) => ({ ...r, isDefault: r.id === id }));
    setResumes(next);
    setSelectedResumeId(id);
    await saveResumes(next);
    showToast('Selected resume for analysis');
  };

  const handleExtractActiveTab = async () => {
    setExtracting(true);
    setAnalyzeError(null);
    try {
      const extracted = await extractJobFromActiveTab();
      setJd(extracted);
      showToast(`Extracted JD (${extracted.source})`);
    } catch (err) {
      setAnalyzeError(
        err instanceof Error
          ? err.message
          : 'Could not extract JD from this webpage. Paste it manually instead.',
      );
    } finally {
      setExtracting(false);
    }
  };

  const executeAnalyze = async () => {
    const resume = resumes.find((r) => r.id === selectedResumeId);
    if (!resume) {
      setAnalyzeError('Please upload and select a resume first.');
      return;
    }
    setAnalyzing(true);
    setAnalyzeError(null);
    try {
      const result = await requestAnalysis({
        backendUrl: settings.backendUrl,
        resumeName: resume.name,
        resumeText: resume.text,
        jobDescription: jd.text,
        jobCompany: jd.company || undefined,
        jobRole: jd.title || undefined,
        jobUrl: jd.url || undefined,
        academicProfile: settings.academicProfile,
        consentGiven: true,
      });

      setActiveResult(result);
      setActiveResultResumeName(resume.name);
      setBackendStatus('ready');

      const entry: HistoryItem = {
        id: createId('hist'),
        resumeId: resume.id,
        resumeName: resume.name,
        company: result.jobMeta.company || jd.company || 'Unknown Company',
        role: result.jobMeta.role || jd.title || 'Unknown Role',
        jobUrl: jd.url || undefined,
        overallScore: result.overallScore,
        verdict: result.verdict,
        eligibilityStatus: result.eligibility.status,
        analyzedAt: result.analyzedAt,
        jobDescriptionSnippet: jd.text.slice(0, 180),
        result,
      };
      const nextHistory = [entry, ...history].slice(0, 50);
      setHistory(nextHistory);
      const saved = await saveHistory(nextHistory).then(() => true, () => false);

      setTab('results');
      showToast(!saved ? "Report ready. History storage is full or unavailable." : `Analysis complete — ${result.overallScore}% match`);
    } catch (err) {
      const msg = err instanceof Error ? err.message : 'Analysis failed.';
      setAnalyzeError('AI report unavailable. ' + friendly(err));
      if (/GEMINI_API_KEY/i.test(msg)) setBackendStatus('no-key');
      else if (/cannot reach|offline|failed to fetch/i.test(msg)) setBackendStatus('offline');
    } finally {
      setAnalyzing(false);
    }
  };

  const executeCompare = async (resumeIds: string[]) => {
    const picked = resumes.filter((r) => resumeIds.includes(r.id));
    if (picked.length < 2) {
      setCompareError('Select at least 2 resumes to compare.');
      return;
    }
    setComparing(true);
    setCompareError(null);
    try {
      const result = await requestComparison({
        backendUrl: settings.backendUrl,
        resumes: picked.map((r) => ({ id: r.id, name: r.name, text: r.text })),
        jobDescription: jd.text,
        jobCompany: jd.company || undefined,
        jobRole: jd.title || undefined,
        academicProfile: settings.academicProfile,
        consentGiven: true,
      });
      setCompareResult(result);
      setBackendStatus('ready');
      showToast(`Best resume: ${result.winnerResumeName}`);
    } catch (err) {
      setCompareError(friendly(err));
    } finally {
      setComparing(false);
    }
  };

  const triggerWithConsent = (action: PendingAction) => {
    if (!action) return;
    if (!settings.alwaysAskConsent || sessionConsentGranted) {
      if (action.kind === 'analyze') void executeAnalyze();
      else void executeCompare(action.resumeIds);
      return;
    }
    setPendingAction(action);
  };

  const handleConsentConfirm = (rememberForSession: boolean) => {
    if (rememberForSession) setSessionConsentGranted(true);
    const action = pendingAction;
    setPendingAction(null);
    if (!action) return;
    if (action.kind === 'analyze') void executeAnalyze();
    else void executeCompare(action.resumeIds);
  };

  const handleClearAllData = async () => {
    await clearAllLocalData();
    setResumes([]);
    setHistory([]);
    setSelectedResumeId('');
    setActiveResult(null);
    setCompareResult(null);
    setSettings(DEFAULT_SETTINGS);
    setSessionConsentGranted(false);
    showToast('All local data cleared');
  };

  const consentResumeNames =
    pendingAction?.kind === 'compare'
      ? resumes.filter((r) => pendingAction.resumeIds.includes(r.id)).map((r) => r.name)
      : [resumes.find((r) => r.id === selectedResumeId)?.name ?? 'Selected Resume'];

  const navItems: Array<{ id: TabId; label: string; icon: React.ReactNode }> = [
    { id: 'analyze', label: 'Analyze', icon: <Sparkles className="h-3.5 w-3.5" /> },
    { id: 'results', label: 'Results', icon: <BarChart3 className="h-3.5 w-3.5" /> },
    { id: 'resumes', label: 'Resumes', icon: <FileText className="h-3.5 w-3.5" /> },
    { id: 'compare', label: 'Compare', icon: <GitCompareArrows className="h-3.5 w-3.5" /> },
    { id: 'history', label: 'History', icon: <Clock className="h-3.5 w-3.5" /> },
    { id: 'settings', label: 'Settings', icon: <Settings className="h-3.5 w-3.5" /> },
  ];

  const statusDot =
    backendStatus === 'ready'
      ? 'bg-emerald-400 shadow-[0_0_8px_rgba(52,211,153,0.7)]'
      : backendStatus === 'no-key'
        ? 'bg-amber-400 shadow-[0_0_8px_rgba(251,191,36,0.7)]'
        : backendStatus === 'offline'
          ? 'bg-rose-400'
          : 'bg-slate-400';

  return (
    <div className="min-h-screen bg-grid-glow flex flex-col">
      {/* Header */}
      <header className="sticky top-0 z-30 border-b border-purple-200/70 bg-white/85 px-3.5 py-2.5 backdrop-blur-md dark:border-obsidian-700/80 dark:bg-obsidian-950/85">
        <div className="flex items-center justify-between gap-2">
          <div className="flex items-center gap-2.5 min-w-0">
            <div className="flex h-8 w-8 shrink-0 items-center justify-center rounded-xl bg-gradient-to-br from-purple-600 via-violet-600 to-fuchsia-600 text-white shadow-md shadow-purple-700/35">
              <Sparkles className="h-4 w-4" />
            </div>
            <div className="min-w-0">
              <div className="flex items-center gap-1.5">
                <h1 className="text-sm font-extrabold tracking-tight text-slate-900 dark:text-white truncate">
                  Placement Copilot
                </h1>
                <span
                  title={`Backend: ${backendStatus}`}
                  className={`h-2 w-2 rounded-full ${statusDot}`}
                />
              </div>
              <p className="text-[10px] font-medium text-purple-600 dark:text-purple-400 truncate">
                AI &amp; ML Campus Placement Suite
              </p>
            </div>
          </div>

          <button
            type="button"
            onClick={() =>
              void handleUpdateSettings({
                ...settings,
                theme: settings.theme === 'dark' ? 'light' : 'dark',
              })
            }
            title="Toggle theme"
            className="flex h-8 w-8 items-center justify-center rounded-xl border border-purple-200/80 bg-white text-slate-700 hover:bg-purple-50 dark:border-obsidian-700 dark:bg-obsidian-850 dark:text-purple-300 dark:hover:bg-obsidian-800 transition"
          >
            {settings.theme === 'dark' ? <Sun className="h-4 w-4" /> : <Moon className="h-4 w-4" />}
          </button>
        </div>

        {/* Navigation Tabs */}
        <nav className="mt-2.5 grid grid-cols-6 gap-1">
          {navItems.map((item) => {
            const active = tab === item.id;
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => setTab(item.id)}
                className={`flex flex-col items-center justify-center gap-0.5 rounded-xl py-1.5 text-[9.5px] font-semibold transition ${
                  active
                    ? 'bg-purple-600 text-white shadow-sm shadow-purple-700/30'
                    : 'text-slate-500 hover:bg-purple-50 hover:text-purple-700 dark:text-slate-400 dark:hover:bg-obsidian-800 dark:hover:text-purple-300'
                }`}
              >
                {item.icon}
                <span className="truncate">{item.label}</span>
              </button>
            );
          })}
        </nav>
      </header>

      {/* Main Content */}
      <main className="flex-1 p-3.5 pb-8">
        {tab === 'analyze' && (
          <AnalyzeTab
            resumes={resumes}
            selectedResumeId={selectedResumeId}
            onSelectResume={setSelectedResumeId}
            jd={jd}
            onUpdateJD={setJd}
            extracting={extracting}
            onExtractActiveTab={() => void handleExtractActiveTab()}
            analyzing={analyzing}
            error={analyzeError}
            onDismissError={() => setAnalyzeError(null)}
            onRunAnalysis={() => triggerWithConsent({ kind: 'analyze' })}
            onGoToResumes={() => setTab('resumes')}
            onGoToSettings={() => setTab('settings')}
            backendStatus={backendStatus}
          />
        )}

        {tab === 'results' && (
          <ResultsTab
            analysis={activeResult}
            resumeName={activeResultResumeName}
            onGoToAnalyze={() => setTab('analyze')}
          />
        )}

        {tab === 'resumes' && (
          <ResumesTab
            resumes={resumes}
            selectedResumeId={selectedResumeId}
            onAddResume={(r) => void handleAddResume(r)}
            onDeleteResume={(id) => void handleDeleteResume(id)}
            onSelectDefault={(id) => void handleSelectDefault(id)}
            onGoToCompare={() => setTab('compare')}
          />
        )}

        {tab === 'compare' && (
          <CompareTab
            resumes={resumes}
            jd={jd}
            comparing={comparing}
            compareResult={compareResult}
            error={compareError}
            onRunCompare={(ids) => triggerWithConsent({ kind: 'compare', resumeIds: ids })}
            onGoToResumes={() => setTab('resumes')}
            onGoToAnalyze={() => setTab('analyze')}
          />
        )}

        {tab === 'history' && (
          <HistoryTab
            history={history}
            onOpenItem={(item) => {
              setActiveResult(item.result);
              setActiveResultResumeName(item.resumeName);
              setTab('results');
            }}
            onDeleteItem={(id) => {
              const next = history.filter((h) => h.id !== id);
              setHistory(next);
              void saveHistory(next);
            }}
            onClearAll={() => {
              setHistory([]);
              void saveHistory([]);
            }}
          />
        )}

        {tab === 'settings' && (
          <SettingsTab
            settings={settings}
            onSaveSettings={(next) => void handleUpdateSettings(next)}
            onHealthChecked={setBackendStatus}
            onClearAllData={() => void handleClearAllData()}
          />
        )}
      </main>

      {/* Consent Modal */}
      <ConsentModal
        open={pendingAction !== null}
        actionLabel={pendingAction?.kind === 'compare' ? 'Multi-Resume Comparison' : 'Resume Analysis'}
        resumeNames={consentResumeNames}
        backendUrl={settings.backendUrl}
        onConfirm={handleConsentConfirm}
        onCancel={() => setPendingAction(null)}
      />

      {/* Toast */}
      {toast && (
        <div className="fixed bottom-4 left-1/2 z-40 -translate-x-1/2 rounded-full border border-purple-500/40 bg-obsidian-900/95 px-4 py-2 text-[11px] font-semibold text-white shadow-xl backdrop-blur-md animate-fade-in-up">
          {toast}
        </div>
      )}
    </div>
  );
}
