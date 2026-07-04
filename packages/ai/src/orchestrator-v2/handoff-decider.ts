/** Decide final send policy combining plan + validation */

import type {
  SendPolicy,
  OrchestrationPlan,
  ValidationResult,
  EnhancedIntent,
  OrchestratorV2Config,
} from "./types";

export type HandoffDecision = {
  policy:  SendPolicy;
  reason:  string;
  blocked: boolean;
};

export function decideHandoff(
  plan:       OrchestrationPlan,
  validation: ValidationResult,
  intent:     EnhancedIntent,
  config:     OrchestratorV2Config,
): HandoffDecision {
  // Hard blocks — no negotiation
  if (
    intent.type === "legal_sensitive" ||
    validation.flags.includes("legal_sensitive") ||
    validation.flags.includes("policy_violation")
  ) {
    return {
      policy:  "handoff_human",
      reason:  "Tema legal o política interna bloquea envío automático.",
      blocked: true,
    };
  }

  if (intent.type === "angry_frustrated") {
    return {
      policy:  "handoff_human",
      reason:  "Contacto frustrado o enojado. Requiere atención humana inmediata.",
      blocked: true,
    };
  }

  if (intent.type === "collections_payment") {
    return {
      policy:  "handoff_human",
      reason:  "Gestión de cobro o deuda debe ser manejada por humano.",
      blocked: true,
    };
  }

  // Hallucination risk → block
  if (
    validation.flags.includes("hallucinated_price") ||
    validation.flags.includes("hallucinated_stock")
  ) {
    return {
      policy:  "create_draft",
      reason:  "Posible dato inventado detectado. Requiere revisión antes de enviar.",
      blocked: false,
    };
  }

  // Payment mentioned → always draft
  if (validation.flags.includes("payment_mentioned")) {
    return {
      policy:  "create_draft",
      reason:  "El mensaje menciona pagos. Revisar antes de enviar.",
      blocked: false,
    };
  }

  // Validation recommendation
  if (validation.recommendation === "block") {
    return {
      policy:  "handoff_human",
      reason:  "El validador bloqueó la respuesta por riesgo elevado.",
      blocked: true,
    };
  }

  if (validation.recommendation === "clarify") {
    return {
      policy:  "ask_clarification",
      reason:  "La respuesta no responde la pregunta. Pedir aclaración al asistente.",
      blocked: false,
    };
  }

  // Low validation score → draft
  if (validation.score < 0.5) {
    return {
      policy:  "create_draft",
      reason:  `Puntuación de validación baja (${validation.score.toFixed(2)}). Revisar antes de enviar.`,
      blocked: false,
    };
  }

  // Plan's own policy
  if (plan.send_policy === "handoff_human") {
    return {
      policy:  "handoff_human",
      reason:  plan.handoff_reason ?? "El planificador determinó derivación humana.",
      blocked: false,
    };
  }

  // Mode: draft mode never auto-sends
  if (config.mode === "orchestrator_v2_draft" || config.mode === "legacy_router") {
    return {
      policy:  "create_draft",
      reason:  "Modo draft activo — borrador creado para revisión.",
      blocked: false,
    };
  }

  // Auto mode: only send if high score and low risk
  if (
    config.mode === "orchestrator_v2_auto" &&
    plan.risk_level === "low" &&
    validation.score >= 0.75 &&
    validation.recommendation === "send"
  ) {
    return {
      policy:  "send_auto",
      reason:  "Confianza alta, riesgo bajo, validación aprobada.",
      blocked: false,
    };
  }

  return {
    policy:  "create_draft",
    reason:  "Condiciones no cumplen criterio de auto-envío. Borrador generado.",
    blocked: false,
  };
}
