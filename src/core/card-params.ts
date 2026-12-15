/**
 * @module core/card-params
 * Query-string validation, share-link encoding and InteractUp Editorial 1200x630 SVG
 * renderer for `GET /api/card`.
 */
import { z } from 'zod';
import { resolveBoothLanguage, type BoothLangCode } from './booth-lang';
import { getCardLocale } from './card-i18n';
import { SPEAK_TOPICS, type TopicCategory } from './topics';

const CardQuerySchema = z.object({
  topicId: z.string().trim().min(1).max(40).optional(),
  score: z.coerce.number().optional(),
  wpm: z.coerce.number().optional(),
  fillers: z.coerce.number().optional(),
  streak: z.coerce.number().optional(),
  week: z.coerce.number().optional(),
  lang: z.string().trim().max(12).optional(),
});

/** Validated, clamped score-card parameters. */
export interface CardParams {
  readonly topicId: string;
  readonly topicCategory?: TopicCategory;
  readonly topicPrompt: string;
  readonly score: number;
  readonly wpm: number;
  readonly fillers: number;
  readonly streak?: number;
  readonly week?: number;
  readonly lang?: BoothLangCode;
}

const TOPIC_MAP = new Map(SPEAK_TOPICS.map((t) => [t.id, t]));
const DEFAULT_TOPIC = SPEAK_TOPICS[0];

function clampInt(val: number | undefined, min: number, max: number, fallback: number): number {
  if (val === undefined || Number.isNaN(val)) return fallback;
  return Math.max(min, Math.min(max, Math.round(val)));
}

function resolveTopic(topicId: string | undefined): {
  readonly id: string;
  readonly category: TopicCategory;
  readonly prompt: string;
} {
  const found = topicId ? TOPIC_MAP.get(topicId) : undefined;
  const chosen = found ?? DEFAULT_TOPIC;
  return chosen
    ? { id: chosen.id, category: chosen.category, prompt: chosen.prompt }
    : { id: 'stage-1', category: 'Stage & Fear', prompt: 'Start before you feel ready.' };
}

function readQueryMap(searchParams: URLSearchParams): Record<string, string | undefined> {
  const keys = ['topicId', 'score', 'wpm', 'fillers', 'streak', 'week', 'lang'] as const;
  const out: Record<string, string | undefined> = {};
  for (const key of keys) out[key] = searchParams.get(key) ?? undefined;
  return out;
}

/** Parses and clamps score-card query params; maps `topicId` strictly against `SPEAK_TOPICS`. */
export function parseCardParams(searchParams: URLSearchParams): CardParams {
  const raw = CardQuerySchema.safeParse(readQueryMap(searchParams));
  const data = raw.success ? raw.data : {};
  const topic = resolveTopic(data.topicId);
  const streak = clampInt(data.streak, 0, 365, 0);
  const week = clampInt(data.week, 0, 53, 0);
  const lang = data.lang ? resolveBoothLanguage(data.lang).code : undefined;
  return {
    topicId: topic.id,
    topicCategory: topic.category,
    topicPrompt: topic.prompt,
    score: clampInt(data.score, 0, 100, 82),
    wpm: clampInt(data.wpm, 0, 350, 130),
    fillers: clampInt(data.fillers, 0, 100, 1),
    ...(streak >= 2 ? { streak } : {}),
    ...(week >= 1 ? { week } : {}),
    ...(lang && lang !== 'en-IN' ? { lang } : {}),
  };
}

/** Encodes score-card params into a compact query string for `/?card=` and `/s/:token`. */
export function encodeCardToken(params: Omit<CardParams, 'topicPrompt' | 'topicCategory'>): string {
  const fields: Record<string, string> = {
    topicId: params.topicId,
    score: String(params.score),
    wpm: String(params.wpm),
    fillers: String(params.fillers),
  };
  if (params.streak !== undefined && params.streak >= 2) {
    fields['streak'] = String(Math.min(365, Math.round(params.streak)));
  }
  if (params.week !== undefined && params.week >= 1) {
    fields['week'] = String(Math.min(53, Math.round(params.week)));
  }
  if (params.lang && params.lang !== 'en-IN') {
    fields['lang'] = params.lang;
  }
  return new URLSearchParams(fields).toString();
}

