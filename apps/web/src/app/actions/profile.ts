"use server";

import { revalidatePath } from "next/cache";
import { requireUser } from "@/lib/auth";
import { logEvent } from "@/lib/observability/event-log";

export type UpdateProfileInput = {
  full_name?: string;
  phone?: string;
  job_title?: string;
  preferred_language?: string;
  timezone?: string;
};

export async function updateProfile(input: UpdateProfileInput): Promise<void> {
  const { supabase, user } = await requireUser();

  // Use user's supabase client — RLS policy "Users can update their profile"
  // allows UPDATE where id = auth.uid(). Avoids createAdminClient() throwing
  // when SUPABASE_SERVICE_ROLE_KEY is absent in preview environments.
  const { error } = await supabase
    .from("profiles")
    .update({
      full_name:          input.full_name?.trim() || undefined,
      phone:              input.phone?.trim() ?? null,
      job_title:          input.job_title?.trim() ?? null,
      preferred_language: input.preferred_language?.trim() ?? null,
      timezone:           input.timezone?.trim() ?? null,
      updated_at:         new Date().toISOString(),
    })
    .eq("id", user.id);

  if (error) throw new Error(error.message);

  // logEvent requires service_role (event_logs INSERT is only granted to service_role).
  // Skip silently if the service role key is not configured (e.g. preview envs).
  try {
    const { createAdminClient: makeAdmin } = await import("@/lib/supabase/admin");
    const admin = makeAdmin();
    await logEvent(admin, {
      source: "system",
      entityType: "user",
      entityId: user.id,
      eventType: "user_profile_updated",
      severity: "info",
      message: "Perfil de usuario actualizado",
      metadata: {},
    });
  } catch {
    // Audit log skipped — service_role key not available.
  }

  revalidatePath("/settings/profile");
}

export async function changePassword(currentPassword: string, newPassword: string): Promise<void> {
  const { supabase } = await requireUser();

  if (newPassword.length < 8) {
    throw new Error("La nueva contraseña debe tener al menos 8 caracteres.");
  }

  const { error: signInError } = await supabase.auth.signInWithPassword({
    email: (await supabase.auth.getUser()).data.user?.email ?? "",
    password: currentPassword,
  });

  if (signInError) throw new Error("Contraseña actual incorrecta.");

  const { error } = await supabase.auth.updateUser({ password: newPassword });
  if (error) throw new Error(error.message);
}
