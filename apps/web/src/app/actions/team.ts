"use server";

import crypto from "node:crypto";
import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { z } from "zod";
import { requireUser } from "@/lib/auth";
import { addQueryParam } from "@/lib/action-errors";
import { getActiveOrganization } from "@/lib/organization";
import { canManageSettings, organizationRoles } from "@/lib/permissions/roles";

const inviteSchema = z.object({
  email: z.string().trim().email().max(254).transform((value) => value.toLowerCase()),
  role: z.enum(organizationRoles).refine((role) => role !== "owner", {
    message: "Owner role cannot be invited"
  })
});

const revokeSchema = z.object({
  id: z.string().uuid()
});

const acceptSchema = z.object({
  token: z.string().min(20).max(300)
});

export async function createTeamInvitation(formData: FormData) {
  const parsed = inviteSchema.safeParse({
    email: formData.get("email"),
    role: formData.get("role")
  });
  if (!parsed.success) redirect("/settings/team?error=invalid");

  const { supabase, user } = await requireUser();
  const organization = await getActiveOrganization(supabase, user);
  if (!canManageSettings(organization.role)) redirect("/settings/team?error=forbidden");

  const token = crypto.randomBytes(32).toString("base64url");
  const tokenHash = crypto.createHash("sha256").update(token).digest("hex");
  const expiresAt = new Date(Date.now() + 14 * 24 * 60 * 60_000).toISOString();

  const { error } = await supabase.from("organization_invitations").insert({
    organization_id: organization.id,
    invited_email: parsed.data.email,
    role: parsed.data.role,
    token_hash: tokenHash,
    invited_by: user.id,
    expires_at: expiresAt
  });

  if (error) redirect(`/settings/team?error=${error.code === "23505" ? "duplicate" : "database"}`);

  await supabase.from("audit_logs").insert({
    organization_id: organization.id,
    actor_user_id: user.id,
    action: "create_team_invitation",
    entity_table: "organization_invitations",
    metadata: { invited_email: parsed.data.email, role: parsed.data.role }
  });

  revalidatePath("/settings/team");
  redirect(`/settings/team?invite=${encodeURIComponent(token)}&email=${encodeURIComponent(parsed.data.email)}`);
}

export async function revokeTeamInvitation(formData: FormData) {
  const parsed = revokeSchema.safeParse({
    id: formData.get("id")
  });
  if (!parsed.success) redirect("/settings/team?error=invalid");

  const { supabase, user } = await requireUser();
  const organization = await getActiveOrganization(supabase, user);
  if (!canManageSettings(organization.role)) redirect("/settings/team?error=forbidden");

  const { error } = await supabase
    .from("organization_invitations")
    .update({ status: "revoked", revoked_at: new Date().toISOString() })
    .eq("id", parsed.data.id)
    .eq("organization_id", organization.id)
    .eq("status", "pending");

  if (error) redirect("/settings/team?error=database");

  await supabase.from("audit_logs").insert({
    organization_id: organization.id,
    actor_user_id: user.id,
    action: "revoke_team_invitation",
    entity_table: "organization_invitations",
    entity_id: parsed.data.id
  });

  revalidatePath("/settings/team");
  redirect("/settings/team?revoked=1");
}

export async function acceptTeamInvitation(formData: FormData) {
  const parsed = acceptSchema.safeParse({
    token: formData.get("token")
  });
  if (!parsed.success) redirect("/accept-invite?error=invalid");

  const { supabase } = await requireUser();
  const { error } = await supabase.rpc("accept_organization_invitation", {
    p_token: parsed.data.token
  });

  if (error) {
    redirect(addQueryParam("/accept-invite", "error", error.code === "42501" ? "forbidden" : "invalid"));
  }

  redirect("/dashboard?invite=accepted");
}