/** Builds the `/api/card?...` image URL for a given set of score-card params. */
export function buildCardImageUrl(params: Omit<CardParams, 'topicPrompt'>): string {
  return `/api/card?${encodeCardToken(params)}`;
}

/** Encodes card params into a URL-safe base64url path token for `/s/:token`. */
export function encodeSharePathToken(params: Omit<CardParams, 'topicPrompt'>): string {
  const raw = encodeCardToken(params);
  if (typeof Buffer !== 'undefined') {
    return Buffer.from(raw, 'utf8').toString('base64url');
  }
  return btoa(raw).replaceAll('+', '-').replaceAll('/', '_').replaceAll('=', '');
}

/** Decodes a `/s/:token` path token back into validated {@link CardParams}. */
export function decodeSharePathToken(token: string | null | undefined): CardParams {
  if (!token) return parseCardParams(new URLSearchParams());
  try {
    const raw =
      typeof Buffer !== 'undefined'
        ? Buffer.from(token, 'base64url').toString('utf8')
        : atob(token.replace(/-/g, '+').replace(/_/g, '/'));
    return parseCardParams(new URLSearchParams(raw));
  } catch {
    return parseCardParams(new URLSearchParams());
  }
}

/** Renders the tiny Open Graph / Twitter Card HTML page for `GET /s/:token` with instant redirect. */
export function renderSharePreviewHtml(params: CardParams, origin: string): string {
  const cleanOrigin = origin.replace(/\/$/, '');
  const tokenQs = encodeCardToken(params);
  const pngUrl = `${cleanOrigin}/api/card.png?${tokenQs}`;
  const targetUrl = `${cleanOrigin}/?card=${encodeURIComponent(tokenQs)}`;
  const weekLabel = params.week ? `Week ${String(params.week)} stage` : null;
  const title = weekLabel
    ? `I scored ${String(params.score)} on ${weekLabel} — InteractUp Speak Booth`
    : `I scored ${String(params.score)} at the InteractUp Speak Booth`;
  const desc = `${String(params.wpm)} WPM · ${params.topicPrompt}`;
  return [
    '<!doctype html>',
    '<html lang="en"><head><meta charset="UTF-8" />',
    `<title>${escapeXml(title)}</title>`,
    `<meta property="og:title" content="${escapeXml(title)}" />`,
    `<meta property="og:description" content="${escapeXml(desc)}" />`,
    '<meta property="og:type" content="website" />',
    `<meta property="og:url" content="${escapeXml(targetUrl)}" />`,
    `<meta property="og:image" content="${escapeXml(pngUrl)}" />`,
    '<meta property="og:image:type" content="image/png" />',
    '<meta property="og:image:width" content="1200" />',
    '<meta property="og:image:height" content="630" />',
    '<meta name="twitter:card" content="summary_large_image" />',
    `<meta name="twitter:title" content="${escapeXml(title)}" />`,
    `<meta name="twitter:description" content="${escapeXml(desc)}" />`,
    `<meta name="twitter:image" content="${escapeXml(pngUrl)}" />`,
    `<meta http-equiv="refresh" content="0;url=${escapeXml(targetUrl)}" />`,
    '</head><body>',
    `<p>Redirecting to <a href="${escapeXml(targetUrl)}">InteractUp Speak Booth</a>…</p>`,
    '</body></html>',
  ].join('');
}

/** Escapes text safely for XML/SVG interpolation. */
function escapeXml(text: string): string {
  return text
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');
}

/** Wraps a prompt into at most `maxLines` word-boundary lines that fit the card's text column. */
function wrapLines(text: string, maxChars = 32, maxLines = 3): readonly string[] {
  const lines: string[] = [];
  let current = '';
  const words = text
    .split(/\s+/)
    .flatMap((w) =>
      Array.from({ length: Math.ceil(w.length / maxChars) }, (_, i) =>
        w.slice(i * maxChars, (i + 1) * maxChars),
      ),
    );
  for (const word of words) {
    const next = current ? `${current} ${word}` : word;
    if (next.length <= maxChars) current = next;
    else {
      if (current) lines.push(current);
      current = word;
    }
  }
  if (current) lines.push(current);
  if (lines.length <= maxLines) return lines;
  const lastLine = lines[maxLines - 1] ?? '';
  return [...lines.slice(0, maxLines - 1), `${lastLine.slice(0, maxChars - 1).trim()}…`];
}

