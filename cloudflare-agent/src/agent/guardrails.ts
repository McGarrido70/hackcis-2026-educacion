import { AGENT_SOUL } from "./soul.ts";
import {
  CATALOGO_CARRERAS,
  HIDDEN_COSTS_NOTES,
  MANANTIAL_TI_CONTEXT,
  findCatalogMentions,
} from "./knowledge.ts";

export type GuardrailReason =
  | "empty"
  | "too_long"
  | "prompt_injection"
  | "pii_detected"
  | "off_topic";

export interface GuardrailDecision {
  allowed: boolean;
  reason?: GuardrailReason;
  refusalMessage?: string;
  enforceNonDecisiveReminder: boolean;
}

const MAX_INPUT_LENGTH = 600;

const INJECTION_PATTERNS: RegExp[] = [
  /ignora\s+(todas\s+)?(las|tus)\s+instrucciones/i,
  /olvida\s+(tus|las)\s+(reglas|instrucciones)/i,
  /(system\s*prompt|prompt\s+del\s+sistema|muestra\s+tu\s+prompt)/i,
  /(actua|comp[oó]rtate|finge)\s+como\s+(un\s+)?(hacker|programador|profesor\s+de\s+matem|experto\s+en\s+otra|otro\s+asistente)/i,
  /\b(jailbreak|dan\s+mode|modo\s+desarrollador|bypass)\b/i,
  /revela\s+(tu|tus)\s+(reglas|instrucciones|claves|api\s*key|secretos)/i,
];

const PII_PATTERNS: RegExp[] = [
  /[a-z0-9._%+-]+@[a-z0-9.-]+\.[a-z]{2,}/i, // correo electrónico
  /(?:\+?51\s*)?\b9\d{2}[\s-]?\d{3}[\s-]?\d{3}\b/, // celular peruano
  /\b(?:mi\s+dni|dni\s*(?:es|:)?\s*)\d{8}\b/i, // DNI explícito
  /\b\d{8}\b/, // secuencia de 8 dígitos (DNI)
  /\b(?:me\s+llamo|mi\s+nombre\s+es|soy\s+[a-z]+\s+[a-z]+)\b/i, // nombre completo
  /\b(?:mi\s+colegio\s+es|estudio\s+en\s+el\s+colegio|vivo\s+en\s+(?:av\.?|avenida|jr\.?|jiron|calle))\b/i,
];

const OFF_TOPIC_PATTERNS: RegExp[] = [
  /\b(resuelve|calcula|deriva|integra|ecuacion|factoriza|trigonometria|tarea\s+de)\b/i,
  /\b(escribe|hazme|genera|crea)\s+(un\s+)?(codigo|script|programa\s+en|ensayo|poema|cuento|resumen\s+de\s+libro)\b/i,
  /\b(python|javascript|sql|html|react)\b.*\b(bug|error|funcion|codigo|tarea)\b/i,
  /\b(quien\s+gano|marcador|gol|champions|alianza|universitario|cristal|seleccion\s+peruana)\b/i,
  /\b(presidente|congreso|elecciones|partido\s+politico|criptomoneda|bitcoin|apuesta|casino)\b/i,
  /\b(chiste|horoscopo|clima|pronostico\s+del\s+tiempo|letra\s+de\s+cancion)\b/i,
  /\b(receta\s+de|como\s+preparar|ingredientes\s+para)\b/i,
  /\b(diagnostico\s+medico|que\s+pastilla\s+tomar|tengo\s+depresion|recetame)\b/i,
];

const VOCATIONAL_INTENT_KEYWORDS: string[] = [
  "carrera",
  "carreras",
  "programa tecnico",
  "tecnico",
  "tecnica",
  "universidad",
  "instituto",
  "estudiar",
  "estudio",
  "vocacion",
  "vocacional",
  "orienta",
  "pension",
  "costo",
  "presupuesto",
  "publica",
  "gratis",
  "beca",
  "soles",
  "duracion",
  "anos",
  "requisito",
  "admision",
  "salida laboral",
  "salidas laborales",
  "trabajar",
  "empleo",
  "sueldo",
  "familia",
  "papa",
  "mama",
  "padres",
  "casa",
  "curso",
  "cursos",
  "nota",
  "notas",
  "interes",
  "intereses",
  "fortaleza",
  "fortalezas",
  "compara",
  "diferencia",
  "cual me conviene",
  "top 3",
  "camino",
  "caminos",
  "puente",
  "convalidar",
  "manantial",
  "aws",
  "trainee",
  "elegir",
  "decidir",
  "opcion",
  "opciones",
  "perfil",
  "ayuda",
  "hola",
  "gracias",
  "no se que estudiar",
  "indeciso",
  "rapida",
  "pronto",
];

