import dotenv from 'dotenv';
import { resolve, dirname } from 'path';
import { fileURLToPath } from 'url';

const __dirname = dirname(fileURLToPath(import.meta.url));
dotenv.config({ path: resolve(__dirname, '../.env') });

const rawOrigins = process.env.ALLOWED_ORIGINS ?? '';
const extraOrigins = rawOrigins
  .split(',')
  .map((o) => o.trim())
  .filter(Boolean);

export const config = {
  port: Number.parseInt(process.env.PORT ?? '8787', 10) || 8787,
  geminiApiKey: (process.env.GEMINI_API_KEY ?? '').trim(),
  geminiModel: (process.env.GEMINI_MODEL ?? 'gemini-2.5-flash').trim() || 'gemini-2.5-flash',
  allowedOrigins: extraOrigins,
  rateLimitMax: Number.parseInt(process.env.RATE_LIMIT_MAX ?? '60', 10) || 60,
  isGeminiConfigured(): boolean {
    const key = (process.env.GEMINI_API_KEY ?? '').trim();
    return Boolean(key) && key !== 'your_gemini_api_key_here' && key.length > 10;
  },
};
