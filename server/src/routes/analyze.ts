import { Router } from 'express';
import { config } from '../config.js';
import { analyzeResumeWithGemini, compareResumesWithGemini } from '../gemini.js';
import { analyzeRequestSchema, compareRequestSchema } from '../validator.js';

export const analyzeRouter = Router();

analyzeRouter.get('/health', (_req, res) => {
  res.json({
    ok: true,
    service: 'Placement Copilot API',
    version: '1.0.0',
    geminiConfigured: config.isGeminiConfigured(),
    model: config.geminiModel,
    timestamp: new Date().toISOString(),
  });
});

analyzeRouter.post('/analyze', async (req, res) => {
  const parsed = analyzeRequestSchema.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({
      error: 'Invalid analysis request',
      details: parsed.error.issues.map((i) => ({
        field: i.path.join('.'),
        message: i.message,
      })),
    });
    return;
  }

  try {
    const analysis = await analyzeResumeWithGemini({
      resumeName: parsed.data.resumeName,
      resumeText: parsed.data.resumeText,
      jobDescription: parsed.data.jobDescription,
      jobCompany: parsed.data.jobCompany,
      jobRole: parsed.data.jobRole,
      academicProfile: parsed.data.academicProfile,
    });
    res.json({ ok: true, analysis });
  } catch (err) {
    const error = err as Error & { statusCode?: number; code?: string };
    const status = error.statusCode ?? 502;
    console.error('[analyze] error:', error.message);
    res.status(status).json({
      ok: false,
      code: error.code ?? 'ANALYSIS_FAILED',
      error: error.message || 'Failed to analyze resume with Gemini AI.',
    });
  }
});

analyzeRouter.post('/compare', async (req, res) => {
  const parsed = compareRequestSchema.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({
      error: 'Invalid comparison request',
      details: parsed.error.issues.map((i) => ({
        field: i.path.join('.'),
        message: i.message,
      })),
    });
    return;
  }

  try {
    const comparison = await compareResumesWithGemini({
      resumes: parsed.data.resumes,
      jobDescription: parsed.data.jobDescription,
      jobCompany: parsed.data.jobCompany,
      jobRole: parsed.data.jobRole,
      academicProfile: parsed.data.academicProfile,
    });
    res.json({ ok: true, comparison });
  } catch (err) {
    const error = err as Error & { statusCode?: number; code?: string };
    const status = error.statusCode ?? 502;
    console.error('[compare] error:', error.message);
    res.status(status).json({
      ok: false,
      code: error.code ?? 'COMPARE_FAILED',
      error: error.message || 'Failed to compare resumes with Gemini AI.',
    });
  }
});
