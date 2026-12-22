import type {
  AcademicProfile,
  AnalysisResult,
  CompareResult,
  ExtractedJD,
} from '../types';

export interface BackendHealth {
  ok: boolean;
  service: string;
  version: string;
  geminiConfigured: boolean;
  model: string;
  timestamp: string;
}

export function normalizeBackendUrl(url: string): string {
  const trimmed = url.trim().replace(/\/+$/, '');
  if (!trimmed) return 'http://localhost:8787';
  if (!/^https?:\/\//i.test(trimmed)) {
    return `http://${trimmed}`;
  }
  return trimmed;
}

export async function ensureHostPermissionForUrl(url: string): Promise<boolean> {
  try {
    const parsed = new URL(url);
    if (parsed.hostname === 'localhost' || parsed.hostname === '127.0.0.1') {
      return true;
    }
    if (typeof chrome === 'undefined' || !chrome.permissions?.request) {
      return true;
    }
    const originPattern = `${parsed.protocol}//${parsed.hostname}/*`;
    const already = await chrome.permissions.contains({ origins: [originPattern] });
    if (already) return true;
    return await chrome.permissions.request({ origins: [originPattern] });
  } catch {
    return false;
  }
}

export async function checkBackendHealth(backendUrl: string): Promise<BackendHealth> {
  const base = normalizeBackendUrl(backendUrl);
  const controller = new AbortController();
  const timeout = setTimeout(() => controller.abort(), 7000);
  try {
    const res = await fetch(`${base}/api/health`, {
      method: 'GET',
      signal: controller.signal,
    });
    if (!res.ok) {
      throw new Error(`Server responded with HTTP ${res.status}`);
    }
    return (await res.json()) as BackendHealth;
  } catch (err) {
    if (err instanceof DOMException && err.name === 'AbortError') {
      throw new Error(`Connection timed out after 7s (${base}). Is the backend running?`);
    }
    throw new Error(
      `Cannot reach backend at ${base}. Start it with "npm run start:server" and verify the URL in Settings.`,
    );
  } finally {
    clearTimeout(timeout);
  }
}

export async function requestAnalysis(params: {
  backendUrl: string;
  resumeName: string;
  resumeText: string;
  jobDescription: string;
  jobCompany?: string;
  jobRole?: string;
  jobUrl?: string;
  academicProfile?: AcademicProfile;
  consentGiven: true;
}): Promise<AnalysisResult> {
  const base = normalizeBackendUrl(params.backendUrl);
  const controller = new AbortController();
  const timeout = setTimeout(() => controller.abort(), 165000);

  try {
    const res = await fetch(`${base}/api/analyze`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      signal: controller.signal,
      body: JSON.stringify({
        resumeName: params.resumeName,
        resumeText: params.resumeText,
        jobDescription: params.jobDescription,
        jobCompany: params.jobCompany,
        jobRole: params.jobRole,
        jobUrl: params.jobUrl,
        academicProfile: params.academicProfile,
        consentGiven: params.consentGiven,
      }),
    });

    const data = await res.json().catch(() => ({}));
    if (!res.ok || !data?.ok) {
      throw new Error(
        data?.error || `Analysis failed (HTTP ${res.status}). Check your backend logs and Gemini API key.`,
      );
    }
    return data.analysis as AnalysisResult;
  } catch (err) {
    if (err instanceof DOMException && err.name === 'AbortError') {
      throw new Error('AI analysis timed out after 165s. Please retry with a shorter JD or check your connection.');
    }
    throw err;
  } finally {
    clearTimeout(timeout);
  }
}

export async function requestComparison(params: {
  backendUrl: string;
  resumes: Array<{ id: string; name: string; text: string }>;
  jobDescription: string;
  jobCompany?: string;
  jobRole?: string;
  academicProfile?: AcademicProfile;
  consentGiven: true;
}): Promise<CompareResult> {
  const base = normalizeBackendUrl(params.backendUrl);
  const controller = new AbortController();
  const timeout = setTimeout(() => controller.abort(), 165000);

  try {
    const res = await fetch(`${base}/api/compare`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      signal: controller.signal,
      body: JSON.stringify({
        resumes: params.resumes,
        jobDescription: params.jobDescription,
        jobCompany: params.jobCompany,
        jobRole: params.jobRole,
        academicProfile: params.academicProfile,
        consentGiven: params.consentGiven,
      }),
    });

    const data = await res.json().catch(() => ({}));
    if (!res.ok || !data?.ok) {
      throw new Error(data?.error || `Comparison failed (HTTP ${res.status}).`);
    }
    return data.comparison as CompareResult;
  } catch (err) {
    if (err instanceof DOMException && err.name === 'AbortError') {
      throw new Error('Comparison timed out after 165s. Please try again.');
    }
    throw err;
  } finally {
    clearTimeout(timeout);
  }
}

export async function extractJobFromActiveTab(): Promise<ExtractedJD> {
  if (typeof chrome === 'undefined' || !chrome.runtime?.sendMessage) {
    throw new Error(
      'Active tab extraction only works when loaded as a Chrome extension. Paste the JD manually in dev mode.',
    );
  }

  return new Promise((resolve, reject) => {
    chrome.runtime.sendMessage({ type: 'PC_EXTRACT_ACTIVE_TAB_JD' }, (response) => {
      if (chrome.runtime.lastError) {
        reject(new Error(chrome.runtime.lastError.message));
        return;
      }
      if (!response?.ok || !response?.data) {
        reject(new Error(response?.error || 'Could not extract job description from this tab.'));
        return;
      }
      resolve(response.data as ExtractedJD);
    });
  });
}