function renderTopicLines(
  lines: readonly string[],
  enCaption: readonly string[],
  scriptFont: string,
  isIndic: boolean,
): string[] {
  const last = lines.length - 1;
  return [
    ...lines.map(
      (line, i) =>
        `<text x="464" y="${String(228 + i * 52)}" font-family="${scriptFont}" font-size="${isIndic ? '32' : '36'}" font-weight="800" fill="#141414">${i === 0 ? '&#8220;' : ''}${escapeXml(line)}${i === last ? '&#8221;' : ''}</text>`,
    ),
    ...enCaption.map(
      (line, i) =>
        `<text x="464" y="${String(368 + i * 32)}" font-family="system-ui,sans-serif" font-size="22" font-weight="600" fill="#4a4a4a">${escapeXml(line)}</text>`,
    ),
  ];
}

/**
 * Renders a 1200×630 InteractUp Editorial score card SVG (cream paper, ink type,
 * forest-green poster strip, marigold score, topic, WPM, fillers, interactup.in footer).
 */
export function renderCardSvg(params: CardParams): string {
  const locale = getCardLocale(params.lang);
  const isIndic = locale.code !== 'en-IN';
  const topicCategory = params.topicCategory ?? resolveTopic(params.topicId).category;
  const primaryText = isIndic ? locale.categoryPrompts[topicCategory] : params.topicPrompt;
  const lines = wrapLines(primaryText, isIndic ? 28 : 32, isIndic ? 2 : 3);
  const subtitle = params.week
    ? `Week ${String(params.week)} stage · ${locale.weekPrefix}`
    : locale.header;
  const scriptFont = isIndic
    ? `${locale.fontFamily}, Inter Tight, sans-serif`
    : 'system-ui,sans-serif';
  const enCaption = isIndic ? wrapLines(params.topicPrompt, 46, 2) : [];
  return [
    '<svg xmlns="http://www.w3.org/2000/svg" width="1200" height="630" viewBox="0 0 1200 630">',
    '<rect width="1200" height="630" fill="#f5efe6"/>',
    '<rect x="36" y="36" width="1128" height="558" rx="20" fill="#fbf8f2" stroke="#181818" stroke-width="3"/>',
    '<rect x="36" y="36" width="380" height="558" rx="20" fill="#184a33"/>',
    '<text x="226" y="138" text-anchor="middle" font-family="system-ui,sans-serif" font-size="24" font-weight="700" letter-spacing="3" fill="#f5efe6">SPEAK BOOTH</text>',
    `<text x="226" y="335" text-anchor="middle" font-family="system-ui,sans-serif" font-size="168" font-weight="800" fill="#FFFFFF">${String(params.score)}</text>`,
    '<text x="226" y="388" text-anchor="middle" font-family="system-ui,sans-serif" font-size="26" font-weight="600" fill="#f5efe6">OUT OF 100</text>',
    params.streak && params.streak >= 2
      ? `<text x="226" y="454" text-anchor="middle" font-family="system-ui,sans-serif" font-size="20" font-weight="700" letter-spacing="2" fill="#f5efe6">${String(params.streak)}-DAY STREAK</text>`
      : '',
    `<text x="226" y="510" text-anchor="middle" font-family="system-ui,sans-serif" font-size="22" font-weight="700" fill="#FFFFFF">${String(params.wpm)} WPM  ·  ${String(params.fillers)} FILLERS</text>`,
    `<text x="464" y="136" font-family="${scriptFont}" font-size="22" font-weight="700" fill="#184a33">${escapeXml(subtitle)}</text>`,
    ...renderTopicLines(lines, enCaption, scriptFont, isIndic),
    '<line x1="464" y1="470" x2="1110" y2="470" stroke="#181818" stroke-width="2" stroke-opacity="0.18"/>',
    '<text x="464" y="534" font-family="system-ui,sans-serif" font-size="28" font-weight="800" fill="#141414">interactup.in</text>',
    '<text x="1110" y="534" text-anchor="end" font-family="system-ui,sans-serif" font-size="22" font-weight="600" fill="#4a4a4a">100% Free Speaking &amp; Leadership Community</text>',
    '</svg>',
  ].join('');
}
