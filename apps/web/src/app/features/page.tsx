import type { Metadata } from "next";
import Link from "next/link";
import { MessageSquareText, Bot, BookOpen, Workflow, FileText, Plug, Shield, BarChart2, Users, Zap } from "lucide-react";
import { PublicNav } from "@/components/public-nav";
import { PublicFooter } from "@/components/public-footer";

export const metadata: Metadata = {
  title: "Funciones — CRM PRO AI",
  description: "Descubre todas las funciones de CRM PRO AI: WhatsApp, asistentes IA, base de conocimiento RAG, automatizaciones, cotizaciones e Integration Hub.",
  openGraph: {
    title: "Funciones — CRM PRO AI",
    description: "WhatsApp, asistentes IA, base de conocimiento RAG, automatizaciones, cotizaciones e Integration Hub.",
    type: "website",
  },
};

const SECTIONS = [
  {
    icon: MessageSquareText,
    title: "WhatsApp Cloud API",
    status: "Disponible",
    statusColor: "text-green-700 bg-green-100",
    description: "Conecta tu número oficial de WhatsApp Business mediante Meta Embedded Signup. Recibe y responde mensajes de texto, imagen, audio, documento y ubicación. Gestiona todas las conversaciones en un inbox centralizado con soporte de equipo.",
    details: [
      "Webhook oficial con validación HMAC",
      "Inbox tipo WhatsApp Web con Realtime",
      "Soporte multi-media (texto, imagen, audio, doc, ubicación)",
      "Meta Embedded Signup sin salir del panel",
      "Tokens cifrados con AES-256",
    ],
  },
  {
    icon: Bot,
    title: "Asistentes IA configurables",
    status: "Disponible",
    statusColor: "text-green-700 bg-green-100",
    description: "Crea asistentes con tu nombre, tono, instrucciones y conocimiento. La IA nunca inventa información — usa tu base de conocimiento como única fuente de verdad. Elige entre tres modos: solo borrador, asistido por humano, o respuesta automática.",
    details: [
      "Nombre, instrucciones, tono y personalidad configurables",
      "Modo human (sugiere), ai (responde) y draft (solo borradores)",
      "Router inteligente selecciona el mejor asistente por conversación",
      "Límite configurable de pasos y timeout por respuesta",
      "Herramientas habilitables por asistente",
      "OpenAI Responses API + modo demo sin API key",
    ],
  },
  {
    icon: BookOpen,
    title: "Base de conocimiento RAG",
    status: "Disponible",
    statusColor: "text-green-700 bg-green-100",
    description: "Sube documentos, FAQs, catálogos y manuales. La IA busca semánticamente con pgvector y cita sus fuentes en cada respuesta. Si la base de conocimiento no tiene información suficiente, el asistente lo declara explícitamente en lugar de inventar.",
    details: [
      "Importación manual (texto) y por URL",
      "Embeddings con text-embedding-3-small de OpenAI",
      "Búsqueda semántica multi-tenant con pgvector",
      "El asistente cita sus fuentes en cada respuesta",
      "Indexación asíncrona con estado visible",
    ],
  },
  {
    icon: Workflow,
    title: "Automatizaciones",
    status: "Disponible",
    statusColor: "text-green-700 bg-green-100",
    description: "Crea reglas sin código: cuando ocurre X, hacer Y. Disparadores por evento de conversación, lead, mensaje o programación. Acciones reales conectadas al CRM.",
    details: [
      "Triggers: mensaje recibido, lead creado, estado cambiado, cron",
      "Acciones: enviar mensaje WhatsApp, cambiar estado, asignar, crear tarea",
      "Motor idempotente: cada ejecución tiene event_id único",
      "Historial de ejecuciones por regla",
      "Job Queue con retry y backoff exponencial",
    ],
  },
  {
    icon: FileText,
    title: "Cotizaciones conversacionales",
    status: "Disponible",
    statusColor: "text-green-700 bg-green-100",
    description: "Los asistentes pueden generar cotizaciones directamente desde una conversación de WhatsApp. Los precios y productos provienen de la Base de Conocimiento — no de datos hardcodeados.",
    details: [
      "Generación desde conversación sin salir del chat",
      "Precios y productos desde la base de conocimiento",
      "Export a PDF para enviar al cliente",
      "Seguimiento de cotizaciones por lead",
      "Historial y estado (enviada, aceptada, rechazada)",
    ],
  },
  {
    icon: Plug,
    title: "Integration Hub",
    status: "Beta",
    statusColor: "text-amber-700 bg-amber-100",
    description: "Conecta las herramientas que ya usas. Cada organización gestiona sus propias conexiones. Las credenciales nunca llegan al frontend.",
    details: [
      "Google Workspace: Gmail, Calendar, Sheets, Drive — OAuth real desde el plan Pro",
      "MercadoLibre, Tiendanube, Shopify, WooCommerce (próximamente)",
      "Facebook/Instagram/Meta Ads (próximamente)",
      "TikTok (próximamente)",
      "Los tools de cada conexión se exponen a los asistentes IA",
    ],
  },
  {
    icon: Shield,
    title: "Seguridad y privacidad",
    status: "Disponible",
    statusColor: "text-green-700 bg-green-100",
    description: "Multi-tenancy estricto a nivel de base de datos. Cada query filtra por organization_id con RLS. Las credenciales de integraciones solo son accesibles por service_role. Logs de auditoría en todas las acciones críticas.",
    details: [
      "RLS (Row Level Security) en todas las tablas",
      "Aislamiento total entre organizaciones",
      "Tokens de WhatsApp cifrados con AES-256-GCM",
      "Credenciales de integración: solo service_role",
      "Logs de auditoría y event_logs con metadata sanitizada",
      "Rate limiting distribuido por organización",
    ],
  },
  {
    icon: BarChart2,
    title: "Dashboard y reportes",
    status: "Disponible",
    statusColor: "text-green-700 bg-green-100",
    description: "Visión general de conversaciones activas, leads por estado, créditos IA consumidos y estado del sistema. Todo actualizado en tiempo real.",
    details: [
      "Métricas de conversaciones y leads",
      "Uso de créditos IA por período",
      "Estado de jobs y automatizaciones",
      "Healthcheck del sistema",
      "Logs de eventos con filtros por severity",
    ],
  },
  {
    icon: Users,
    title: "Gestión de equipo y roles",
    status: "Disponible",
    statusColor: "text-green-700 bg-green-100",
    description: "Invita a tu equipo con roles granulares. El propietario tiene control total. Los admins gestionan el equipo. Los agentes trabajan en el inbox. Los viewers solo ven.",
    details: [
      "Roles: owner, admin, supervisor, agent, member, viewer",
      "Invitaciones por email con token seguro (256 bits)",
      "Expiración de invitaciones a 7 días",
      "Cambio de roles por admins",
      "No se puede asignar el rol owner por invitación",
    ],
  },
  {
    icon: Zap,
    title: "Créditos IA y billing",
    status: "Disponible",
    statusColor: "text-green-700 bg-green-100",
    description: "Sistema de créditos IA con ledger atómico. Compra paquetes adicionales o cambia de plan en cualquier momento. Integración con Mercado Pago y Stripe (o aprobación manual).",
    details: [
      "1 crédito = ~1.000 tokens (redondeado hacia arriba)",
      "Ledger idempotente con SELECT FOR UPDATE",
      "Paquetes adicionales: 10k / 50k / 100k créditos",
      "Checkout con Mercado Pago, Stripe o aprobación manual",
      "Historial de facturas y pagos",
    ],
  },
];

