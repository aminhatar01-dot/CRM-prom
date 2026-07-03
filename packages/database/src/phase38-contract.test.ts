import { describe, it, expect } from "vitest";
import { readFileSync } from "fs";
import { resolve } from "path";

const root = resolve(__dirname, "../../../");

function readFile(rel: string) {
  return readFileSync(resolve(root, rel), "utf-8");
}

// ─── Migration ────────────────────────────────────────────────────────────────

describe("Phase 38 migration", () => {
  const sql = readFile("supabase/migrations/20260703100000_phase_38_operations_support_monitoring.sql");

  it("creates support_tickets table", () => {
    expect(sql).toContain("CREATE TABLE IF NOT EXISTS public.support_tickets");
  });

  it("support_tickets has required columns", () => {
    expect(sql).toContain("organization_id");
    expect(sql).toContain("created_by");
    expect(sql).toContain("subject");
    expect(sql).toContain("category");
    expect(sql).toContain("status");
    expect(sql).toContain("priority");
  });

  it("support_tickets has RLS enabled", () => {
    expect(sql).toContain("ALTER TABLE public.support_tickets ENABLE ROW LEVEL SECURITY");
  });

  it("support_tickets org select policy uses is_org_member", () => {
    expect(sql).toContain("support_tickets_org_select");
    expect(sql).toContain("is_org_member(organization_id)");
  });

  it("creates support_ticket_messages table", () => {
    expect(sql).toContain("CREATE TABLE IF NOT EXISTS public.support_ticket_messages");
  });

  it("support_ticket_messages has author_role and is_internal columns", () => {
    expect(sql).toContain("author_role");
    expect(sql).toContain("is_internal");
  });

  it("ticket_messages user select policy blocks internal notes from users", () => {
    expect(sql).toContain("is_internal = false");
  });

  it("creates system_incidents table", () => {
    expect(sql).toContain("CREATE TABLE IF NOT EXISTS public.system_incidents");
  });

  it("system_incidents has status and severity columns", () => {
    expect(sql).toContain("investigating");
    expect(sql).toContain("minor");
    expect(sql).toContain("affected_services");
  });

  it("system_incidents has public read policy", () => {
    expect(sql).toContain("incidents_authenticated_read");
    expect(sql).toContain("is_public = true");
  });

  it("creates internal_alerts table", () => {
    expect(sql).toContain("CREATE TABLE IF NOT EXISTS public.internal_alerts");
  });

  it("internal_alerts has alert_type and severity", () => {
    expect(sql).toContain("alert_type");
    expect(sql).toContain("resolved");
  });

  it("internal_alerts has no user SELECT policy (admin-only)", () => {
    expect(sql).not.toContain("internal_alerts_user_select");
    expect(sql).not.toContain("ON public.internal_alerts\n  FOR SELECT");
  });
});

// ─── Support actions ──────────────────────────────────────────────────────────

describe("Support server actions (apps/web/src/app/actions/support.ts)", () => {
  const src = readFile("apps/web/src/app/actions/support.ts");

  it("is a server action file", () => {
    expect(src).toMatch(/^"use server"/);
  });

  it("exports createSupportTicket", () => {
    expect(src).toContain("export async function createSupportTicket");
  });

  it("exports getMyTickets", () => {
    expect(src).toContain("export async function getMyTickets");
  });

  it("exports addTicketMessage", () => {
    expect(src).toContain("export async function addTicketMessage");
  });

  it("exports adminGetAllTickets", () => {
    expect(src).toContain("export async function adminGetAllTickets");
  });

  it("exports adminUpdateTicket", () => {
    expect(src).toContain("export async function adminUpdateTicket");
  });

  it("exports adminReplyTicket", () => {
    expect(src).toContain("export async function adminReplyTicket");
  });

  it("createSupportTicket validates category", () => {
    expect(src).toContain("VALID_CATEGORIES");
  });

  it("user reads use user supabase client (not adminClient for reads)", () => {
    expect(src).toContain("const { supabase, user } = await requireUser()");
    // reads use supabase, not adminSupabase for getMyTickets
    const getMyTicketsFn = src.slice(src.indexOf("export async function getMyTickets"), src.indexOf("export async function getTicketDetail"));
    expect(getMyTicketsFn).not.toContain("createAdminClient");
  });

  it("admin functions require super_admin", () => {
    expect(src).toContain("requireSuperAdmin");
  });

  it("internal notes are blocked from user insert", () => {
    expect(src).toContain("author_role: \"user\"");
  });

  it("does not expose secrets", () => {
    expect(src).not.toContain("SUPABASE_SERVICE_ROLE_KEY");
    expect(src).not.toContain("OPENAI_API_KEY");
  });

  it("multi-tenant: all queries filter by organization_id", () => {
    expect(src).toContain("eq(\"organization_id\", org.id)");
  });
});

