import { z } from 'zod';
import type { AnalysisResult, CompareResult } from './types.js';

export const academicProfileSchema = z
  .object({
    degree: z.string().max(120).optional(),
    branch: z.string().max(150).optional(),
    graduationYear: z.number().int().min(2015).max(2035).optional(),
    cgpa: z.number().min(0).max(10).optional(),
    cgpaScale: z.number().min(4).max(100).optional(),
    activeBacklogs: z.number().int().min(0).max(50).optional(),
    tenthPercent: z.number().min(0).max(100).optional(),
    twelfthPercent: z.number().min(0).max(100).optional(),
    notes: z.string().max(600).optional(),
  })
  .optional();

export const analyzeRequestSchema = z.object({
  resumeText: z
    .string()
    .trim()
    .min(50, 'Resume text must be at least 50 characters.')
    .max(60000, 'Resume text exceeds maximum length (60,000 chars).'),
  resumeName: z.string().trim().min(1).max(200).optional().default('Resume'),
  jobDescription: z
    .string()
    .trim()
    .min(40, 'Job description must be at least 40 characters.')
    .max(50000, 'Job description exceeds maximum length (50,000 chars).'),
  jobCompany: z.string().trim().max(150).optional(),
  jobRole: z.string().trim().max(200).optional(),
  jobUrl: z.string().trim().max(2000).optional(),
  academicProfile: academicProfileSchema,
  consentGiven: z.literal(true, {
    errorMap: () => ({
      message: 'Explicit user consent is required before sending resume data for AI analysis.',
    }),
  }),
});

export const compareRequestSchema = z.object({
  resumes: z
    .array(
      z.object({
        id: z.string().trim().min(1).max(120),
        name: z.string().trim().min(1).max(200),
        text: z.string().trim().min(50).max(60000),
      }),
    )
    .min(2, 'Provide at least 2 resumes to compare.')
    .max(4, 'You can compare up to 4 resumes at a time.'),
  jobDescription: z.string().trim().min(40).max(50000),
  jobCompany: z.string().trim().max(150).optional(),
  jobRole: z.string().trim().max(200).optional(),
  academicProfile: academicProfileSchema,
  consentGiven: z.literal(true, {
    errorMap: () => ({
      message: 'Explicit user consent is required before sending resume data for AI comparison.',
    }),
  }),
});

const categoryScoreSchema = z.object({
  score: z.number().min(0).max(100),
  explanation: z.string().default(''),
  strengths: z.array(z.string()).default([]),
  gaps: z.array(z.string()).default([]),
});

const skillItemSchema = z.object({
  name: z.string(),
  category: z
    .enum(['language', 'framework', 'ml_ai', 'data', 'cloud_devops', 'core_cs', 'tool', 'soft', 'other'])
    .catch('other'),
  evidence: z.string().optional().default(''),
  importance: z.enum(['critical', 'important', 'optional']).catch('important'),
});

