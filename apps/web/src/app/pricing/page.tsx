import type { Metadata } from "next";
import Link from "next/link";
import { Check, Minus, ArrowRight } from "lucide-react";
import { PublicNav } from "@/components/public-nav";
import { PublicFooter } from "@/components/public-footer";
import { isBillingTestMode } from "@/lib/billing/providers";

export const metadata: Metadata = {
  title: "Precios — CRM PRO AI",
  description: "Planes y precios para CRM PRO AI. Desde Free hasta Enterprise. Sin sorpresas ni costos ocultos.",
  openGraph: {
    title: "Precios — CRM PRO AI",
    description: "Planes y precios para CRM PRO AI. Desde Free hasta Enterprise.",
    type: "website",
  },
};

const PLANS = [
  {
    slug: "free",
    name: "Free",
    price: 0,
    priceAnnual: null,
    credits: "1.000",
    users: "3",
    assistants: "1",
    automations: "1",
    channels: "WebChat",
    integrations: "—",
    knowledge: "Basica",
    highlight: false,
    cta: "Empezar gratis",
    ctaHref: "/login",
    features: [
      "1.000 créditos IA / mes",
      "3 miembros de equipo",
      "1 asistente IA",
      "1 automatización",
      "WebChat embebible",
      "Inbox centralizado",
      "Pipeline de leads",
      "Soporte básico",
    ],
    missing: ["WhatsApp Cloud API", "Base de conocimiento RAG", "Integration Hub", "Cotizaciones IA"],
  },
  {
    slug: "starter",
    name: "Starter",
    price: 29,
    priceAnnual: 279,
    credits: "5.000",
    users: "10",
    assistants: "5",
    automations: "10",
    channels: "WhatsApp + WebChat",
    integrations: "Basicas",
    knowledge: "Standard",
    highlight: false,
    cta: "Empezar Starter",
    ctaHref: "/login?plan=starter",
    features: [
      "5.000 créditos IA / mes",
      "10 miembros de equipo",
      "5 asistentes IA",
      "10 automatizaciones",
      "WhatsApp Cloud API",
      "WebChat embebible",
      "Base de conocimiento",
      "Smart Tags y Variables",
      "Soporte estándar",
    ],
    missing: ["Integration Hub completo", "Cotizaciones IA"],
  },
  {
    slug: "pro",
    name: "Pro",
    price: 79,
    priceAnnual: 759,
    credits: "20.000",
    users: "25",
    assistants: "20",
    automations: "50",
    channels: "WhatsApp + WebChat",
    integrations: "Google Workspace",
    knowledge: "RAG completo",
    highlight: true,
    cta: "Empezar Pro",
    ctaHref: "/login?plan=pro",
    features: [
      "20.000 créditos IA / mes",
      "25 miembros de equipo",
      "20 asistentes IA",
      "50 automatizaciones",
      "WhatsApp + WebChat",
      "Base de conocimiento RAG",
      "Google Workspace (OAuth)",
      "Cotizaciones conversacionales",
      "Smart Tags y Variables",
      "Soporte prioritario",
    ],
    missing: [],
  },
  {
    slug: "business",
    name: "Business",
    price: 199,
    priceAnnual: 1909,
    credits: "100.000",
    users: "50",
    assistants: "50",
    automations: "Ilimitadas",
    channels: "Todos los canales",
    integrations: "Hub completo",
    knowledge: "RAG completo",
    highlight: false,
    cta: "Empezar Business",
    ctaHref: "/login?plan=business",
    features: [
      "100.000 créditos IA / mes",
      "50 miembros de equipo",
      "50 asistentes IA",
      "Automatizaciones ilimitadas",
      "Todos los canales",
      "Integration Hub completo",
      "Base de conocimiento RAG",
      "Cotizaciones IA",
      "Google + integraciones avanzadas",
      "Soporte premium",
    ],
    missing: [],
  },
  {
    slug: "enterprise",
    name: "Enterprise",
    price: null,
    priceAnnual: null,
    credits: "500.000+",
    users: "Ilimitados",
    assistants: "Ilimitados",
    automations: "Ilimitadas",
    channels: "Todos los canales",
    integrations: "Hub completo + custom",
    knowledge: "RAG ilimitado",
    highlight: false,
    cta: "Contactar ventas",
    ctaHref: "/demo",
    features: [
      "500.000+ créditos IA / mes",
      "Miembros ilimitados",
      "Asistentes ilimitados",
      "Sin límites de ningún tipo",
      "SLA garantizado",
      "Onboarding personalizado",
      "Implementación customizada",
      "Soporte dedicado",
    ],
    missing: [],
  },
];

