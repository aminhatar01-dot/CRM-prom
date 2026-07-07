import { CheckCircle2, ShieldAlert } from "lucide-react";
import { Button } from "@crm-pro-ai/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@crm-pro-ai/ui/card";
import { Input } from "@crm-pro-ai/ui/input";
import { Label } from "@crm-pro-ai/ui/label";
import { getServerEnv } from "@/lib/env";
import { requireUser } from "@/lib/auth";
import { getActiveOrganization } from "@/lib/organization";
import { createEmbeddedSignupState } from "@/lib/whatsapp/credentials";
import { disconnectWhatsAppChannel, saveWhatsAppSettings } from "@/app/actions/crm";
import { EmbeddedSignupButton } from "./_components/embedded-signup-button";

type WhatsAppSetting = {
  id: string;
  phone_number_id: string;
  business_account_id: string | null;
  display_phone_number: string | null;
  verified_name: string | null;
  quality_rating: string | null;
  enabled: boolean;
  connection_method: string;
  token_status: string;
  token_expires_at: string | null;
  connected_at: string | null;
};

export default async function WhatsAppSettingsPage({
  searchParams
}: {
  searchParams: Promise<{ connected?: string; disconnected?: string; saved?: string; error?: string }>;
}) {
  const params = await searchParams;
  const { supabase, user } = await requireUser();
  const organization = await getActiveOrganization(supabase, user);
  const env = getServerEnv();
  const { data: setting } = await supabase
    .from("whatsapp_channel_settings")
    .select(
      "id, phone_number_id, business_account_id, display_phone_number, verified_name, quality_rating, enabled, connection_method, token_status, token_expires_at, connected_at",
    )
    .eq("organization_id", organization.id)
    .eq("enabled", true)
    .order("connected_at", { ascending: false, nullsFirst: false })
    .limit(1)
    .maybeSingle<WhatsAppSetting>();

  const embeddedReady = Boolean(
    env.META_APP_ID &&
      env.META_WHATSAPP_CONFIGURATION_ID &&
      env.WHATSAPP_APP_SECRET &&
      env.WHATSAPP_TOKEN_ENCRYPTION_KEY &&
      env.SUPABASE_SERVICE_ROLE_KEY,
  );
  const canConnect = ["owner", "admin"].includes(organization.role);
  const state =
    embeddedReady && canConnect
      ? createEmbeddedSignupState({
          organizationId: organization.id,
          userId: user.id,
          appSecret: env.WHATSAPP_APP_SECRET!
        })
      : null;

  return (
    <section className="mx-auto max-w-4xl px-4 py-6 lg:px-6">
      <div className="mb-6">
        <h1 className="text-2xl font-semibold tracking-normal">Canal WhatsApp</h1>
        <p className="text-sm text-muted-foreground">
          Conecta una cuenta oficial mediante Meta Embedded Signup.
        </p>
      </div>

      {params.connected ? (
        <p role="status" className="mb-4 rounded-md border border-emerald-200 bg-emerald-50 px-4 py-3 text-sm text-emerald-800">
          WhatsApp fue conectado y suscrito al webhook correctamente.
        </p>
      ) : null}
      {params.saved ? (
        <p role="status" className="mb-4 rounded-md border border-emerald-200 bg-emerald-50 px-4 py-3 text-sm text-emerald-800">
          Configuracion manual guardada con credencial tenant-safe.
        </p>
      ) : null}
      {params.disconnected ? (
        <p role="status" className="mb-4 rounded-md border border-emerald-200 bg-emerald-50 px-4 py-3 text-sm text-emerald-800">
          Canal WhatsApp desconectado para esta organizacion.
        </p>
      ) : null}
      {params.error ? (
        <p role="alert" className="mb-4 rounded-md border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-700">
          {whatsappError(params.error)}
        </p>
      ) : null}

      <div className="grid gap-4 lg:grid-cols-[1fr_300px]">
        <Card>
          <CardHeader>
            <CardTitle>{setting ? "Cuenta conectada" : "Conectar WhatsApp"}</CardTitle>
          </CardHeader>
          <CardContent className="space-y-5">
            {setting ? (
              <div className="grid gap-3 text-sm md:grid-cols-2">
                <Info label="Telefono" value={setting.display_phone_number ?? "No informado"} />
                <Info label="Nombre verificado" value={setting.verified_name ?? "Pendiente"} />
                <Info label="WABA ID" value={setting.business_account_id ?? "No informado"} />
                <Info label="Phone Number ID" value={setting.phone_number_id} />
                <Info label="Calidad" value={setting.quality_rating ?? "Sin clasificar"} />
                <Info label="Token" value={tokenLabel(setting.token_status, setting.token_expires_at)} />
              </div>
            ) : (
              <div className="rounded-md border border-dashed p-4 text-sm text-muted-foreground">
                No hay una cuenta de WhatsApp conectada a esta organizacion.
              </div>
            )}

            {embeddedReady && canConnect && state ? (
              <EmbeddedSignupButton
                appId={env.META_APP_ID!}
                configurationId={env.META_WHATSAPP_CONFIGURATION_ID!}
                graphApiVersion={env.WHATSAPP_GRAPH_API_VERSION}
                state={state}
              />
            ) : (
              <div className="rounded-md border border-amber-200 bg-amber-50 p-4 text-sm text-amber-900">
                {!canConnect
                  ? "Solo owner o admin puede conectar WhatsApp."
                  : "Embedded Signup requiere completar la configuracion global de Meta en Vercel."}
              </div>
            )}

            {setting ? (
              <form action={disconnectWhatsAppChannel} className="border-t pt-4">
                <input type="hidden" name="id" value={setting.id} />
                <Button type="submit" variant="outline">
                  Desconectar canal
                </Button>
              </form>
            ) : null}

            {setting?.connection_method === "manual" ? (
              <p className="text-xs text-muted-foreground">
                Esta cuenta usa configuracion manual. Si guardaste un token en esta pantalla, la credencial esta cifrada por organizacion.
              </p>
            ) : null}
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle>Estado del canal</CardTitle>
          </CardHeader>
          <CardContent className="space-y-3">
            <Status
              ok={embeddedReady}
              label="Embedded Signup"
              detail={embeddedReady ? "Configurado" : "Pendiente en Vercel"}
            />
            <Status
              ok={Boolean(setting?.enabled)}
              label="Cuenta de WhatsApp"
              detail={setting?.enabled ? "Activa" : "Sin conectar"}
            />
            <Status
              ok={setting?.token_status === "active"}
              label="Credencial"
              detail={setting ? tokenLabel(setting.token_status, setting.token_expires_at) : "Sin token"}
            />
            <Status
              ok={Boolean(env.WHATSAPP_VERIFY_TOKEN)}
              label="Webhook existente"
              detail={env.WHATSAPP_VERIFY_TOKEN ? "Listo" : "Falta variable global"}
            />
          </CardContent>
        </Card>
      </div>

      <Card className="mt-4">
        <CardHeader>
          <CardTitle>Conexion manual tenant-safe</CardTitle>
        </CardHeader>
        <CardContent>
          <form action={saveWhatsAppSettings} className="grid gap-4 md:grid-cols-2">
            <Field name="display_phone_number" label="Telefono visible" defaultValue={setting?.display_phone_number ?? ""} placeholder="+549..." />
            <Field name="phone_number_id" label="Phone Number ID" defaultValue={setting?.phone_number_id ?? ""} required />
            <Field name="business_account_id" label="WABA ID" defaultValue={setting?.business_account_id ?? ""} />
            <Field name="webhook_verify_token_hint" label="Verify token hint" defaultValue="" placeholder="Solo una referencia interna" />
            <div className="space-y-2 md:col-span-2">
              <Label htmlFor="access_token">Access token tenant-safe</Label>
              <Input id="access_token" name="access_token" type="password" autoComplete="off" placeholder="Pegar solo para guardar o rotar. Nunca se muestra luego." />
              <p className="text-xs text-muted-foreground">
                Se cifra server-side en `whatsapp_channel_credentials`. Para nuevas organizaciones, evita depender del token global de Vercel.
              </p>
            </div>
            <label className="flex items-center gap-2 text-sm md:col-span-2">
              <input type="checkbox" name="enabled" defaultChecked={setting?.enabled ?? true} />
              Canal activo
            </label>
            <div className="md:col-span-2">
              <Button type="submit">Guardar conexion manual</Button>
            </div>
          </form>
        </CardContent>
      </Card>
    </section>
  );
}

