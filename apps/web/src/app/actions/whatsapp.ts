"use server";

import { redirect } from "next/navigation";
import { revalidatePath } from "next/cache";
import { requireUser } from "@/lib/auth";
import { getActiveOrganization } from "@/lib/organization";
import { createAdminClient } from "@/lib/supabase/admin";
import { canManageSettings } from "@/lib/permissions/roles";

export async function disconnectWhatsApp() {
  const { supabase, user } = await requireUser();
  const org = await getActiveOrganization(supabase, user);
  if (!canManageSettings(org.role)) {
    redirect("/settings/channels/whatsapp?error=forbidden");
  }

  const admin = createAdminClient();

  // Disable all channel settings for this org
  const { error: settingError } = await admin
    .from("whatsapp_channel_settings")
    .update({ enabled: false, token_status: "revoked" })
    .eq("organization_id", org.id);

  if (settingError) {
    redirect(`/settings/channels/whatsapp?error=${encodeURIComponent("No se pudo desconectar: " + settingError.message)}`);
  }

  // Audit log (non-fatal)
  try {
    await admin.from("audit_logs").insert({
      organization_id: org.id,
      actor_user_id: user.id,
      action: "disconnect_whatsapp",
      entity_table: "whatsapp_channel_settings",
      entity_id: null,
      metadata: {}
    });
  } catch { /* non-fatal */ }

  revalidatePath("/settings/channels/whatsapp");
  redirect("/settings/channels/whatsapp?disconnected=1");
}
