/** Produce a structured orchestration plan from intent + context */

import type {
  EnhancedIntent,
  OrchestrationPlan,
  OrchestrationStep,
  RiskLevel,
  SendPolicy,
  OrchestratorV2Config,
} from "./types";
import type { AssistantRoutingDecision } from "../assistant-router";

// Tool keys that always require human approval before execution
const APPROVAL_REQUIRED_TOOLS = new Set([
  "send_email",
  "create_event",
  "append_row",
  "update_row",
  "send_page_message",
  "send_message",
  "send_dm",
  "quotes.send",
]);

// Tool keys that are not yet implemented (stubs)
const NOT_IMPLEMENTED_TOOLS = new Set([
  "meta_ads.get_campaigns",
  "tiktok.get_videos",
  "mercadolibre.get_listings",
  "tiendanube.get_orders",
  "shopify.get_orders",
  "google_ads.get_campaigns",
]);

type PlannerInput = {
  orchestrationRunId:  string;
  mode:                OrchestrationPlan["mode"];
  intent:              EnhancedIntent;
  decision:            AssistantRoutingDecision | null;
  availableToolKeys:   string[];
  config:              OrchestratorV2Config;
  memoryUsed:          boolean;
};

function buildSteps(intent: EnhancedIntent, availableTools: string[]): OrchestrationStep[] {
  const steps: OrchestrationStep[] = [];
  const hasKnowledge = availableTools.includes("knowledge.search");

  switch (intent.type) {
    case "quote_request":
      steps.push("Verificar disponibilidad en Base de Conocimiento");
      steps.push("Identificar productos/cantidades requeridas");
      if (hasKnowledge) steps.push("Buscar precios y stock en catálogo");
      steps.push("Preparar borrador de cotización");
      steps.push("Pedir datos faltantes si son necesarios");
      break;
    case "price_check":
      if (hasKnowledge) steps.push("Buscar precio en Base de Conocimiento");
      steps.push("Verificar si el precio está confirmado");
      steps.push("Generar respuesta con precio o indicar que se consulta");
      break;
    case "product_search":
      if (hasKnowledge) steps.push("Buscar productos disponibles en catálogo");
      steps.push("Filtrar por criterios mencionados por el contacto");
      steps.push("Presentar opciones relevantes");
      break;
    case "support_complaint":
      steps.push("Identificar el problema específico");
      steps.push("Buscar solución en Base de Conocimiento");
      steps.push("Evaluar si requiere escalamiento humano");
      steps.push("Generar respuesta empática con próximo paso");
      break;
    case "collections_payment":
      steps.push("Identificar deuda/cuota mencionada");
      steps.push("No proporcionar datos financieros sin confirmación humana");
      steps.push("Derivar a humano para gestión de cobro");
      break;
    case "scheduling":
      steps.push("Identificar tipo de agenda requerida");
      if (availableTools.includes("create_event")) steps.push("Verificar disponibilidad en calendario");
      steps.push("Proponer opciones de horario o derivar a humano");
      break;
    case "legal_sensitive":
      steps.push("Detectar tema sensible legal");
      steps.push("No responder automáticamente");
      steps.push("Derivar inmediatamente a responsable humano");
      break;
    case "angry_frustrated":
      steps.push("Reconocer frustración del contacto");
      steps.push("Disculparse brevemente");
      steps.push("Derivar a humano para resolución");
      break;
    case "greeting":
      steps.push("Responder saludo con bienvenida personalizada");
      steps.push("Preguntar en qué se puede ayudar");
      break;
    default:
      steps.push("Analizar mensaje del contacto");
      if (hasKnowledge) steps.push("Buscar información relevante");
      steps.push("Generar respuesta apropiada");
  }

  return steps.slice(0, 6); // max 6 steps
}

function calculateRisk(intent: EnhancedIntent, decisionConfidence: number): RiskLevel {
  if (
    intent.type === "legal_sensitive" ||
    intent.type === "angry_frustrated" ||
    intent.sensitivityFlags.includes("legal") ||
    intent.sensitivityFlags.includes("angry")
  ) return "high";

  if (
    intent.type === "collections_payment" ||
    intent.type === "support_complaint" ||
    intent.sensitivityFlags.includes("payment") ||
    decisionConfidence < 0.45
  ) return "medium";

  return "low";
}

function chooseSendPolicy(
  intent:      EnhancedIntent,
  risk:        RiskLevel,
  decision:    AssistantRoutingDecision | null,
  config:      OrchestratorV2Config,
): { policy: SendPolicy; reason?: string } {
  // Legal / angry → always handoff
  if (intent.type === "legal_sensitive" || intent.type === "angry_frustrated") {
    return { policy: "handoff_human", reason: "Tema sensible detectado." };
  }

  // Collections → always handoff
  if (intent.type === "collections_payment") {
    return { policy: "handoff_human", reason: "Gestión de cobro requiere humano." };
  }

  // High risk → always draft
  if (risk === "high") {
    return { policy: "create_draft", reason: "Riesgo alto detectado." };
  }

  // Low confidence → draft
  const confidence = decision?.confidence ?? 0;
  if (confidence < config.humanHandoffThreshold) {
    return { policy: "handoff_human", reason: "Confianza insuficiente para asistente." };
  }
  if (confidence < config.confidenceThreshold) {
    return { policy: "create_draft", reason: "Confianza moderada — revisar antes de enviar." };
  }

  // draft mode never auto-sends
  if (config.mode === "orchestrator_v2_draft") {
    return { policy: "create_draft" };
  }

  // auto mode: send only if low risk and above threshold
  if (config.mode === "orchestrator_v2_auto" && risk === "low") {
    return { policy: "send_auto" };
  }

  return { policy: "create_draft" };
}

export function buildPlan(input: PlannerInput): OrchestrationPlan {
  const { orchestrationRunId, mode, intent, decision, availableToolKeys, config, memoryUsed } = input;

  const tools = availableToolKeys.filter(
    (key) => !NOT_IMPLEMENTED_TOOLS.has(key),
  );
  const blockedTools = availableToolKeys.filter(
    (key) => NOT_IMPLEMENTED_TOOLS.has(key) || APPROVAL_REQUIRED_TOOLS.has(key),
  );

  const steps = buildSteps(intent, tools);
  const risk  = calculateRisk(intent, decision?.confidence ?? 0);

  const toolsRequired: string[] = [];
  if (intent.requiresKnowledge) toolsRequired.push("knowledge.search");
  if (intent.type === "scheduling" && tools.includes("create_event")) toolsRequired.push("create_event");
  if (intent.type === "quote_request" && tools.includes("quotes.create_draft")) toolsRequired.push("quotes.create_draft");

  const { policy, reason } = chooseSendPolicy(intent, risk, decision, config);

  return {
    orchestration_run_id:    orchestrationRunId,
    mode,
    detected_intent:         intent.type,
    intent_confidence:       intent.confidence,
    selected_assistant_id:   decision?.assistantId ?? "",
    selected_assistant_name: decision?.scores[0]?.name ?? "desconocido",
    switched_assistant:      decision?.switchedAssistant ?? false,
    steps,
    tools_required:          toolsRequired,
    tools_available:         tools,
    tools_blocked:           blockedTools,
    risk_level:              risk,
    send_policy:             policy,
    handoff_reason:          reason,
    memory_used:             memoryUsed,
    created_at:              new Date().toISOString(),
  };
}
