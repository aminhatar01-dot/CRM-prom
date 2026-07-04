/**
 * Server-side Orchestrator v2 runner.
 * Wraps OrchestratorV2 (pure) with: DB config fetch, memory read/write,
 * credit checks, AI call, run logging.
 *
 * The existing selectAssistantForConversation + AIOrchestrator.generateReply
 * are NOT replaced — this runner wraps them when v2 mode is active.
 */

import type { SupabaseClient } from "@supabase/supabase-js";
import {
  OrchestratorV2,
  DEFAULT_ORCHESTRATOR_CONFIG,
  type OrchestratorV2Config,
  type OrchestrationPlan,
  type ValidationResult,
  type MemoryRecord,
  type SendPolicy,
  type EnhancedIntent,
} from "@crm-pro-ai/ai/orchestrator-v2";
import { AIOrchestrator } from "@crm-pro-ai/ai/orchestrator";
import type { AIContext } from "@crm-pro-ai/ai/assistant";
import type { AssistantRoutingCandidate } from "@crm-pro-ai/ai/assistant-router";
import { getAIRuntimeConfig } from "./runtime";
import { checkCreditsOrThrow } from "./credits";

export { DEFAULT_ORCHESTRATOR_CONFIG };
export type { OrchestratorV2Config, OrchestrationPlan, ValidationResult, SendPolicy };

// ─── Config loader ─────────────────────────────────────────────────────────────

export async function getOrchestrationConfig(
  supabase:       SupabaseClient,
  organizationId: string,
): Promise<OrchestratorV2Config> {
  try {
    const { data } = await supabase
      .rpc("get_or_create_orchestration_config", { p_organization_id: organizationId })
      .single<{
        mode:                      string;
        supervisor_enabled:        boolean;
        memory_enabled:            boolean;
        planning_enabled:          boolean;
        auto_qa_enabled:           boolean;
        tool_planning_enabled:     boolean;
        confidence_threshold:      number;
        human_handoff_threshold:   number;
        max_plan_steps:            number;
        supervisor_assistant_ids:  string[];
      }>();

    if (!data) return DEFAULT_ORCHESTRATOR_CONFIG;

    return {
      mode:                   (data.mode as OrchestratorV2Config["mode"]) ?? "legacy_router",
      supervisorEnabled:      data.supervisor_enabled,
      memoryEnabled:          data.memory_enabled,
      planningEnabled:        data.planning_enabled,
      autoQaEnabled:          data.auto_qa_enabled,
      toolPlanningEnabled:    data.tool_planning_enabled,
      confidenceThreshold:    data.confidence_threshold,
      humanHandoffThreshold:  data.human_handoff_threshold,
      maxPlanSteps:           data.max_plan_steps,
      supervisorAssistantIds: data.supervisor_assistant_ids ?? [],
    };
  } catch {
    return DEFAULT_ORCHESTRATOR_CONFIG;
  }
}

// ─── Memory helpers ────────────────────────────────────────────────────────────

async function loadMemoryForConversation(
  supabase:       SupabaseClient,
  organizationId: string,
  conversationId: string,
  contactId?:     string | null,
): Promise<MemoryRecord[]> {
  try {
    const query = supabase
      .from("orchestration_memory")
      .select("id, organization_id, conversation_id, contact_id, assistant_id, memory_type, key, value, confidence, source, expires_at, created_at")
      .eq("organization_id", organizationId)
      .or(
        `conversation_id.eq.${conversationId}` +
        (contactId ? `,contact_id.eq.${contactId}` : ""),
      )
      .order("created_at", { ascending: false })
      .limit(50);

    const { data } = await query;
    const now = new Date().toISOString();
    return (data ?? []).filter(
      (record: MemoryRecord) => !record.expires_at || record.expires_at > now,
    ) as MemoryRecord[];
  } catch {
    return [];
  }
}

async function persistMemoryRecords(
  supabase: SupabaseClient,
  records:  MemoryRecord[],
): Promise<void> {
  if (records.length === 0) return;
  try {
    await supabase.from("orchestration_memory").insert(
      records.map((record) => ({
        organization_id: record.organization_id,
        conversation_id: record.conversation_id ?? null,
        contact_id:      record.contact_id ?? null,
        assistant_id:    record.assistant_id ?? null,
        memory_type:     record.memory_type,
        key:             record.key,
        value:           record.value,
        confidence:      record.confidence,
        source:          record.source,
        expires_at:      record.expires_at ?? null,
      })),
    );
  } catch {
    // Non-fatal — memory persistence failure must not interrupt the main flow
  }
}

async function logOrchestrationRun(
  supabase:    SupabaseClient,
  plan:        OrchestrationPlan,
  validation:  ValidationResult,
  sendPolicy:  SendPolicy,
  extras: {
    organizationId:  string;
    conversationId?: string | null;
    aiLogId?:        string | null;
    promptTokens?:   number;
    completionTokens?: number;
  },
): Promise<void> {
  try {
    await supabase.from("orchestration_runs").insert({
      id:                    plan.orchestration_run_id,
      organization_id:       extras.organizationId,
      conversation_id:       extras.conversationId ?? null,
      ai_log_id:             extras.aiLogId ?? null,
      assistant_id:          plan.selected_assistant_id || null,
      mode:                  plan.mode,
      detected_intent:       plan.detected_intent,
      intent_confidence:     plan.intent_confidence,
      selected_assistant_name: plan.selected_assistant_name,
      switched_assistant:    plan.switched_assistant,
      plan_steps_count:      plan.steps.length,
      tools_considered:      plan.tools_available,
      tools_used:            plan.tools_required,
      risk_level:            plan.risk_level,
      validation_passed:     validation.passed,
      validation_score:      validation.score,
      validation_flags:      validation.flags,
      send_policy:           sendPolicy,
      handoff_reason:        plan.handoff_reason ?? null,
      prompt_tokens:         extras.promptTokens ?? 0,
      completion_tokens:     extras.completionTokens ?? 0,
    });
  } catch {
    // Non-fatal
  }
}

