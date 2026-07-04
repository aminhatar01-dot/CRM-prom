import { adminGetAllTickets, adminUpdateTicket, adminReplyTicket } from "@/app/actions/support";

const CATEGORY_LABELS: Record<string, string> = {
  bug: "Bug", billing: "Facturación", integration: "Integración",
  whatsapp: "WhatsApp", ai: "IA", other: "Otro",
};
const STATUS_LABELS: Record<string, string> = {
  open: "Abierto", in_progress: "En proceso", waiting_user: "Esperando",
  resolved: "Resuelto", closed: "Cerrado",
};
const STATUS_COLORS: Record<string, string> = {
  open: "bg-blue-900/40 text-blue-300", in_progress: "bg-yellow-900/40 text-yellow-300",
  waiting_user: "bg-purple-900/40 text-purple-300", resolved: "bg-green-900/40 text-green-300",
  closed: "bg-gray-800 text-gray-400",
};
const PRIORITY_COLORS: Record<string, string> = {
  low: "text-gray-400", normal: "text-blue-400",
  high: "text-orange-400", urgent: "text-red-400 font-semibold",
};

export default async function AdminSupportPage() {
  let tickets: Awaited<ReturnType<typeof adminGetAllTickets>> = [];
  let loadError: string | null = null;
  try {
    tickets = await adminGetAllTickets();
  } catch {
    loadError = "No se pudieron cargar los tickets. Verifica que la migración de FASE 38 esté aplicada (npx supabase db push).";
  }

  const open       = tickets.filter((t) => t.status === "open");
  const inProgress = tickets.filter((t) => t.status === "in_progress" || t.status === "waiting_user");
  const resolved   = tickets.filter((t) => t.status === "resolved" || t.status === "closed");

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <h1 className="text-2xl font-bold">Soporte — Tickets</h1>
        <div className="flex gap-3 text-xs text-gray-400">
          <span className="bg-blue-900/40 text-blue-300 px-2 py-1 rounded">{open.length} abiertos</span>
          <span className="bg-yellow-900/40 text-yellow-300 px-2 py-1 rounded">{inProgress.length} en proceso</span>
          <span className="bg-gray-800 text-gray-400 px-2 py-1 rounded">{resolved.length} cerrados</span>
        </div>
      </div>

      {loadError && (
        <div className="bg-yellow-900/30 border border-yellow-700 rounded-lg p-4 text-sm text-yellow-300">
          {loadError}
        </div>
      )}

      {tickets.length === 0 && !loadError ? (
        <div className="bg-gray-900 border border-gray-800 rounded-lg p-8 text-center text-gray-500 text-sm">
          No hay tickets de soporte todavía.
        </div>
      ) : (
        <div className="space-y-4">
          {tickets.map((ticket) => {
            const org = ticket.organizations as { name: string; slug: string } | null;
            return (
              <div key={ticket.id} className="bg-gray-900 border border-gray-800 rounded-lg p-5 space-y-4">
                {/* Header */}
                <div className="flex items-start justify-between gap-3">
                  <div className="flex-1 min-w-0">
                    <p className="font-medium text-white">{ticket.subject}</p>
                    <div className="flex flex-wrap items-center gap-2 mt-1 text-xs">
                      <span className={`px-1.5 py-0.5 rounded text-xs ${STATUS_COLORS[ticket.status] ?? "bg-gray-800 text-gray-400"}`}>
                        {STATUS_LABELS[ticket.status] ?? ticket.status}
                      </span>
                      <span className="text-gray-500">{CATEGORY_LABELS[ticket.category] ?? ticket.category}</span>
                      <span className={`text-xs ${PRIORITY_COLORS[ticket.priority] ?? "text-gray-400"}`}>{ticket.priority}</span>
                      {org && (
                        <a href={`/admin/organizations/${ticket.organization_id}`} className="text-blue-400 hover:underline">
                          {org.name}
                        </a>
                      )}
                      <span className="text-gray-600">{new Date(ticket.created_at).toLocaleString("es-AR")}</span>
                    </div>
                  </div>
                </div>

                {/* Status/priority actions */}
                <form action={adminUpdateTicket} className="flex flex-wrap gap-3 items-end">
                  <input type="hidden" name="ticket_id" value={ticket.id} />
                  <div>
                    <label className="block text-xs text-gray-400 mb-1">Estado</label>
                    <select name="status" defaultValue={ticket.status} className="bg-gray-800 border border-gray-700 rounded px-2 py-1 text-sm text-white text-xs">
                      {Object.entries(STATUS_LABELS).map(([v, l]) => <option key={v} value={v}>{l}</option>)}
                    </select>
                  </div>
                  <div>
                    <label className="block text-xs text-gray-400 mb-1">Prioridad</label>
                    <select name="priority" defaultValue={ticket.priority} className="bg-gray-800 border border-gray-700 rounded px-2 py-1 text-sm text-white text-xs">
                      {["low", "normal", "high", "urgent"].map((p) => <option key={p} value={p}>{p}</option>)}
                    </select>
                  </div>
                  <button type="submit" className="bg-gray-700 hover:bg-gray-600 text-white px-3 py-1.5 rounded text-xs font-medium">
                    Actualizar
                  </button>
                </form>

                {/* Reply */}
                {ticket.status !== "closed" && (
                  <form action={adminReplyTicket} className="space-y-2">
                    <input type="hidden" name="ticket_id" value={ticket.id} />
                    <textarea
                      name="body"
                      rows={2}
                      placeholder="Responder al usuario..."
                      className="w-full bg-gray-800 border border-gray-700 rounded px-3 py-2 text-sm text-white placeholder-gray-500"
                    />
                    <div className="flex gap-3 items-center">
                      <button type="submit" name="is_internal" value="false" className="bg-blue-700 hover:bg-blue-600 text-white px-3 py-1.5 rounded text-xs font-medium">
                        Responder (visible al cliente)
                      </button>
                      <button type="submit" name="is_internal" value="true" className="bg-gray-700 hover:bg-gray-600 text-white px-3 py-1.5 rounded text-xs font-medium">
                        Nota interna
                      </button>
                    </div>
                  </form>
                )}
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}
