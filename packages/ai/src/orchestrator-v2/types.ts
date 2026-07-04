/** Core types for AI Orchestrator v2 */

import type { AIContext } from "../assistant";
import type { AssistantRoutingCandidate } from "../assistant-router";

// ─── Mode ─────────────────────────────────────────────────────────────────────

export type OrchestrationMode =
  | "legacy_router"
  | "orchestrator_v2_draft"
  | "orchestrator_v2_auto";

// ─── Intent ───────────────────────────────────────────────────────────────────

export type EnhancedIntentType =
  | "greeting"
  | "general_inquiry"
  | "price_check"
  | "quote_request"
  | "product_search"
  | "scheduling"
  | "support_complaint"
  | "collections_payment"
  | "after_sales"
  | "sales"
  | "legal_sensitive"
  | "angry_frustrated"
  | "ambiguous";

export type EnhancedIntent = {
  type: EnhancedIntentType;
  confidence: number;
  latestMessage: string;
  sensitivityFlags: string[];  // e.g. ["payment", "complaint", "legal"]
  requiresKnowledge: boolean;
  isContinuation: boolean;
};

// ─── Plan ─────────────────────────────────────────────────────────────────────

export type RiskLevel = "low" | "medium" | "high";

export type SendPolicy =
  | "send_auto"
  | "create_draft"
  | "ask_clarification"
  | "handoff_human"
  | "block";

export type OrchestrationStep = string;

export type OrchestrationPlan = {
  orchestration_run_id:    string;
  mode:                    OrchestrationMode;
  detected_intent:         EnhancedIntentType;
  intent_confidence:       number;
  selected_assistant_id:   string;
  selected_assistant_name: string;
  switched_assistant:      boolean;
  steps:                   OrchestrationStep[];
  tools_required:          string[];
  tools_available:         string[];
  tools_blocked:           string[];   // notImplemented or missing approval
  risk_level:              RiskLevel;
  send_policy:             SendPolicy;
  handoff_reason?:         string;
  memory_used:             boolean;
  created_at:              string;
};

// ─── Validation ───────────────────────────────────────────────────────────────

export type ValidationFlag =
  | "hallucinated_price"
  | "hallucinated_stock"
  | "missing_knowledge"
  | "angry_tone_detected"
  | "payment_mentioned"
  | "legal_sensitive"
  | "uncertain_data"
  | "requires_human_approval"
  | "outside_whatsapp_window"
  | "policy_violation"
  | "no_answer_to_question";

export type ValidationResult = {
  passed:         boolean;
  score:          number;          // 0–1, higher = safer to send
  flags:          ValidationFlag[];
  recommendation: "send" | "draft" | "block" | "clarify";
  reasons:        string[];
};

// ─── Memory ───────────────────────────────────────────────────────────────────

export type MemoryType =
  | "preference"
  | "commerce"
  | "objection"
  | "interest"
  | "decision"
  | "tool_used"
  | "error"
  | "handoff"
  | "summary";

export type MemoryRecord = {
  id?:             string;
  organization_id: string;
  conversation_id?: string | null;
  contact_id?:     string | null;
  assistant_id?:   string | null;
  memory_type:     MemoryType;
  key:             string;
  value:           string;         // JSON-serialized, max 2000 chars
  confidence:      number;
  source:          "ai_extracted" | "user_confirmed" | "system";
  expires_at?:     string | null;
  created_at?:     string;
};

// ─── Orchestration context ────────────────────────────────────────────────────

export type OrchestratorV2Config = {
  mode:                   OrchestrationMode;
  supervisorEnabled:      boolean;
  memoryEnabled:          boolean;
  planningEnabled:        boolean;
  autoQaEnabled:          boolean;
  toolPlanningEnabled:    boolean;
  confidenceThreshold:    number;
  humanHandoffThreshold:  number;
  maxPlanSteps:           number;
  supervisorAssistantIds: string[];
};

export const DEFAULT_ORCHESTRATOR_CONFIG: OrchestratorV2Config = {
  mode:                   "legacy_router",
  supervisorEnabled:      false,
  memoryEnabled:          false,
  planningEnabled:        false,
  autoQaEnabled:          false,
  toolPlanningEnabled:    false,
  confidenceThreshold:    0.7,
  humanHandoffThreshold:  0.4,
  maxPlanSteps:           5,
  supervisorAssistantIds: [],
};

export type OrchestratorV2Input = {
  aiContext:            AIContext;
  candidates:           AssistantRoutingCandidate[];
  channel:              string;
  message:              string;
  conversationId?:      string | null;
  contactId?:           string | null;
  lastAssistantId?:     string | null;
  memoryRecords?:       MemoryRecord[];
  availableToolKeys?:   string[];
  organizationId:       string;
  config:               OrchestratorV2Config;
};

export type OrchestratorV2Output = {
  plan:             OrchestrationPlan;
  validation:       ValidationResult;
  sendPolicy:       SendPolicy;
  selectedAssistantId: string;
  generatedReply?:  string;          // only present if generateReply was called
  orchestrationRunId: string;
};
