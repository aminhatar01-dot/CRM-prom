"use server";

import { revalidatePath } from "next/cache";
import { requireUser } from "@/lib/auth";
import { getActiveOrganization } from "@/lib/organization";
import { createAdminClient } from "@/lib/supabase/admin";

export type SupportTicket = {
  id: string;
  organization_id: string;
  created_by: string;
  subject: string;
  category: string;
  status: string;
  priority: string;
  assigned_to: string | null;
  resolved_at: string | null;
  created_at: string;
  updated_at: string;
};

export type TicketMessage = {
  id: string;
  ticket_id: string;
  author_id: string;
  author_role: string;
  body: string;
  is_internal: boolean;
  created_at: string;
};

export type TicketWithMessages = SupportTicket & { messages: TicketMessage[] };

const VALID_CATEGORIES = ["bug", "billing", "integration", "whatsapp", "ai", "other"] as const;
const VALID_STATUSES   = ["open", "in_progress", "waiting_user", "resolved", "closed"] as const;
const VALID_PRIORITIES = ["low", "normal", "high", "urgent"] as const;

// ─── Client: create ticket ────────────────────────────────────────────────────

export async function createSupportTicket(formData: FormData): Promise<{ ok: true; id: string } | { ok: false; error: string }> {
  try {
    const { supabase, user } = await requireUser();
    const org = await getActiveOrganization(supabase, user);

    const subject  = (formData.get("subject") as string)?.trim();
    const category = (formData.get("category") as string) ?? "other";
    const body     = (formData.get("body") as string)?.trim();

    if (!subject || subject.length < 5) return { ok: false, error: "El asunto debe tener al menos 5 caracteres." };
    if (!body    || body.length < 10)   return { ok: false, error: "La descripción debe tener al menos 10 caracteres." };
    if (!VALID_CATEGORIES.includes(category as typeof VALID_CATEGORIES[number])) return { ok: false, error: "Categoría inválida." };

    const { data: ticket, error: te } = await supabase
      .from("support_tickets")
      .insert({ organization_id: org.id, created_by: user.id, subject: subject.slice(0, 200), category })
      .select("id")
      .single();

    if (te || !ticket) return { ok: false, error: te?.message ?? "Error al crear el ticket." };

    const { error: me } = await supabase
      .from("support_ticket_messages")
      .insert({ ticket_id: ticket.id, author_id: user.id, author_role: "user", body: body.slice(0, 5000) });

    if (me) return { ok: false, error: me.message };

    revalidatePath("/settings/support");
    return { ok: true, id: ticket.id };
  } catch (e) {
    return { ok: false, error: e instanceof Error ? e.message : "Error inesperado." };
  }
}

// ─── Client: list my org's tickets ───────────────────────────────────────────

export async function getMyTickets(): Promise<SupportTicket[]> {
  const { supabase, user } = await requireUser();
  const org = await getActiveOrganization(supabase, user);

  const { data } = await supabase
    .from("support_tickets")
    .select("id, organization_id, created_by, subject, category, status, priority, assigned_to, resolved_at, created_at, updated_at")
    .eq("organization_id", org.id)
    .order("created_at", { ascending: false })
    .limit(50);

  return (data ?? []) as SupportTicket[];
}

// ─── Client: get ticket detail with messages ──────────────────────────────────

export async function getTicketDetail(ticketId: string): Promise<TicketWithMessages | null> {
  const { supabase, user: _user } = await requireUser();
  const org = await getActiveOrganization(supabase, _user);

  const { data: ticket } = await supabase
    .from("support_tickets")
    .select("id, organization_id, created_by, subject, category, status, priority, assigned_to, resolved_at, created_at, updated_at")
    .eq("id", ticketId)
    .eq("organization_id", org.id)
    .maybeSingle();

  if (!ticket) return null;

  const { data: messages } = await supabase
    .from("support_ticket_messages")
    .select("id, ticket_id, author_id, author_role, body, is_internal, created_at")
    .eq("ticket_id", ticketId)
    .order("created_at", { ascending: true });

  return { ...(ticket as SupportTicket), messages: (messages ?? []) as TicketMessage[] };
}

// ─── Client: add message to ticket ───────────────────────────────────────────

