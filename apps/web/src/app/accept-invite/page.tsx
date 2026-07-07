import { UserRoundCheck } from "lucide-react";
import { Button } from "@crm-pro-ai/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@crm-pro-ai/ui/card";
import { requireUser } from "@/lib/auth";
import { acceptTeamInvitation } from "@/app/actions/team";

export default async function AcceptInvitePage({
  searchParams
}: {
  searchParams: Promise<{ token?: string; error?: string }>;
}) {
  await requireUser();
  const params = await searchParams;

  return (
    <main className="flex min-h-screen items-center justify-center px-4 py-10">
      <Card className="w-full max-w-md">
        <CardHeader>
          <CardTitle>Unirte a un workspace</CardTitle>
        </CardHeader>
        <CardContent className="space-y-4">
          {params.error ? (
            <p className="rounded-md bg-red-50 p-3 text-sm text-red-700">
              {errorMessage(params.error)}
            </p>
          ) : null}
          <p className="text-sm text-muted-foreground">
            Acepta la invitacion con el mismo email al que fue enviada.
          </p>
          <form action={acceptTeamInvitation}>
            <input type="hidden" name="token" value={params.token ?? ""} />
            <Button type="submit" className="w-full" disabled={!params.token}>
              <UserRoundCheck className="size-4" />
              Aceptar invitacion
            </Button>
          </form>
        </CardContent>
      </Card>
    </main>
  );
}

function errorMessage(error: string) {
  if (error === "forbidden") return "La invitacion pertenece a otro email.";
  if (error === "invalid") return "La invitacion vencio, fue revocada o no existe.";
  return "No pudimos aceptar la invitacion.";
}
