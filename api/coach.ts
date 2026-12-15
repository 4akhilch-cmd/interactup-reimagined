/**
 * @module api/coach
 * POST `/api/coach` — AI speaking coach powered by Gemini Flash (`v1beta`)
 * with strict Zod validation, 8 s timeout, per-IP rate limiting, and deterministic
 * rule-based fallback so the Speak Booth works with zero env vars.
 */
import { GoogleGenAI } from '@google/genai';
import {
  buildCoachPrompt,
  buildRulesCoachFallback,
  CoachFeedbackSchema,
  CoachRequestSchema,
  type CoachApiResponse,
  type CoachRequest,
} from '../src/core/coach-prompt';
import { createPostHandler, type ApiHandler } from '../src/lib/http';
import type { SlidingWindowRateLimiter } from '../src/lib/ratelimit';

const GEMINI_MODEL = process.env['GEMINI_MODEL'] ?? 'gemini-flash-lite-latest';
const COACH_TIMEOUT_MS = 12000;

/** Injectable dependencies for testing `/api/coach` without a network or API key. */
export interface CoachHandlerDeps {
  readonly apiKey?: string;
  readonly generate?: (prompt: string) => Promise<string>;
  readonly rateLimiter?: SlidingWindowRateLimiter;
  readonly timeoutMs?: number;
}

/** Calls Gemini Flash (`v1beta`) expecting strict JSON output. */
async function callGemini(apiKey: string, prompt: string): Promise<string> {
  const ai = new GoogleGenAI({ apiKey, apiVersion: 'v1beta' });
  const response = await ai.models.generateContent({
    model: GEMINI_MODEL,
    contents: prompt,
    config: {
      responseMimeType: 'application/json',
      temperature: 0.4,
    },
  });
  return response.text ?? '';
}

/** Races a promise against a timeout so slow upstream calls fall back cleanly. */
function withTimeout<T>(promise: Promise<T>, ms: number): Promise<T> {
  return new Promise<T>((resolve, reject) => {
    const id = setTimeout(() => {
      reject(new Error('Coach timeout'));
    }, ms);
    promise.then(
      (val) => {
        clearTimeout(id);
        resolve(val);
      },
      (err: unknown) => {
        clearTimeout(id);
        reject(err instanceof Error ? err : new Error('Coach error'));
      },
    );
  });
}

/** Parses and Zod-validates raw model text, returning `null` if malformed. */
function parseCoachJson(raw: string): CoachApiResponse | null {
  const cleaned = raw
    .trim()
    .replace(/^```(?:json)?\s*/i, '')
    .replace(/```\s*$/, '');
  try {
    const parsed: unknown = JSON.parse(cleaned);
    const checked = CoachFeedbackSchema.safeParse(parsed);
    if (!checked.success) return null;
    return { ok: true, source: 'ai', ...checked.data };
  } catch {
    return null;
  }
}

async function resolveCoachFeedback(
  input: CoachRequest,
  deps: CoachHandlerDeps,
): Promise<CoachApiResponse> {
  const fallback = (): CoachApiResponse => ({
    ok: true,
    source: 'rules',
    ...buildRulesCoachFallback(input),
  });
  const apiKey = deps.apiKey ?? process.env['GEMINI_API_KEY'];
  if (!deps.generate && !apiKey) return fallback();

  const prompt = buildCoachPrompt(input);
  const timeoutMs = deps.timeoutMs ?? COACH_TIMEOUT_MS;
  try {
    const raw = await withTimeout(
      deps.generate ? deps.generate(prompt) : callGemini(apiKey ?? '', prompt),
      timeoutMs,
    );
    return parseCoachJson(raw) ?? fallback();
  } catch (err: unknown) {
    console.warn('coach fallback:', err instanceof Error ? err.message.slice(0, 200) : 'unknown');
    return fallback();
  }
}

/** Creates the `POST /api/coach` HTTP handler. */
export function createCoachHandler(deps: CoachHandlerDeps = {}): ApiHandler {
  return createPostHandler<CoachRequest, CoachApiResponse>({
    schema: CoachRequestSchema,
    ...(deps.rateLimiter ? { rateLimiter: deps.rateLimiter } : {}),
    handler: (input) => resolveCoachFeedback(input, deps),
  });
}

export default createCoachHandler();
