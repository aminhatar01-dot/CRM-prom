import { redirect } from "next/navigation";
import { cookies } from "next/headers";
import type { SupabaseClient, User } from "@supabase/supabase-js";

export const activeOrganizationCookie = "crm_pro_ai_active_org";

export type ActiveOrganization = {
  id: string;
  name: string;
  slug: string;
  role: string;
};

type MembershipRow = {
  role: string;
  organizations: {
    id: string;
    name: string;
    slug: string;
  } | null;
};

export async function getActiveOrganization(
  supabase: SupabaseClient,
  user: User,
): Promise<ActiveOrganization> {
  const cookieStore = await cookies();
  const requestedOrganizationId = cookieStore.get(activeOrganizationCookie)?.value;
  const { data } = await supabase
    .from("organization_members")
    .select("role, organizations(id, name, slug)")
    .eq("user_id", user.id)
    .returns<MembershipRow[]>();

  const memberships = data ?? [];
  const membership =
    memberships.find((item) => item.organizations?.id === requestedOrganizationId) ??
    memberships[0];

  if (!membership?.organizations) {
    redirect("/onboarding");
  }

  return {
    ...membership.organizations,
    role: membership.role
  };
}

export async function getUserOrganizations(
  supabase: SupabaseClient,
  user: User,
): Promise<ActiveOrganization[]> {
  const { data } = await supabase
    .from("organization_members")
    .select("role, organizations(id, name, slug)")
    .eq("user_id", user.id)
    .order("created_at")
    .returns<MembershipRow[]>();

  return (data ?? [])
    .filter((item): item is MembershipRow & { organizations: NonNullable<MembershipRow["organizations"]> } => Boolean(item.organizations))
    .map((item) => ({
      ...item.organizations,
      role: item.role
    }));
}

export async function getAssignableMembers(
  supabase: SupabaseClient,
  organizationId: string,
) {
  const { data } = await supabase
    .from("organization_members")
    .select("user_id, role")
    .eq("organization_id", organizationId)
    .order("created_at");

  return data ?? [];
}
