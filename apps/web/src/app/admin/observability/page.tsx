import Link from "next/link";
import { adminGetEventLogs } from "@/app/actions/monitoring";

const SEVERITY_COLORS: Record<string, string> = {
  info:     "bg-blue-900/40 text-blue-300",
  warning:  "bg-yellow-900/40 text-yellow-300",
  error:    "bg-red-900/40 text-red-300",
  critical: "bg-red-900/70 text-red-200 font-semibold",
};

const SOURCE_LABELS: Record<string, string> = {
  whatsapp: "WhatsApp", ai: "IA", integration: "Integración",
  automation: "Automatización", knowledge: "Conocimiento", quote: "Cotización",
  billing: "Billing", job: "Job Queue", system: "Sistema", webhook: "Webhook", auth: "Auth",
};

export default async function AdminObservabilityPage({
  searchParams,
}: {
  searchParams: Promise<Record<string, string>>;
}) {
  const sp       = await searchParams;
  const severity = sp.severity ?? "";
  const source   = sp.source   ?? "";

  const logs = await adminGetEventLogs({
    severity: severity || undefined,
    source:   source   || undefined,
    limit:    50,
  });

  const SEVERITIES = ["", "info", "warning", "error", "critical"];
  const SOURCES    = ["", "whatsapp", "ai", "integration", "automation", "billing", "job", "system", "webhook", "auth"];

  return (
    <div className="space-y-6">
      <h1 className="text-2xl font-bold">Observabilidad — Event Logs</h1>

      {/* Filters */}
      <form method="GET" className="flex flex-wrap gap-3 items-end">
        <div>
          <label className="block text-xs text-gray-400 mb-1">Severidad</label>
          <select name="severity" defaultValue={severity} className="bg-gray-800 border border-gray-700 rounded px-3 py-2 text-sm text-white">
            {SEVERITIES.map((s) => <option key={s} value={s}>{s || "Todas"}</option>)}
          </select>
        </div>
        <div>
          <label className="block text-xs text-gray-400 mb-1">Fuente</label>
          <select name="source" defaultValue={source} className="bg-gray-800 border border-gray-700 rounded px-3 py-2 text-sm text-white">
            {SOURCES.map((s) => <option key={s} value={s}>{s ? (SOURCE_LABELS[s] ?? s) : "Todas"}</option>)}
          </select>
        </div>
        <button type="submit" className="bg-gray-700 hover:bg-gray-600 text-white px-4 py-2 rounded text-sm font-medium">
          Filtrar
        </button>
        <a href="/admin/observability" className="text-xs text-gray-400 hover:text-white py-2">Limpiar filtros</a>
      </form>

      <p className="text-xs text-gray-500">Mostrando últimos {logs.length} eventos. Los metadatos sensibles son redactados automáticamente.</p>

      {logs.length === 0 ? (
        <div className="bg-gray-900 border border-gray-800 rounded-lg p-8 text-center text-gray-500 text-sm">
          No hay eventos con los filtros seleccionados.
        </div>
      ) : (
        <div className="bg-gray-900 border border-gray-800 rounded-lg overflow-hidden">
          <table className="w-full text-xs">
            <thead className="text-gray-400 uppercase border-b border-gray-800">
              <tr>
                <th className="px-4 py-3 text-left">Sev.</th>
                <th className="px-4 py-3 text-left">Fuente</th>
                <th className="px-4 py-3 text-left">Evento</th>
                <th className="px-4 py-3 text-left">Mensaje</th>
                <th className="px-4 py-3 text-left">Org</th>
                <th className="px-4 py-3 text-left">Fecha</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-gray-800">
              {logs.map((log) => (
                <tr key={log.id} className="hover:bg-gray-800/50">
                  <td className="px-4 py-2">
                    <span className={`px-1.5 py-0.5 rounded text-xs ${SEVERITY_COLORS[log.severity] ?? "bg-gray-800 text-gray-400"}`}>
                      {log.severity}
                    </span>
                  </td>
                  <td className="px-4 py-2 text-gray-400">{SOURCE_LABELS[log.source] ?? log.source}</td>
                  <td className="px-4 py-2 font-mono text-gray-300">{log.event_type}</td>
                  <td className="px-4 py-2 text-gray-400 max-w-xs truncate">{log.message ?? "—"}</td>
                  <td className="px-4 py-2 text-gray-600 font-mono">
                    {log.organization_id ? (
                      <Link href={`/admin/organizations/${log.organization_id}`} className="text-blue-400 hover:underline">
                        {String(log.organization_id).slice(0, 8)}…
                      </Link>
                    ) : "—"}
                  </td>
                  <td className="px-4 py-2 text-gray-600 whitespace-nowrap">
                    {new Date(log.created_at).toLocaleString("es-AR")}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </div>
  );
}