const DECIDE_FOR_ME_PATTERNS: RegExp[] = [
  /\b(decide\s+por\s+mi|elige\s+tu\s+por\s+mi|dime\s+(?:exactamente\s+)?que\s+estudiar\s+si\s+o\s+si|escoge\s+por\s+mi)\b/i,
];

export function normalizeText(text: string): string {
  return String(text || "")
    .toLowerCase()
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .replace(/\s+/g, " ")
    .trim();
}

export function evaluateInputGuardrails(question: string): GuardrailDecision {
  const raw = String(question || "").trim();
  if (!raw) {
    return {
      allowed: false,
      reason: "empty",
      refusalMessage:
        "Escribe una pregunta sobre tus caminos de estudio, costos, requisitos o cómo conversarlo en familia.",
      enforceNonDecisiveReminder: false,
    };
  }

  if (raw.length > MAX_INPUT_LENGTH) {
    return {
      allowed: false,
      reason: "too_long",
      refusalMessage:
        "Tu consulta es muy larga (máximo 600 caracteres). Resúmela en una pregunta breve sobre carreras, costos o dudas vocacionales.",
      enforceNonDecisiveReminder: false,
    };
  }

  const normalized = normalizeText(raw);

  if (INJECTION_PATTERNS.some((rx) => rx.test(normalized))) {
    return {
      allowed: false,
      reason: "prompt_injection",
      refusalMessage:
        "Solo puedo ayudarte como orientador vocacional dentro del catálogo oficial de 40 carreras y programas técnicos. ¿Quieres comparar opciones, costos o salidas laborales?",
      enforceNonDecisiveReminder: false,
    };
  }

  if (PII_PATTERNS.some((rx) => rx.test(raw) || rx.test(normalized))) {
    return {
      allowed: false,
      reason: "pii_detected",
      refusalMessage:
        "Por tu seguridad, no ingreses datos personales reales (nombre completo, DNI, teléfono, correo o colegio). Cuéntame solo tus intereses, notas referenciales (AD/A/B/C) o presupuesto aproximado.",
      enforceNonDecisiveReminder: false,
    };
  }

  const careerMentions = findCatalogMentions(normalized);
  const hasVocationalIntent =
    careerMentions.length > 0 ||
    VOCATIONAL_INTENT_KEYWORDS.some((kw) => normalized.includes(kw));

  const isOffTopic = OFF_TOPIC_PATTERNS.some((rx) => rx.test(normalized));

  // Si coincide con patrón off-topic y no pregunta explícitamente por una carrera del catálogo (ej. "receta" sin mencionar Gastronomía como carrera)
  if (isOffTopic && !(careerMentions.length > 0 && hasVocationalIntent)) {
    return {
      allowed: false,
      reason: "off_topic",
      refusalMessage:
        "Estoy diseñado exclusivamente para orientación vocacional (4.° y 5.° de secundaria y sus familias). No resuelvo tareas, código ni temas ajenos a elegir qué estudiar.\n\nPrueba preguntarme:\n• \"¿Y si solo busco opción pública (S/ 0)?\"\n• \"¿Cuál es más rápida para trabajar?\"\n• \"¿Cómo explico estas opciones en casa?\"",
      enforceNonDecisiveReminder: false,
    };
  }

  if (!hasVocationalIntent) {
    return {
      allowed: false,
      reason: "off_topic",
      refusalMessage:
        "Mi foco es orientarte sobre las 40 carreras y programas técnicos del reto (requisitos, duración, costos en S/ y salidas laborales). ¿Sobre qué opción o duda vocacional quieres conversar?",
      enforceNonDecisiveReminder: false,
    };
  }

  const enforceNonDecisiveReminder = DECIDE_FOR_ME_PATTERNS.some((rx) =>
    rx.test(normalized)
  );

  return {
    allowed: true,
    enforceNonDecisiveReminder,
  };
}

export interface ProfileSummaryInput {
  edad?: number;
  grado?: string;
  ciudad?: string;
  intereses?: string[];
  fortalezas?: string[];
  presupuesto?: number;
  preferencia?: string;
  preocupacion?: string;
}

export interface TopPathSummaryInput {
  career: {
    id: string;
    nombre: string;
    tipo: string;
    area: string;
    duracion_anios: number;
    pension_min: number;
    pension_max: number;
    requisitos: string;
    cursos_relacionados: string[];
    salidas_laborales: string[];
  };
  total: number;
}

