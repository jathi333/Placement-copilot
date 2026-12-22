import { GoogleGenerativeAI } from '@google/generative-ai';
import { config } from './config.js';
import { SYSTEM_INSTRUCTION, buildAnalyzePrompt, buildComparePrompt } from './prompts.js';
import {
  geminiAnalysisSchema,
  geminiCompareSchema,
  normalizeAnalysisResult,
  normalizeCompareResult,
} from './validator.js';
import type { AcademicProfile, AnalysisResult, CompareResult, CompareResumeInput } from './types.js';

function extractJsonObject(rawText: string): unknown {
  const trimmed = rawText.trim();
  // Strip accidental markdown fences if model returns them
  const unfenced = trimmed
    .replace(/^```(?:json)?\s*/i, '')
    .replace(/\s*```$/i, '')
    .trim();

  try {
    return JSON.parse(unfenced);
  } catch {
    const start = unfenced.indexOf('{');
    const end = unfenced.lastIndexOf('}');
    if (start !== -1 && end !== -1 && end > start) {
      return JSON.parse(unfenced.slice(start, end + 1));
    }
    throw new Error('Gemini returned a response that could not be parsed as valid JSON.');
  }
}

async function generateStructuredJson(prompt: string): Promise<{ data: unknown; modelUsed: string }> {
  if (!config.isGeminiConfigured()) {
    const err = new Error(
      'GEMINI_API_KEY is not configured on the backend server. Copy server/.env.example to server/.env, add your Gemini API key from https://aistudio.google.com/apikey, and restart the backend.',
    );
    (err as Error & { statusCode?: number; code?: string }).statusCode = 503;
    (err as Error & { statusCode?: number; code?: string }).code = 'GEMINI_NOT_CONFIGURED';
    throw err;
  }

  const genAI = new GoogleGenerativeAI(config.geminiApiKey);
  const modelName = config.geminiModel;

  const model = genAI.getGenerativeModel({
    model: modelName,
    systemInstruction: SYSTEM_INSTRUCTION,
    generationConfig: {
      temperature: 0.2,
      topP: 0.9,
      responseMimeType: 'application/json',
      maxOutputTokens: 8192,
    },
  });

  let result;
  const end = Date.now() + 150000;
  for (let i = 0; ; i++) {
    try {
      result = await model.generateContent(prompt, {
        timeout: Math.max(1, end - Date.now())
      });
      break;
    } catch (e) {
      const ms = 1000 * 2 ** i;
      if ((e as any)?.status !== 503 || i >= 3 ||
          Date.now() + ms + 5000 >= end) {
        if (/abort|timed? ?out/i.test(String(e))) {
          throw Object.assign(new Error('Gemini timed out. Please try again later.'), {statusCode:504,code:'AI_TIMEOUT'});
        }
        throw e;
      }
      console.log("Gemini busy. Retrying in", ms / 1000, "seconds");
      await new Promise(resolve => setTimeout(resolve, ms));
    }
  }
  const response = result.response;
  const text = response.text();

  if (!text || text.trim().length === 0) {
    throw new Error('Gemini API returned an empty response. Please try again.');
  }

  return { data: extractJsonObject(text), modelUsed: modelName };
}

export async function analyzeResumeWithGemini(params: {
  resumeName: string;
  resumeText: string;
  jobDescription: string;
  jobCompany?: string;
  jobRole?: string;
  academicProfile?: AcademicProfile;
}): Promise<AnalysisResult> {
  const prompt = buildAnalyzePrompt(params);
  const { data, modelUsed } = await generateStructuredJson(prompt);
  const parsed = geminiAnalysisSchema.safeParse(data);

  if (!parsed.success) {
    const issues = parsed.error.issues
      .slice(0, 5)
      .map((i) => `${i.path.join('.')}: ${i.message}`)
      .join('; ');
    throw new Error(`AI response validation failed: ${issues}`);
  }

  return normalizeAnalysisResult(parsed.data, modelUsed);
}

export async function compareResumesWithGemini(params: {
  resumes: CompareResumeInput[];
  jobDescription: string;
  jobCompany?: string;
  jobRole?: string;
  academicProfile?: AcademicProfile;
}): Promise<CompareResult> {
  const prompt = buildComparePrompt(params);
  const { data, modelUsed } = await generateStructuredJson(prompt);
  const parsed = geminiCompareSchema.safeParse(data);

  if (!parsed.success) {
    const issues = parsed.error.issues
      .slice(0, 5)
      .map((i) => `${i.path.join('.')}: ${i.message}`)
      .join('; ');
    throw new Error(`AI comparison validation failed: ${issues}`);
  }

  return normalizeCompareResult(parsed.data, modelUsed);
}