const FAQ = [
  {
    q: "¿Qué es un crédito IA?",
    a: "1 crédito equivale a ~1.000 tokens de OpenAI (redondeado hacia arriba). En promedio, una respuesta corta usa 2-5 créditos y una larga con contexto usa 10-30 créditos.",
  },
  {
    q: "¿Puedo cambiar de plan en cualquier momento?",
    a: "Sí. Puedes solicitar un upgrade desde Configuración → Plan. Los cambios son manuales o automáticos dependiendo del proveedor de pagos configurado.",
  },
  {
    q: "¿Qué pasa si me quedo sin créditos?",
    a: "Puedes comprar paquetes adicionales de créditos (10.000 / 50.000 / 100.000) sin necesidad de cambiar de plan.",
  },
  {
    q: "¿El plan Free es realmente gratuito?",
    a: "Sí. El plan Free no requiere tarjeta de crédito y está disponible sin límite de tiempo con las restricciones indicadas.",
  },
  {
    q: "¿Las integraciones de Integration Hub funcionan completamente?",
    a: "Google Workspace (Gmail, Calendar, Sheets, Drive) está disponible con OAuth real desde el plan Pro. El resto del Hub está en Beta — la arquitectura está lista y los providers se activan progresivamente.",
  },
];

export default function PricingPage() {
  const isTestMode = isBillingTestMode();
  return (
    <div className="min-h-screen bg-white text-gray-900">
      <PublicNav />

      {/* Header */}
      <section className="bg-gradient-to-b from-blue-50 to-white px-4 py-16 text-center sm:px-6">
        <div className="mx-auto max-w-2xl">
          <h1 className="text-4xl font-bold tracking-tight text-gray-900">Planes y precios</h1>
          <p className="mt-4 text-lg text-gray-600">
            Elige el plan que se ajusta a tu equipo. Sin costos ocultos, sin sorpresas.
          </p>
          {isTestMode ? (
            <p className="mt-2 text-sm font-semibold text-orange-700 bg-orange-50 border border-orange-300 rounded-lg px-4 py-2 inline-block">
              ⚠️ Modo prueba de facturación activo: los planes y créditos se muestran y cobran por ARS 1. No usar para venta real.
            </p>
          ) : (
            <p className="mt-2 text-sm text-gray-500">Precios en USD. Facturación mensual o anual (con descuento).</p>
          )}
        </div>
      </section>

      {/* Plans grid */}
      <section className="px-4 py-12 sm:px-6">
        <div className="mx-auto max-w-6xl">
          <div className="grid grid-cols-1 gap-6 md:grid-cols-2 lg:grid-cols-3 xl:grid-cols-5">
            {PLANS.map((plan) => (
              <div
                key={plan.slug}
                className={`relative flex flex-col rounded-2xl border p-6 ${
                  plan.highlight
                    ? "border-blue-600 shadow-lg ring-2 ring-blue-600"
                    : "border-gray-200"
                }`}
              >
                {plan.highlight && (
                  <div className="absolute -top-3 left-1/2 -translate-x-1/2">
                    <span className="rounded-full bg-blue-600 px-3 py-0.5 text-xs font-semibold text-white">
                      Más popular
                    </span>
                  </div>
                )}

                <div>
                  <div className="flex items-center gap-2">
                    <h3 className="text-base font-semibold text-gray-900">{plan.name}</h3>
                    {isTestMode && plan.price !== null && plan.price > 0 && (
                      <span className="text-xs bg-orange-100 text-orange-700 border border-orange-300 px-1.5 py-0.5 rounded font-mono font-semibold">
                        [TEST]
                      </span>
                    )}
                  </div>
                  <div className="mt-2">
                    {plan.price === null ? (
                      <p className="text-2xl font-bold text-gray-900">A medida</p>
                    ) : plan.price === 0 ? (
                      <p className="text-2xl font-bold text-gray-900">Gratis</p>
                    ) : isTestMode ? (
                      <>
                        <p className="text-2xl font-bold text-orange-600">
                          ARS 1
                          <span className="text-sm font-normal text-gray-500">/mes</span>
                        </p>
                        <p className="text-xs text-gray-400 line-through mt-0.5">USD {plan.price}/mes</p>
                      </>
                    ) : (
                      <>
                        <p className="text-2xl font-bold text-gray-900">
                          USD {plan.price}
                          <span className="text-sm font-normal text-gray-500">/mes</span>
                        </p>
                        {plan.priceAnnual && (
                          <p className="text-xs text-gray-500 mt-0.5">
                            USD {plan.priceAnnual}/año (ahorra {Math.round((1 - plan.priceAnnual / (plan.price * 12)) * 100)}%)
                          </p>
                        )}
                      </>
                    )}
                  </div>
                </div>

                <ul className="mt-5 flex-1 space-y-2 text-sm">
                  {plan.features.map((f) => (
                    <li key={f} className="flex items-start gap-2">
                      <Check className="mt-0.5 size-4 shrink-0 text-green-500" />
                      <span className="text-gray-700">{f}</span>
                    </li>
                  ))}
                  {plan.missing.map((f) => (
                    <li key={f} className="flex items-start gap-2 opacity-40">
                      <Minus className="mt-0.5 size-4 shrink-0 text-gray-400" />
                      <span className="text-gray-500 line-through">{f}</span>
                    </li>
                  ))}
                </ul>

                <Link
                  href={plan.ctaHref}
                  className={`mt-6 flex w-full items-center justify-center gap-2 rounded-lg px-4 py-2.5 text-sm font-semibold transition-colors ${
                    plan.highlight
                      ? "bg-blue-600 text-white hover:bg-blue-700"
                      : "border border-gray-300 text-gray-700 hover:bg-gray-50"
                  }`}
                >
                  {plan.cta}
                  {plan.slug !== "enterprise" && <ArrowRight className="size-4" />}
                </Link>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* FAQ */}
      <section className="bg-gray-50 px-4 py-16 sm:px-6">
        <div className="mx-auto max-w-3xl">
          <h2 className="text-2xl font-bold text-gray-900 mb-8 text-center">Preguntas frecuentes</h2>
          <div className="space-y-6">
            {FAQ.map((item) => (
              <div key={item.q} className="border-b border-gray-200 pb-6">
                <p className="font-semibold text-gray-900">{item.q}</p>
                <p className="mt-2 text-sm text-gray-600 leading-relaxed">{item.a}</p>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* CTA */}
      <section className="px-4 py-16 sm:px-6 text-center">
        <div className="mx-auto max-w-xl">
          <h2 className="text-2xl font-bold text-gray-900">¿Dudas sobre qué plan elegir?</h2>
          <p className="mt-3 text-gray-600 text-sm">Cuéntanos tu caso y te ayudamos a elegir.</p>
          <div className="mt-6 flex flex-wrap items-center justify-center gap-4">
            <Link
              href="/login"
              className="rounded-lg bg-blue-600 px-6 py-3 text-sm font-semibold text-white hover:bg-blue-700 transition-colors"
            >
              Empezar gratis
            </Link>
            <Link
              href="/demo"
              className="rounded-lg border border-gray-300 px-6 py-3 text-sm font-semibold text-gray-700 hover:bg-gray-50 transition-colors"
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
