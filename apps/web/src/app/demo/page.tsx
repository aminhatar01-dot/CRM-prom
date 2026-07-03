"use client";

import { useState, useTransition } from "react";
import Link from "next/link";
import { Bot, CheckCircle } from "lucide-react";
import { submitDemoLead } from "@/app/actions/demo";
import { PublicNav } from "@/components/public-nav";
import { PublicFooter } from "@/components/public-footer";

const INDUSTRIES = [
  "Retail / e-commerce",
  "Salud / bienestar",
  "Educación / capacitación",
  "Logística / distribución",
  "Inmobiliaria",
  "Servicios / técnicos",
  "Tecnología",
  "Otro",
];

const PLANS = [
  { value: "free", label: "Free (Empezar gratis)" },
  { value: "starter", label: "Starter — USD 29/mes" },
  { value: "pro", label: "Pro — USD 79/mes" },
  { value: "business", label: "Business — USD 199/mes" },
  { value: "enterprise", label: "Enterprise (personalizado)" },
];

export default function DemoPage() {
  const [isPending, startTransition] = useTransition();
  const [result, setResult] = useState<{ ok: true } | { ok: false; error: string } | null>(null);

  function handleSubmit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const formData = new FormData(e.currentTarget);
    startTransition(async () => {
      const res = await submitDemoLead(formData);
      setResult(res);
    });
  }

  return (
    <div className="min-h-screen bg-white text-gray-900">
      <PublicNav />

      <section className="bg-gradient-to-b from-blue-50 to-white px-4 py-16 text-center sm:px-6">
        <div className="mx-auto max-w-2xl">
          <h1 className="text-4xl font-bold tracking-tight text-gray-900">Solicitar demo</h1>
          <p className="mt-4 text-lg text-gray-600">
            Cuéntanos tu caso y te mostramos cómo CRM PRO AI se adapta a tu equipo.
          </p>
        </div>
      </section>

      <section className="px-4 py-12 sm:px-6 pb-20">
        <div className="mx-auto max-w-lg">
          {result?.ok ? (
            <div className="rounded-2xl border border-green-200 bg-green-50 p-8 text-center">
              <CheckCircle className="mx-auto size-12 text-green-500" />
              <h2 className="mt-4 text-xl font-semibold text-gray-900">¡Recibimos tu solicitud!</h2>
              <p className="mt-2 text-sm text-gray-600">
                Nos pondremos en contacto contigo dentro de las próximas 24 horas hábiles.
              </p>
              <div className="mt-6 flex flex-wrap items-center justify-center gap-4">
                <Link
                  href="/login"
                  className="rounded-lg bg-blue-600 px-5 py-2.5 text-sm font-semibold text-white hover:bg-blue-700 transition-colors"
                >
                  Empezar gratis ahora
                </Link>
                <Link
                  href="/"
                  className="rounded-lg border border-gray-300 px-5 py-2.5 text-sm font-semibold text-gray-700 hover:bg-gray-50 transition-colors"
                >
                  Volver al inicio
                </Link>
              </div>
            </div>
          ) : (
            <form onSubmit={handleSubmit} className="space-y-5">
              <div className="grid grid-cols-1 gap-5 sm:grid-cols-2">
                <div>
                  <label htmlFor="name" className="block text-sm font-medium text-gray-700">
                    Nombre <span className="text-red-500">*</span>
                  </label>
                  <input
                    id="name"
                    name="name"
                    type="text"
                    required
                    autoComplete="name"
                    className="mt-1 block w-full rounded-lg border border-gray-300 px-3 py-2.5 text-sm text-gray-900 placeholder-gray-400 focus:border-blue-500 focus:outline-none focus:ring-1 focus:ring-blue-500"
                    placeholder="Tu nombre"
                  />
                </div>
                <div>
                  <label htmlFor="email" className="block text-sm font-medium text-gray-700">
                    Email <span className="text-red-500">*</span>
                  </label>
                  <input
                    id="email"
                    name="email"
                    type="email"
                    required
                    autoComplete="email"
                    className="mt-1 block w-full rounded-lg border border-gray-300 px-3 py-2.5 text-sm text-gray-900 placeholder-gray-400 focus:border-blue-500 focus:outline-none focus:ring-1 focus:ring-blue-500"
                    placeholder="tu@empresa.com"
                  />
                </div>
              </div>

              <div className="grid grid-cols-1 gap-5 sm:grid-cols-2">
                <div>
                  <label htmlFor="company" className="block text-sm font-medium text-gray-700">
                    Empresa
                  </label>
                  <input
                    id="company"
                    name="company"
                    type="text"
                    autoComplete="organization"
                    className="mt-1 block w-full rounded-lg border border-gray-300 px-3 py-2.5 text-sm text-gray-900 placeholder-gray-400 focus:border-blue-500 focus:outline-none focus:ring-1 focus:ring-blue-500"
                    placeholder="Nombre de tu empresa"
                  />
                </div>
                <div>
                  <label htmlFor="phone" className="block text-sm font-medium text-gray-700">
                    Teléfono / WhatsApp
                  </label>
                  <input
                    id="phone"
                    name="phone"
                    type="tel"
                    autoComplete="tel"
                    className="mt-1 block w-full rounded-lg border border-gray-300 px-3 py-2.5 text-sm text-gray-900 placeholder-gray-400 focus:border-blue-500 focus:outline-none focus:ring-1 focus:ring-blue-500"
                    placeholder="+54 9 11 ..."
                  />
                </div>
              </div>

              <div className="grid grid-cols-1 gap-5 sm:grid-cols-2">
                <div>
                  <label htmlFor="industry" className="block text-sm font-medium text-gray-700">
                    Rubro
                  </label>
                  <select
                    id="industry"
                    name="industry"
                    className="mt-1 block w-full rounded-lg border border-gray-300 px-3 py-2.5 text-sm text-gray-900 focus:border-blue-500 focus:outline-none focus:ring-1 focus:ring-blue-500"
                  >
                    <option value="">Seleccionar rubro...</option>
                    {INDUSTRIES.map((i) => (
                      <option key={i} value={i}>{i}</option>
                    ))}
                  </select>
                </div>
                <div>
                  <label htmlFor="plan_interest" className="block text-sm font-medium text-gray-700">
                    Plan de interés
                  </label>
                  <select
                    id="plan_interest"
                    name="plan_interest"
                    className="mt-1 block w-full rounded-lg border border-gray-300 px-3 py-2.5 text-sm text-gray-900 focus:border-blue-500 focus:outline-none focus:ring-1 focus:ring-blue-500"
                  >
                    <option value="">Seleccionar plan...</option>
                    {PLANS.map((p) => (
                      <option key={p.value} value={p.value}>{p.label}</option>
                    ))}
                  </select>
                </div>
              </div>

              <div>
                <label htmlFor="message" className="block text-sm font-medium text-gray-700">
                  Cuéntanos tu caso
                </label>
                <textarea
                  id="message"
                  name="message"
                  rows={4}
                  className="mt-1 block w-full rounded-lg border border-gray-300 px-3 py-2.5 text-sm text-gray-900 placeholder-gray-400 focus:border-blue-500 focus:outline-none focus:ring-1 focus:ring-blue-500 resize-none"
                  placeholder="¿Qué quieres resolver? ¿Cuántas personas tiene tu equipo comercial? ¿Ya usas WhatsApp Business?"
                />
              </div>

              {result && !result.ok && (
                <div className="rounded-lg bg-red-50 border border-red-200 px-4 py-3 text-sm text-red-700">
                  {result.error}
                </div>
              )}

              <button
                type="submit"
                disabled={isPending}
                className="w-full rounded-lg bg-blue-600 px-6 py-3 text-sm font-semibold text-white hover:bg-blue-700 disabled:opacity-60 disabled:cursor-not-allowed transition-colors"
              >
                {isPending ? "Enviando..." : "Solicitar demo"}
              </button>

              <p className="text-center text-xs text-gray-500">
                Al enviar aceptas nuestra{" "}
                <Link href="/legal/privacy" className="underline hover:text-gray-700">
                  política de privacidad
                </Link>
                . Sin spam, solo te contactamos para la demo.
              </p>
            </form>
          )}
        </div>
      </section>

      <section className="bg-gray-50 border-t px-4 py-10 sm:px-6">
        <div className="mx-auto max-w-3xl grid grid-cols-1 gap-6 sm:grid-cols-3 text-center text-sm">
          <div>
            <Bot className="mx-auto size-6 text-blue-600 mb-2" />
            <p className="font-semibold text-gray-900">Demo personalizada</p>
            <p className="mt-1 text-gray-600">Te mostramos el sistema con tus casos de uso reales.</p>
          </div>
          <div>
            <Bot className="mx-auto size-6 text-blue-600 mb-2" />
            <p className="font-semibold text-gray-900">Sin compromiso</p>
            <p className="mt-1 text-gray-600">Cero presión. Si no encajamos, te lo decimos.</p>
          </div>
          <div>
            <Bot className="mx-auto size-6 text-blue-600 mb-2" />
            <p className="font-semibold text-gray-900">Respuesta en 24 hs</p>
            <p className="mt-1 text-gray-600">Coordinamos por el canal que te resulte más cómodo.</p>
          </div>
        </div>
      </section>

      <PublicFooter />
    </div>
  );
}