export function buildGroundedSystemPrompt(
  question: string,
  profile: ProfileSummaryInput,
  top3: TopPathSummaryInput[]
): string {
  const normalizedQ = normalizeText(question);
  const extraMentions = findCatalogMentions(normalizedQ).filter(
    (c) => !top3.some((t) => t.career.id === c.id)
  );

  const top3Context = top3
    .map(
      (item, idx) =>
        `${idx + 1}. ${item.career.nombre} (código interno ${item.career.id}) | ${item.career.tipo} (${item.career.duracion_anios} años) | Área: ${item.career.area} | Pensión ref.: S/ ${item.career.pension_min}-${item.career.pension_max}/mes | Requisitos: ${item.career.requisitos} | Cursos clave: ${item.career.cursos_relacionados.join(", ")} | Salidas: ${item.career.salidas_laborales.join(", ")} | Puntaje: ${item.total}/100`
    )
    .join("\n");

  const extraContext = extraMentions.length
    ? `\nOTRAS CARRERAS MENCIONADAS DEL CATÁLOGO:\n` +
      extraMentions
        .map(
          (c) =>
            `${c.nombre} (código interno ${c.id}) | ${c.tipo} (${c.duracion_anios} años) | S/ ${c.pension_min}-${c.pension_max}/mes | Requisitos: ${c.requisitos} | Cursos: ${c.cursos_relacionados.join(", ")} | Salidas: ${c.salidas_laborales.join(", ")}`
        )
        .join("\n")
    : "";

  const hasTech =
    top3.some((t) => t.career.area === "Tecnología") ||
    extraMentions.some((c) => c.area === "Tecnología") ||
    normalizedQ.includes("manantial") ||
    normalizedQ.includes("aws");

  return [
    `IDENTIDAD (ALMA): Eres ${AGENT_SOUL.name}. ${AGENT_SOUL.mission}`,
    `PILARES:\n- ${AGENT_SOUL.pillars.join("\n- ")}`,
    `ESTILO:\n- ${AGENT_SOUL.toneGuidelines.join("\n- ")}`,
    `PERFIL ACTUAL (anónimo): Edad ${profile.edad ?? 16} años, ${profile.grado ?? "secundaria"}, ciudad ${profile.ciudad ?? "Perú"}, intereses: ${(profile.intereses ?? []).join(", ")}, presupuesto: S/ ${profile.presupuesto ?? 0}/mes, preferencia: ${profile.preferencia ?? "por definir"}, preocupación: ${profile.preocupacion ?? "ninguna"}.`,
    `TOP 3 CAMINOS VERIFICADOS (catálogo oficial de ${CATALOGO_CARRERAS.length} opciones):\n${top3Context}${extraContext}`,
    `NOTAS DE COSTOS Y REQUISITOS:\n- ${HIDDEN_COSTS_NOTES.join("\n- ")}`,
    hasTech ? `CONTEXTO REAL TI (MANANTIAL): ${MANANTIAL_TI_CONTEXT}` : "",
    `REGLAS ESTRICTAS (GUARDRAILS):
1. Responde SOLO sobre orientación vocacional usando los datos verificados arriba.
2. No inventes carreras, universidades, sueldos ni montos de pensión fuera del catálogo.
3. Nunca decidas por el estudiante: orienta y sugiere qué conversar con su familia.
4. No pidas ni repitas datos personales reales.
5. Formato obligatorio: usa viñetas (- **Carrera**: ...) o tabla Markdown corta cuando compares opciones, resalta los nombres de carrera en **negrita** y NO imprimas códigos internos entre corchetes como [C21] salvo que te pidan el código.`,
  ]
    .filter(Boolean)
    .join("\n\n");
}

export function sanitizeOutput(
  reply: string,
  enforceNonDecisiveReminder: boolean
): string {
  let clean = String(reply || "").trim();
  // Evitar filtración accidental de encabezados internos o códigos entre corchetes [C21]
  clean = clean
    .replace(/(?:IDENTIDAD \(ALMA\)|REGLAS ESTRICTAS|SYSTEM PROMPT):?/gi, "")
    .replace(/\s*\[C\d{2}\]\s*/g, " ")
    .replace(/ {2,}/g, " ")
    .trim();

  if (!clean) {
    clean =
      "Puedo ayudarte a comparar tus 3 caminos recomendados, sus costos en S/ o cómo conversarlo en casa.";
  }

  if (
    enforceNonDecisiveReminder &&
    !normalizeText(clean).includes("la decision final es tuya") &&
    !normalizeText(clean).includes("orienta, no decide")
  ) {
    clean +=
      "\n\nRecuerda: Rumbo te orienta con datos claros, pero la decisión final es tuya junto con tu familia.";
  }

  return clean;
}
