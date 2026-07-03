"use server";

import { revalidatePath } from "next/cache";
import { requireUser } from "@/lib/auth";
import { createAdminClient } from "@/lib/supabase/admin";

export type SystemIncident = {
  id: string;
  title: string;
  message: string;
  status: string;
  severity: string;
  affected_services: string[];
  is_public: boolean;
  organization_id: string | null;
  started_at: string;
  resolved_at: string | null;
  created_at: string;
  updated_at: string;
};

export type InternalAlert = {
  id: string;
  organization_id: string | null;
  alert_type: string;
  severity: string;
  title: string;
  message: string;
  metadata: Record<string, unknown>;
  resolved: boolean;
  resolved_at: string | null;
  created_at: string;
};

const VALID_INCIDENT_STATUSES  = ["investigating", "identified", "monitoring", "resolved"] as const;
const VALID_INCIDENT_SEVERITIES = ["minor", "major", "critical"] as const;

// ─── Client reads ─────────────────────────────────────────────────────────────

export async function getPublicIncidents(): Promise<SystemIncident[]> {
  const { supabase } = await requireUser();
  const { data } = await supabase
    .from("system_incidents")
    .select("id, title, message, status, severity, affected_services, is_public, organization_id, started_at, resolved_at, created_at, updated_at")
    .eq("is_public", true)
    .order("started_at", { ascending: false })
    .limit(20);
  return (data ?? []) as SystemIncident[];
}

// ─── Admin: CRUD incidents ────────────────────────────────────────────────────

export async function adminGetIncidents(includeResolved = false): Promise<SystemIncident[]> {
  const { requireSuperAdmin } = await import("@/lib/admin/auth");
  await requireSuperAdmin();
  const admin = createAdminClient();

  let q = admin
    .from("system_incidents")
    .select("id, title, message, status, severity, affected_services, is_public, organization_id, started_at, resolved_at, created_at, updated_at")
    .order("started_at", { ascending: false })
    .limit(100);

  if (!includeResolved) q = q.neq("status", "resolved");

  const { data } = await q;
  return (data ?? []) as SystemIncident[];
}

export async function adminCreateIncident(formData: FormData) {
  const { requireSuperAdmin } = await import("@/lib/admin/auth");
  const { user } = await requireSuperAdmin();
  const admin = createAdminClient();

  const title    = (formData.get("title") as string)?.trim();
  const message  = (formData.get("message") as string)?.trim();
  const status   = (formData.get("status") as string)   ?? "investigating";
  const severity = (formData.get("severity") as string) ?? "minor";
  const services = (formData.get("affected_services") as string ?? "")
    .split(",").map((s) => s.trim()).filter(Boolean);
  const isPublic = formData.get("is_public") !== "false";

  if (!title || !message) throw new Error("Título y mensaje requeridos.");
  if (!VALID_INCIDENT_STATUSES.includes(status as typeof VALID_INCIDENT_STATUSES[number]))   throw new Error("Estado inválido.");
  if (!VALID_INCIDENT_SEVERITIES.includes(severity as typeof VALID_INCIDENT_SEVERITIES[number])) throw new Error("Severidad inválida.");

  const { error } = await admin.from("system_incidents").insert({
    title:             title.slice(0, 200),
    message:           message.slice(0, 2000),
    status,
    severity,
    affected_services: services,
    is_public:         isPublic,
    created_by:        user.id,
  });

  if (error) throw new Error(error.message);
  revalidatePath("/admin/system");
}

export async function adminUpdateIncident(formData: FormData) {
  const { requireSuperAdmin } = await import("@/lib/admin/auth");
  await requireSuperAdmin();
  const admin = createAdminClient();

  const incidentId = formData.get("incident_id") as string;
  const status     = formData.get("status")  as string | null;
  const message    = (formData.get("message") as string | null)?.trim();

  if (!incidentId) throw new Error("incident_id requerido.");

  const update: Record<string, unknown> = { updated_at: new Date().toISOString() };
  if (status)  update.status = status;
  if (message) update.message = message.slice(0, 2000);
  if (status === "resolved") update.resolved_at = new Date().toISOString();

  await admin.from("system_incidents").update(update).eq("id", incidentId);
  revalidatePath("/admin/system");
}

// ─── Admin: internal alerts ───────────────────────────────────────────────────

export async function adminGetAlerts(unresolvedOnly = true): Promise<InternalAlert[]> {
  const { requireSuperAdmin } = await import("@/lib/admin/auth");
  await requireSuperAdmin();
  const admin = createAdminClient();

  let q = admin
    .from("internal_alerts")
    .select("id, organization_id, alert_type, severity, title, message, metadata, resolved, resolved_at, created_at")
    .order("created_at", { ascending: false })
    .limit(100);

  if (unresolvedOnly) q = q.eq("resolved", false);

  const { data } = await q;
  return (data ?? []) as InternalAlert[];
}

export async function adminResolveAlert(formData: FormData) {
  const { requireSuperAdmin } = await import("@/lib/admin/auth");
  await requireSuperAdmin();
  const admin = createAdminClient();

  const alertId = formData.get("alert_id") as string;
  if (!alertId) throw new Error("alert_id requerido.");

  await admin.from("internal_alerts")
    .update({ resolved: true, resolved_at: new Date().toISOString() })
    .eq("id", alertId);

  revalidatePath("/admin/system");
}

// ─── System: create internal alert (called by server processes) ───────────────

export async function createInternalAlert(opts: {
  alertType: string;
  severity?: "info" | "warning" | "error" | "critical";
  title: string;
  message: string;
  organizationId?: string;
  metadata?: Record<string, unknown>;
}): Promise<void> {
  try {
    const admin = createAdminClient();
    await admin.from("internal_alerts").insert({
      organization_id: opts.organizationId ?? null,
      alert_type:      opts.alertType,
      severity:        opts.severity ?? "warning",
      title:           opts.title.slice(0, 200),
      message:         opts.message.slice(0, 1000),
      metadata:        opts.metadata ?? {},
    });
  } catch {
    // Non-fatal — alerting must not break the main flow
  }
}

// ─── Admin: event logs viewer ─────────────────────────────────────────────────

export async function adminGetEventLogs(opts?: {
  severity?: string;
  source?: string;
  limit?: number;
}) {
  const { requireSuperAdmin } = await import("@/lib/admin/auth");
  await requireSuperAdmin();
  const admin = createAdminClient();

  let q = admin
    .from("event_logs")
    .select("id, organization_id, source, event_type, severity, message, entity_type, entity_id, created_at, metadata")
    .order("created_at", { ascending: false })
    .limit(opts?.limit ?? 50);

  if (opts?.severity) q = q.eq("severity", opts.severity);
  if (opts?.source)   q = q.eq("source", opts.source);

  const { data } = await q;
  return (data ?? []).map((log) => ({
    ...log,
    metadata: sanitizeMetadata(log.metadata as Record<string, unknown>),
  }));
}

function sanitizeMetadata(meta: Record<string, unknown>): Record<string, unknown> {
  const SECRET_KEYS = new Set(["password", "token", "secret", "key", "credential", "api_key", "access_token", "refresh_token", "private_key"]);
  const out: Record<string, unknown> = {};
  for (const [k, v] of Object.entries(meta ?? {})) {
    out[k] = SECRET_KEYS.has(k.toLowerCase()) ? "[redacted]" : v;
  }
  return out;
}
