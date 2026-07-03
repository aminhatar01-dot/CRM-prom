import type { Metadata } from "next";
import Link from "next/link";
import { Bot, BookOpen, Zap, Shield, ArrowRight } from "lucide-react";
import { PublicNav } from "@/components/public-nav";
import { PublicFooter } from "@/components/public-footer";

export const metadata: Metadata = {
  title: "Asistentes IA — CRM PRO AI",
  description: "Configura asistentes IA con tu nombre, tono y base de conocimiento. La IA responde como tú, nunca inventa información y cita sus fuentes.",
  openGraph: {
    title: "Asistentes IA — CRM PRO AI",
    description: "Asistentes IA configurables que responden como tú y nunca inventan información.",
    type: "website",
  },
};

const MODES = [
  {
    mode: "human",
    label: "Modo asistido",
    description: "La IA sugiere una respuesta que el agente humano puede editar y aprobar antes de enviar. Ideal para equipos que quieren mantener control total.",
    badge: "Recomendado para empezar",
    badgeColor: "bg-blue-100 text-blue-700",
  },
  {
    mode: "ai",
    label: "Modo automático",
    description: "La IA responde directamente sin intervención humana. El agente puede monitorear las conversaciones y tomar el control cuando sea necesario.",
    badge: "Máxima escala",
    badgeColor: "bg-green-100 text-green-700",
  },
  {
    mode: "draft",
    label: "Modo borrador",
    description: "La IA prepara un borrador en cada mensaje pero no lo envía. El humano revisa y decide qué hacer.",
    badge: "Mayor control",
    badgeColor: "bg-gray-100 text-gray-700",
  },
];

const PRINCIPLES = [
  {
    icon: BookOpen,
    title: "Basado en hechos, no en invención",
    description: "El asistente usa tu base de conocimiento como única fuente de verdad. Si la información no está ahí, lo declara explícitamente en lugar de inventar.",
  },
  {
    icon: Shield,
    title: "Tu tono, tus reglas",
    description: "Configura nombre, personalidad, instrucciones y restricciones. La IA nunca sale del scope que tú defines.",
  },
  {
    icon: Zap,
    title: "Router inteligente",
    description: "Si tienes múltiples asistentes, el router selecciona automáticamente el más adecuado para cada conversación según su contexto.",
  },
  {
    icon: Bot,
    title: "Herramientas habilitables",
    description: "Activa capacidades por asistente: generación de cotizaciones, consulta a integraciones de Google, acceso a datos del CRM.",
  },
];

export default function AIAgentsPage() {
  return (
    <div className="min-h-screen bg-white text-gray-900">
      <PublicNav />

      <section className="bg-gradient-to-b from-blue-50 to-white px-4 py-16 text-center sm:px-6">
        <div className="mx-auto max-w-2xl">
          <h1 className="text-4xl font-bold tracking-tight text-gray-900">Asistentes IA</h1>
          <p className="mt-4 text-lg text-gray-600">
            IA que habla como tú, con tu conocimiento y tus reglas. Sin alucinaciones.
          </p>
        </div>
      </section>

      {/* Modes */}
      <section className="px-4 py-16 sm:px-6">
        <div className="mx-auto max-w-4xl">
          <h2 className="text-2xl font-bold text-gray-900 text-center mb-8">Tres modos de operación</h2>
          <div className="grid grid-cols-1 gap-6 sm:grid-cols-3">
            {MODES.map((m) => (
              <div key={m.mode} className="rounded-2xl border border-gray-200 p-6">
                <span className={`rounded-full px-2 py-0.5 text-xs font-medium ${m.badgeColor}`}>{m.badge}</span>
                <h3 className="mt-3 text-base font-semibold text-gray-900">{m.label}</h3>
                <p className="mt-2 text-sm text-gray-600 leading-relaxed">{m.description}</p>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* Principles */}
      <section className="bg-gray-50 px-4 py-16 sm:px-6">
        <div className="mx-auto max-w-4xl">
          <h2 className="text-2xl font-bold text-gray-900 text-center mb-8">Cómo funciona</h2>
          <div className="grid grid-cols-1 gap-8 sm:grid-cols-2">
            {PRINCIPLES.map((p) => (
              <div key={p.title} className="flex gap-4">
                <div className="flex size-10 shrink-0 items-center justify-center rounded-lg bg-blue-50">
                  <p.icon className="size-5 text-blue-600" />
                </div>
                <div>
                  <h3 className="font-semibold text-gray-900">{p.title}</h3>
                  <p className="mt-1 text-sm text-gray-600 leading-relaxed">{p.description}</p>
                </div>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* Config */}
      <section className="px-4 py-16 sm:px-6">
        <div className="mx-auto max-w-3xl">
          <h2 className="text-2xl font-bold text-gray-900 text-center mb-8">Qué puedes configurar</h2>
          <div className="grid grid-cols-2 gap-4 sm:grid-cols-3 text-sm">
            {[
              "Nombre del asistente",
              "Instrucciones y personalidad",
              "Tono (formal / informal)",
              "Modo (human / ai / draft)",
              "Base de conocimiento vinculada",
              "Límite de pasos por respuesta",
              "Timeout de respuesta",
              "Herramientas habilitadas",
              "Idioma de respuesta",
            ].map((item) => (
              <div key={item} className="flex items-center gap-2 rounded-lg border border-gray-200 p-3">
                <span className="text-green-500">✓</span>
                <span className="text-gray-700">{item}</span>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* Credits */}
      <section className="bg-blue-50 px-4 py-12 sm:px-6">
        <div className="mx-auto max-w-3xl text-center">
          <h2 className="text-xl font-bold text-gray-900">Créditos IA</h2>
          <p className="mt-3 text-sm text-gray-600 max-w-xl mx-auto leading-relaxed">
            Cada respuesta consume créditos IA basados en el uso real de tokens. 1 crédito ≈ 1.000 tokens. Los créditos se reponen mensualmente con tu plan y puedes comprar paquetes adicionales en cualquier momento sin cambiar de plan.
          </p>
          <Link href="/pricing" className="mt-6 inline-flex items-center gap-2 text-sm font-semibold text-blue-600 hover:text-blue-700">
            Ver créditos incluidos por plan <ArrowRight className="size-4" />
          </Link>
        </div>
      </section>

      <section className="px-4 py-16 sm:px-6 text-center">
        <div className="mx-auto max-w-xl">
          <h2 className="text-2xl font-bold text-gray-900">Empieza con tu primer asistente IA</h2>
          <p className="mt-3 text-sm text-gray-600">El onboarding guiado te ayuda a configurarlo en minutos.</p>
          <div className="mt-6 flex flex-wrap items-center justify-center gap-4">
            <Link href="/login" className="rounded-lg bg-blue-600 px-6 py-3 text-sm font-semibold text-white hover:bg-blue-700 transition-colors">
              Empezar gratis
            </Link>
            <Link href="/demo" className="rounded-lg border border-gray-300 px-6 py-3 text-sm font-semibold text-gray-700 hover:bg-gray-50 transition-colors">
              Solicitar demo
            </Link>
          </div>
        </div>
      </section>

      <PublicFooter />
    </div>
  );
}