export async function addTicketMessage(formData: FormData): Promise<{ ok: true } | { ok: false; error: string }> {
  try {
    const { supabase, user } = await requireUser();
    const ticketId = formData.get("ticket_id") as string;
    const body     = (formData.get("body") as string)?.trim();

    if (!ticketId) return { ok: false, error: "ticket_id requerido." };
    if (!body || body.length < 2) return { ok: false, error: "El mensaje no puede estar vacío." };

    const org = await getActiveOrganization(supabase, user);

    const { data: ticket } = await supabase
      .from("support_tickets")
      .select("id, status")
      .eq("id", ticketId)
      .eq("organization_id", org.id)
      .maybeSingle();

    if (!ticket) return { ok: false, error: "Ticket no encontrado." };
    if (ticket.status === "closed") return { ok: false, error: "No se pueden agregar mensajes a tickets cerrados." };

    const { error } = await supabase
      .from("support_ticket_messages")
      .insert({ ticket_id: ticketId, author_id: user.id, author_role: "user", body: body.slice(0, 5000) });

    if (error) return { ok: false, error: error.message };

    revalidatePath("/settings/support");
    return { ok: true };
  } catch (e) {
    return { ok: false, error: e instanceof Error ? e.message : "Error inesperado." };
  }
}

// ─── Admin: list all tickets ──────────────────────────────────────────────────

export async function adminGetAllTickets(opts?: { status?: string; priority?: string }) {
  const { requireSuperAdmin } = await import("@/lib/admin/auth");
  await requireSuperAdmin();
  const admin = createAdminClient();

  let q = admin
    .from("support_tickets")
    .select("id, organization_id, created_by, subject, category, status, priority, assigned_to, resolved_at, created_at, updated_at, organizations(name, slug)")
    .order("created_at", { ascending: false })
    .limit(200);

  if (opts?.status)   q = q.eq("status", opts.status);
  if (opts?.priority) q = q.eq("priority", opts.priority);

  const { data } = await q;
  return (data ?? []) as unknown as Array<SupportTicket & { organizations: { name: string; slug: string } | null }>;
}

// ─── Admin: get ticket with all messages (including internal) ─────────────────

export async function adminGetTicketDetail(ticketId: string) {
  const { requireSuperAdmin } = await import("@/lib/admin/auth");
  await requireSuperAdmin();
  const admin = createAdminClient();

  const { data: ticket } = await admin
    .from("support_tickets")
    .select("id, organization_id, created_by, subject, category, status, priority, assigned_to, resolved_at, created_at, updated_at, organizations(name, slug)")
    .eq("id", ticketId)
    .maybeSingle();

  if (!ticket) return null;

  const { data: messages } = await admin
    .from("support_ticket_messages")
    .select("id, ticket_id, author_id, author_role, body, is_internal, created_at")
    .eq("ticket_id", ticketId)
    .order("created_at", { ascending: true });

  return { ...(ticket as unknown as SupportTicket & { organizations: { name: string; slug: string } | null }), messages: (messages ?? []) as TicketMessage[] };
}

// ─── Admin: update ticket status/priority ────────────────────────────────────

export async function adminUpdateTicket(formData: FormData) {
  const { requireSuperAdmin } = await import("@/lib/admin/auth");
  const { user } = await requireSuperAdmin();
  const admin = createAdminClient();

  const ticketId = formData.get("ticket_id") as string;
  const status   = formData.get("status")    as string | null;
  const priority = formData.get("priority")  as string | null;

  if (!ticketId) throw new Error("ticket_id requerido.");
  if (status   && !VALID_STATUSES.includes(status as typeof VALID_STATUSES[number]))   throw new Error("Estado inválido.");
  if (priority && !VALID_PRIORITIES.includes(priority as typeof VALID_PRIORITIES[number])) throw new Error("Prioridad inválida.");

  const update: Record<string, unknown> = {
    updated_at: new Date().toISOString(),
    assigned_to: user.id,
  };
  if (status)   update.status = status;
  if (priority) update.priority = priority;
  if (status === "resolved" || status === "closed") update.resolved_at = new Date().toISOString();

  await admin.from("support_tickets").update(update).eq("id", ticketId);
  revalidatePath("/admin/support");
}

// ─── Admin: reply to ticket ───────────────────────────────────────────────────

export async function adminReplyTicket(formData: FormData) {
  const { requireSuperAdmin } = await import("@/lib/admin/auth");
  const { user } = await requireSuperAdmin();
  const admin = createAdminClient();

  const ticketId  = formData.get("ticket_id")  as string;
  const body      = (formData.get("body") as string)?.trim();
  const isInternal = formData.get("is_internal") === "true";

  if (!ticketId) throw new Error("ticket_id requerido.");
  if (!body)     throw new Error("El cuerpo del mensaje no puede estar vacío.");

  await admin.from("support_ticket_messages").insert({
    ticket_id:   ticketId,
    author_id:   user.id,
    author_role: "admin",
    body:        body.slice(0, 5000),
    is_internal: isInternal,
  });

  if (!isInternal) {
    await admin.from("support_tickets")
      .update({ status: "in_progress", updated_at: new Date().toISOString() })
      .eq("id", ticketId)
      .eq("status", "open");
  }

  revalidatePath("/admin/support");
}