export const geminiAnalysisSchema = z.object({
  verdict: z.string().default('Moderate Match'),
  honestSummary: z.string().default(''),
  jobMeta: z
    .object({
      company: z.string().default('Not specified'),
      role: z.string().default('Not specified'),
      location: z.string().default('Not specified'),
      experienceLevel: z.string().default('Not specified'),
    })
    .default({}),
  breakdown: z.object({
    technicalSkills: categoryScoreSchema,
    projectRelevance: categoryScoreSchema,
    experience: categoryScoreSchema,
    educationEligibility: categoryScoreSchema,
    keywords: categoryScoreSchema,
  }),
  matchingSkills: z.array(skillItemSchema).default([]),
  missingSkills: z.array(skillItemSchema).default([]),
  sectionChanges: z
    .array(
      z.object({
        id: z.string().optional(),
        section: z.string(),
        priority: z.enum(['critical', 'important', 'optional']).catch('important'),
        title: z.string(),
        currentContent: z.string(),
        suggestedReplacement: z.string(),
        reason: z.string(),
        impact: z.string().default(''),
      }),
    )
    .default([]),
  projectRecommendations: z
    .array(
      z.object({
        projectName: z.string(),
        action: z.enum(['KEEP', 'IMPROVE', 'REPLACE', 'REMOVE']).catch('IMPROVE'),
        relevanceScore: z.number().min(0).max(100),
        reason: z.string(),
        suggestedImprovements: z.array(z.string()).default([]),
        suggestedReplacementIdea: z.string().nullish().transform(v => v ?? undefined),
      }),
    )
    .default([]),
  optimizedBullets: z
    .array(
      z.object({
        id: z.string().optional(),
        section: z.string(),
        priority: z.enum(['critical', 'important', 'optional']).catch('important'),
        originalBullet: z.string(),
        optimizedBullet: z.string(),
        rationale: z.string(),
        placeholdersUsed: z.array(z.string()).optional().default([]),
      }),
    )
    .default([]),
  eligibility: z.object({
    status: z
      .enum(['ELIGIBLE', 'INELIGIBLE', 'NEEDS_VERIFICATION', 'NOT_SPECIFIED'])
      .catch('NEEDS_VERIFICATION'),
    summary: z.string(),
    criteria: z
      .array(
        z.object({
          label: z.string(),
          required: z.string(),
          candidateValue: z.string(),
          status: z.enum(['PASS', 'FAIL', 'UNKNOWN']).catch('UNKNOWN'),
          note: z.string().default(''),
        }),
      )
      .default([]),
  }),
  missingKeywords: z.array(z.string()).default([]),
  matchingKeywords: z.array(z.string()).default([]),
  latexResume: z.string().default(''),
  integrityNotes: z.array(z.string()).default([]),
});

export const geminiCompareSchema = z.object({
  summary: z.string().default(''),
  rankings: z.array(
    z.object({
      resumeId: z.string(),
      resumeName: z.string(),
      breakdown: z.object({
        technicalSkills: z.number().min(0).max(100),
        projectRelevance: z.number().min(0).max(100),
        experience: z.number().min(0).max(100),
        educationEligibility: z.number().min(0).max(100),
        keywords: z.number().min(0).max(100),
      }),
      matchingSkills: z.array(z.string()).default([]),
      missingSkills: z.array(z.string()).default([]),
      topStrengths: z.array(z.string()).default([]),
      biggestGaps: z.array(z.string()).default([]),
      recommendationNote: z.string().default(''),
    }),
  ),
});

const WEIGHTS = {
  technicalSkills: 35,
  projectRelevance: 25,
  experience: 15,
  educationEligibility: 15,
  keywords: 10,
} as const;

function clampScore(value: number): number {
  if (!Number.isFinite(value)) return 0;
  return Math.max(0, Math.min(100, Math.round(value)));
}

function weighted(score: number, weight: number): number {
  return Math.round((clampScore(score) * weight) / 100 * 10) / 10;
}

