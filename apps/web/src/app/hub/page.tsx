import type { Metadata } from "next";
import Link from "next/link";
import { PublicNav } from "@/components/public-nav";
import { PublicFooter } from "@/components/public-footer";

export const metadata: Metadata = {
  title: "Integraciones — CRM PRO AI",
  description: "Conecta Google Workspace, WhatsApp, MercadoLibre, Shopify, Tiendanube y más. Integration Hub disponible desde el plan Pro.",
  openGraph: {
    title: "Integraciones — CRM PRO AI",
    description: "Conecta Google Workspace, WhatsApp, MercadoLibre, Shopify, Tiendanube y más.",
    type: "website",
  },
};

const INTEGRATIONS = [
  {
    category: "Mensajería",
    items: [
      {
        name: "WhatsApp Business",
        description: "Webhook oficial de Meta. Inbox centralizado con respuestas en equipo.",
        status: "Disponible",
        statusColor: "text-green-700 bg-green-100",
        plan: "Todos los planes",
      },
    ],
  },
  {
    category: "Google Workspace",
    items: [
      {
        name: "Gmail",
        description: "Lee y envía emails desde los asistentes IA. OAuth oficial con Google.",
        status: "Beta",
        statusColor: "text-amber-700 bg-amber-100",
        plan: "Plan Pro+",
      },
      {
        name: "Google Calendar",
        description: "Crea eventos y verifica disponibilidad desde conversaciones.",
        status: "Beta",
        statusColor: "text-amber-700 bg-amber-100",
        plan: "Plan Pro+",
      },
      {
        name: "Google Sheets",
        description: "Lee y escribe datos en hojas de cálculo desde los asistentes.",
        status: "Beta",
        statusColor: "text-amber-700 bg-amber-100",
        plan: "Plan Pro+",
      },
      {
        name: "Google Drive",
        description: "Accede a documentos y comparte archivos en conversaciones.",
        status: "Beta",
        statusColor: "text-amber-700 bg-amber-100",
        plan: "Plan Pro+",
      },
    ],
  },
  {
    category: "E-commerce y Marketplaces",
    items: [
      {
        name: "MercadoLibre",
        description: "Sincroniza publicaciones, mensajes y preguntas de MercadoLibre.",
        status: "Próximamente",
        statusColor: "text-gray-600 bg-gray-100",
        plan: "Plan Business+",
      },
      {
        name: "Tiendanube",
        description: "Conecta tu tienda Tiendanube y gestiona pedidos desde el CRM.",
        status: "Próximamente",
        statusColor: "text-gray-600 bg-gray-100",
        plan: "Plan Business+",
      },
      {
        name: "Shopify",
        description: "Sincroniza productos, pedidos y clientes de tu tienda Shopify.",
        status: "Próximamente",
        statusColor: "text-gray-600 bg-gray-100",
        plan: "Plan Business+",
      },
      {
        name: "WooCommerce",
        description: "Integración con tiendas WooCommerce via REST API.",
        status: "Próximamente",
        statusColor: "text-gray-600 bg-gray-100",
        plan: "Plan Business+",
      },
    ],
  },
  {
    category: "Redes sociales y publicidad",
    items: [
      {
        name: "Facebook / Instagram",
        description: "Mensajes y comentarios de Instagram y Facebook Pages.",
        status: "Próximamente",
        statusColor: "text-gray-600 bg-gray-100",
        plan: "Plan Business+",
      },
      {
        name: "Meta Ads",
        description: "Reportes de campañas de Facebook e Instagram Ads.",
        status: "Próximamente",
        statusColor: "text-gray-600 bg-gray-100",
        plan: "Plan Business+",
      },
      {
        name: "TikTok",
        description: "Mensajes y leads de TikTok Business.",
        status: "Próximamente",
        statusColor: "text-gray-600 bg-gray-100",
        plan: "Plan Business+",
      },
    ],
  },
];

export default function IntegrationsPage() {
  return (
    <div className="min-h-screen bg-white text-gray-900">
      <PublicNav />

      <section className="bg-gradient-to-b from-blue-50 to-white px-4 py-16 text-center sm:px-6">
        <div className="mx-auto max-w-2xl">
          <h1 className="text-4xl font-bold tracking-tight text-gray-900">Integraciones</h1>
          <p className="mt-4 text-lg text-gray-600">
            Conecta las herramientas que ya usas. Cada organización gestiona sus propias conexiones.
          </p>
          <div className="mt-4 flex items-center justify-center gap-4 text-xs">
            <span className="rounded-full bg-green-100 px-3 py-1 font-medium text-green-700">Disponible</span>
            <span className="rounded-full bg-amber-100 px-3 py-1 font-medium text-amber-700">Beta</span>
            <span className="rounded-full bg-gray-100 px-3 py-1 font-medium text-gray-600">Próximamente</span>
          </div>
        </div>
      </section>

      <section className="px-4 py-12 sm:px-6">
        <div className="mx-auto max-w-4xl space-y-12">
          {INTEGRATIONS.map((group) => (
            <div key={group.category}>
              <h2 className="text-sm font-semibold uppercase tracking-wide text-gray-400 mb-4">{group.category}</h2>
              <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                {group.items.map((item) => (
                  <div key={item.name} className="rounded-xl border border-gray-200 p-5">
                    <div className="flex items-start justify-between gap-2">
                      <h3 className="font-semibold text-gray-900">{item.name}</h3>
                      <span className={`shrink-0 rounded-full px-2 py-0.5 text-xs font-medium ${item.statusColor}`}>
                        {item.status}
                      </span>
                    </div>
                    <p className="mt-2 text-sm text-gray-600">{item.description}</p>
                    <p className="mt-2 text-xs text-gray-400">{item.plan}</p>
                  </div>
                ))}
              </div>
            </div>
          ))}
        </div>
      </section>

      <section className="bg-blue-50 px-4 py-12 sm:px-6">
        <div className="mx-auto max-w-3xl text-center">
          <h2 className="text-xl font-bold text-gray-900">Nota sobre el Integration Hub</h2>
          <p className="mt-3 text-sm text-gray-600 leading-relaxed max-w-xl mx-auto">
            La arquitectura del Integration Hub está implementada. Google Workspace (Gmail, Calendar, Sheets, Drive) está disponible con OAuth real desde el plan Pro. El resto de los providers se activan progresivamente. Las credenciales de todas las integraciones se almacenan cifradas y nunca son accesibles desde el frontend.
          </p>
        </div>
      </section>

      <section className="px-4 py-16 sm:px-6 text-center">
        <div className="mx-auto max-w-xl">
          <h2 className="text-2xl font-bold text-gray-900">¿Necesitas una integración que no está en la lista?</h2>
          <p className="mt-3 text-sm text-gray-600">Cuéntanos y la evaluamos para el roadmap.</p>
          <div className="mt-6 flex flex-wrap items-center justify-center gap-4">
            <Link href="/demo" className="rounded-lg bg-blue-600 px-6 py-3 text-sm font-semibold text-white hover:bg-blue-700 transition-colors">
              Solicitar integración
            </Link>
            <Link href="/pricing" className="rounded-lg border border-gray-300 px-6 py-3 text-sm font-semibold text-gray-700 hover:bg-gray-50 transition-colors">
              Ver planes
            </Link>

          </div>
        </div>
      </section>

      <PublicFooter />
    </div>
  );
}
