import { KeyRound } from "lucide-react";
import { Button } from "@crm-pro-ai/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@crm-pro-ai/ui/card";
import { Input } from "@crm-pro-ai/ui/input";
import { Label } from "@crm-pro-ai/ui/label";
import { requireUser } from "@/lib/auth";
import { updatePassword } from "./actions";

export default async function ResetPasswordPage({
  searchParams
}: {
  searchParams: Promise<{ error?: string }>;
}) {
  await requireUser();
  const params = await searchParams;
  const error = errorMessage(params.error);

  return (
    <main className="flex min-h-screen items-center justify-center px-4 py-10">
      <Card className="w-full max-w-md">
        <CardHeader>
          <CardTitle>Actualizar contrasena</CardTitle>
        </CardHeader>
        <CardContent>
          <form action={updatePassword} className="space-y-4">
            {error ? (
              <p className="rounded-md bg-red-50 p-3 text-sm text-red-700">{error}</p>
            ) : null}
            <div className="space-y-2">
              <Label htmlFor="password">Nueva contrasena</Label>
              <Input id="password" name="password" type="password" autoComplete="new-password" minLength={8} required />
            </div>
            <div className="space-y-2">
              <Label htmlFor="confirm_password">Confirmar contrasena</Label>
              <Input id="confirm_password" name="confirm_password" type="password" autoComplete="new-password" minLength={8} required />
            </div>
            <Button type="submit" className="w-full">
              <KeyRound className="size-4" />
              Guardar contrasena
            </Button>
          </form>
        </CardContent>
      </Card>
    </main>
  );
}

function errorMessage(error?: string) {
  if (!error) return null;
  if (error === "invalid") return "La contrasena debe tener al menos 8 caracteres y coincidir.";
  return "No pudimos actualizar la contrasena. Solicita un nuevo enlace.";
}