export default function FeaturesPage() {
  return (
    <div className="min-h-screen bg-white text-gray-900">
      <PublicNav />

      <section className="bg-gradient-to-b from-blue-50 to-white px-4 py-16 text-center sm:px-6">
        <div className="mx-auto max-w-2xl">
          <h1 className="text-4xl font-bold tracking-tight text-gray-900">Funciones</h1>
          <p className="mt-4 text-lg text-gray-600">
            Todo lo que necesitas para gestionar tu equipo comercial con IA.
          </p>
          <div className="mt-4 flex items-center justify-center gap-4 text-xs">
            <span className="flex items-center gap-1.5 rounded-full bg-green-100 px-3 py-1 font-medium text-green-700">Disponible</span>
            <span className="flex items-center gap-1.5 rounded-full bg-amber-100 px-3 py-1 font-medium text-amber-700">Beta</span>
            <span className="flex items-center gap-1.5 rounded-full bg-gray-100 px-3 py-1 font-medium text-gray-600">Próximamente</span>
          </div>
        </div>
      </section>

      <section className="px-4 py-12 sm:px-6">
        <div className="mx-auto max-w-5xl space-y-12">
          {SECTIONS.map((s) => (
            <div key={s.title} className="flex flex-col gap-6 sm:flex-row sm:gap-10">
              <div className="shrink-0">
                <div className="flex size-12 items-center justify-center rounded-xl bg-blue-50">
                  <s.icon className="size-6 text-blue-600" />
                </div>
              </div>
              <div className="flex-1">
                <div className="flex items-center gap-3 flex-wrap">
                  <h2 className="text-xl font-semibold text-gray-900">{s.title}</h2>
                  <span className={`rounded-full px-2 py-0.5 text-xs font-medium ${s.statusColor}`}>{s.status}</span>
                </div>
                <p className="mt-2 text-sm text-gray-600 leading-relaxed">{s.description}</p>
                <ul className="mt-4 grid grid-cols-1 gap-1.5 sm:grid-cols-2">
                  {s.details.map((d) => (
                    <li key={d} className="flex items-start gap-2 text-sm text-gray-700">
                      <span className="mt-0.5 text-green-500">✓</span>
                      {d}
                    </li>
                  ))}
                </ul>
              </div>
            </div>
          ))}
        </div>
      </section>

      <section className="bg-gray-50 px-4 py-16 sm:px-6 text-center">
        <div className="mx-auto max-w-xl">
          <h2 className="text-2xl font-bold text-gray-900">¿Listo para probarlo?</h2>
          <div className="mt-6 flex flex-wrap items-center justify-center gap-4">
            <Link href="/login" className="rounded-lg bg-blue-600 px-6 py-3 text-sm font-semibold text-white hover:bg-blue-700 transition-colors">
              Empezar gratis
            </Link>
            <Link href="/pricing" className="rounded-lg border border-gray-300 px-6 py-3 text-sm font-semibold text-gray-700 hover:bg-gray-50 transition-colors">
              Ver precios
            </Link>
          </div>
        </div>
      </section>

      <PublicFooter />
    </div>
  );
}
