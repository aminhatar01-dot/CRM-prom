import { adminGetSystemStatus, adminGetAuditLog } from "@/app/actions/admin";
import { adminGetIncidents, adminGetAlerts, adminCreateIncident, adminUpdateIncident, adminResolveAlert } from "@/app/actions/monitoring";
import Link from "next/link";

const SEVERITY_COLORS: Record<string, string> = {
  minor:    "bg-yellow-900/40 text-yellow-300",
  major:    "bg-orange-900/40 text-orange-300",
  critical: "bg-red-900/60 text-red-200",
};

const INCIDENT_STATUS_COLORS: Record<string, string> = {
  investigating: "bg-yellow-900/40 text-yellow-300",
  identified:    "bg-orange-900/40 text-orange-300",
  monitoring:    "bg-blue-900/40 text-blue-300",
  resolved:      "bg-green-900/40 text-green-300",
};

const ALERT_SEVERITY_COLORS: Record<string, string> = {
  info:     "bg-blue-900/40 text-blue-300",
  warning:  "bg-yellow-900/40 text-yellow-300",
  error:    "bg-red-900/40 text-red-300",
  critical: "bg-red-900/70 text-red-200",
};

export default async function AdminSystemPage() {
  const [status, auditLog, incidents, alerts] = await Promise.all([
    adminGetSystemStatus(),
    adminGetAuditLog(),
    adminGetIncidents(false),
    adminGetAlerts(true),
  ]);

  return (
    <div className="space-y-8">
      <h1 className="text-2xl font-bold">Sistema</h1>

      {/* Stats */}
      <div className="grid grid-cols-3 gap-4">
        <Stat label="Organizaciones"   value={status.total_organizations} />
        <Stat label="Jobs pendientes"  value={status.jobs_pending}     color="text-yellow-400" />
        <Stat label="Jobs running"     value={status.jobs_running}     color="text-green-400" />
        <Stat label="Dead Letter"      value={status.jobs_dead_letter} color={status.jobs_dead_letter > 0 ? "text-red-400" : "text-gray-400"} />
        <Stat label="Errores 24h"      value={status.errors_last_24h}  color={status.errors_last_24h > 0 ? "text-orange-400" : "text-gray-400"} />
        <Stat label="Orgs sin créditos" value={status.low_credit_orgs} color={status.low_credit_orgs > 0 ? "text-red-400" : "text-gray-400"} />
      </div>

      {/* Quick links */}
      <div className="flex flex-wrap gap-3">
        <Link href="/settings/operations" className="text-sm text-blue-400 hover:text-blue-300 bg-gray-900 border border-gray-800 px-4 py-2 rounded">
          → Panel Operativo (jobs/logs)
        </Link>
        <Link href="/admin/observability" className="text-sm text-blue-400 hover:text-blue-300 bg-gray-900 border border-gray-800 px-4 py-2 rounded">
          → Event Logs (observabilidad)
        </Link>
        <Link href="/api/health" target="_blank" className="text-sm text-blue-400 hover:text-blue-300 bg-gray-900 border border-gray-800 px-4 py-2 rounded">
          → Healthcheck API
        </Link>
      </div>

      {/* Internal alerts */}
      <div className="bg-gray-900 border border-gray-800 rounded-lg">
        <div className="px-4 py-3 border-b border-gray-800 flex items-center justify-between">
          <h2 className="text-sm font-semibold text-gray-300 uppercase tracking-wide">
            Alertas internas ({alerts.length})
          </h2>
        </div>
        {alerts.length === 0 ? (
          <div className="px-4 py-5 text-green-400 text-sm">Sin alertas activas. ✓</div>
        ) : (
          <div className="divide-y divide-gray-800">
            {alerts.map((alert) => (
              <div key={alert.id} className="px-4 py-3 flex items-start justify-between gap-4">
                <div className="flex-1 min-w-0">
                  <div className="flex items-center gap-2 mb-1">
                    <span className={`text-xs px-1.5 py-0.5 rounded ${ALERT_SEVERITY_COLORS[alert.severity] ?? "bg-gray-800 text-gray-400"}`}>
                      {alert.severity}
                    </span>
                    <span className="text-xs text-gray-500 font-mono">{alert.alert_type}</span>
                  </div>
                  <p className="text-sm text-white font-medium">{alert.title}</p>
                  <p className="text-xs text-gray-400 mt-0.5">{alert.message}</p>
                  {alert.organization_id && (
                    <Link href={`/admin/organizations/${alert.organization_id}`} className="text-xs text-blue-400 hover:underline">
                      Org: {alert.organization_id.slice(0, 8)}…
                    </Link>
                  )}
                  <p className="text-xs text-gray-600 mt-1">{new Date(alert.created_at).toLocaleString("es-AR")}</p>
                </div>
                <form action={adminResolveAlert}>
                  <input type="hidden" name="alert_id" value={alert.id} />
                  <button type="submit" className="text-xs text-green-400 hover:text-green-300 bg-green-900/30 px-3 py-1 rounded border border-green-800">
                    Resolver
                  </button>
                </form>
              </div>
            ))}
          </div>
        )}
      </div>

      {/* Active incidents */}
      <div className="bg-gray-900 border border-gray-800 rounded-lg">
        <div className="px-4 py-3 border-b border-gray-800 flex items-center justify-between">
          <h2 className="text-sm font-semibold text-gray-300 uppercase tracking-wide">
            Incidentes activos ({incidents.length})
          </h2>
        </div>

        {/* Create incident form */}
        <div className="px-4 py-4 border-b border-gray-800">
          <form action={adminCreateIncident} className="grid grid-cols-2 gap-3">
            <input name="title" required placeholder="Título del incidente" className="bg-gray-800 border border-gray-700 rounded px-3 py-2 text-sm text-white col-span-2" />
            <textarea name="message" required rows={2} placeholder="Descripción / actualización" className="bg-gray-800 border border-gray-700 rounded px-3 py-2 text-sm text-white col-span-2" />
            <div>
              <label className="block text-xs text-gray-400 mb-1">Estado</label>
              <select name="status" className="w-full bg-gray-800 border border-gray-700 rounded px-2 py-1.5 text-sm text-white">
                {["investigating", "identified", "monitoring"].map((s) => <option key={s} value={s}>{s}</option>)}
              </select>
            </div>
            <div>
              <label className="block text-xs text-gray-400 mb-1">Severidad</label>
              <select name="severity" className="w-full bg-gray-800 border border-gray-700 rounded px-2 py-1.5 text-sm text-white">
                {["minor", "major", "critical"].map((s) => <option key={s} value={s}>{s}</option>)}
              </select>
            </div>
            <input name="affected_services" placeholder="Servicios afectados (separados por coma)" className="bg-gray-800 border border-gray-700 rounded px-3 py-2 text-sm text-white col-span-2" />
            <button type="submit" className="bg-red-800 hover:bg-red-700 text-white px-4 py-2 rounded text-sm font-medium col-span-2">
              Crear incidente
            </button>
          </form>
        </div>

        {incidents.length === 0 ? (
          <div className="px-4 py-5 text-green-400 text-sm">Sin incidentes activos. ✓</div>
        ) : (
          <div className="divide-y divide-gray-800">
            {incidents.map((incident) => (
              <div key={incident.id} className="px-4 py-3">
                <div className="flex items-start justify-between gap-3">
                  <div className="flex-1 min-w-0">
                    <div className="flex items-center gap-2 mb-1">
                      <span className={`text-xs px-1.5 py-0.5 rounded ${SEVERITY_COLORS[incident.severity] ?? "bg-gray-800 text-gray-400"}`}>
                        {incident.severity}
                      </span>
                      <span className={`text-xs px-1.5 py-0.5 rounded ${INCIDENT_STATUS_COLORS[incident.status] ?? "bg-gray-800 text-gray-400"}`}>
                        {incident.status}
                      </span>
                    </div>
                    <p className="text-sm text-white font-medium">{incident.title}</p>
                    <p className="text-xs text-gray-400 mt-0.5">{incident.message}</p>
                    {incident.affected_services.length > 0 && (
                      <p className="text-xs text-gray-500 mt-0.5">Servicios: {incident.affected_services.join(", ")}</p>
                    )}
                    <p className="text-xs text-gray-600 mt-1">{new Date(incident.started_at).toLocaleString("es-AR")}</p>
                  </div>
                  <form action={adminUpdateIncident} className="flex gap-2 items-start">
                    <input type="hidden" name="incident_id" value={incident.id} />
                    <select name="status" defaultValue={incident.status} className="bg-gray-800 border border-gray-700 rounded px-2 py-1 text-xs text-white">
                      {["investigating", "identified", "monitoring", "resolved"].map((s) => <option key={s} value={s}>{s}</option>)}
                    </select>
                    <button type="submit" className="text-xs bg-gray-700 hover:bg-gray-600 text-white px-2 py-1 rounded">
                      Actualizar
                    </button>
                  </form>
                </div>
              </div>
            ))}
          </div>
        )}
      </div>

      {/* Maintenance / backups info */}
      <div className="bg-gray-900 border border-gray-800 rounded-lg p-5">
        <h2 className="text-sm font-semibold text-gray-300 uppercase tracking-wide mb-3">Mantenimiento</h2>
        <div className="space-y-2 text-xs text-gray-400">
          <p>• <strong className="text-gray-300">Backups Supabase:</strong> Configurar en el panel de Supabase → Project Settings → Backups. PITR disponible en planes Pro+.</p>
          <p>• <strong className="text-gray-300">Migraciones:</strong> Usar <code className="bg-gray-800 px-1 rounded">npm run db:push</code> para aplicar incrementalmente. Nunca <code className="bg-gray-800 px-1 rounded">db reset</code> en producción.</p>
          <p>• <strong className="text-gray-300">Event logs:</strong> Programar archivado de registros &gt; 90 días.</p>
          <p>• <strong className="text-gray-300">Job Queue DLQ:</strong> Revisar semanalmente. Usar panel operativo para reintentar o cancelar.</p>
          <p>• <strong className="text-gray-300">Tokens OAuth:</strong> Se renuevan automáticamente. Revisar en Integration Hub si alguna conexión expira.</p>
        </div>
      </div>

      {/* Audit log */}
      <div className="bg-gray-900 border border-gray-800 rounded-lg">
        <div className="px-4 py-3 border-b border-gray-800">
          <h2 className="text-sm font-semibold text-gray-300 uppercase tracking-wide">Log de auditoría admin</h2>
        </div>
        {auditLog.length === 0 ? (
          <div className="px-4 py-6 text-gray-500 text-sm">Sin acciones auditadas aún.</div>
        ) : (
          <table className="w-full text-xs">
            <thead className="text-gray-400 uppercase">
              <tr>
                <th className="px-4 py-2 text-left">Acción</th>
                <th className="px-4 py-2 text-left">Entidad</th>
                <th className="px-4 py-2 text-left">Org</th>
                <th className="px-4 py-2 text-left">Fecha</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-gray-800">
              {auditLog.map((log) => (
                <tr key={log.id} className="hover:bg-gray-900/50">
                  <td className="px-4 py-2 text-white font-medium">{log.action}</td>
                  <td className="px-4 py-2 text-gray-400">{log.entity_type}</td>
                  <td className="px-4 py-2 text-gray-500 font-mono">
                    {log.organization_id
                      ? <Link href={`/admin/organizations/${log.organization_id}`} className="text-blue-400 hover:underline">{String(log.organization_id).slice(0, 8)}…</Link>
                      : "—"}
                  </td>
                  <td className="px-4 py-2 text-gray-500">{new Date(log.created_at).toLocaleString("es-AR")}</td>
                </tr>
              ))}
            </tbody>
          </table>
        )}
      </div>
    </div>
  );
}

function Stat({ label, value, color = "text-white" }: { label: string; value: number; color?: string }) {
  return (
    <div className="bg-gray-900 border border-gray-800 rounded-lg p-4">
      <div className={`text-2xl font-bold font-mono ${color}`}>{value}</div>
      <div className="text-xs text-gray-400 mt-1">{label}</div>
    </div>
  );
}
