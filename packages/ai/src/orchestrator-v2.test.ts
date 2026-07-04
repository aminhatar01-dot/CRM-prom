import { describe, it, expect } from "vitest";
import {
  OrchestratorV2,
  DEFAULT_ORCHESTRATOR_CONFIG,
  type OrchestratorV2Config,
  type OrchestratorV2Input,
} from "./orchestrator-v2/index";
import { analyzeEnhancedIntent } from "./orchestrator-v2/intent-analyzer";
import { buildPlan } from "./orchestrator-v2/planner";
import { validateResponse } from "./orchestrator-v2/response-validator";
import { decideHandoff } from "./orchestrator-v2/handoff-decider";
import {
  extractMemoryFromMessage,
  buildMemoryContext,
} from "./orchestrator-v2/memory-manager";
import { routeAssistant, detectFunctionalIntent, type AssistantRoutingCandidate } from "./assistant-router";

// ─── Test fixtures ────────────────────────────────────────────────────────────

const BASE_CONFIG: OrchestratorV2Config = {
  ...DEFAULT_ORCHESTRATOR_CONFIG,
  mode:                  "orchestrator_v2_draft",
  memoryEnabled:         true,
  planningEnabled:       true,
  autoQaEnabled:         true,
  confidenceThreshold:   0.70,
  humanHandoffThreshold: 0.40,
};

const GENERAL_ASSISTANT: AssistantRoutingCandidate = {
  id:        "assistant-general",
  name:      "Asistente General",
  isDefault: true,
  priority:  50,
};

const SALES_ASSISTANT: AssistantRoutingCandidate = {
  id:           "assistant-sales",
  name:         "Asistente Ventas",
  primaryIntent: "sales",
  isDefault:    false,
  priority:     80,
  capabilities: { canAnswerPrices: true, canCreateQuotes: true },
};

const SUPPORT_ASSISTANT: AssistantRoutingCandidate = {
  id:           "assistant-support",
  name:         "Soporte",
  primaryIntent: "support",
  topics:       ["soporte", "reclamo", "problema"],
  isDefault:    false,
  priority:     80,
};

const COLLECTIONS_ASSISTANT: AssistantRoutingCandidate = {
  id:           "assistant-collections",
  name:         "Cobranza",
  primaryIntent: "collections",
  topics:       ["pago", "deuda", "cobro", "factura"],
  isDefault:    false,
  priority:     80,
};

function makeInput(
  message:      string,
  config?:      Partial<OrchestratorV2Config>,
  candidates?:  AssistantRoutingCandidate[],
): OrchestratorV2Input {
  return {
    aiContext: {
      organizationName: "TestOrg",
      assistant:        { organization_id: "org-1", name: "Test", prompt: ".", tone: "professional", fallback_message: "No puedo ayudarte.", active: true, auto_reply_enabled: false },
      messages:         [{ direction: "inbound", body: message, channel: "whatsapp", status: "delivered", created_at: new Date().toISOString() }],
    },
    candidates:      candidates ?? [GENERAL_ASSISTANT, SALES_ASSISTANT],
    channel:         "whatsapp",
    message,
    organizationId:  "org-123",
    conversationId:  "conv-456",
    contactId:       "contact-789",
    config:          { ...BASE_CONFIG, ...config },
  };
}

// ─── Intent analyzer ─────────────────────────────────────────────────────────

