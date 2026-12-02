import { CATALOGO_CARRERAS } from "./knowledge.ts";
import type { ProfileSummaryInput, TopPathSummaryInput } from "./guardrails.ts";

const RATE_LIMIT_WINDOW_MS = 60_000;
const RATE_LIMIT_MAX_REQUESTS = 20;
const MAX_BODY_BYTES = 16_384;

const rateLimitBuckets = new Map<string, number[]>();

export function cleanControlChars(value: unknown, maxLen = 120): string {
  return String(value ?? "")
    .replace(/[\u0000-\u001F\u007F]/g, " ")
    .replace(/\s+/g, " ")
    .trim()
    .slice(0, maxLen);
}

export function sanitizeProfile(raw?: ProfileSummaryInput): ProfileSummaryInput {
  const safe = raw || {};
  const edadNum = Number(safe.edad);
  const presupuestoNum = Number(safe.presupuesto);
  return {
    edad: Number.isFinite(edadNum) ? Math.min(25, Math.max(12, Math.round(edadNum))) : 16,
    grado: cleanControlChars(safe.grado || "secundaria", 40),
    ciudad: cleanControlChars(safe.ciudad || "Perú", 40),
    intereses: Array.isArray(safe.intereses)
      ? safe.intereses.slice(0, 8).map((s) => cleanControlChars(s, 40)).filter(Boolean)
      : [],
    fortalezas: Array.isArray(safe.fortalezas)
      ? safe.fortalezas.slice(0, 6).map((s) => cleanControlChars(s, 40)).filter(Boolean)
      : [],
    presupuesto: Number.isFinite(presupuestoNum) ? Math.min(20000, Math.max(0, Math.round(presupuestoNum))) : 0,
    preferencia: cleanControlChars(safe.preferencia || "por definir", 80),
    preocupacion: cleanControlChars(safe.preocupacion || "ninguna", 140),
  };
}

/**
 * Defensa contra Indirect Prompt Injection:
 * Ignora cualquier texto/costo manipulado desde el cliente y reconstruye las carreras
 * exclusivamente desde el catálogo autoritativo del servidor (C01-C40).
 */
export function resolveTrustedTop3(
  clientTop3?: Array<{ career?: { id?: string }; total?: number }>
): TopPathSummaryInput[] {
  if (!Array.isArray(clientTop3)) return [];
  const trusted: TopPathSummaryInput[] = [];
  const seen = new Set<string>();

  for (const item of clientTop3) {
    if (trusted.length >= 3) break;
    const id = String(item?.career?.id || "").trim().toUpperCase();
    if (!id || seen.has(id)) continue;
    const official = CATALOGO_CARRERAS.find((c) => c.id === id);
    if (!official) continue;

    seen.add(id);
    const rawScore = Number(item?.total);
    const total = Number.isFinite(rawScore) ? Math.min(100, Math.max(0, Math.round(rawScore))) : 75;
    trusted.push({ career: official, total });
  }
  return trusted;
}

export function checkRateLimit(
  ip: string,
  nowMs = Date.now(),
  store: Map<string, number[]> = rateLimitBuckets
): { allowed: boolean; remaining: number; retryAfterSeconds: number } {
  const key = cleanControlChars(ip || "unknown", 64) || "unknown";
  const cutoff = nowMs - RATE_LIMIT_WINDOW_MS;
  const recent = (store.get(key) || []).filter((ts) => ts > cutoff);

  if (recent.length >= RATE_LIMIT_MAX_REQUESTS) {
    const oldest = recent[0];
    const retryAfterSeconds = Math.max(1, Math.ceil((oldest + RATE_LIMIT_WINDOW_MS - nowMs) / 1000));
    store.set(key, recent);
    return { allowed: false, remaining: 0, retryAfterSeconds };
  }

  recent.push(nowMs);
  store.set(key, recent);
  return {
    allowed: true,
    remaining: Math.max(0, RATE_LIMIT_MAX_REQUESTS - recent.length),
    retryAfterSeconds: 0,
  };
}

export function validateApiRequest(
  request: Request,
  url: URL
): { ok: true } | { ok: false; status: number; error: string } {
  const contentType = (request.headers.get("Content-Type") || "").toLowerCase();
  if (!contentType.includes("application/json")) {
    return { ok: false, status: 415, error: "Content-Type debe ser application/json" };
  }

  const contentLength = Number(request.headers.get("Content-Length") || 0);
  if (Number.isFinite(contentLength) && contentLength > MAX_BODY_BYTES) {
    return { ok: false, status: 413, error: "Payload excede el límite de 16 KB" };
  }

  const origin = request.headers.get("Origin");
  if (origin && origin !== url.origin) {
    return { ok: false, status: 403, error: "Origen no autorizado para consumir /api/chat" };
  }

  return { ok: true };
}

export function applySecurityHeaders(response: Response, requestUrl: URL): Response {
  const headers = new Headers(response.headers);
  headers.set(
    "Content-Security-Policy",
    "default-src 'self'; script-src 'self'; style-src 'self' 'unsafe-inline' https://fonts.googleapis.com; font-src 'self' https://fonts.gstatic.com; img-src 'self' data:; connect-src 'self'; object-src 'none'; frame-ancestors 'none'; base-uri 'self'"
  );
  headers.set("X-Content-Type-Options", "nosniff");
  headers.set("X-Frame-Options", "DENY");
  headers.set("Referrer-Policy", "no-referrer");
  headers.set("Permissions-Policy", "camera=(), microphone=(), geolocation=()");
  if (requestUrl.protocol === "https:") {
    headers.set("Strict-Transport-Security", "max-age=31536000; includeSubDomains");
  }

  return new Response(response.body, {
    status: response.status,
    statusText: response.statusText,
    headers,
  });
}
