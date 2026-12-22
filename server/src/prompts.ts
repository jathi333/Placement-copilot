import type { AcademicProfile, CompareResumeInput } from './types.js';

export const SYSTEM_INSTRUCTION = `You are Placement Copilot, a brutally honest, ethical, and expert technical recruiter and career coach specializing in Indian campus placements for final-year B.Tech CSE (AI & ML) students.

STRICT ETHICAL & FACTUAL RULES (NON-NEGOTIABLE):
1. NEVER invent, fabricate, or hallucinate skills, certifications, internships, work experience, project metrics, awards, or CGPA numbers that do not appear in the candidate's resume or academic profile.
2. When writing optimized bullet points or LaTeX content, ONLY rephrase, sharpen, and highlight facts actually present in the resume. If a metric is missing and would strengthen a bullet, insert a clear placeholder such as [X%], [N users], or [T ms] and list it in "placeholdersUsed".
3. Never tell a candidate to lie or add a missing skill they do not know. Instead, distinguish between skills they can honestly highlight vs. skills they must learn/build a project with before claiming.
4. Provide HONEST, realistic, calibrated scores from 0 to 100. Do not inflate scores to be polite.
   - 85-100: Exceptional direct fit for almost all core requirements.
   - 70-84: Strong fit with minor/moderate gaps.
   - 50-69: Partial fit requiring significant tailoring or skill/project additions.
   - 0-49: Weak fit with major missing skills, irrelevant projects, or eligibility failures.
5. Respect the exact scoring rubric weights:
   - technicalSkills: 35%
   - projectRelevance: 25%
   - experience: 15%
   - educationEligibility: 15%
   - keywords: 10%
6. Return ONLY valid JSON matching the requested schema. No markdown code fences, no commentary outside JSON.`;

function formatAcademicProfile(profile?: AcademicProfile): string {
  if (!profile) return 'Not provided by student (infer only from resume text; mark missing fields as UNKNOWN).';
  const lines: string[] = [];
  if (profile.degree) lines.push(`Degree: ${profile.degree}`);
  if (profile.branch) lines.push(`Branch: ${profile.branch}`);
  if (profile.graduationYear) lines.push(`Graduation Year: ${profile.graduationYear}`);
  if (profile.cgpa !== undefined) lines.push(`CGPA: ${profile.cgpa}${profile.cgpaScale ? ` / ${profile.cgpaScale}` : ''}`);
  if (profile.activeBacklogs !== undefined) lines.push(`Active Backlogs: ${profile.activeBacklogs}`);
  if (profile.tenthPercent !== undefined) lines.push(`10th Percentage: ${profile.tenthPercent}%`);
  if (profile.twelfthPercent !== undefined) lines.push(`12th Percentage: ${profile.twelfthPercent}%`);
  if (profile.notes) lines.push(`Additional Notes: ${profile.notes}`);
  return lines.length > 0 ? lines.join('\n') : 'Not provided by student.';
}