// ─── Monitoring actions ───────────────────────────────────────────────────────

describe("Monitoring server actions (apps/web/src/app/actions/monitoring.ts)", () => {
  const src = readFile("apps/web/src/app/actions/monitoring.ts");

  it("is a server action file", () => {
    expect(src).toMatch(/^"use server"/);
  });

  it("exports getPublicIncidents", () => {
    expect(src).toContain("export async function getPublicIncidents");
  });

  it("exports adminCreateIncident", () => {
    expect(src).toContain("export async function adminCreateIncident");
  });

  it("exports adminUpdateIncident", () => {
    expect(src).toContain("export async function adminUpdateIncident");
  });

  it("exports adminGetAlerts", () => {
    expect(src).toContain("export async function adminGetAlerts");
  });

  it("exports adminResolveAlert", () => {
    expect(src).toContain("export async function adminResolveAlert");
  });

  it("exports createInternalAlert", () => {
    expect(src).toContain("export async function createInternalAlert");
  });

  it("exports adminGetEventLogs", () => {
    expect(src).toContain("export async function adminGetEventLogs");
  });

  it("getPublicIncidents uses user supabase client for reads", () => {
    const fn = src.slice(src.indexOf("export async function getPublicIncidents"), src.indexOf("export async function adminGetIncidents"));
    expect(fn).not.toContain("createAdminClient");
  });

  it("event logs sanitize metadata secrets", () => {
    expect(src).toContain("sanitizeMetadata");
    expect(src).toContain("[redacted]");
  });

  it("createInternalAlert is non-fatal (try/catch)", () => {
    const fn = src.slice(src.indexOf("export async function createInternalAlert"), src.indexOf("export async function adminGetEventLogs"));
    expect(fn).toContain("} catch {");
  });

  it("admin functions require super_admin", () => {
    expect(src).toContain("requireSuperAdmin");
  });

  it("does not expose secrets in source", () => {
    expect(src).not.toContain("SUPABASE_SERVICE_ROLE_KEY");
  });
});

// ─── Operations runtime fix ───────────────────────────────────────────────────

describe("Operations action runtime fix (apps/web/src/app/actions/operations.ts)", () => {
  const src = readFile("apps/web/src/app/actions/operations.ts");

  it("getOperationsDashboard uses user supabase for reads", () => {
    const fn = src.slice(
      src.indexOf("export async function getOperationsDashboard"),
      src.indexOf("export async function getSystemEventLogs"),
    );
    expect(fn).toContain("getJobQueueStats(supabase,");
    expect(fn).toContain("listDeadLetterJobs(supabase,");
    expect(fn).toContain("getExtendedHealthStatus(supabase)");
    expect(fn).not.toContain("createAdminClient()");
  });

  it("getSystemEventLogs uses user supabase for reads", () => {
    const fn = src.slice(
      src.indexOf("export async function getSystemEventLogs"),
      src.indexOf("export async function retryDeadLetterJobAction"),
    );
    expect(fn).not.toContain("createAdminClient()");
  });
});

// ─── Support page ─────────────────────────────────────────────────────────────