function Field({
  label,
  name,
  defaultValue,
  placeholder,
  required = false
}: {
  label: string;
  name: string;
  defaultValue: string;
  placeholder?: string;
  required?: boolean;
}) {
  return (
    <div className="space-y-2">
      <Label htmlFor={name}>{label}</Label>
      <Input id={name} name={name} defaultValue={defaultValue} placeholder={placeholder} required={required} />
    </div>
  );
}

function Info({ label, value }: { label: string; value: string }) {
  return (
    <div className="rounded-md border p-3">
      <p className="text-xs text-muted-foreground">{label}</p>
      <p className="mt-1 break-all font-medium">{value}</p>
    </div>
  );
}

function Status({ ok, label, detail }: { ok: boolean; label: string; detail: string }) {
  return (
    <div className="flex items-start gap-2 text-sm">
      {ok ? (
        <CheckCircle2 className="mt-0.5 size-4 text-emerald-600" />
      ) : (
        <ShieldAlert className="mt-0.5 size-4 text-amber-600" />
      )}
      <div>
        <p className="font-medium">{label}</p>
        <p className="text-xs text-muted-foreground">{detail}</p>
      </div>
    </div>
  );
}

function tokenLabel(status: string, expiresAt: string | null) {
  if (status !== "active") return status;
  if (!expiresAt) return "Activo sin vencimiento informado";
  return `Activo hasta ${new Date(expiresAt).toLocaleDateString("es-AR")}`;
}

function whatsappError(error: string) {
  if (error === "forbidden") return "Solo owner o admin puede conectar o desconectar WhatsApp.";
  if (error === "encryption-key") return "Falta WHATSAPP_TOKEN_ENCRYPTION_KEY para guardar credenciales por organizacion.";
  if (error === "credentials") return "No pudimos guardar la credencial cifrada.";
  if (error === "disconnect") return "No pudimos desconectar el canal.";
  if (error === "invalid") return "Revisa los datos del canal.";
  return "No pudimos completar la configuracion de WhatsApp.";
}