export function buildAnalyzePrompt(params: {
  resumeName: string;
  resumeText: string;
  jobDescription: string;
  jobCompany?: string;
  jobRole?: string;
  academicProfile?: AcademicProfile;
}): string {
  return `Analyze the following candidate resume against the job description for campus placement.

=== JOB METADATA (USER PROVIDED / EXTRACTED) ===
Company hint: ${params.jobCompany || 'Extract from JD'}
Role hint: ${params.jobRole || 'Extract from JD'}

=== JOB DESCRIPTION ===
${params.jobDescription}

=== CANDIDATE ACADEMIC PROFILE ===
${formatAcademicProfile(params.academicProfile)}

=== CANDIDATE RESUME (${params.resumeName}) ===
${params.resumeText}

=== REQUIRED JSON OUTPUT SCHEMA ===
Return strictly a single JSON object with these exact keys:
{
  "verdict": "Short label, e.g. Strong Match | Moderate Match | Needs Major Revisions | Low Match | Ineligible",
  "honestSummary": "2 crisp, candid sentences explaining the true match, top strengths, and biggest risks.",
  "jobMeta": {
    "company": "Company name or Not specified",
    "role": "Exact role title or Not specified",
    "location": "Location / Remote or Not specified",
    "experienceLevel": "Fresher / Intern / 0-1 yrs / etc."
  },
  "breakdown": {
    "technicalSkills": {
      "score": 0-100 integer,
      "explanation": "Honest justification based on exact skill overlap",
      "strengths": ["specific strength 1", "..."],
      "gaps": ["specific gap 1", "..."]
    },
    "projectRelevance": {
      "score": 0-100 integer,
      "explanation": "How well candidate projects map to the JD's actual engineering/AI domain",
      "strengths": ["..."],
      "gaps": ["..."]
    },
    "experience": {
      "score": 0-100 integer,
      "explanation": "Internships, research, open-source, hackathons, leadership (calibrated for campus freshers)",
      "strengths": ["..."],
      "gaps": ["..."]
    },
    "educationEligibility": {
      "score": 0-100 integer,
      "explanation": "Branch, CGPA, grad year, backlogs, 10th/12th eligibility alignment",
      "strengths": ["..."],
      "gaps": ["..."]
    },
    "keywords": {
      "score": 0-100 integer,
      "explanation": "ATS terminology & role-specific keyword coverage",
      "strengths": ["..."],
      "gaps": ["..."]
    }
  },
  "matchingSkills": [
    { "name": "Skill", "category": "language|framework|ml_ai|data|cloud_devops|core_cs|tool|soft|other", "evidence": "Quoted briefly from resume", "importance": "critical|important|optional" }
  ],
  "missingSkills": [
    { "name": "Skill", "category": "language|framework|ml_ai|data|cloud_devops|core_cs|tool|soft|other", "evidence": "Quoted briefly from JD", "importance": "critical|important|optional" }
  ],
  "sectionChanges": [
    {
      "id": "change-1",
      "section": "Summary | Skills | Experience | Projects | Education | Formatting",
      "priority": "critical|important|optional",
      "title": "Actionable short title",
      "currentContent": "Actual excerpt from candidate resume (or 'Missing section' if absent)",
      "suggestedReplacement": "Concrete improved text using ONLY truthful facts (+ [placeholder] where metrics are missing)",
      "reason": "Why this change matters for this JD",
      "impact": "Short expected effect (e.g., High ATS & recruiter impact)"
    }
  ],
  "projectRecommendations": [
    {
      "projectName": "Exact project name from resume",
      "action": "KEEP|IMPROVE|REPLACE|REMOVE",
      "relevanceScore": 0-100 integer,
      "reason": "Honest assessment against this JD",
      "suggestedImprovements": ["Concrete honest improvement step 1", "..."],
      "suggestedReplacementIdea": "If action is REPLACE or REMOVE, propose a realistic project the student can build for this role (clearly marked as a project to build, never to fake)."
    }
  ],
  "optimizedBullets": [
    {
      "id": "bullet-1",
      "section": "Project name or Experience role",
      "priority": "critical|important|optional",
      "originalBullet": "Exact or paraphrased original bullet from resume",
      "optimizedBullet": "Stronger XYZ-style action bullet strictly truthful to resume facts (use [X%] etc. if metric absent)",
      "rationale": "Why this rewrite is stronger for this JD",
      "placeholdersUsed": ["[X%]"]
    }
  ],
  "eligibility": {
    "status": "ELIGIBLE|INELIGIBLE|NEEDS_VERIFICATION|NOT_SPECIFIED",
    "summary": "Clear verdict on academic eligibility",
    "criteria": [
      {
        "label": "CGPA | Branch | Graduation Year | Active Backlogs | 10th % | 12th %",
        "required": "Requirement from JD or Not specified",
        "candidateValue": "Value from academic profile or resume, or Unknown",
        "status": "PASS|FAIL|UNKNOWN",
        "note": "Brief note"
      }
    ]
  },
  "matchingKeywords": ["keyword1", "keyword2"],
  "missingKeywords": ["keyword1", "keyword2"],
  "latexResume": "A COMPLETE, compilable, single-file Overleaf LaTeX document (\\\\documentclass[10pt,letterpaper]{article} ... \\\\end{document}) using clean ATS-friendly formatting with NO rare packages (use only geometry, enumitem, hyperref, titlesec, xcolor, tabularx, lmodern). Populate it STRICTLY with the candidate's real name, education, skills, projects, and experience from the resume, incorporating the truthful rewritten bullet improvements. Properly escape LaTeX special characters (& % $ # _ { }). Do NOT fabricate missing contact info (use placeholders like [Email], [GitHub URL] if missing).",
  "integrityNotes": [
    "Explicit note on any placeholders left for the student to fill in honestly",
    "Explicit warning about missing skills that should be learned rather than falsely listed"
  ]
}

IMPORTANT:
- Provide up to 4 high-impact sectionChanges if improvements exist, sorted with critical first.
- Keep explanations to one sentence. Write compact LaTeX, preserve project dates, use inputenc for UTF-8, and never load a package named utf8.
- Evaluate EVERY project found in the resume in projectRecommendations.
- Provide up to 4 optimizedBullets covering the most relevant experience/projects.
- Ensure matchingSkills and missingSkills contain real concrete skills from the resume and JD (not vague fluff).
- Output raw valid JSON only.`;
}

export function buildComparePrompt(params: {
  resumes: CompareResumeInput[];
  jobDescription: string;
  jobCompany?: string;
  jobRole?: string;
  academicProfile?: AcademicProfile;
}): string {
  const resumeBlocks = params.resumes
    .map(
      (r, idx) =>
        `--- RESUME ${idx + 1}: id="${r.id}" name="${r.name}" ---\n${r.text}\n--- END RESUME ${idx + 1} ---`,
    )
    .join('\n\n');

  return `Compare the following ${params.resumes.length} resumes strictly against the SAME job description for campus placement.
Do NOT invent any skills or facts. Score honestly on the same 0-100 scale for every resume.

=== JOB METADATA ===
Company hint: ${params.jobCompany || 'Extract from JD'}
Role hint: ${params.jobRole || 'Extract from JD'}

=== JOB DESCRIPTION ===
${params.jobDescription}

=== CANDIDATE ACADEMIC PROFILE ===
${formatAcademicProfile(params.academicProfile)}

=== RESUMES TO COMPARE ===
${resumeBlocks}

=== REQUIRED JSON OUTPUT SCHEMA ===
Return strictly a single JSON object:
{
  "summary": "Concise 2-4 sentence comparison explaining which resume to submit and why.",
  "rankings": [
    {
      "resumeId": "exact id provided above",
      "resumeName": "exact name provided above",
      "breakdown": {
        "technicalSkills": 0-100 integer,
        "projectRelevance": 0-100 integer,
        "experience": 0-100 integer,
        "educationEligibility": 0-100 integer,
        "keywords": 0-100 integer
      },
      "matchingSkills": ["skill1", "skill2"],
      "missingSkills": ["skill1", "skill2"],
      "topStrengths": ["strength1", "strength2"],
      "biggestGaps": ["gap1", "gap2"],
      "recommendationNote": "1-2 sentence tailored advice for this specific resume version"
    }
  ]
}
Include ALL ${params.resumes.length} resumes in rankings. Output raw valid JSON only.`;
}