describe("Intent analyzer", () => {
  it("classifies greeting", () => {
    const result = analyzeEnhancedIntent("hola");
    expect(result.type).toBe("greeting");
    expect(result.confidence).toBeGreaterThan(0.9);
  });

  it("classifies quote request", () => {
    const result = analyzeEnhancedIntent("necesito cotizacion de 50 unidades de producto A");
    expect(result.type).toBe("quote_request");
  });

  it("classifies price check", () => {
    const result = analyzeEnhancedIntent("cuanto cuesta el producto X?");
    expect(result.type).toBe("price_check");
  });

  it("classifies support complaint", () => {
    const result = analyzeEnhancedIntent("tengo un problema con mi pedido, llego roto");
    expect(result.type).toBe("support_complaint");
    expect(result.sensitivityFlags).toContain("complaint");
  });

  it("classifies collections", () => {
    const result = analyzeEnhancedIntent("tengo una deuda vencida, como pago?");
    expect(result.type).toBe("collections_payment");
    expect(result.sensitivityFlags).toContain("payment");
  });

  it("classifies legal sensitive", () => {
    const result = analyzeEnhancedIntent("voy a hacer una denuncia legal");
    expect(result.type).toBe("legal_sensitive");
    expect(result.sensitivityFlags).toContain("legal");
  });

  it("classifies angry/frustrated", () => {
    const result = analyzeEnhancedIntent("esto es una porqueria, el servicio es harto malo");
    expect(result.type).toBe("angry_frustrated");
    expect(result.sensitivityFlags).toContain("angry");
  });

  it("marks requiresKnowledge for price_check", () => {
    const result = analyzeEnhancedIntent("cuanto sale el modelo 3?");
    expect(result.requiresKnowledge).toBe(true);
  });

  it("does not require knowledge for greeting", () => {
    const result = analyzeEnhancedIntent("hola");
    expect(result.requiresKnowledge).toBe(false);
  });

  it("marks isContinuation for short messages with prior context", () => {
    const result = analyzeEnhancedIntent(
      "alquilar",
      [{ direction: "outbound", body: "¿Qué operación buscás?" }],
    );
    expect(result.isContinuation).toBe(true);
  });
});

// ─── Planner ──────────────────────────────────────────────────────────────────

describe("Planner", () => {
  it("produces plan with steps for quote request", () => {
    const intent = analyzeEnhancedIntent("necesito cotizacion de 100 cajas");
    const plan = buildPlan({
      orchestrationRunId: "run-1",
      mode:               "orchestrator_v2_draft",
      intent,
      decision:           null,
      availableToolKeys:  ["knowledge.search", "quotes.create_draft"],
      config:             BASE_CONFIG,
      memoryUsed:         false,
    });
    expect(plan.steps.length).toBeGreaterThan(0);
    expect(plan.tools_required).toContain("knowledge.search");
    expect(["low", "medium"]).toContain(plan.risk_level);
  });

  it("high risk for legal intent", () => {
    const intent = analyzeEnhancedIntent("voy a hacer una denuncia legal");
    const plan = buildPlan({
      orchestrationRunId: "run-2",
      mode:               "orchestrator_v2_draft",
      intent,
      decision:           null,
      availableToolKeys:  [],
      config:             BASE_CONFIG,
      memoryUsed:         false,
    });
    expect(plan.risk_level).toBe("high");
    expect(plan.send_policy).toBe("handoff_human");
  });

  it("medium risk for collections/payment", () => {
    const intent = analyzeEnhancedIntent("cuando vence mi cuota?");
    const plan = buildPlan({
      orchestrationRunId: "run-3",
      mode:               "orchestrator_v2_draft",
      intent,
      decision:           null,
      availableToolKeys:  [],
      config:             BASE_CONFIG,
      memoryUsed:         false,
    });
    expect(["medium", "high"]).toContain(plan.risk_level);
  });

  it("blocks notImplemented tools", () => {
    const intent = analyzeEnhancedIntent("quiero ver mis campanas");
    const plan = buildPlan({
      orchestrationRunId: "run-4",
      mode:               "orchestrator_v2_draft",
      intent,
      decision:           null,
      availableToolKeys:  ["meta_ads.get_campaigns", "knowledge.search"],
      config:             BASE_CONFIG,
      memoryUsed:         false,
    });
    expect(plan.tools_blocked).toContain("meta_ads.get_campaigns");
    expect(plan.tools_available).not.toContain("meta_ads.get_campaigns");
  });

  it("draft mode never sets send_auto", () => {
    const intent = analyzeEnhancedIntent("hola");
    const plan = buildPlan({
      orchestrationRunId: "run-5",
      mode:               "orchestrator_v2_draft",
      intent,
      decision:           { assistantId: "a1", confidence: 0.95, detectedIntent: "greeting", reason: "", previousAssistantId: null, switchedAssistant: false, usedDefault: true, scores: [] },
      availableToolKeys:  [],
      config:             BASE_CONFIG,
      memoryUsed:         false,
    });
    expect(plan.send_policy).not.toBe("send_auto");
  });
});

