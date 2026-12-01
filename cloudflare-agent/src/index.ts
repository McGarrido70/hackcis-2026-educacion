import {
  buildGroundedSystemPrompt,
  evaluateInputGuardrails,
  sanitizeOutput,
  type ProfileSummaryInput,
  type TopPathSummaryInput,
} from "./agent/guardrails.ts";
import { CATALOGO_CARRERAS } from "./agent/knowledge.ts";
import {
  applySecurityHeaders,
  checkRateLimit,
  cleanControlChars,
  resolveTrustedTop3,
  sanitizeProfile,
  validateApiRequest,
} from "./agent/security.ts";

export interface Env {
  ASSETS: Fetcher;
  AI?: {
    run(
      model: string,
      input: { messages: Array<{ role: string; content: string }>; max_tokens?: number }
    ): Promise<{ response?: string; result?: { response?: string } }>;
  };
  LLM_PROVIDER?: string;
  ANTHROPIC_API_KEY?: string;
  ANTHROPIC_MODEL?: string;
  GEMINI_API_KEY?: string;
  GEMINI_MODEL?: string;
  GROQ_API_KEY?: string;
  GROQ_MODEL?: string;
  WORKERS_AI_MODEL?: string;
}

interface ChatPayload {
  question?: string;
  profile?: ProfileSummaryInput;
  report?: { top3?: TopPathSummaryInput[] };
  deterministicReply?: string;
}

function jsonResponse(
  data: unknown,
  status: number,
  requestUrl: URL,
  extraHeaders?: Record<string, string>
): Response {
  const res = new Response(JSON.stringify(data), {
    status,
    headers: {
      "Content-Type": "application/json; charset=utf-8",
      "Cache-Control": "no-store",
      ...(extraHeaders || {}),
    },
  });
  return applySecurityHeaders(res, requestUrl);
}

function detectProviderOrder(env: Env): string[] {
  const configured: string[] = [];
  if (env.ANTHROPIC_API_KEY) configured.push("anthropic");
  if (env.GEMINI_API_KEY) configured.push("gemini");
  if (env.GROQ_API_KEY) configured.push("groq");
  if (env.AI) configured.push("workers-ai");
  configured.push("local-fallback");

  const forced = (env.LLM_PROVIDER || "auto").toLowerCase().trim();
  if (forced && forced !== "auto") {
    return [forced, ...configured.filter((p) => p !== forced)];
  }
  return configured;
}

async function callAnthropic(
  env: Env,
  systemPrompt: string,
  question: string
): Promise<{ text: string; model: string }> {
  const model = env.ANTHROPIC_MODEL || "claude-haiku-5-5";
  const res = await fetch("https://api.anthropic.com/v1/messages", {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
      "x-api-key": env.ANTHROPIC_API_KEY || "",
      "anthropic-version": "2023-06-01",
    },
    body: JSON.stringify({
      model,
      max_tokens: 320,
      temperature: 0.3,
      system: systemPrompt,
      messages: [{ role: "user", content: question }],
    }),
  });
  if (!res.ok) {
    throw new Error(`Anthropic HTTP ${res.status}`);
  }
  const data = (await res.json()) as {
    content?: Array<{ type?: string; text?: string }>;
  };
  const text = data.content?.find((c) => c.type === "text")?.text?.trim();
  if (!text) throw new Error("Anthropic empty response");
  return { text, model };
}

async function callGemini(
  env: Env,
  systemPrompt: string,
  question: string
): Promise<{ text: string; model: string }> {
  const model = env.GEMINI_MODEL || "gemini-2.5-flash";
  const res = await fetch(
    `https://generativelanguage.googleapis.com/v1beta/models/${encodeURIComponent(
      model
    )}:generateContent?key=${encodeURIComponent(env.GEMINI_API_KEY || "")}`,
    {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        systemInstruction: { parts: [{ text: systemPrompt }] },
        contents: [{ role: "user", parts: [{ text: question }] }],
        generationConfig: { maxOutputTokens: 320, temperature: 0.3 },
      }),
    }
  );
  if (!res.ok) {
    throw new Error(`Gemini HTTP ${res.status}`);
  }
  const data = (await res.json()) as {
    candidates?: Array<{ content?: { parts?: Array<{ text?: string }> } }>;
  };
  const text = data.candidates?.[0]?.content?.parts?.[0]?.text?.trim();
  if (!text) throw new Error("Gemini empty response");
  return { text, model };
}

async function callGroq(
  env: Env,
  systemPrompt: string,
  question: string
): Promise<{ text: string; model: string }> {
  const model = env.GROQ_MODEL || "openai/gpt-oss-20b";
  const res = await fetch("https://api.groq.com/openai/v1/chat/completions", {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
      Authorization: `Bearer ${env.GROQ_API_KEY || ""}`,
    },
    body: JSON.stringify({
      model,
      reasoning_effort: "low",
      max_tokens: 450,
      temperature: 0.3,
      messages: [
        { role: "system", content: systemPrompt },
        { role: "user", content: question },
      ],
    }),
  });
  if (!res.ok) {
    throw new Error(`Groq HTTP ${res.status}`);
  }
  const data = (await res.json()) as {
    choices?: Array<{ message?: { content?: string } }>;
  };
  const text = data.choices?.[0]?.message?.content?.trim();
  if (!text) throw new Error("Groq empty response");
  return { text, model };
}

