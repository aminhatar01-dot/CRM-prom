import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { createSupportTicket, addTicketMessage, getMyTickets } from "@/app/actions/support";

export const metadata: Metadata = { title: "Soporte" };

const CATEGORY_LABELS: Record<string, string> = {
  bug:         "Error / Bug",
  billing:     "Facturación",
  integration: "Integración",
  whatsapp:    "WhatsApp",
  ai:          "Asistente IA",
  other:       "Otro",
};

const STATUS_COLORS: Record<string, string> = {
  open:          "text-blue-700 bg-blue-50 border-blue-200",
  in_progress:   "text-yellow-700 bg-yellow-50 border-yellow-200",
  waiting_user:  "text-purple-700 bg-purple-50 border-purple-200",
  resolved:      "text-green-700 bg-green-50 border-green-200",
  closed:        "text-gray-600 bg-gray-50 border-gray-200",
};

const STATUS_LABELS: Record<string, string> = {
  open:         "Abierto",
  in_progress:  "En proceso",
  waiting_user: "Esperando respuesta",
  resolved:     "Resuelto",
  closed:       "Cerrado",
};

const PRIORITY_COLORS: Record<string, string> = {
  low:    "text-gray-500",
  normal: "text-blue-600",
  high:   "text-orange-600",
  urgent: "text-red-600 font-semibold",
};

export default async function SupportPage({
  searchParams,
}: {
  searchParams: Promise<Record<string, string>>;
}) {
  const sp = await searchParams;
  const errorMsg = sp.error ? decodeURIComponent(sp.error) : null;
  const saved    = sp.success === "1";
  const view     = sp.view ?? "list";

  let tickets: Awaited<ReturnType<typeof getMyTickets>> = [];
  let ticketsError: string | null = null;
  try {
    tickets = await getMyTickets();
  } catch {
    ticketsError = "No se pudieron cargar los tickets. La tabla de soporte puede estar pendiente de migración.";
  }

  async function handleCreate(formData: FormData) {
    "use server";
    const res = await createSupportTicket(formData);
    if (!res.ok) redirect(`/settings/support?error=${encodeURIComponent(res.error)}`);
    else redirect("/settings/support?success=1");
  }

  async function handleMessage(formData: FormData) {
    "use server";
    const res = await addTicketMessage(formData);
    if (!res.ok) redirect(`/settings/support?error=${encodeURIComponent(res.error)}`);
    else redirect("/settings/support?success=1");
  }

  return (
    <div className="p-6 max-w-3xl space-y-8">
      <div>
        <h1 className="text-2xl font-bold">Soporte</h1>
        <p className="text-sm text-muted-foreground mt-1">
          Abre un ticket para reportar problemas o consultar sobre facturación, integraciones o IA.
        </p>
      </div>

      {saved && (
        <p role="status" className="rounded-md border border-emerald-200 bg-emerald-50 px-4 py-3 text-sm text-emerald-800">
          Operación completada.
        </p>
      )}
      {errorMsg && (
        <p role="alert" className="rounded-md border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-800">
          {errorMsg}
        </p>
      )}
      {ticketsError && (
        <p role="alert" className="rounded-md border border-amber-200 bg-amber-50 px-4 py-3 text-sm text-amber-800">
          {ticketsError}
        </p>
      )}

      {/* New ticket form */}
      {view === "new" ? (
        <section className="rounded-lg border bg-card p-5 space-y-4">
          <h2 className="text-sm font-semibold uppercase tracking-wide text-muted-foreground">Nuevo ticket</h2>
          <form action={handleCreate} className="space-y-4">
            <div>
              <label className="block text-sm font-medium mb-1">Asunto</label>
              <input
                name="subject"
                required
                minLength={5}
                maxLength={200}
                placeholder="Describe brevemente el problema"
                className="w-full rounded-md border bg-background px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-primary"
              />
            </div>
            <div>
              <label className="block text-sm font-medium mb-1">Categoría</label>
              <select name="category" className="w-full rounded-md border bg-background px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-primary">
                {Object.entries(CATEGORY_LABELS).map(([v, l]) => (
                  <option key={v} value={v}>{l}</option>
                ))}
              </select>
            </div>
            <div>
              <label className="block text-sm font-medium mb-1">Descripción</label>
              <textarea
                name="body"
                required
                minLength={10}
                maxLength={5000}
                rows={5}
                placeholder="Describe el problema con el mayor detalle posible: qué hiciste, qué esperabas, qué ocurrió."
                className="w-full rounded-md border bg-background px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-primary"
              />
            </div>
            <div className="flex gap-3">
              <button type="submit" className="rounded-md bg-primary px-5 py-2 text-sm font-medium text-primary-foreground hover:bg-primary/90 transition-colors">
                Enviar ticket
              </button>
              <a href="/settings/support" className="rounded-md border px-5 py-2 text-sm font-medium text-muted-foreground hover:bg-muted/50 transition-colors">
                Cancelar
              </a>
            </div>
          </form>
        </section>
      ) : (
        <div className="flex justify-end">
          <a
            href="/settings/support?view=new"
            className="rounded-md bg-primary px-4 py-2 text-sm font-medium text-primary-foreground hover:bg-primary/90 transition-colors"
          >
            + Nuevo ticket
          </a>
        </div>
      )}

      {/* Tickets list */}
      <section className="space-y-3">
        <h2 className="text-sm font-semibold uppercase tracking-wide text-muted-foreground">
          Mis tickets ({tickets.length})
        </h2>

        {tickets.length === 0 ? (
          <div className="rounded-lg border bg-card p-8 text-center text-sm text-muted-foreground">
            No tienes tickets de soporte. Si necesitas ayuda, crea uno nuevo.
          </div>
        ) : (
          <div className="rounded-lg border divide-y">
            {tickets.map((t) => (
              <div key={t.id} className="p-4 space-y-1">
                <div className="flex items-start justify-between gap-3">
                  <p className="text-sm font-medium">{t.subject}</p>
                  <span className={`shrink-0 text-xs rounded-full border px-2 py-0.5 ${STATUS_COLORS[t.status] ?? ""}`}>
                    {STATUS_LABELS[t.status] ?? t.status}
                  </span>
                </div>
                <div className="flex items-center gap-3 text-xs text-muted-foreground">
                  <span>{CATEGORY_LABELS[t.category] ?? t.category}</span>
                  <span>·</span>
                  <span className={PRIORITY_COLORS[t.priority] ?? ""}>{t.priority}</span>
                  <span>·</span>
                  <span>{new Date(t.created_at).toLocaleDateString("es-AR")}</span>
                </div>
                {t.status !== "closed" && (
                  <form action={handleMessage} className="mt-3 flex gap-2">
                    <input type="hidden" name="ticket_id" value={t.id} />
                    <input
                      name="body"
                      placeholder="Agregar mensaje..."
                      className="flex-1 rounded-md border bg-background px-3 py-1.5 text-xs focus:outline-none focus:ring-1 focus:ring-primary"
                    />
                    <button type="submit" className="rounded-md bg-muted px-3 py-1.5 text-xs font-medium hover:bg-muted/80 transition-colors">
                      Enviar
                    </button>
                  </form>
                )}
              </div>
            ))}
          </div>
        )}
      </section>

      <section className="rounded-lg border bg-muted/30 p-4 text-sm text-muted-foreground">
        <p className="font-medium text-foreground mb-1">Contacto alternativo</p>
        <p>Para urgencias: <strong>soporte@crm-pro-ai.com</strong></p>
        <p className="mt-1">Tiempo de respuesta habitual: 24–48 hs hábiles.</p>
      </section>
    </div>
  );
}
