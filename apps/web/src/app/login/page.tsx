import { KeyRound, Mail } from "lucide-react";
import { Button } from "@crm-pro-ai/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@crm-pro-ai/ui/card";
import { Input } from "@crm-pro-ai/ui/input";
import { Label } from "@crm-pro-ai/ui/label";
import { requestPasswordReset, resendSignupConfirmation, signInWithEmail, signInWithPassword, signUpWithPassword } from "./actions";

export default async function LoginPage({
  searchParams
}: {
  searchParams: Promise<{ sent?: string; error?: string; mode?: string; email?: string }>;
}) {
  const params = await searchParams;
  const errorMessage = loginErrorMessage(params.error);
  const isSignup = params.mode === "signup";
  const isRecovery = params.mode === "recovery";

  return (
    <main className="flex min-h-screen items-center justify-center px-4 py-10">
      <Card className="w-full max-w-md">
        <CardHeader>
          <CardTitle>Entrar a CRM PRO AI</CardTitle>
        </CardHeader>
        <CardContent className="space-y-6">
          {errorMessage ? (
            <p className="rounded-md bg-red-50 p-3 text-sm text-red-700">
              {errorMessage}
            </p>
          ) : null}

          {isSignup ? <SignupForm sent={params.sent} email={params.email ?? ""} /> : null}
          {isRecovery ? <RecoveryForm sent={params.sent === "recovery"} /> : null}
          {!isSignup && !isRecovery ? <PasswordLoginForm /> : null}

          <div className="flex items-center gap-3" aria-hidden="true">
            <div className="h-px flex-1 bg-border" />
            <span className="text-xs text-muted-foreground">o usa un enlace</span>
            <div className="h-px flex-1 bg-border" />
          </div>

          {!isSignup && !isRecovery ? <form action={signInWithEmail} className="space-y-4">
            <div className="space-y-2">
              <Label htmlFor="magic-link-email">Email</Label>
              <Input
                id="magic-link-email"
                name="email"
                type="email"
                autoComplete="email"
                required
              />
            </div>
            {params.sent ? (
              <p className="rounded-md bg-emerald-50 p-3 text-sm text-emerald-700">
                Te enviamos un enlace de acceso.
              </p>
            ) : null}
            <Button type="submit" variant="outline" className="w-full">
              <Mail className="size-4" />
              Enviar magic link
            </Button>
          </form> : null}

          <div className="grid gap-2 text-center text-sm">
            {!isSignup ? (
              <a className="text-primary hover:underline" href="/login?mode=signup">
                Crear cuenta nueva
              </a>
            ) : (
              <a className="text-primary hover:underline" href="/login">
                Ya tengo cuenta
              </a>
            )}
            {!isRecovery ? (
              <a className="text-muted-foreground hover:text-primary hover:underline" href="/login?mode=recovery">
                Olvide mi contrasena
              </a>
            ) : (
              <a className="text-muted-foreground hover:text-primary hover:underline" href="/login">
                Volver al login
              </a>
            )}
          </div>
        </CardContent>
      </Card>
    </main>
  );
}

function PasswordLoginForm() {
  return (
    <form action={signInWithPassword} className="space-y-4">
      <div className="space-y-2">
        <Label htmlFor="password-email">Email</Label>
        <Input id="password-email" name="email" type="email" autoComplete="email" required />
      </div>
      <div className="space-y-2">
        <Label htmlFor="password">Contrasena</Label>
        <Input id="password" name="password" type="password" autoComplete="current-password" required />
      </div>
      <Button type="submit" className="w-full">
        <KeyRound className="size-4" />
        Entrar con contrasena
      </Button>
    </form>
  );
}