describe("Settings support page", () => {
  const src = readFile("apps/web/src/app/(crm)/settings/support/page.tsx");

  it("support page exists", () => {
    expect(src).toContain("SupportPage");
  });

  it("uses createSupportTicket action", () => {
    expect(src).toContain("createSupportTicket");
  });

  it("uses getMyTickets", () => {
    expect(src).toContain("getMyTickets");
  });

  it("shows category labels", () => {
    expect(src).toContain("CATEGORY_LABELS");
  });

  it("shows status colors", () => {
    expect(src).toContain("STATUS_COLORS");
  });

  it("does not use createAdminClient in render", () => {
    expect(src).not.toContain("createAdminClient");
  });
});

// ─── Admin support page ───────────────────────────────────────────────────────

describe("Admin support page", () => {
  const src = readFile("apps/web/src/app/admin/support/page.tsx");

  it("admin support page exists", () => {
    expect(src).toContain("AdminSupportPage");
  });

  it("uses adminGetAllTickets", () => {
    expect(src).toContain("adminGetAllTickets");
  });

  it("uses adminUpdateTicket", () => {
    expect(src).toContain("adminUpdateTicket");
  });

  it("uses adminReplyTicket", () => {
    expect(src).toContain("adminReplyTicket");
  });

  it("shows internal note option", () => {
    expect(src).toContain("is_internal");
  });
});

// ─── Admin system page with incidents ────────────────────────────────────────

describe("Admin system page", () => {
  const src = readFile("apps/web/src/app/admin/system/page.tsx");

  it("uses adminGetIncidents", () => {
    expect(src).toContain("adminGetIncidents");
  });

  it("uses adminGetAlerts", () => {
    expect(src).toContain("adminGetAlerts");
  });

  it("admin can create incident", () => {
    expect(src).toContain("adminCreateIncident");
  });

  it("admin can update incident", () => {
    expect(src).toContain("adminUpdateIncident");
  });

  it("includes maintenance checklist", () => {
    expect(src).toContain("Mantenimiento");
    expect(src).toContain("db:push");
  });
});

// ─── System status page with incidents ────────────────────────────────────────

describe("Settings system-status page", () => {
  const src = readFile("apps/web/src/app/(crm)/settings/system-status/page.tsx");

  it("shows public incidents", () => {
    expect(src).toContain("getPublicIncidents");
  });

  it("shows operational banner when no incidents", () => {
    expect(src).toContain("Todos los sistemas operativos");
  });

  it("does not use createAdminClient in render", () => {
    expect(src).not.toContain("createAdminClient");
  });
});

// ─── Observability page ───────────────────────────────────────────────────────

describe("Admin observability page", () => {
  const src = readFile("apps/web/src/app/admin/observability/page.tsx");

  it("uses adminGetEventLogs", () => {
    expect(src).toContain("adminGetEventLogs");
  });

  it("has severity and source filters", () => {
    expect(src).toContain("severity");
    expect(src).toContain("source");
  });

  it("mentions secret redaction", () => {
    expect(src).toContain("redactados");
  });
});

// ─── Nav updated ─────────────────────────────────────────────────────────────

describe("Navigation includes support", () => {
  const src = readFile("apps/web/src/lib/navigation/main-nav.ts");

  it("has /settings/support link", () => {
    expect(src).toContain("/settings/support");
  });

  it("support is accessible to all roles (adminOnly: false)", () => {
    const supportEntry = src.slice(src.indexOf("/settings/support") - 10, src.indexOf("/settings/support") + 100);
    expect(supportEntry).toContain("adminOnly: false");
  });
});

// ─── Admin layout has new links ───────────────────────────────────────────────

describe("Admin layout", () => {
  const src = readFile("apps/web/src/app/admin/layout.tsx");

  it("has support link", () => {
    expect(src).toContain("/admin/support");
  });

  it("has observability link", () => {
    expect(src).toContain("/admin/observability");
  });
});
