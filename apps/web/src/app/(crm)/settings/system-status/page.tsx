import { CheckCircle2, ShieldAlert, AlertTriangle } from "lucide-react";
import { redirect } from "next/navigation";
import { Card, CardContent, CardHeader, CardTitle } from "@crm-pro-ai/ui/card";
import { requireUser } from "@/lib/auth";
import { getActiveOrganization } from "@/lib/organization";
import { roleCapabilities } from "@/lib/permissions/roles";
import { getHealthStatus } from "@/lib/system/health";
import { getPublicIncidents } from "@/app/actions/monitoring";

const SEVERITY_COLORS: Record<string, string> = {
  minor:    "border-yellow-300 bg-yellow-50 text-yellow-800",
  major:    "border-orange-300 bg-orange-50 text-orange-800",
  critical: "border-red-300 bg-red-50 text-red-800",
};

const STATUS_LABELS: Record<string, string> = {
  investigating: "Investigando",
  identified:    "Identificado",
  monitoring:    "Monitoreando",
  resolved:      "Resuelto",
};

export default async function SystemStatusPage() {
  const { supabase, user } = await requireUser();
  const organization = await getActiveOrganization(supabase, user);
  const health = getHealthStatus();
  const capabilities = roleCapabilities(organization.role);

  if (!capabilities.manageSettings) {
    redirect("/dashboard");
  }

  const [incidents, integrationRunsResult] = await Promise.all([
    getPublicIncidents(),
    supabase
      .from("integration_tool_runs")
      .select("id", { count: "exact", head: true })
      .eq("organization_id", organization.id),
  ]);

  const integrationRunsCount = integrationRunsResult.count;
  const activeIncidents = incidents.filter((i) => i.status !== "resolved");

  const items = [
    { label: "Env vars requeridas",      ok: health.env.ok,                         detail: health.env.issues.join("; ") || "OK" },
    { label: "Service role server-side", ok: health.features.serviceRoleConfigured,  detail: health.features.serviceRoleConfigured ? "Configurado" : "Pendiente (preview)" },
    { label: "WhatsApp",                 ok: health.features.whatsappConfigured,     detail: health.features.whatsappConfigured ? "Configurado" : "Sandbox pendiente" },
    { label: "Cron",                     ok: health.features.cronConfigured,         detail: health.features.cronConfigured ? "CRON_SECRET configurado" : "Pendiente" },
    { label: "IA",                       ok: true,                                   detail: health.features.ai === "openai" ? "OpenAI activo" : "Modo demo" },
    { label: "Integration Hub",          ok: health.features.integrationHubProviders > 0, detail: `${health.features.integrationHubProviders} providers registrados` },
    { label: "Rol actual",               ok: capabilities.useInbox,                  detail: `${organization.role} — settings=${capabilities.manageSettings ? "sí" : "no"}` },
    { label: "Integration tool runs",    ok: true,                                   detail: `${integrationRunsCount ?? 0} runs registrados` },
  ];

  return (
    <section className="mx-auto max-w-5xl px-4 py-6 lg:px-6">
      <div className="mb-6">
        <h1 className="text-2xl font-semibold tracking-normal">Estado del sistema</h1>
        <p className="text-sm text-muted-foreground">Diagnóstico de deploy, servicios e incidentes activos.</p>
      </div>

      {/* Active incidents banner */}
      {activeIncidents.length > 0 && (
        <div className="mb-6 space-y-3">
          <div className="flex items-center gap-2 text-sm font-medium text-amber-700">
            <AlertTriangle className="h-4 w-4" />
            {activeIncidents.length} incidente{activeIncidents.length > 1 ? "s" : ""} activo{activeIncidents.length > 1 ? "s" : ""}
          </div>
          {activeIncidents.map((incident) => (
            <div key={incident.id} className={`rounded-lg border p-4 ${SEVERITY_COLORS[incident.severity] ?? "border-gray-200 bg-gray-50 text-gray-800"}`}>
              <div className="flex items-start justify-between gap-3">
                <div className="flex-1">
                  <p className="font-medium text-sm">{incident.title}</p>
                  <p className="text-xs mt-1 opacity-90">{incident.message}</p>
                  {incident.affected_services.length > 0 && (
                    <p className="text-xs mt-1 opacity-75">Servicios: {incident.affected_services.join(", ")}</p>
                  )}
                </div>
                <span className="shrink-0 text-xs font-medium opacity-75">
                  {STATUS_LABELS[incident.status] ?? incident.status}
                </span>
              </div>
              <p className="text-xs opacity-60 mt-2">{new Date(incident.started_at).toLocaleString("es-AR")}</p>
            </div>
          ))}
        </div>
      )}

      {activeIncidents.length === 0 && (
        <div className="mb-6 flex items-center gap-2 rounded-lg border border-emerald-200 bg-emerald-50 px-4 py-3 text-sm text-emerald-700">
          <CheckCircle2 className="h-4 w-4 shrink-0" />
          Todos los sistemas operativos. Sin incidentes activos.
        </div>
      )}

      <div className="grid gap-4 md:grid-cols-2">
        <Card>
          <CardHeader>
            <CardTitle>Healthcheck</CardTitle>
          </CardHeader>
          <CardContent className="space-y-3">
            <StatusLine label="Estado"       ok={health.status === "ok"} detail={health.status} />
            <StatusLine label="Timestamp"    ok detail={health.timestamp} />
            <StatusLine label="Missing env"  ok={health.env.missing.length === 0} detail={health.env.missing.join(", ") || "none"} />
            <StatusLine label="Última migración" ok detail={health.features.lastMigration} />
          </CardContent>
        </Card>
        <Card>
          <CardHeader>
            <CardTitle>Checks de producción</CardTitle>
          </CardHeader>
          <CardContent className="space-y-3">
            {items.map((item) => (
              <StatusLine key={item.label} {...item} />
            ))}
          </CardContent>
        </Card>
      </div>
    </section>
  );
}

function StatusLine({ label, ok, detail }: { label: string; ok: boolean; detail: string }) {
  return (
    <div className="flex items-start gap-2 text-sm">
      {ok ? <CheckCircle2 className="mt-0.5 size-4 text-emerald-600 shrink-0" /> : <ShieldAlert className="mt-0.5 size-4 text-amber-600 shrink-0" />}
      <div className="min-w-0">
        <p className="font-medium">{label}</p>
        <p className="text-xs text-muted-foreground truncate">{detail}</p>
      </div>
    </div>
  );
}
