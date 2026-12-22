import type { AppSettings, HistoryItem, StoredResume } from '../types';

const KEYS = {
  resumes: 'pc_resumes_v1',
  history: 'pc_history_v1',
  settings: 'pc_settings_v1',
} as const;

export const DEFAULT_SETTINGS: AppSettings = {
  backendUrl: 'http://localhost:8787',
  theme: 'dark',
  alwaysAskConsent: true,
  academicProfile: {
    degree: 'B.Tech',
    branch: 'CSE (AI & ML)',
    graduationYear: 2026,
    cgpaScale: 10,
    activeBacklogs: 0,
  },
};

function hasChromeStorage(): boolean {
  return typeof chrome !== 'undefined' && Boolean(chrome.storage?.local);
}

async function getRaw<T>(key: string, fallback: T): Promise<T> {
  if (hasChromeStorage()) {
    const result = await chrome.storage.local.get(key);
    return (result[key] as T | undefined) ?? fallback;
  }
  try {
    const raw = localStorage.getItem(key);
    return raw ? (JSON.parse(raw) as T) : fallback;
  } catch {
    return fallback;
  }
}

async function setRaw<T>(key: string, value: T): Promise<void> {
  if (hasChromeStorage()) {
    await chrome.storage.local.set({ [key]: value });
    return;
  }
  localStorage.setItem(key, JSON.stringify(value));
}

export async function loadResumes(): Promise<StoredResume[]> {
  return getRaw<StoredResume[]>(KEYS.resumes, []);
}

export async function saveResumes(resumes: StoredResume[]): Promise<void> {
  await setRaw(KEYS.resumes, resumes);
}

export async function loadHistory(): Promise<HistoryItem[]> {
  return getRaw<HistoryItem[]>(KEYS.history, []);
}

export async function saveHistory(history: HistoryItem[]): Promise<void> {
  // Keep latest 50 analyses to remain comfortably within chrome.storage.local quota
  await setRaw(KEYS.history, history.slice(0, 50));
}

export async function loadSettings(): Promise<AppSettings> {
  const saved = await getRaw<Partial<AppSettings>>(KEYS.settings, {});
  return {
    ...DEFAULT_SETTINGS,
    ...saved,
    academicProfile: {
      ...DEFAULT_SETTINGS.academicProfile,
      ...(saved.academicProfile ?? {}),
    },
  };
}

export async function saveSettings(settings: AppSettings): Promise<void> {
  await setRaw(KEYS.settings, settings);
}

export async function clearAllLocalData(): Promise<void> {
  if (hasChromeStorage()) {
    await chrome.storage.local.remove([KEYS.resumes, KEYS.history, KEYS.settings]);
    return;
  }
  localStorage.removeItem(KEYS.resumes);
  localStorage.removeItem(KEYS.history);
  localStorage.removeItem(KEYS.settings);
}

export async function getStorageUsageBytes(): Promise<number> {
  if (hasChromeStorage() && chrome.storage.local.getBytesInUse) {
    return new Promise((resolve) => {
      chrome.storage.local.getBytesInUse(null, (bytes) => resolve(bytes || 0));
    });
  }
  let total = 0;
  for (const key of Object.values(KEYS)) {
    const val = localStorage.getItem(key);
    if (val) total += val.length * 2;
  }
  return total;
}
