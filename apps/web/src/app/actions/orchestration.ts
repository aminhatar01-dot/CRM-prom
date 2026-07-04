"use server";

import { revalidatePath } from "next/cache";
import { requireUser } from "@/lib/auth";
import { getActiveOrganization } from "@/lib/organization";
import { roleCapabilities } from "@/lib/permissions/roles";
import { redirect } from "next/navigation";
import type { OrchestratorV2Config } from "@/lib/ai/orchestrator-v2-runner";

export type OrchestrationConfigRow = {
  id:                       string;
  organization_id:          string;
  mode:                     string;
  supervisor_enabled:       boolean;
  memory_enabled:           boolean;
  planning_enabled:         boolean;
  auto_qa_enabled:          boolean;
  tool_planning_enabled:    boolean;
  confidence_threshold:     number;
  human_handoff_threshold:  number;
  max_plan_steps:           number;
  supervisor_assistant_ids: string[];
  created_at:               string;
  updated_at:               string;
};

const VALID_MODES = ["legacy_router", "orchestrator_v2_draft", "orchestrator_v2_auto"] as const;

export async function getOrchestrationConfigAction(): Promise<OrchestrationConfigRow | null> {
  const { supabase, user } = await requireUser();
  const org = await getActiveOrganization(supabase, user);

  const { data } = await supabase
    .rpc("get_or_create_orchestration_config", { p_organization_id: org.id })
    .single<OrchestrationConfigRow>();

  return data ?? null;
}

export async function updateOrchestrationModeAction(formData: FormData) {
  const { supabase, user } = await requireUser();
  const org = await getActiveOrganization(supabase, user);
  const capabilities = roleCapabilities(org.role);
  if (!capabilities.manageSettings) redirect("/dashboard");

  const mode = formData.get("mode") as string;
  if (!VALID_MODES.includes(mode as typeof VALID_MODES[number])) {
    throw new Error("Modo de orquestación inválido.");
  }

  // Safety guard: never activate orchestrator_v2_auto globally without explicit confirmation
  if (mode === "orchestrator_v2_auto") {
    const confirm = formData.get("confirm_auto");
    if (confirm !== "CONFIRMAR_AUTO") {
      throw new Error("Para activar modo automático debe confirmar con 'CONFIRMAR_AUTO'.");
    }
  }

  await supabase
    .from("orchestration_configs")
    .update({ mode, updated_at: new Date().toISOString() })
    .eq("organization_id", org.id);

  revalidatePath("/settings/orchestration");
}

export async function updateOrchestrationFeaturesAction(formData: FormData) {
  const { supabase, user } = await requireUser();
  const org = await getActiveOrganization(supabase, user);
  const capabilities = roleCapabilities(org.role);
  if (!capabilities.manageSettings) redirect("/dashboard");

  const update: Partial<OrchestrationConfigRow> = {
    supervisor_enabled:    formData.get("supervisor_enabled") === "true",
    memory_enabled:        formData.get("memory_enabled") === "true",
    planning_enabled:      formData.get("planning_enabled") === "true",
    auto_qa_enabled:       formData.get("auto_qa_enabled") === "true",
    tool_planning_enabled: formData.get("tool_planning_enabled") === "true",
    updated_at:            new Date().toISOString(),
  };

  const confidenceRaw = parseFloat(formData.get("confidence_threshold") as string);
  if (!isNaN(confidenceRaw) && confidenceRaw >= 0 && confidenceRaw <= 1) {
    update.confidence_threshold = confidenceRaw;
  }

  const handoffRaw = parseFloat(formData.get("human_handoff_threshold") as string);
  if (!isNaN(handoffRaw) && handoffRaw >= 0 && handoffRaw <= 1) {
    update.human_handoff_threshold = handoffRaw;
  }

  await supabase
    .from("orchestration_configs")
    .update(update)
    .eq("organization_id", org.id);

  revalidatePath("/settings/orchestration");
}

export async function getOrchestrationRunsAction(opts?: { limit?: number; conversationId?: string }) {
  const { supabase, user } = await requireUser();
  const org = await getActiveOrganization(supabase, user);
  const capabilities = roleCapabilities(org.role);
  if (!capabilities.manageSettings) redirect("/dashboard");

  let query = supabase
    .from("orchestration_runs")
    .select("id, mode, detected_intent, intent_confidence, selected_assistant_name, switched_assistant, risk_level, validation_passed, validation_score, send_policy, handoff_reason, prompt_tokens, completion_tokens, created_at")
    .eq("organization_id", org.id)
    .order("created_at", { ascending: false })
    .limit(opts?.limit ?? 50);

  if (opts?.conversationId) {
    query = query.eq("conversation_id", opts.conversationId);
  }

  const { data } = await query;
  return data ?? [];
}

export async function getOrchestrationConfigForUI(): Promise<{
  config: OrchestratorV2Config;
  row:    OrchestrationConfigRow | null;
}> {
  const { supabase, user } = await requireUser();
  const org = await getActiveOrganization(supabase, user);

  const { getOrchestrationConfig } = await import("@/lib/ai/orchestrator-v2-runner");
  const config = await getOrchestrationConfig(supabase, org.id);
  const row = await getOrchestrationConfigAction();

  return { config, row };
}