// ─── Main runner ───────────────────────────────────────────────────────────────

export type OrchestratorV2RunResult = {
  output:          string;
  sendPolicy:      SendPolicy;
  plan:            OrchestrationPlan;
  validation:      ValidationResult;
  mode:            string;
  orchestrationRunId: string;
  selectedAssistantId: string;
};

export async function runOrchestratorV2({
  supabase,
  aiContext,
  candidates,
  channel,
  message,
  organizationId,
  conversationId,
  contactId,
  lastAssistantId,
  availableToolKeys = [],
  aiLogId,
}: {
  supabase:           SupabaseClient;
  aiContext:          AIContext;
  candidates:         AssistantRoutingCandidate[];
  channel:            string;
  message:            string;
  organizationId:     string;
  conversationId?:    string | null;
  contactId?:         string | null;
  lastAssistantId?:   string | null;
  availableToolKeys?: string[];
  aiLogId?:           string | null;
}): Promise<OrchestratorV2RunResult> {
  const config = await getOrchestrationConfig(supabase, organizationId);

  // Load memory if enabled
  const memoryRecords = config.memoryEnabled && conversationId
    ? await loadMemoryForConversation(supabase, organizationId, conversationId, contactId)
    : [];

  // Run analysis pipeline
  const v2 = new OrchestratorV2();
  const analysisOutput = v2.analyze({
    aiContext,
    candidates,
    channel,
    message,
    conversationId,
    contactId,
    lastAssistantId,
    memoryRecords,
    availableToolKeys,
    organizationId,
    config,
  });

  // The analyze() result carries extras attached as unknown
  const extras = analysisOutput as unknown as {
    intent:           EnhancedIntent;
    newMemoryRecords: MemoryRecord[];
    memoryContext:    string;
  };

  // Pre-flight: if hard-blocked, return early without calling OpenAI
  if (
    analysisOutput.sendPolicy === "handoff_human" &&
    analysisOutput.plan.risk_level === "high"
  ) {
    const hardBlockReply = buildHandoffReply(analysisOutput.plan.handoff_reason);
    await persistMemoryRecords(supabase, extras.newMemoryRecords);
    await logOrchestrationRun(supabase, analysisOutput.plan, analysisOutput.validation, "handoff_human", {
      organizationId,
      conversationId,
      aiLogId,
    });
    return {
      output:              hardBlockReply,
      sendPolicy:          "handoff_human",
      plan:                analysisOutput.plan,
      validation:          analysisOutput.validation,
      mode:                config.mode,
      orchestrationRunId:  analysisOutput.orchestrationRunId,
      selectedAssistantId: analysisOutput.selectedAssistantId,
    };
  }

  // Check credits before calling OpenAI
  await checkCreditsOrThrow(supabase, organizationId, "openai");

  // Generate reply via existing AIOrchestrator (legacy-compatible)
  const runtimeConfig = getAIRuntimeConfig();
  const orchestrator = new AIOrchestrator(runtimeConfig);
  const result = await orchestrator.generateReply(aiContext);

  // Post-generation validation
  const finalValidation: ValidationResult = config.autoQaEnabled
    ? v2.validateReply(
        result.output,
        extras.intent,
        aiContext.knowledge ?? [],
        result.knowledgeSufficient,
        config,
      )
    : { passed: true, score: 0.8, flags: [], recommendation: "send", reasons: [] };

  // Finalize handoff decision with real reply + validation
  const finalHandoff = v2.finalizeHandoff(
    analysisOutput.plan,
    finalValidation,
    extras.intent,
    config,
  );

  const finalPlan: OrchestrationPlan = {
    ...analysisOutput.plan,
    send_policy:    finalHandoff.policy,
    handoff_reason: finalHandoff.reason,
  };

  // Persist memory + log run (non-fatal)
  await persistMemoryRecords(supabase, extras.newMemoryRecords);
  await logOrchestrationRun(supabase, finalPlan, finalValidation, finalHandoff.policy, {
    organizationId,
    conversationId,
    aiLogId,
    promptTokens:     result.usage.inputTokens ?? 0,
    completionTokens: result.usage.outputTokens ?? 0,
  });

  return {
    output:              result.output,
    sendPolicy:          finalHandoff.policy,
    plan:                finalPlan,
    validation:          finalValidation,
    mode:                config.mode,
    orchestrationRunId:  analysisOutput.orchestrationRunId,
    selectedAssistantId: analysisOutput.selectedAssistantId,
  };
}

function buildHandoffReply(reason?: string): string {
  if (reason?.includes("legal")) {
    return "Te estoy comunicando con un miembro del equipo para que te atienda directamente.";
  }
  if (reason?.includes("frustrad") || reason?.includes("enojad")) {
    return "Entiendo tu frustración. Voy a pasar tu consulta a una persona del equipo ahora mismo.";
  }
  if (reason?.includes("cobro") || reason?.includes("pago")) {
    return "Para temas de pago o cobro necesito derivarte con un responsable del equipo.";
  }
  return "Voy a derivar tu consulta con una persona del equipo para darte una respuesta precisa.";
}
