/** Response validator / Auto-QA for Orchestrator v2 */

import type { ValidationResult, ValidationFlag, EnhancedIntent } from "./types";

// Patterns that indicate hallucinated prices (fabricated numbers)
const PRICE_HALLUCINATION_PATTERNS = [
  /\$\s*\d[\d.,]*/,
  /\d[\d.,]*\s*(pesos?|ars|usd|dolares?|euros?)\b/i,
  /precio\s*(es|de|aproximado)?\s*\d/i,
  /cuesta\s*\d/i,
  /sale\s*\d/i,
];

// Patterns that suggest fabricated stock information
const STOCK_HALLUCINATION_PATTERNS = [
  /tenemos\s+\d+\s+(unidades?|cajas?|packs?)/i,
  /hay\s+\d+\s+(en stock|disponibles?)/i,
  /stock\s+(es|de)\s+\d/i,
];

// Signs that the reply is uncertain or deflective (good — not a hallucination)
const UNCERTAINTY_MARKERS = [
  /no (tengo|cuento con|encuentro)/i,
  /no (estoy seguro|puedo confirmar)/i,
  /consul(ta|tar|to) con/i,
  /te (paso|paso a|comunico|derivo)/i,
  /una persona del equipo/i,
  /base de conocimiento no contiene/i,
  /no (hay|encontré) información/i,
];

function containsAny(text: string, patterns: RegExp[]): boolean {
  return patterns.some((pattern) => pattern.test(text));
}

function hasUncertaintyMarker(reply: string): boolean {
  return containsAny(reply, UNCERTAINTY_MARKERS);
}

export type ValidatorInput = {
  reply:              string;
  intent:             EnhancedIntent;
  knowledgeSources:   Array<{ content: string; score: number }>;
  knowledgeSufficient: boolean;
  conversationMessages?: Array<{ direction: string; body: string }>;
};

export function validateResponse(input: ValidatorInput): ValidationResult {
  const { reply, intent, knowledgeSources, knowledgeSufficient } = input;
  const flags: ValidationFlag[] = [];
  const reasons: string[] = [];

  // 1. Hallucinated price check
  if (
    intent.requiresKnowledge &&
    containsAny(reply, PRICE_HALLUCINATION_PATTERNS) &&
    !knowledgeSufficient &&
    !hasUncertaintyMarker(reply)
  ) {
    flags.push("hallucinated_price");
    reasons.push("La respuesta contiene un precio pero la Base de Conocimiento no lo confirma.");
  }

  // 2. Hallucinated stock
  if (
    containsAny(reply, STOCK_HALLUCINATION_PATTERNS) &&
    knowledgeSources.length === 0 &&
    !hasUncertaintyMarker(reply)
  ) {
    flags.push("hallucinated_stock");
    reasons.push("La respuesta afirma stock sin fuente en Base de Conocimiento.");
  }

  // 3. Missing knowledge
  if (intent.requiresKnowledge && knowledgeSources.length === 0) {
    flags.push("missing_knowledge");
    reasons.push("La intención requiere datos reales pero no hay fuentes de conocimiento.");
  }

  // 4. Sensitive intents
  if (intent.sensitivityFlags.includes("angry")) {
    flags.push("angry_tone_detected");
    reasons.push("Se detectó tono agresivo en el mensaje del contacto.");
  }

  if (intent.sensitivityFlags.includes("payment")) {
    flags.push("payment_mentioned");
    reasons.push("El mensaje menciona pago/cobro. Revisar antes de enviar.");
  }

  if (intent.sensitivityFlags.includes("legal")) {
    flags.push("legal_sensitive");
    reasons.push("El mensaje contiene referencias legales.");
  }

  // 5. Policy violations (specific intent rules)
  if (intent.type === "legal_sensitive") {
    flags.push("policy_violation");
    reasons.push("Intención legal detectada — no enviar automáticamente.");
  }

  if (intent.type === "angry_frustrated") {
    flags.push("policy_violation");
    reasons.push("Contacto frustrado — requiere respuesta humana.");
  }

  if (intent.type === "collections_payment") {
    flags.push("payment_mentioned");
    reasons.push("Gestión de cobro requiere humano.");
  }

  // 6. Empty or very short reply
  if (!reply || reply.trim().length < 10) {
    flags.push("no_answer_to_question");
    reasons.push("La respuesta generada es demasiado corta.");
  }

  // Calculate score: start at 1.0, deduct per flag
  const deductions: Partial<Record<ValidationFlag, number>> = {
    hallucinated_price:       0.35,
    hallucinated_stock:       0.30,
    missing_knowledge:        0.15,
    angry_tone_detected:      0.10,
    payment_mentioned:        0.20,
    legal_sensitive:          0.40,
    uncertain_data:           0.10,
    requires_human_approval:  0.25,
    policy_violation:         0.45,
    no_answer_to_question:    0.30,
    outside_whatsapp_window:  0.05,
  };

  let score = 1.0;
  for (const flag of flags) {
    score -= deductions[flag] ?? 0;
  }
  score = Math.max(0, Math.min(1, score));

  const passed = flags.length === 0 || score >= 0.6;

  let recommendation: ValidationResult["recommendation"];
  if (score >= 0.75 && !flags.includes("policy_violation")) {
    recommendation = "send";
  } else if (flags.includes("policy_violation") || flags.includes("legal_sensitive")) {
    recommendation = "block";
  } else if (flags.includes("no_answer_to_question")) {
    recommendation = "clarify";
  } else {
    recommendation = "draft";
  }

  return {
    passed,
    score: Number(score.toFixed(3)),
    flags,
    recommendation,
    reasons,
  };
}
