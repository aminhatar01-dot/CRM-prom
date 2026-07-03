import type { Metadata } from "next";
import Link from "next/link";
import { Bot, MessageSquareText, BookOpen, Workflow, FileText, Plug, Shield, Star, ArrowRight } from "lucide-react";
import { createClient } from "@/lib/supabase/server";
import { PublicNav } from "@/components/public-nav";
import { PublicFooter } from "@/components/public-footer";

export const metadata: Metadata = {
  title: "CRM PRO AI — CRM con IA para equipos comerciales",
  description: "Conecta WhatsApp, configura asistentes IA y automatiza tu proceso de ventas. CRM conversacional multi-tenant para equipos en LatAm.",
  openGraph: {
    title: "CRM PRO AI — CRM con IA para equipos comerciales",
    description: "Conecta WhatsApp, configura asistentes IA y automatiza tu proceso de ventas.",
    type: "website",
  },
};

const FEATURES = [
  {
    icon: MessageSquareText,
    title: "WhatsApp Business",
    description: "Conecta tu número oficial de WhatsApp Cloud API. Gestiona todas las conversaciones en equipo desde un inbox centralizado.",
    badge: null,
  },
  {
    icon: Bot,
    title: "Asistentes IA configurables",
    description: "Crea asistentes con tu tono, tus reglas y tu conocimiento. La IA responde como tú — sin inventar nada.",
    badge: null,
  },
  {
    icon: BookOpen,
    title: "Base de conocimiento RAG",
    description: "Sube documentos, FAQs y catálogos. La IA busca semánticamente y cita sus fuentes en cada respuesta.",
    badge: null,
  },
  {
    icon: Workflow,
    title: "Automatizaciones",
    description: "Triggers y acciones sin código: asignar responsables, enviar mensajes, crear tareas y cambiar estados de leads.",
    badge: null,
  },
  {
    icon: FileText,
    title: "Cotizaciones conversacionales",
    description: "Los asistentes pueden generar cotizaciones desde una conversación de WhatsApp, con los datos del catálogo real.",
    badge: null,
  },
  {
    icon: Plug,
    title: "Integration Hub",
    description: "Conecta Google Workspace, MercadoLibre, Tiendanube, Shopify y más. Cada organización gestiona sus propias integraciones.",
    badge: "Beta",
  },
];

const STEPS = [
  { n: "1", title: "Conecta WhatsApp", body: "Usa Meta Embedded Signup para conectar tu WABA oficial en minutos, directamente desde el panel." },
  { n: "2", title: "Configura tu asistente", body: "Define el nombre, instrucciones, tono y base de conocimiento de tu asistente IA en el onboarding guiado." },
  { n: "3", title: "Vende con IA", body: "Responde leads, clasifica contactos, genera cotizaciones y automatiza seguimientos — todo desde el inbox." },
];

