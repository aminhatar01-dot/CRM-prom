/** Memory manager for Orchestrator v2 — pure logic, no DB access */

import type { MemoryRecord, MemoryType, EnhancedIntent } from "./types";

const SECRET_PATTERNS = [
  /password|contrase.a|clave secreta/i,
  /token|api.?key|secret/i,
  /numero de tarjeta|cvv|pin/i,
  /\b\d{16}\b/,  // card number pattern
];

function containsSecret(value: string): boolean {
  return SECRET_PATTERNS.some((pattern) => pattern.test(value));
}

function truncate(value: string, maxLength = 2000): string {
  return value.length > maxLength ? value.slice(0, maxLength) : value;
}

export type MemoryExtraction = {
  key:         string;
  value:       string;
  memory_type: MemoryType;
  confidence:  number;
};

/**
 * Extract memory records from a conversation message.
 * Purely heuristic — no AI calls. Returns safe, sanitized records.
 */
export function extractMemoryFromMessage(
  message:        string,
  intent:         EnhancedIntent,
  organizationId: string,
  options: {
    conversationId?: string | null;
    contactId?:      string | null;
    assistantId?:    string | null;
  } = {},
): MemoryRecord[] {
  const records: MemoryRecord[] = [];

  // Never extract secrets
  if (containsSecret(message)) return records;

  const now = new Date().toISOString();

  if (intent.type === "support_complaint") {
    records.push({
      organization_id: organizationId,
      conversation_id: options.conversationId,
      contact_id:      options.contactId,
      assistant_id:    options.assistantId,
      memory_type:     "objection",
      key:             "last_complaint",
      value:           truncate(message),
      confidence:      0.80,
      source:          "ai_extracted",
      expires_at:      new Date(Date.now() + 30 * 24 * 60 * 60 * 1000).toISOString(), // 30 days
      created_at:      now,
    });
  }

  if (intent.type === "quote_request") {
    records.push({
      organization_id: organizationId,
      conversation_id: options.conversationId,
      contact_id:      options.contactId,
      assistant_id:    options.assistantId,
      memory_type:     "commerce",
      key:             "last_quote_request",
      value:           truncate(message.slice(0, 500)),
      confidence:      0.75,
      source:          "ai_extracted",
      expires_at:      new Date(Date.now() + 7 * 24 * 60 * 60 * 1000).toISOString(), // 7 days
      created_at:      now,
    });
  }

  if (intent.sensitivityFlags.includes("payment")) {
    records.push({
      organization_id: organizationId,
      conversation_id: options.conversationId,
      contact_id:      options.contactId,
      memory_type:     "commerce",
      key:             "mentioned_payment",
      value:           "true",
      confidence:      0.90,
      source:          "ai_extracted",
      expires_at:      new Date(Date.now() + 14 * 24 * 60 * 60 * 1000).toISOString(),
      created_at:      now,
    });
  }

  if (intent.type === "angry_frustrated") {
    records.push({
      organization_id: organizationId,
      conversation_id: options.conversationId,
      contact_id:      options.contactId,
      memory_type:     "objection",
      key:             "expressed_frustration",
      value:           "true",
      confidence:      0.88,
      source:          "ai_extracted",
      expires_at:      new Date(Date.now() + 7 * 24 * 60 * 60 * 1000).toISOString(),
      created_at:      now,
    });
  }

  return records;
}

/**
 * Build context summary from memory records relevant to the current conversation.
 * Used to enrich the AI context before generating a reply.
 */
export function buildMemoryContext(records: MemoryRecord[]): string {
  if (records.length === 0) return "";

  const lines: string[] = [];

  const byType = new Map<MemoryType, MemoryRecord[]>();
  for (const record of records) {
    const list = byType.get(record.memory_type) ?? [];
    list.push(record);
    byType.set(record.memory_type, list);
  }

  if (byType.has("commerce")) {
    lines.push("Datos comerciales previos:");
    for (const record of byType.get("commerce")!) {
      lines.push(`  - ${record.key}: ${record.value}`);
    }
  }

  if (byType.has("objection")) {
    lines.push("Objeciones / quejas previas:");
    for (const record of byType.get("objection")!) {
      lines.push(`  - ${record.key}: ${record.value.slice(0, 200)}`);
    }
  }

  if (byType.has("preference")) {
    lines.push("Preferencias detectadas:");
    for (const record of byType.get("preference")!) {
      lines.push(`  - ${record.key}: ${record.value}`);
    }
  }

  if (byType.has("handoff")) {
    lines.push("Handoffs previos registrados.");
  }

  return lines.join("\n");
}

/**
 * Build a handoff memory record when a human handoff occurs.
 */
export function buildHandoffMemoryRecord(
  organizationId: string,
  reason:         string,
  options: {
    conversationId?: string | null;
    contactId?:      string | null;
    assistantId?:    string | null;
  } = {},
): MemoryRecord {
  return {
    organization_id: organizationId,
    conversation_id: options.conversationId,
    contact_id:      options.contactId,
    assistant_id:    options.assistantId,
    memory_type:     "handoff",
    key:             "last_handoff_reason",
    value:           truncate(reason, 500),
    confidence:      1.0,
    source:          "system",
    expires_at:      new Date(Date.now() + 30 * 24 * 60 * 60 * 1000).toISOString(),
    created_at:      new Date().toISOString(),
  };
}
