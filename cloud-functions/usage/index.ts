import { createLogger } from '../_logger';

const logger = createLogger('usage');

const DEFAULT_DAILY_REQUEST_LIMIT = 50;
const DEFAULT_BASE_URL = 'https://api.openai.com/v1';

function headerValue(request: any, name: string) {
  const headers = request?.headers;
  if (!headers) return null;
  if (typeof headers.get === 'function') return headers.get(name);
  return headers[name] ?? headers[name.toLowerCase()] ?? null;
}

function trimString(value: any) {
  return typeof value === 'string' ? value.trim() : '';
}

function todayIsoDate(now = new Date()) {
  return now.toISOString().slice(0, 10);
}

function quotaDateKey(now = new Date()) {
  return todayIsoDate(now).replaceAll('-', '');
}

async function sha256Hex(value: string) {
  const digest = await crypto.subtle.digest('SHA-256', new TextEncoder().encode(value));
  return Array.from(new Uint8Array(digest))
    .map((byte) => byte.toString(16).padStart(2, '0'))
    .join('');
}

function looksLikeKv(value: any) {
  return value && typeof value.get === 'function' && typeof value.put === 'function';
}

function getKv(contextOrEnv: any = {}) {
  const globals = typeof globalThis === 'object' ? (globalThis as any) : {};
  const candidates = [
    contextOrEnv?.LINGMO_USAGE_KV,
    contextOrEnv?.USAGE_KV,
    contextOrEnv?.usageKv,
    contextOrEnv?.my_kv,
    contextOrEnv?.env?.LINGMO_USAGE_KV,
    contextOrEnv?.env?.USAGE_KV,
    contextOrEnv?.env?.usageKv,
    contextOrEnv?.env?.my_kv,
    contextOrEnv?.agent?.env?.LINGMO_USAGE_KV,
    contextOrEnv?.agent?.env?.USAGE_KV,
    contextOrEnv?.agent?.env?.usageKv,
    contextOrEnv?.agent?.env?.my_kv,
    globals.LINGMO_USAGE_KV,
    globals.USAGE_KV,
    globals.usageKv,
    globals.my_kv,
  ];
  return candidates.find(looksLikeKv) ?? null;
}

function getDailyRequestLimit(env: any = {}) {
  const envSource = env?.DEFAULT_DAILY_REQUEST_LIMIT ? env : (typeof process === 'object' && process.env ? process.env : {});
  const parsed = Number(envSource.DEFAULT_DAILY_REQUEST_LIMIT);
  return Number.isFinite(parsed) && parsed > 0 ? Math.floor(parsed) : DEFAULT_DAILY_REQUEST_LIMIT;
}

function getClientIp(request: any) {
  const candidates = [
    headerValue(request, 'eo-client-ip'),
    headerValue(request, 'cf-connecting-ip'),
    headerValue(request, 'x-real-ip'),
    headerValue(request, 'x-forwarded-for'),
    headerValue(request, 'forwarded'),
  ];

  for (const candidate of candidates) {
    const value = trimString(candidate);
    if (!value) continue;
    if (value.toLowerCase().startsWith('for=')) {
      return value.slice(4).split(';')[0].replace(/^"|"$/g, '').trim();
    }
    return value.split(',')[0].trim();
  }

  return 'unknown';
}

async function getQuotaKey(request: any, now = new Date()) {
  const ipHash = (await sha256Hex(getClientIp(request))).slice(0, 32);
  return 'usage_' + quotaDateKey(now) + '_' + ipHash;
}

function parseUsageRecord(raw: any, date: string, limit: number) {
  if (!raw) return { date, count: 0, limit, updatedAt: null };
  try {
    const parsed = typeof raw === 'string' ? JSON.parse(raw) : raw;
    if (parsed?.date !== date) return { date, count: 0, limit, updatedAt: null };
    return {
      date,
      count: Math.max(0, Number(parsed.count) || 0),
      limit: limit,
      updatedAt: typeof parsed.updatedAt === 'string' ? parsed.updatedAt : null,
    };
  } catch {
    return { date, count: 0, limit, updatedAt: null };
  }
}

function getRemainingRequests(usage: any) {
  const limit = Math.max(0, Number(usage?.limit) || 0);
  const count = Math.max(0, Number(usage?.count) || 0);
  return Math.max(0, limit - count);
}

async function getPlatformUsageStatus(context: any, options: any = {}) {
  const request = context?.request;
  const env = context?.env ?? {};
  const kv = getKv(context);
  const limit = getDailyRequestLimit(env);
  const now = options.now ?? new Date();
  const date = todayIsoDate(now);

  if (!kv) {
    return { configured: false, date, count: 0, limit, remaining: limit };
  }

  const key = await getQuotaKey(request, now);
  const record = parseUsageRecord(await kv.get(key), date, limit);
  return { configured: true, key, date, count: record.count, limit, remaining: getRemainingRequests(record) };
}

function json(data: unknown, status = 200) {
  return new Response(JSON.stringify(data), {
    status,
    headers: { 'Content-Type': 'application/json; charset=UTF-8' },
  });
}

export async function onRequestPost(context: any) {
  try {
    const usage = await getPlatformUsageStatus(context);
    return json({ usage });
  } catch (error) {
    const message = error instanceof Error ? error.message : String(error);
    logger.error(message);
    return json({ error: message }, 500);
  }
}