export default async function LandingPage() {
  const supabase = await createClient();
  const { data: { user } } = await supabase.auth.getUser();

  let ctaHref = "/login";
  if (user) {
    const { data: membership } = await supabase
      .from("organization_members")
      .select("organization_id")
      .eq("user_id", user.id)
      .limit(1)
      .maybeSingle();
    ctaHref = membership ? "/dashboard" : "/onboarding";
  }

  const isLoggedIn = !!user;

  return (
    <div className="min-h-screen bg-white text-gray-900">
      <PublicNav ctaHref={ctaHref} />

      {/* Hero */}
      <section className="relative overflow-hidden bg-gradient-to-b from-blue-50 to-white px-4 py-20 text-center sm:px-6 sm:py-32">
        <div className="mx-auto max-w-3xl">
          <span className="inline-flex items-center gap-1.5 rounded-full bg-blue-100 px-3 py-1 text-xs font-medium text-blue-700">
            <Star className="size-3" />
            CRM conversacional con IA para LatAm
          </span>
          <h1 className="mt-6 text-4xl font-bold tracking-tight text-gray-900 sm:text-5xl lg:text-6xl">
            Tu equipo de ventas,<br />
            <span className="text-blue-600">potenciado por IA</span>
          </h1>
          <p className="mx-auto mt-6 max-w-xl text-lg text-gray-600">
            Conecta WhatsApp, configura asistentes inteligentes y automatiza tu proceso de ventas — sin código, sin límites de rubro.
          </p>
          <div className="mt-8 flex flex-wrap items-center justify-center gap-4">
            <Link
              href={ctaHref}
              className="inline-flex items-center gap-2 rounded-lg bg-blue-600 px-6 py-3 text-sm font-semibold text-white shadow-sm hover:bg-blue-700 transition-colors"
            >
              {isLoggedIn ? "Ir al panel" : "Empezar gratis"}
              <ArrowRight className="size-4" />
            </Link>
            <Link
              href="/demo"
              className="inline-flex items-center gap-2 rounded-lg border border-gray-300 bg-white px-6 py-3 text-sm font-semibold text-gray-700 hover:bg-gray-50 transition-colors"
            >
              Solicitar demo
            </Link>
          </div>
          <p className="mt-4 text-xs text-gray-500">
            Sin tarjeta de crédito. Plan Free disponible siempre.
          </p>
        </div>
      </section>

      {/* Features */}
      <section className="px-4 py-20 sm:px-6">
        <div className="mx-auto max-w-6xl">
          <div className="text-center mb-12">
            <h2 className="text-3xl font-bold text-gray-900">Todo lo que tu equipo necesita</h2>
            <p className="mt-3 text-gray-600">Un solo sistema para WhatsApp, IA, automatizaciones y gestión de clientes.</p>
          </div>
          <div className="grid grid-cols-1 gap-8 sm:grid-cols-2 lg:grid-cols-3">
            {FEATURES.map((f) => (
              <div key={f.title} className="rounded-xl border border-gray-200 p-6 hover:shadow-md transition-shadow">
                <div className="flex items-start justify-between gap-2">
                  <div className="flex size-10 items-center justify-center rounded-lg bg-blue-50">
                    <f.icon className="size-5 text-blue-600" />
                  </div>
                  {f.badge && (
                    <span className="rounded-full bg-amber-100 px-2 py-0.5 text-xs font-medium text-amber-700">
                      {f.badge}
                    </span>
                  )}
                </div>
                <h3 className="mt-4 text-base font-semibold text-gray-900">{f.title}</h3>
                <p className="mt-2 text-sm text-gray-600 leading-relaxed">{f.description}</p>
              </div>
            ))}
          </div>
          <div className="mt-8 text-center">
            <Link href="/features" className="text-sm font-medium text-blue-600 hover:text-blue-700">
              Ver todas las funciones →
            </Link>
          </div>
        </div>
      </section>

      {/* How it works */}
      <section className="bg-gray-50 px-4 py-20 sm:px-6">
        <div className="mx-auto max-w-4xl">
          <div className="text-center mb-12">
            <h2 className="text-3xl font-bold text-gray-900">Cómo funciona</h2>
            <p className="mt-3 text-gray-600">Empieza a vender con IA en tres pasos.</p>
          </div>
          <div className="grid grid-cols-1 gap-8 sm:grid-cols-3">
            {STEPS.map((s) => (
              <div key={s.n} className="text-center">
                <div className="mx-auto flex size-12 items-center justify-center rounded-full bg-blue-600 text-lg font-bold text-white">
                  {s.n}
                </div>
                <h3 className="mt-4 text-base font-semibold text-gray-900">{s.title}</h3>
                <p className="mt-2 text-sm text-gray-600 leading-relaxed">{s.body}</p>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* Security */}
      <section className="px-4 py-20 sm:px-6">
        <div className="mx-auto max-w-4xl">
          <div className="rounded-2xl bg-blue-600 px-8 py-12 text-center text-white">
            <Shield className="mx-auto size-10 mb-4 opacity-90" />
            <h2 className="text-2xl font-bold">Seguridad y privacidad por diseño</h2>
            <p className="mt-3 text-blue-100 max-w-xl mx-auto text-sm leading-relaxed">
              Multi-tenant estricto con RLS a nivel de base de datos. Cada organización es un tenant completamente aislado. Los tokens de WhatsApp están cifrados. Las credenciales de integraciones nunca llegan al frontend.
            </p>
            <div className="mt-6 flex flex-wrap justify-center gap-4 text-xs font-medium text-blue-100">
              <span>✓ RLS en todas las tablas</span>
              <span>✓ Tokens cifrados</span>
              <span>✓ Sin acceso cruzado entre orgs</span>
              <span>✓ Logs de auditoría</span>
            </div>
          </div>
        </div>
      </section>

      {/* Pricing teaser */}
      <section className="bg-gray-50 px-4 py-20 sm:px-6">
        <div className="mx-auto max-w-4xl text-center">
          <h2 className="text-3xl font-bold text-gray-900">Planes para cada etapa</h2>
          <p className="mt-3 text-gray-600">Desde el plan Free hasta Enterprise. Sin sorpresas.</p>
          <div className="mt-8 grid grid-cols-2 gap-4 sm:grid-cols-4 text-sm">
            {[
              { name: "Free", price: "$0", note: "Para empezar" },
              { name: "Starter", price: "$29", note: "Para equipos chicos" },
              { name: "Pro", price: "$79", note: "Para crecer" },
              { name: "Business", price: "$199", note: "Para escalar" },
            ].map((p) => (
              <div key={p.name} className="rounded-xl border bg-white p-4 text-center">
                <p className="font-semibold text-gray-900">{p.name}</p>
                <p className="mt-1 text-xl font-bold text-blue-600">{p.price}<span className="text-xs font-normal text-gray-500">/mes</span></p>
                <p className="mt-1 text-xs text-gray-500">{p.note}</p>
              </div>
            ))}
          </div>
          <Link
            href="/pricing"
            className="mt-6 inline-flex items-center gap-2 rounded-lg bg-blue-600 px-6 py-3 text-sm font-semibold text-white hover:bg-blue-700 transition-colors"
          >
            Ver todos los planes
            <ArrowRight className="size-4" />
          </Link>
        </div>
      </section>

      {/* CTA */}
      <section className="px-4 py-20 sm:px-6 text-center">
        <div className="mx-auto max-w-2xl">
          <h2 className="text-3xl font-bold text-gray-900">¿Listo para empezar?</h2>
          <p className="mt-3 text-gray-600">Crea tu cuenta gratis y conecta tu WhatsApp en minutos.</p>
          <div className="mt-8 flex flex-wrap items-center justify-center gap-4">
            <Link
              href={ctaHref}
              className="rounded-lg bg-blue-600 px-8 py-3 text-sm font-semibold text-white hover:bg-blue-700 transition-colors"
            >
              {isLoggedIn ? "Ir al panel" : "Empezar gratis"}
            </Link>
            <Link
              href="/demo"
              className="rounded-lg border border-gray-300 px-8 py-3 text-sm font-semibold text-gray-700 hover:bg-gray-50 transition-colors"
            >
              Hablar con el equipo
            </Link>
          </div>
        </div>
      </section>

      <PublicFooter />
    </div>
  );
}