// ─── Response validator ───────────────────────────────────────────────────────

describe("Response validator", () => {
  it("passes clean response with knowledge source", () => {
    const intent = analyzeEnhancedIntent("cuanto cuesta el producto X?");
    const result = validateResponse({
      reply:               "El producto X cuesta según nuestro catálogo actualizado.",
      intent,
      knowledgeSources:    [{ content: "Producto X - precio confirmado en catálogo", score: 0.85 }],
      knowledgeSufficient: true,
    });
    expect(result.passed).toBe(true);
  });

  it("flags hallucinated price when no knowledge source", () => {
    const intent = analyzeEnhancedIntent("cuanto cuesta el modelo Y?");
    const result = validateResponse({
      reply:               "El modelo Y cuesta $15,000 pesos.",
      intent,
      knowledgeSources:    [],
      knowledgeSufficient: false,
    });
    expect(result.flags).toContain("hallucinated_price");
    expect(result.score).toBeLessThan(0.7);
  });

  it("flags legal sensitive", () => {
    const intent = analyzeEnhancedIntent("voy a hacer una denuncia legal");
    const result = validateResponse({
      reply:               "Entiendo, podemos resolver esto internamente.",
      intent,
      knowledgeSources:    [],
      knowledgeSufficient: true,
    });
    expect(result.flags).toContain("policy_violation");
    expect(result.recommendation).toBe("block");
  });

  it("flags angry tone", () => {
    const intent = analyzeEnhancedIntent("son unos estafadores harto de esto");
    const result = validateResponse({
      reply:               "Lamentamos la situación.",
      intent,
      knowledgeSources:    [],
      knowledgeSufficient: true,
    });
    expect(result.flags).toContain("angry_tone_detected");
  });

  it("auto QA blocks price hallucination even if knowledge is absent", () => {
    const intent = analyzeEnhancedIntent("precio del servicio premium?");
    const result = validateResponse({
      reply:               "El servicio premium cuesta 500 dolares por mes.",
      intent,
      knowledgeSources:    [],
      knowledgeSufficient: false,
    });
    expect(result.flags).toContain("hallucinated_price");
    expect(result.recommendation).not.toBe("send");
  });
});

// ─── Handoff decider ──────────────────────────────────────────────────────────

