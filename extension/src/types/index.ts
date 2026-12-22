export type Priority = 'critical' | 'important' | 'optional';
export type EligibilityStatus =
  | 'ELIGIBLE'
  | 'INELIGIBLE'
  | 'NEEDS_VERIFICATION'
  | 'NOT_SPECIFIED';
export type ProjectAction = 'KEEP' | 'IMPROVE' | 'REPLACE' | 'REMOVE';

export type ThemeMode = 'dark' | 'light';

export interface AcademicProfile {
  degree?: string;
  branch?: string;
  graduationYear?: number;
  cgpa?: number;
  cgpaScale?: number;
  activeBacklogs?: number;
  tenthPercent?: number;
  twelfthPercent?: number;
  notes?: string;
}

export interface StoredResume {
  id: string;
  name: string;
  fileName: string;
  fileType: 'pdf' | 'docx' | 'txt';
  fileSize: number;
  text: string;
  pageCount?: number;
  wordCount: number;
  uploadedAt: string;
  isDefault?: boolean;
}

export interface ExtractedJD {
  title: string;
  company: string;
  location: string;
  text: string;
  url: string;
  source: 'selection' | 'json-ld' | 'site-selector' | 'heuristic' | 'manual';
  extractedAt: string;
}

export interface CategoryScore {
  score: number;
  weight: number;
  weightedContribution: number;
  explanation: string;
  strengths: string[];
  gaps: string[];
}

export interface SkillItem {
  name: string;
  category:
    | 'language'
    | 'framework'
    | 'ml_ai'
    | 'data'
    | 'cloud_devops'
    | 'core_cs'
    | 'tool'
    | 'soft'
    | 'other';
  evidence?: string;
  importance?: Priority;
}

export interface SectionChange {
  id: string;
  section: string;
  priority: Priority;
  title: string;
  currentContent: string;
  suggestedReplacement: string;
  reason: string;
  impact: string;
}

export interface ProjectRecommendation {
  projectName: string;
  action: ProjectAction;
  relevanceScore: number;
  reason: string;
  suggestedImprovements: string[];
  suggestedReplacementIdea?: string;
}

export interface OptimizedBullet {
  id: string;
  section: string;
  priority: Priority;
  originalBullet: string;
  optimizedBullet: string;
  rationale: string;
  placeholdersUsed?: string[];
}

export interface EligibilityCriterion {
  label: string;
  required: string;
  candidateValue: string;
  status: 'PASS' | 'FAIL' | 'UNKNOWN';
  note: string;
}

export interface EligibilityResult {
  status: EligibilityStatus;
  summary: string;
  criteria: EligibilityCriterion[];
}

export interface AnalysisResult {
  overallScore: number;
  verdict: string;
  honestSummary: string;
  jobMeta: {
    company: string;
    role: string;
    location: string;
    experienceLevel: string;
  };
  breakdown: {
    technicalSkills: CategoryScore;
    projectRelevance: CategoryScore;
    experience: CategoryScore;
    educationEligibility: CategoryScore;
    keywords: CategoryScore;
  };
  matchingSkills: SkillItem[];
  missingSkills: SkillItem[];
  sectionChanges: SectionChange[];
  projectRecommendations: ProjectRecommendation[];
  optimizedBullets: OptimizedBullet[];
  eligibility: EligibilityResult;
  missingKeywords: string[];
  matchingKeywords: string[];
  latexResume: string;
  integrityNotes: string[];
  modelUsed: string;
  analyzedAt: string;
}

export interface HistoryItem {
  id: string;
  resumeId: string;
  resumeName: string;
  company: string;
  role: string;
  jobUrl?: string;
  overallScore: number;
  verdict: string;
  eligibilityStatus: EligibilityStatus;
  analyzedAt: string;
  jobDescriptionSnippet: string;
  result: AnalysisResult;
}

export interface CompareResumeResultItem {
  resumeId: string;
  resumeName: string;
  overallScore: number;
  breakdown: {
    technicalSkills: number;
    projectRelevance: number;
    experience: number;
    educationEligibility: number;
    keywords: number;
  };
  matchingSkills: string[];
  missingSkills: string[];
  topStrengths: string[];
  biggestGaps: string[];
  recommendationNote: string;
}

export interface CompareResult {
  winnerResumeId: string;
  winnerResumeName: string;
  summary: string;
  rankings: CompareResumeResultItem[];
  modelUsed: string;
  comparedAt: string;
}

export interface AppSettings {
  backendUrl: string;
  theme: ThemeMode;
  alwaysAskConsent: boolean;
  academicProfile: AcademicProfile;
}

export type TabId = 'analyze' | 'results' | 'resumes' | 'compare' | 'history' | 'settings';
