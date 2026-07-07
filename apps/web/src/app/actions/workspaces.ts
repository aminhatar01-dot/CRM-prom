"use server";

import { cookies } from "next/headers";
import { redirect } from "next/navigation";
import { z } from "zod";
import { requireUser } from "@/lib/auth";
import { activeOrganizationCookie } from "@/lib/organization";

const switchWorkspaceSchema = z.object({
  organization_id: z.string().uuid(),
  return_to: z.string().startsWith("/").max(300).default("/dashboard")
});

export async function switchWorkspace(formData: FormData) {
  const parsed = switchWorkspaceSchema.safeParse({
    organization_id: formData.get("organization_id"),
    return_to: formData.get("return_to") || "/dashboard"
  });

  if (!parsed.success) redirect("/dashboard?error=invalid-workspace");

  const { supabase, user } = await requireUser();
  const { data: membership } = await supabase
    .from("organization_members")
    .select("organization_id")
    .eq("user_id", user.id)
    .eq("organization_id", parsed.data.organization_id)
    .maybeSingle<{ organization_id: string }>();

  if (!membership) redirect("/dashboard?error=invalid-workspace");

  const cookieStore = await cookies();
  cookieStore.set(activeOrganizationCookie, parsed.data.organization_id, {
    httpOnly: true,
    sameSite: "lax",
    secure: process.env.NODE_ENV === "production",
    path: "/",
    maxAge: 60 * 60 * 24 * 365
  });

  redirect(parsed.data.return_to);
}
