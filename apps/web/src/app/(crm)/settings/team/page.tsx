import { Copy, MailPlus, ShieldCheck, UserRoundPlus } from "lucide-react";
import { Button } from "@crm-pro-ai/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@crm-pro-ai/ui/card";
import { Input } from "@crm-pro-ai/ui/input";
import { Label } from "@crm-pro-ai/ui/label";
import { requireUser } from "@/lib/auth";
import { getActiveOrganization } from "@/lib/organization";
import { canManageSettings } from "@/lib/permissions/roles";
import { createTeamInvitation, revokeTeamInvitation } from "@/app/actions/team";

type MemberRow = {
  id: string;
  user_id: string;
  role: string;
  created_at: string;
};

type InvitationRow = {
  id: string;
  invited_email: string;
  role: string;
  status: string;
  expires_at: string;
  created_at: string;
};

export default async function TeamSettingsPage({
  searchParams
}: {
  searchParams: Promise<{ invite?: string; email?: string; error?: string; revoked?: string }>;
}) {
  const params = await searchParams;
  const { supabase, user } = await requireUser();
  const organization = await getActiveOrganization(supabase, user);
  const canManage = canManageSettings(organization.role);
  const [{ data: members }, { data: invitations }] = await Promise.all([
    supabase
      .from("organization_members")
      .select("id, user_id, role, created_at")
      .eq("organization_id", organization.id)
      .order("created_at")
      .returns<MemberRow[]>(),
    supabase
      .from("organization_invitations")
      .select("id, invited_email, role, status, expires_at, created_at")
      .eq("organization_id", organization.id)
      .eq("status", "pending")
      .order("created_at", { ascending: false })
      .returns<InvitationRow[]>()
  ]);

  return (
    <section className="mx-auto max-w-5xl px-4 py-6 lg:px-6">
      <div className="mb-6">
        <h1 className="text-2xl font-semibold tracking-normal">Equipo</h1>
        <p className="text-sm text-muted-foreground">
          Administra miembros e invitaciones de {organization.name}.
        </p>
      </div>

      {params.invite ? (
        <Card className="mb-4 border-emerald-200 bg-emerald-50">
          <CardHeader>
            <CardTitle className="flex items-center gap-2 text-emerald-900">
              <Copy className="size-5" />
              Invitacion creada
            </CardTitle>
          </CardHeader>
          <CardContent className="space-y-2 text-sm text-emerald-900">
            <p>Comparte este enlace con {params.email}. Se muestra solo despues de crear la invitacion.</p>
            <code className="block break-all rounded-md bg-white p-3">
              {`/accept-invite?token=${params.invite}`}
            </code>
          </CardContent>
        </Card>
      ) : null}

      {params.error ? (
        <p className="mb-4 rounded-md bg-red-50 p-3 text-sm text-red-700">{errorMessage(params.error)}</p>
      ) : null}
      {params.revoked ? (
        <p className="mb-4 rounded-md bg-emerald-50 p-3 text-sm text-emerald-700">
          Invitacion revocada.
        </p>
      ) : null}

      <div className="grid gap-4 lg:grid-cols-[1fr_340px]">
        <Card>
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <ShieldCheck className="size-5" />
              Miembros
            </CardTitle>
          </CardHeader>
          <CardContent className="space-y-3">
            {(members ?? []).map((member) => (
              <div key={member.id} className="flex items-center justify-between rounded-md border p-3 text-sm">
                <div>
                  <p className="font-medium">{member.user_id}</p>
                  <p className="text-xs text-muted-foreground">{member.user_id}</p>
                </div>
                <span className="rounded-md border px-2 py-1 text-xs">{member.role}</span>
              </div>
            ))}
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <UserRoundPlus className="size-5" />
              Invitar
            </CardTitle>
          </CardHeader>
          <CardContent>
            {canManage ? (
              <form action={createTeamInvitation} className="space-y-4">
                <div className="space-y-2">
                  <Label htmlFor="email">Email</Label>
                  <Input id="email" name="email" type="email" required />
                </div>
                <div className="space-y-2">
                  <Label htmlFor="role">Rol</Label>
                  <select id="role" name="role" defaultValue="agent" className="h-10 w-full rounded-md border bg-background px-3 text-sm">
                    <option value="agent">Agent</option>
                    <option value="admin">Admin</option>
                    <option value="member">Member</option>
                  </select>
                </div>
                <Button type="submit" className="w-full">
                  <MailPlus className="size-4" />
                  Crear invitacion
                </Button>
              </form>
            ) : (
              <p className="text-sm text-muted-foreground">Solo owner o admin puede invitar miembros.</p>
            )}
          </CardContent>
        </Card>
      </div>

      <Card className="mt-4">
        <CardHeader>
          <CardTitle>Invitaciones pendientes</CardTitle>
        </CardHeader>
        <CardContent className="space-y-3">
          {(invitations ?? []).length ? (
            invitations!.map((invitation) => (
              <div key={invitation.id} className="flex flex-wrap items-center justify-between gap-3 rounded-md border p-3 text-sm">
                <div>
                  <p className="font-medium">{invitation.invited_email}</p>
                  <p className="text-xs text-muted-foreground">
                    {invitation.role} · vence {new Date(invitation.expires_at).toLocaleDateString("es-AR")}
                  </p>
                </div>
                {canManage ? (
                  <form action={revokeTeamInvitation}>
                    <input type="hidden" name="id" value={invitation.id} />
                    <Button variant="outline" size="sm" type="submit">
                      Revocar
                    </Button>
                  </form>
                ) : null}
              </div>
            ))
          ) : (
            <p className="text-sm text-muted-foreground">No hay invitaciones pendientes.</p>
          )}
        </CardContent>
      </Card>
    </section>
  );
}

function errorMessage(error: string) {
  if (error === "invalid") return "Completa un email valido y selecciona un rol permitido.";
  if (error === "duplicate") return "Ya existe una invitacion pendiente para ese email.";
  if (error === "forbidden") return "No tienes permisos para administrar el equipo.";
  return "No pudimos completar la operacion.";
}