describe("Handoff decider", () => {
  it("always handoffs for legal intent", () => {
    const intent = analyzeEnhancedIntent("voy a presentar una demanda");
    const plan = buildPlan({ orchestrationRunId: "x", mode: "orchestrator_v2_draft", intent, decision: null, availableToolKeys: [], config: BASE_CONFIG, memoryUsed: false });
    const validation = validateResponse({ reply: "ok", intent, knowledgeSources: [], knowledgeSufficient: true });
    const handoff = decideHandoff(plan, validation, intent, BASE_CONFIG);
    expect(handoff.policy).toBe("handoff_human");
    expect(handoff.blocked).toBe(true);
  });

  it("always handoffs for collections/payment", () => {
    const intent = analyzeEnhancedIntent("quiero pagar mi deuda");
    const plan = buildPlan({ orchestrationRunId: "x", mode: "orchestrator_v2_draft", intent, decision: null, availableToolKeys: [], config: BASE_CONFIG, memoryUsed: false });
    const validation = validateResponse({ reply: "ok", intent, knowledgeSources: [], knowledgeSufficient: true });
    const handoff = decideHandoff(plan, validation, intent, BASE_CONFIG);
    expect(handoff.policy).toBe("handoff_human");
  });

  it("creates draft for medium risk", () => {
    const intent = analyzeEnhancedIntent("tengo un problema con el pedido");
    const plan = buildPlan({ orchestrationRunId: "x", mode: "orchestrator_v2_draft", intent, decision: { assistantId: "a1", confidence: 0.75, detectedIntent: "support_complaint", reason: "", previousAssistantId: null, switchedAssistant: false, usedDefault: false, scores: [] }, availableToolKeys: [], config: BASE_CONFIG, memoryUsed: false });
    const validation = validateResponse({ reply: "Vemos tu caso.", intent, knowledgeSources: [], knowledgeSufficient: true });
    const handoff = decideHandoff(plan, validation, intent, BASE_CONFIG);
    expect(["create_draft", "handoff_human"]).toContain(handoff.policy);
  });

  it("draft mode never auto-sends", () => {
    const intent = analyzeEnhancedIntent("hola como estas");
    const plan = buildPlan({ orchestrationRunId: "x", mode: "orchestrator_v2_draft", intent, decision: { assistantId: "a1", confidence: 0.99, detectedIntent: "greeting", reason: "", previousAssistantId: null, switchedAssistant: false, usedDefault: true, scores: [] }, availableToolKeys: [], config: BASE_CONFIG, memoryUsed: false });
    const validation = validateResponse({ reply: "Hola!", intent, knowledgeSources: [], knowledgeSufficient: true });
    const handoff = decideHandoff(plan, validation, intent, BASE_CONFIG);
    expect(handoff.policy).not.toBe("send_auto");
  });
});

// ─── Memory manager ───────────────────────────────────────────────────────────

describe("Memory manager", () => {
  it("extracts commerce memory from quote request", () => {
    const intent = analyzeEnhancedIntent("necesito 50 cajas del producto A");
    const records = extractMemoryFromMessage("necesito 50 cajas del producto A", intent, "org-123", { conversationId: "conv-1" });
    expect(records.some((r) => r.memory_type === "commerce")).toBe(true);
  });

  it("extracts objection memory from complaint", () => {
    const intent = analyzeEnhancedIntent("tengo un reclamo, el producto llego roto");
    const records = extractMemoryFromMessage("tengo un reclamo, el producto llego roto", intent, "org-123");
    expect(records.some((r) => r.memory_type === "objection")).toBe(true);
  });

  it("never extracts secrets", () => {
    const intent = analyzeEnhancedIntent("mi password es 12345");
    const records = extractMemoryFromMessage("mi password es 12345", intent, "org-123");
    // Should return no records because contains secret
    expect(records.length).toBe(0);
  });

  it("all records have organization_id", () => {
    const intent = analyzeEnhancedIntent("quiero cotizacion de 10 unidades");
    const records = extractMemoryFromMessage("quiero cotizacion de 10 unidades", intent, "org-456");
    for (const record of records) {
      expect(record.organization_id).toBe("org-456");
    }
  });

  it("builds memory context from records", () => {
    const context = buildMemoryContext([
      { organization_id: "org-1", memory_type: "commerce", key: "last_quote", value: "50 cajas", confidence: 0.8, source: "ai_extracted" },
      { organization_id: "org-1", memory_type: "objection", key: "last_complaint", value: "pedido roto", confidence: 0.9, source: "ai_extracted" },
    ]);
    expect(context).toContain("Datos comerciales previos");
    expect(context).toContain("Objeciones");
  });

  it("memory is tenant-isolated by organization_id", () => {
    const intent = analyzeEnhancedIntent("cotizacion de 100 productos");
    const records1 = extractMemoryFromMessage("cotizacion de 100 productos", intent, "org-TENANT-1");
    const records2 = extractMemoryFromMessage("cotizacion de 100 productos", intent, "org-TENANT-2");
    expect(records1[0]?.organization_id).toBe("org-TENANT-1");
    expect(records2[0]?.organization_id).toBe("org-TENANT-2");
  });
});

