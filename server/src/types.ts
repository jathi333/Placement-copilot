export type Priority = 'critical' | 'important' | 'optional';
export type EligibilityStatus =
  | 'ELIGIBLE'
  | 'INELIGIBLE'
  | 'NEEDS_VERIFICATION'
  | 'NOT_SPECIFIED';
export type ProjectAction = 'KEEP' | 'IMPROVE' | 'REPLACE' | 'REMOVE';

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

export interface CategoryScore {
  score: number; // 0-100
  weight: number; // e.g., 35, 25, 15, 15, 10
  weightedContribution: number;
  explanation: string;
  strengths: string[];
  gaps: string[];
}

export interface SkillItem {
  name: string;
  category: 'language' | 'framework' | 'ml_ai' | 'data' | 'cloud_devops' | 'core_cs' | 'tool' | 'soft' | 'other';
  evidence?: string; // where found in resume or JD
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
  relevanceScore: number; // 0-100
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

export interface CompareResumeInput {
  id: string;
  name: string;
  text: string;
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