export function normalizeAnalysisResult(
  raw: z.infer<typeof geminiAnalysisSchema>,
  modelUsed: string,
): AnalysisResult {
  const techScore = clampScore(raw.breakdown.technicalSkills.score);
  const projScore = clampScore(raw.breakdown.projectRelevance.score);
  const expScore = clampScore(raw.breakdown.experience.score);
  const eduScore = clampScore(raw.breakdown.educationEligibility.score);
  const kwScore = clampScore(raw.breakdown.keywords.score);

  const overallScore = Math.round(
    (techScore * WEIGHTS.technicalSkills +
      projScore * WEIGHTS.projectRelevance +
      expScore * WEIGHTS.experience +
      eduScore * WEIGHTS.educationEligibility +
      kwScore * WEIGHTS.keywords) /
      100,
  );

  return {
    overallScore,
    verdict: raw.verdict,
    honestSummary: raw.honestSummary,
    jobMeta: raw.jobMeta,
    breakdown: {
      technicalSkills: {
        score: techScore,
        weight: WEIGHTS.technicalSkills,
        weightedContribution: weighted(techScore, WEIGHTS.technicalSkills),
        explanation: raw.breakdown.technicalSkills.explanation,
        strengths: raw.breakdown.technicalSkills.strengths,
        gaps: raw.breakdown.technicalSkills.gaps,
      },
      projectRelevance: {
        score: projScore,
        weight: WEIGHTS.projectRelevance,
        weightedContribution: weighted(projScore, WEIGHTS.projectRelevance),
        explanation: raw.breakdown.projectRelevance.explanation,
        strengths: raw.breakdown.projectRelevance.strengths,
        gaps: raw.breakdown.projectRelevance.gaps,
      },
      experience: {
        score: expScore,
        weight: WEIGHTS.experience,
        weightedContribution: weighted(expScore, WEIGHTS.experience),
        explanation: raw.breakdown.experience.explanation,
        strengths: raw.breakdown.experience.strengths,
        gaps: raw.breakdown.experience.gaps,
      },
      educationEligibility: {
        score: eduScore,
        weight: WEIGHTS.educationEligibility,
        weightedContribution: weighted(eduScore, WEIGHTS.educationEligibility),
        explanation: raw.breakdown.educationEligibility.explanation,
        strengths: raw.breakdown.educationEligibility.strengths,
        gaps: raw.breakdown.educationEligibility.gaps,
      },
      keywords: {
        score: kwScore,
        weight: WEIGHTS.keywords,
        weightedContribution: weighted(kwScore, WEIGHTS.keywords),
        explanation: raw.breakdown.keywords.explanation,
        strengths: raw.breakdown.keywords.strengths,
        gaps: raw.breakdown.keywords.gaps,
      },
    },
    matchingSkills: raw.matchingSkills,
    missingSkills: raw.missingSkills,
    sectionChanges: raw.sectionChanges.map((item, idx) => ({
      ...item,
      id: item.id || `change-${idx + 1}`,
    })),
    projectRecommendations: raw.projectRecommendations.map((p) => ({
      ...p,
      relevanceScore: clampScore(p.relevanceScore),
    })),
    optimizedBullets: raw.optimizedBullets.map((item, idx) => ({
      ...item,
      id: item.id || `bullet-${idx + 1}`,
    })),
    eligibility: raw.eligibility,
    missingKeywords: raw.missingKeywords,
    matchingKeywords: raw.matchingKeywords,
    latexResume: raw.latexResume,
    integrityNotes:
      raw.integrityNotes.length > 0
        ? raw.integrityNotes
        : ['Only verified information from the uploaded resume was used; no skills or achievements were fabricated.'],
    modelUsed,
    analyzedAt: new Date().toISOString(),
  };
}

export function normalizeCompareResult(
  raw: z.infer<typeof geminiCompareSchema>,
  modelUsed: string,
): CompareResult {
  const rankings = raw.rankings
    .map((item) => {
      const b = {
        technicalSkills: clampScore(item.breakdown.technicalSkills),
        projectRelevance: clampScore(item.breakdown.projectRelevance),
        experience: clampScore(item.breakdown.experience),
        educationEligibility: clampScore(item.breakdown.educationEligibility),
        keywords: clampScore(item.breakdown.keywords),
      };
      const overallScore = Math.round(
        (b.technicalSkills * WEIGHTS.technicalSkills +
          b.projectRelevance * WEIGHTS.projectRelevance +
          b.experience * WEIGHTS.experience +
          b.educationEligibility * WEIGHTS.educationEligibility +
          b.keywords * WEIGHTS.keywords) /
          100,
      );
      return {
        ...item,
        breakdown: b,
        overallScore,
      };
    })
    .sort((a, b) => b.overallScore - a.overallScore);

  const winner = rankings[0];
  return {
    winnerResumeId: winner?.resumeId ?? '',
    winnerResumeName: winner?.resumeName ?? '',
    summary: raw.summary,
    rankings,
    modelUsed,
    comparedAt: new Date().toISOString(),
  };
}
