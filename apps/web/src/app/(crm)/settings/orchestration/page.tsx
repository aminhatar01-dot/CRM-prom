import { redirect } from "next/navigation";
import { requireUser } from "@/lib/auth";
import { getActiveOrganization } from "@/lib/organization";
import { roleCapabilities } from "@/lib/permissions/roles";
import {
  getOrchestrationConfigAction,
  updateOrchestrationModeAction,
  updateOrchestrationFeaturesAction,
  getOrchestrationRunsAction,
} from "@/app/actions/orchestration";

const MODE_LABELS: Record<string, string> = {
  legacy_router:          "Legacy Router (predeterminado)",
  orchestrator_v2_draft:  "Orchestrator v2 — Modo Borrador",
  orchestrator_v2_auto:   "Orchestrator v2 — Modo Automático",
};

const MODE_DESCRIPTIONS: Record<string, string> = {
  legacy_router:          "Comportamiento actual sin cambios. Recomendado para producción.",
  orchestrator_v2_draft:  "Usa el Orchestrator v2 para análisis y planificación, pero siempre genera borrador. Seguro para pruebas.",
  orchestrator_v2_auto:   "Auto-envía cuando confianza es alta y riesgo es bajo. Solo activar tras validar en modo borrador.",
};

export default async function OrchestrationSettingsPage() {
  const { supabase, user } = await requireUser();
  const org = await getActiveOrganization(supabase, user);
  const capabilities = roleCapabilities(org.role);
  if (!capabilities.manageSettings) redirect("/dashboard");

  const [config, recentRuns] = await Promise.all([
    getOrchestrationConfigAction(),
    getOrchestrationRunsAction({ limit: 10 }),
  ]);

  const currentMode = config?.mode ?? "legacy_router";

  return (
    <div className="max-w-3xl mx-auto py-8 px-4 space-y-8">
      <div>
        <h1 className="text-2xl font-bold">AI Orchestrator v2</h1>
        <p className="text-sm text-muted-foreground mt-1">
          Configuración del supervisor inteligente de asistentes. Por defecto usa el router legado.
        </p>
      </div>

      {/* Mode selector */}
      <section className="border rounded-lg p-6 space-y-4">
        <h2 className="text-lg font-semibold">Modo de orquestación</h2>
        <form action={updateOrchestrationModeAction} className="space-y-4">
          <div className="space-y-3">
            {(["legacy_router", "orchestrator_v2_draft", "orchestrator_v2_auto"] as const).map((mode) => (
              <label
                key={mode}
                className={`flex items-start gap-3 p-3 rounded-lg border cursor-pointer transition-colors ${
                  currentMode === mode ? "border-primary bg-primary/5" : "border-border hover:border-primary/40"
                }`}
              >
                <input
                  type="radio"
                  name="mode"
                  value={mode}
                  defaultChecked={currentMode === mode}
                  className="mt-1"
                />
                <div>
                  <div className="font-medium text-sm">{MODE_LABELS[mode]}</div>
                  <div className="text-xs text-muted-foreground mt-0.5">{MODE_DESCRIPTIONS[mode]}</div>
                </div>
              </label>
            ))}
          </div>

          {/* Safety confirmation for auto mode */}
          <div className="text-xs text-muted-foreground bg-amber-50 border border-amber-200 rounded p-3">
            Para activar <strong>Modo Automático</strong> escribe <code className="font-mono">CONFIRMAR_AUTO</code> en el campo de abajo.
            Dejar vacío para Legado o Borrador.
          </div>
          <input
            type="text"
            name="confirm_auto"
            placeholder="Solo requerido para Modo Automático"
            className="w-full px-3 py-2 border rounded-lg text-sm font-mono"
          />
          <button
            type="submit"
            className="px-4 py-2 bg-primary text-primary-foreground rounded-lg text-sm font-medium"
          >
            Guardar modo
          </button>
        </form>
      </section>

      {/* Feature flags */}
      <section className="border rounded-lg p-6 space-y-4">
        <h2 className="text-lg font-semibold">Capacidades del Orchestrator v2</h2>
        <p className="text-xs text-muted-foreground">
          Solo aplican cuando el modo es <strong>orchestrator_v2_draft</strong> o <strong>orchestrator_v2_auto</strong>.
        </p>
        <form action={updateOrchestrationFeaturesAction} className="space-y-4">
          {[
            { key: "memory_enabled",        label: "Memoria operativa",       desc: "Guarda preferencias, objeciones y datos comerciales por conversación." },
            { key: "planning_enabled",       label: "Planificación estructurada", desc: "Genera un plan de pasos antes de responder." },
            { key: "auto_qa_enabled",        label: "Validación automática (QA)", desc: "Verifica la respuesta antes de enviarla. Bloquea alucinaciones de precios." },
            { key: "tool_planning_enabled",  label: "Planificación de herramientas", desc: "El orquestador decide qué herramientas usar según la intención." },
            { key: "supervisor_enabled",     label: "Modo supervisor",          desc: "Un asistente supervisor coordina a los demás (experimental)." },
          ].map(({ key, label, desc }) => (
            <div key={key} className="flex items-start gap-3">
              <div className="flex items-center gap-2 min-w-[200px]">
                <input
                  type="hidden"
                  name={key}
                  value="false"
                />
                <input
                  type="checkbox"
                  name={key}
                  id={key}
                  value="true"
                  defaultChecked={(config as Record<string, unknown>)?.[key] === true}
                />
                <label htmlFor={key} className="text-sm font-medium cursor-pointer">{label}</label>
              </div>
              <p className="text-xs text-muted-foreground">{desc}</p>
            </div>
          ))}

          <div className="grid grid-cols-2 gap-4">
            <div>
              <label className="text-xs font-medium">Umbral de confianza mínimo</label>
              <input
                type="number"
                name="confidence_threshold"
                min="0"
                max="1"
                step="0.05"
                defaultValue={config?.confidence_threshold ?? 0.70}
                className="w-full mt-1 px-3 py-2 border rounded text-sm"
              />
              <p className="text-xs text-muted-foreground mt-0.5">
                Por debajo de este valor → borrador. (0.0–1.0)
              </p>
            </div>
            <div>
              <label className="text-xs font-medium">Umbral de derivación humana</label>
              <input
                type="number"
                name="human_handoff_threshold"
                min="0"
                max="1"
                step="0.05"
                defaultValue={config?.human_handoff_threshold ?? 0.40}
                className="w-full mt-1 px-3 py-2 border rounded text-sm"
              />
              <p className="text-xs text-muted-foreground mt-0.5">
                Por debajo de este valor → derivar humano. (0.0–1.0)
              </p>
            </div>
          </div>

          <button
            type="submit"
            className="px-4 py-2 bg-primary text-primary-foreground rounded-lg text-sm font-medium"
          >
            Guardar capacidades
          </button>
        </form>
      </section>

      {/* Recent orchestration runs */}
      <section className="border rounded-lg p-6 space-y-4">
        <h2 className="text-lg font-semibold">Últimas ejecuciones del Orchestrator v2</h2>
        {recentRuns.length === 0 ? (
          <p className="text-sm text-muted-foreground">Sin ejecuciones registradas. Activa el modo borrador y recibe un mensaje para ver resultados.</p>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-xs border-collapse">
              <thead>
                <tr className="border-b text-left">
                  <th className="py-2 pr-3 font-medium text-muted-foreground">Intención</th>
                  <th className="py-2 pr-3 font-medium text-muted-foreground">Confianza</th>
                  <th className="py-2 pr-3 font-medium text-muted-foreground">Asistente</th>
                  <th className="py-2 pr-3 font-medium text-muted-foreground">Riesgo</th>
                  <th className="py-2 pr-3 font-medium text-muted-foreground">Decisión</th>
                  <th className="py-2 pr-3 font-medium text-muted-foreground">QA</th>
                  <th className="py-2 font-medium text-muted-foreground">Fecha</th>
                </tr>
              </thead>
              <tbody>
                {recentRuns.map((run) => (
                  <tr key={run.id} className="border-b last:border-0">
                    <td className="py-2 pr-3">{run.detected_intent ?? "—"}</td>
                    <td className="py-2 pr-3">{run.intent_confidence ? `${(run.intent_confidence * 100).toFixed(0)}%` : "—"}</td>
                    <td className="py-2 pr-3">{run.selected_assistant_name ?? "—"}</td>
                    <td className="py-2 pr-3">
                      <span className={`px-1.5 py-0.5 rounded text-[10px] font-medium ${
                        run.risk_level === "low" ? "bg-green-100 text-green-800" :
                        run.risk_level === "medium" ? "bg-yellow-100 text-yellow-800" :
                        "bg-red-100 text-red-800"
                      }`}>
                        {run.risk_level ?? "—"}
                      </span>
                    </td>
                    <td className="py-2 pr-3">
                      <span className="font-mono text-[10px]">{run.send_policy ?? "—"}</span>
                    </td>
                    <td className="py-2 pr-3">
                      {run.validation_passed === null ? "—" :
                        run.validation_passed ? "✅" : `❌ ${run.validation_score?.toFixed(2)}`}
                    </td>
                    <td className="py-2 text-muted-foreground">
                      {new Date(run.created_at).toLocaleString("es-AR", { month: "2-digit", day: "2-digit", hour: "2-digit", minute: "2-digit" })}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </section>

      {/* Info section */}
      <section className="border rounded-lg p-6 bg-muted/30 space-y-2">
        <h2 className="text-base font-semibold">¿Cómo probar?</h2>
        <ol className="text-sm space-y-1 list-decimal list-inside text-muted-foreground">
          <li>Selecciona <strong>Orchestrator v2 — Modo Borrador</strong> y guarda.</li>
          <li>Activa <strong>Validación automática</strong> y <strong>Planificación</strong>.</li>
          <li>Envía un mensaje de WhatsApp o usa el Inbox con IA activada.</li>
          <li>Verifica la tabla de ejecuciones de arriba para ver el plan y la decisión.</li>
          <li>Si los resultados son buenos, puedes activar el modo automático con confirmación explícita.</li>
        </ol>
      </section>
    </div>
  );
}