function SignupForm({ sent, email }: { sent?: string; email: string }) {
  const confirmationSent = sent === "signup" || sent === "resend";
  return (
    <div className="space-y-4">
      <form action={signUpWithPassword} className="space-y-4">
        <div className="space-y-2">
          <Label htmlFor="signup-name">Nombre</Label>
          <Input id="signup-name" name="full_name" autoComplete="name" required />
        </div>
        <div className="space-y-2">
          <Label htmlFor="signup-email">Email</Label>
          <Input id="signup-email" name="email" type="email" autoComplete="email" defaultValue={email} required />
        </div>
        <div className="space-y-2">
          <Label htmlFor="signup-password">Contrasena</Label>
          <Input id="signup-password" name="password" type="password" autoComplete="new-password" minLength={8} required />
        </div>
        <div className="space-y-2">
          <Label htmlFor="signup-confirm">Confirmar contrasena</Label>
          <Input id="signup-confirm" name="confirm_password" type="password" autoComplete="new-password" minLength={8} required />
        </div>
        {confirmationSent ? (
          <p className="rounded-md bg-emerald-50 p-3 text-sm text-emerald-700">
            {sent === "resend" ? "Reenviamos el correo de confirmacion." : "Cuenta creada. Revisa tu correo para confirmar el acceso."}
          </p>
        ) : null}
        <Button type="submit" className="w-full">
          <KeyRound className="size-4" />
          Crear cuenta
        </Button>
      </form>

      {email ? (
        <form action={resendSignupConfirmation} className="rounded-md border p-3">
          <input type="hidden" name="email" value={email} />
          <p className="mb-3 text-sm text-muted-foreground">
            Si no llego el correo, revisa spam o reenvia la confirmacion.
          </p>
          <Button type="submit" variant="outline" className="w-full">
            <Mail className="size-4" />
            Reenviar confirmacion
          </Button>
        </form>
      ) : null}
    </div>
  );
}

function RecoveryForm({ sent }: { sent: boolean }) {
  return (
    <form action={requestPasswordReset} className="space-y-4">
      <p className="text-sm text-muted-foreground">
        Te enviaremos un enlace seguro para definir una nueva contrasena.
      </p>
      <div className="space-y-2">
        <Label htmlFor="recovery-email">Email</Label>
        <Input id="recovery-email" name="email" type="email" autoComplete="email" required />
      </div>
      {sent ? (
        <p className="rounded-md bg-emerald-50 p-3 text-sm text-emerald-700">
          Enlace de recuperacion enviado.
        </p>
      ) : null}
      <Button type="submit" className="w-full">
        <Mail className="size-4" />
        Enviar recuperacion
      </Button>
    </form>
  );
}

function loginErrorMessage(error?: string) {
  if (!error) return null;
  if (error === "invalid-email") return "Ingresa un email valido.";
  if (error === "invalid-credentials") return "Email o contrasena incorrectos.";
  if (error === "email-not-confirmed") return "Confirma tu email antes de ingresar.";
  if (error === "rate-limit") return "Espera un minuto antes de intentarlo nuevamente.";
  if (error === "missing-code") return "El enlace esta incompleto. Solicita uno nuevo.";
  if (error === "callback" || error === "session") {
    return "El enlace vencio o ya fue utilizado. Solicita uno nuevo desde este navegador.";
  }
  if (error === "membership") {
    return "La sesion se creo, pero no pudimos consultar tu organizacion. Intenta nuevamente.";
  }
  if (error === "password-auth") {
    return "No pudimos iniciar sesion con contrasena. Intenta nuevamente.";
  }
  if (error === "invalid-signup") return "Completa el registro con un email valido y contrasenas iguales de al menos 8 caracteres.";
  if (error === "email-exists") return "Ese email ya esta registrado. Inicia sesion o recupera tu contrasena.";
  if (error === "weak-password") return "Usa una contrasena mas segura.";
  if (error === "signup") return "No pudimos crear la cuenta. Intenta nuevamente.";
  if (error === "resend") return "No pudimos reenviar la confirmacion. Revisa la configuracion SMTP de Supabase.";
  if (error === "recovery") return "No pudimos enviar el enlace de recuperacion.";
  return "No pudimos iniciar sesion. Revisa el email e intenta de nuevo.";
}