// ─── OrchestratorV2 class ─────────────────────────────────────────────────────

describe("OrchestratorV2 class", () => {
  it("analyze returns plan and validation in draft mode", () => {
    const v2  = new OrchestratorV2();
    const out = v2.analyze(makeInput("hola buenos dias"));
    expect(out.plan).toBeDefined();
    expect(out.plan.mode).toBe("orchestrator_v2_draft");
    expect(out.orchestrationRunId).toBeTruthy();
    expect(out.selectedAssistantId).toBeTruthy();
  });

  it("selects SALES assistant for price check", () => {
    const v2  = new OrchestratorV2();
    const out = v2.analyze(makeInput("cuanto cuesta el modelo premium?", {}, [SALES_ASSISTANT, GENERAL_ASSISTANT]));
    expect(out.selectedAssistantId).toBe("assistant-sales");
  });

  it("selects SUPPORT assistant for complaint", () => {
    const v2  = new OrchestratorV2();
    const out = v2.analyze(makeInput("tengo un reclamo con mi pedido", {}, [GENERAL_ASSISTANT, SUPPORT_ASSISTANT, SALES_ASSISTANT]));
    expect(out.selectedAssistantId).toBe("assistant-support");
  });

  it("selects COLLECTIONS assistant for payment inquiry", () => {
    const v2  = new OrchestratorV2();
    const out = v2.analyze(makeInput("cuando vence mi cuota de pago?", {}, [GENERAL_ASSISTANT, COLLECTIONS_ASSISTANT]));
    expect(out.selectedAssistantId).toBe("assistant-collections");
  });

  it("legacy mode returns plan without breaking", () => {
    const v2  = new OrchestratorV2();
    const out = v2.analyze(makeInput("hola", { mode: "legacy_router" }));
    expect(out.plan.mode).toBe("legacy_router");
    expect(out.sendPolicy).toBe("create_draft");
  });

  it("legal intent forces handoff_human policy", () => {
    const v2  = new OrchestratorV2();
    const out = v2.analyze(makeInput("voy a hacer una denuncia legal contra ustedes"));
    expect(out.sendPolicy).toBe("handoff_human");
  });

  it("auto mode sends when low risk + high confidence + greeting", () => {
    const v2 = new OrchestratorV2();
    const autoConfig: OrchestratorV2Config = {
      ...BASE_CONFIG,
      mode:                  "orchestrator_v2_auto",
      confidenceThreshold:   0.50,
      humanHandoffThreshold: 0.30,
    };
    const out = v2.analyze(makeInput("hola", autoConfig, [
      { ...GENERAL_ASSISTANT, isDefault: true, priority: 100 },
    ]));
    // Greeting is low risk; if auto mode, should be send_auto or create_draft depending on confidence
    expect(["send_auto", "create_draft"]).toContain(out.sendPolicy);
  });

  it("does not expose secrets in memory records", () => {
    const v2  = new OrchestratorV2();
    const out = v2.analyze(makeInput("mi api_key es abc123secreto", { memoryEnabled: true }));
    const extras = out as unknown as { newMemoryRecords: Array<{ value: string }> };
    for (const record of extras.newMemoryRecords ?? []) {
      expect(record.value).not.toContain("abc123secreto");
    }
  });
});

// ─── Legacy router compatibility ─────────────────────────────────────────────

describe("Legacy router compatibility", () => {
  it("existing assistant-router.routeAssistant still works", () => {
    const decision = routeAssistant({
      candidates: [GENERAL_ASSISTANT, SALES_ASSISTANT],
      channel:    "whatsapp",
      message:    "cuanto cuesta?",
    });
    expect(decision).not.toBeNull();
    expect(decision?.assistantId).toBeTruthy();
  });

  it("existing detectFunctionalIntent still works", () => {
    expect(detectFunctionalIntent("cotizacion de 10 cajas")).toBe("quote");
    expect(detectFunctionalIntent("tengo un problema")).toBe("support");
  });
});
