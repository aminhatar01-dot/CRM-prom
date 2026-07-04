import Link from "next/link";
import { KeyRound, Mail, UserPlus, Lock } from "lucide-react";
import { Button } from "@crm-pro-ai/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@crm-pro-ai/ui/card";
import { Input } from "@crm-pro-ai/ui/input";
import { Label } from "@crm-pro-ai/ui/label";
import { signInWithEmail, signInWithPassword, signUpWithEmail, resetPassword } from "./actions";

type Mode = "login" | "register" | "reset";

export default async function LoginPage({
  searchParams
}: {
  searchParams: Promise<{ sent?: string; error?: string; mode?: string; signed_out?: string }>;
}) {
  const params = await searchParams;
  const mode: Mode = (params.mode === "register" || params.mode === "reset") ? params.mode : "login";
  const errorMessage = loginErrorMessage(params.error);

  return (
    <main className="flex min-h-screen items-center justify-center px-4 py-10 bg-background">
      <Card className="w-full max-w-md">
        <CardHeader className="pb-4">
          <div className="mb-2 flex items-center gap-2">
            <div className="size-8 rounded-lg bg-primary flex items-center justify-center">
              <span className="text-primary-foreground text-xs font-bold">C</span>
            </div>
            <span className="font-semibold text-sm text-muted-foreground">CRM PRO AI</span>
          </div>
          <CardTitle className="text-xl">
            {mode === "register" ? "Crear cuenta nueva" : mode === "reset" ? "Recuperar contraseña" : "Iniciar sesión"}
          </CardTitle>
        </CardHeader>

        {/* Mode tabs */}
        <div className="px-6 pb-2">
          <div className="flex rounded-lg border bg-muted p-1 text-sm">
            <Link
              href="/login"
              className={`flex-1 rounded-md px-3 py-1.5 text-center font-medium transition-colors ${mode === "login" ? "bg-background shadow-sm text-foreground" : "text-muted-foreground hover:text-foreground"}`}
            >
              Iniciar sesión
            </Link>
            <Link
              href="/login?mode=register"
              className={`flex-1 rounded-md px-3 py-1.5 text-center font-medium transition-colors ${mode === "register" ? "bg-background shadow-sm text-foreground" : "text-muted-foreground hover:text-foreground"}`}
            >
              Crear cuenta
            </Link>
          </div>
        </div>

        <CardContent className="space-y-5 pt-4">
          {/* Banners */}
          {params.signed_out === "1" && !errorMessage && (
            <p className="rounded-md bg-emerald-50 border border-emerald-200 p-3 text-sm text-emerald-700">
              Sesión cerrada correctamente.
            </p>
          )}
          {errorMessage && (
            <p className="rounded-md bg-red-50 border border-red-200 p-3 text-sm text-red-700">
              {errorMessage}
            </p>
          )}
          {params.sent === "1" && !errorMessage && (
            <p className="rounded-md bg-emerald-50 border border-emerald-200 p-3 text-sm text-emerald-700">
              {mode === "reset"
                ? "Revisá tu email. Te enviamos un enlace para restablecer tu contraseña."
                : "Revisá tu email. Te enviamos un enlace de acceso."}
            </p>
          )}

          {/* LOGIN MODE */}
          {mode === "login" && (
            <>
              <form action={signInWithPassword} className="space-y-4">
                <div className="space-y-2">
                  <Label htmlFor="password-email">Email</Label>
                  <Input
                    id="password-email"
                    name="email"
                    type="email"
                    autoComplete="email"
                    placeholder="tu@email.com"
                    required
                  />
                </div>
                <div className="space-y-2">
                  <div className="flex items-center justify-between">
                    <Label htmlFor="password">Contraseña</Label>
                    <Link href="/login?mode=reset" className="text-xs text-muted-foreground hover:text-primary">
                      ¿Olvidaste tu contraseña?
                    </Link>
                  </div>
                  <Input
                    id="password"
                    name="password"
                    type="password"
                    autoComplete="current-password"
                    required
                  />
                </div>
                <Button type="submit" className="w-full">
                  <KeyRound className="size-4" />
                  Entrar con contraseña
                </Button>
              </form>

              <div className="flex items-center gap-3" aria-hidden="true">
                <div className="h-px flex-1 bg-border" />
                <span className="text-xs text-muted-foreground">o usa un enlace mágico</span>
                <div className="h-px flex-1 bg-border" />
              </div>

              <form action={signInWithEmail} className="space-y-4">
                <div className="space-y-2">
                  <Label htmlFor="magic-link-email">Email</Label>
                  <Input
                    id="magic-link-email"
                    name="email"
                    type="email"
                    autoComplete="email"
                    placeholder="tu@email.com"
                    required
                  />
                </div>
                <Button type="submit" variant="outline" className="w-full">
                  <Mail className="size-4" />
                  Enviar enlace de acceso
                </Button>
              </form>
            </>
          )}

          {/* REGISTER MODE */}
          {mode === "register" && (
            <div className="space-y-4">
              <p className="text-sm text-muted-foreground">
                Ingresá tu email y te enviaremos un enlace para crear tu cuenta. No se requiere contraseña.
              </p>
              <form action={signUpWithEmail} className="space-y-4">
                <div className="space-y-2">
                  <Label htmlFor="register-email">Email</Label>
                  <Input
                    id="register-email"
                    name="email"
                    type="email"
                    autoComplete="email"
                    placeholder="tu@email.com"
                    required
                  />
                </div>
                <Button type="submit" className="w-full">
                  <UserPlus className="size-4" />
                  Crear cuenta nueva
                </Button>
              </form>
              <p className="text-xs text-muted-foreground text-center">
                Al crear una cuenta aceptás nuestros términos de servicio.
              </p>
            </div>
          )}

          {/* RESET MODE */}
          {mode === "reset" && (
            <div className="space-y-4">
              <p className="text-sm text-muted-foreground">
                Ingresá tu email y te enviaremos un enlace para restablecer tu contraseña.
              </p>
              <form action={resetPassword} className="space-y-4">
                <div className="space-y-2">
                  <Label htmlFor="reset-email">Email</Label>
                  <Input
                    id="reset-email"
                    name="email"
                    type="email"
                    autoComplete="email"
                    placeholder="tu@email.com"
                    required
                  />
                </div>
                <Button type="submit" className="w-full">
                  <Lock className="size-4" />
                  Enviar enlace de recuperación
                </Button>
              </form>
              <div className="text-center">
                <Link href="/login" className="text-sm text-muted-foreground hover:text-primary">
                  ← Volver a iniciar sesión
                </Link>
              </div>
            </div>
          )}
        </CardContent>
      </Card>
    </main>
  );
}

function loginErrorMessage(error?: string) {
  if (!error) return null;
  if (error === "invalid-email") return "Ingresá un email válido.";
  if (error === "invalid-credentials") return "Email o contraseña incorrectos.";
  if (error === "email-not-confirmed") return "Confirmá tu email antes de ingresar.";
  if (error === "rate-limit") return "Esperá un minuto antes de intentarlo nuevamente.";
  if (error === "missing-code") return "El enlace está incompleto. Solicitá uno nuevo.";
  if (error === "callback" || error === "session") {
    return "El enlace venció o ya fue utilizado. Solicitá uno nuevo desde este navegador.";
  }
  if (error === "membership") {
    return "La sesión se creó, pero no pudimos consultar tu organización. Intentá nuevamente.";
  }
  if (error === "password-auth") {
    return "No pudimos iniciar sesión con contraseña. Intentá nuevamente.";
  }
  return "No pudimos iniciar sesión. Revisá el email e intentá de nuevo.";
}