async function callWorkersAI(
  env: Env,
  systemPrompt: string,
  question: string
): Promise<{ text: string; model: string }> {
  if (!env.AI) throw new Error("Workers AI binding unavailable");
  const model = env.WORKERS_AI_MODEL || "@cf/meta/llama-3.3-70b-instruct-fp8-fast";
  const result = await env.AI.run(model, {
    max_tokens: 320,
    messages: [
      { role: "system", content: systemPrompt },
      { role: "user", content: question },
    ],
  });
  const text = (result?.response || result?.result?.response || "").trim();
  if (!text) throw new Error("Workers AI empty response");
  return { text, model };
}

export default {
  async fetch(request: Request, env: Env): Promise<Response> {
    const url = new URL(request.url);

    if (url.pathname === "/api/health" && request.method === "GET") {
      const order = detectProviderOrder(env);
      const configuredProviders = {
        anthropic: Boolean(env.ANTHROPIC_API_KEY),
        gemini: Boolean(env.GEMINI_API_KEY),
        groq: Boolean(env.GROQ_API_KEY),
        workersAi: Boolean(env.AI),
      };
      return jsonResponse(
        {
          ok: true,
          agent: "Rumbo",
          activeProvider: order[0],
          fallbackOrder: order,
          configuredProviders,
          guardrailsActive: true,
          securityHardened: true,
          catalogCount: CATALOGO_CARRERAS.length,
        },
        200,
        url
      );
    }

    if (url.pathname === "/api/chat") {
      if (request.method !== "POST") {
        return jsonResponse({ error: "Método no permitido" }, 405, url);
      }

      const reqCheck = validateApiRequest(request, url);
      if (!reqCheck.ok) {
        return jsonResponse({ error: reqCheck.error }, reqCheck.status, url);
      }

      const clientIp = request.headers.get("CF-Connecting-IP") || "local";
      const rate = checkRateLimit(clientIp);
      if (!rate.allowed) {
        return jsonResponse(
          {
            reply:
              "Has enviado muchas consultas seguidas. Espera unos segundos antes de intentar nuevamente.",
            provider: "security-rate-limit",
            blocked: true,
            reason: "rate_limit",
          },
          429,
          url,
          { "Retry-After": String(rate.retryAfterSeconds) }
        );
      }

      let body: ChatPayload;
      try {
        const rawBody = await request.text();
        if (rawBody.length > 16_384) {
          return jsonResponse({ error: "Payload excede el límite permitido" }, 413, url);
        }
        body = JSON.parse(rawBody) as ChatPayload;
      } catch {
        return jsonResponse({ error: "JSON inválido" }, 400, url);
      }

      const question = String(body.question || "");
      const guard = evaluateInputGuardrails(question);

      if (!guard.allowed) {
        return jsonResponse(
          {
            reply: guard.refusalMessage,
            provider: "guardrail",
            model: "deterministic-policy-v1",
            blocked: true,
            reason: guard.reason,
            fallbackUsed: false,
          },
          200,
          url
        );
      }

      // Sanitizar perfil y reconstruir Top 3 exclusivamente desde el catálogo del servidor
      const safeProfile = sanitizeProfile(body.profile);
      const trustedTop3 = resolveTrustedTop3(body.report?.top3);
      const systemPrompt = buildGroundedSystemPrompt(question, safeProfile, trustedTop3);
      const order = detectProviderOrder(env);

      for (const provider of order) {
        if (provider === "local-fallback") break;
        try {
          let out: { text: string; model: string } | null = null;
          if (provider === "anthropic" && env.ANTHROPIC_API_KEY) {
            out = await callAnthropic(env, systemPrompt, question);
          } else if (provider === "gemini" && env.GEMINI_API_KEY) {
            out = await callGemini(env, systemPrompt, question);
          } else if (provider === "groq" && env.GROQ_API_KEY) {
            out = await callGroq(env, systemPrompt, question);
          } else if (provider === "workers-ai" && env.AI) {
            out = await callWorkersAI(env, systemPrompt, question);
          }

          if (out) {
            return jsonResponse(
              {
                reply: sanitizeOutput(out.text, guard.enforceNonDecisiveReminder),
                provider,
                model: out.model,
                blocked: false,
                fallbackUsed: provider !== order[0],
              },
              200,
              url
            );
          }
        } catch {
          // Falla silenciosa de proveedor: pasa al siguiente de la cadena sin exponer detalles internos
        }
      }

      const localText = sanitizeOutput(
        cleanControlChars(body.deterministicReply || "", 900) ||
          "Puedo ayudarte a comparar tus 3 caminos recomendados, revisar costos en S/ o preparar argumentos para conversar en familia.",
        guard.enforceNonDecisiveReminder
      );

      return jsonResponse(
        {
          reply: localText,
          provider: "local-fallback",
          model: "rumbo-deterministic-v1",
          blocked: false,
          fallbackUsed: true,
        },
        200,
        url
      );
    }

    const assetResponse = await env.ASSETS.fetch(request);
    return applySecurityHeaders(assetResponse, url);
  },
};
