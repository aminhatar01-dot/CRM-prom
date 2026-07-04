/**
 * OrchestratorV2 — pure (no DB), composable supervisor.
 * DB interactions (memory persistence, run logging) live in the server-side runner.
 */

import { analyzeEnhancedIntent } from "./intent-analyzer";
import { buildPlan } from "./planner";
import { validateResponse } from "./response-validator";
import { decideHandoff } from "./handoff-decider";
import { buildMemoryContext, extractMemoryFromMessage } from "./memory-manager";
import { routeAssistant } from "../assistant-router";

import type {
  OrchestratorV2Input,
  OrchestratorV2Output,
  OrchestrationPlan,
  ValidationResult,
  MemoryRecord,
  OrchestratorV2Config,
  EnhancedIntent,
} from "./types";

export type { OrchestratorV2Config, OrchestratorV2Input, OrchestratorV2Output };
export { DEFAULT_ORCHESTRATOR_CONFIG } from "./types";

// Re-export subtypes that callers may need
export type { OrchestrationPlan, ValidationResult, MemoryRecord, EnhancedIntent };
export type { SendPolicy, OrchestrationMode, RiskLevel, MemoryType } from "./types";

export class OrchestratorV2 {
  /**
   * Run the full v2 pipeline.
   * Does NOT call OpenAI directly — that happens in the server-side runner.
   * Returns the plan + validation + handoff decision so the runner can act on them.
   */
  analyze(input: OrchestratorV2Input): OrchestratorV2Output {
    const {
      message,
      channel,
      candidates,
      lastAssistantId,
      memoryRecords = [],
      availableToolKeys = [],
      organizationId,
      config,
      aiContext,
      conversationId,
      contactId,
    } = input;

    const orchestrationRunId = crypto.randomUUID();

    // 1. Enhanced intent analysis
    const previousMessages = (aiContext.messages ?? []).slice(-10).map((m) => ({
      direction: m.direction,
      body:      m.body,
    }));
    const intent = analyzeEnhancedIntent(message, previousMessages);

    // 2. Assistant selection (uses existing routeAssistant for compatibility)
    const decision = routeAssistant({
      candidates,
      channel,
      message,
      lastAssistantId,
      isContinuation:              intent.isContinuation,
      relevantKnowledgeCategories: [],
    });

    // 3. Memory context injection
    const memoryContext = buildMemoryContext(memoryRecords);
    const memoryUsed   = memoryRecords.length > 0;

    // 4. Build plan
    const plan: OrchestrationPlan = buildPlan({
      orchestrationRunId,
      mode: config.mode,
      intent,
      decision,
      availableToolKeys,
      config,
      memoryUsed,
    });

    // 5. Extract new memory records (returned for the runner to persist)
    const newMemoryRecords: MemoryRecord[] = config.memoryEnabled
      ? extractMemoryFromMessage(message, intent, organizationId, {
          conversationId,
          contactId,
          assistantId: decision?.assistantId,
        })
      : [];

    // 6. Placeholder validation (real validation runs after AI generates reply)
    const preliminaryValidation: ValidationResult = {
      passed:         plan.risk_level !== "high",
      score:          plan.risk_level === "low" ? 0.85 : plan.risk_level === "medium" ? 0.60 : 0.25,
      flags:          [],
      recommendation: plan.risk_level === "low" ? "send" : plan.risk_level === "medium" ? "draft" : "block",
      reasons:        [],
    };

    // 7. Handoff decision (preliminary — refined after reply generation)
    const handoffDecision = decideHandoff(plan, preliminaryValidation, intent, config);
    const finalPlan = { ...plan, send_policy: handoffDecision.policy, handoff_reason: handoffDecision.reason };

    return {
      plan:                  finalPlan,
      validation:            preliminaryValidation,
      sendPolicy:            handoffDecision.policy,
      selectedAssistantId:   decision?.assistantId ?? "",
      orchestrationRunId,
      // Attach extras the runner needs (not in official type, attached as metadata)
      ...({
        intent,
        newMemoryRecords,
        memoryContext,
        decision,
      } as unknown as object),
    };
  }

  /**
   * Validate a generated reply against the intent + knowledge.
   * Called after the AI generates a reply to determine final send policy.
   */
  validateReply(
    reply:          string,
    intent:         EnhancedIntent,
    knowledgeSources: Array<{ content: string; score: number }>,
    knowledgeSufficient: boolean,
    // eslint-disable-next-line @typescript-eslint/no-unused-vars
    _config:        OrchestratorV2Config,
  ): ValidationResult {
    return validateResponse({
      reply,
      intent,
      knowledgeSources,
      knowledgeSufficient,
    });
  }

  /**
   * Finalize handoff decision after reply + validation are available.
   */
  finalizeHandoff(
    plan:       OrchestrationPlan,
    validation: ValidationResult,
    intent:     EnhancedIntent,
    config:     OrchestratorV2Config,
  ) {
    return decideHandoff(plan, validation, intent, config);
  }
}

export const orchestratorV2 = new OrchestratorV2();
