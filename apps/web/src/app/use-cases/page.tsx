import type { Metadata } from "next";
import Link from "next/link";
import { ShoppingBag, Stethoscope, GraduationCap, Truck, Home, Wrench } from "lucide-react";
import { PublicNav } from "@/components/public-nav";
import { PublicFooter } from "@/components/public-footer";

export const metadata: Metadata = {
  title: "Casos de uso — CRM PRO AI",
  description: "Cómo equipos de ventas en retail, salud, educación, logística e inmobiliarias usan CRM PRO AI para automatizar ventas con IA y WhatsApp.",
  openGraph: {
    title: "Casos de uso — CRM PRO AI",
    description: "Cómo equipos de ventas usan CRM PRO AI para automatizar ventas con IA y WhatsApp.",
    type: "website",
  },
};

const USE_CASES = [
  {
    icon: ShoppingBag,
    industry: "Retail y e-commerce",
    headline: "Vende más en WhatsApp con IA que conoce tu catálogo",
    challenge: "Los clientes preguntan por stock, precios y disponibilidad a cualquier hora. El equipo no puede responder a todos.",
    solution: "El asistente IA usa la base de conocimiento con el catálogo real para responder preguntas de stock y precio, generar cotizaciones y derivar al agente cuando es necesario.",
    outcomes: [
      "Respuesta inmediata 24/7 a preguntas de producto",
      "Cotizaciones generadas desde la conversación",
      "Sincronización con MercadoLibre y Tiendanube (próximamente)",
    ],
  },
  {
    icon: Stethoscope,
    industry: "Salud y bienestar",
    headline: "Agenda turnos y responde consultas sin sobrecargar la recepción",
    challenge: "El equipo de recepción dedica horas a responder las mismas preguntas sobre horarios, precios y cobertura.",
    solution: "Un asistente configurado con la información de la clínica responde consultas, deriva urgencias al humano y puede gestionar solicitudes de turno.",
    outcomes: [
      "Reducción de carga en recepción",
      "Respuestas consistentes con la política clínica",
      "Derivación automática de urgencias",
    ],
  },
  {
    icon: GraduationCap,
    industry: "Educación y capacitación",
    headline: "Califica leads de inscripción sin esfuerzo manual",
    challenge: "Los interesados en cursos preguntan por requisitos, fechas, precios y modalidad. Calificar cada lead toma tiempo.",
    solution: "El asistente IA califica el lead, responde preguntas frecuentes sobre el programa y deriva al equipo comercial cuando el lead está listo.",
    outcomes: [
      "Calificación automática de interesados",
      "Información consistente sobre todos los programas",
      "Pipeline organizado por etapa de interés",
    ],
  },
  {
    icon: Truck,
    industry: "Logística y distribución",
    headline: "Actualiza el estado de pedidos sin consultas manuales",
    challenge: "Los clientes preguntan dónde está su pedido varias veces al día. El equipo pierde tiempo respondiendo lo mismo.",
    solution: "Automatizaciones que notifican el estado del pedido proactivamente por WhatsApp, más un asistente que responde consultas de seguimiento.",
    outcomes: [
      "Notificaciones automáticas de estado",
      "Reducción de consultas inbound repetitivas",
      "Historial de comunicación por pedido",
    ],
  },
  {
    icon: Home,
    industry: "Inmobiliaria",
    headline: "Califica compradores y coordina visitas desde WhatsApp",
    challenge: "Los interesados consultan por propiedades a toda hora. Coordinar visitas por múltiples canales genera desorden.",
    solution: "El asistente responde consultas de propiedades desde la base de conocimiento, califica al interesado y coordina la visita derivando al agente inmobiliario.",
    outcomes: [
      "Calificación de compradores 24/7",
      "Información de propiedades desde el catálogo real",
      "Pipeline de visitas organizado por etapa",
    ],
  },
  {
    icon: Wrench,
    industry: "Servicios y técnicos",
    headline: "Gestiona solicitudes de servicio y presupuestos por WhatsApp",
    challenge: "Los clientes solicitan servicios y presupuestos. Sin un sistema organizado, los leads se pierden en conversaciones dispersas.",
    solution: "El asistente toma los datos del servicio requerido, genera un presupuesto estimado y asigna el técnico disponible.",
    outcomes: [
      "Captura estructurada de solicitudes",
      "Presupuestos preliminares desde la base de conocimiento",
      "Asignación automática a técnicos por zona",
    ],
  },
];

export default function UseCasesPage() {
  return (
    <div className="min-h-screen bg-white text-gray-900">
      <PublicNav />

      <section className="bg-gradient-to-b from-blue-50 to-white px-4 py-16 text-center sm:px-6">
        <div className="mx-auto max-w-2xl">
          <h1 className="text-4xl font-bold tracking-tight text-gray-900">Casos de uso</h1>
          <p className="mt-4 text-lg text-gray-600">
            Cómo equipos comerciales usan CRM PRO AI para automatizar ventas con IA y WhatsApp.
          </p>
        </div>
      </section>

      <section className="px-4 py-12 sm:px-6">
        <div className="mx-auto max-w-5xl grid grid-cols-1 gap-10 sm:grid-cols-2">
          {USE_CASES.map((uc) => (
            <div key={uc.industry} className="rounded-2xl border border-gray-200 p-6 hover:shadow-md transition-shadow">
              <div className="flex items-center gap-3">
                <div className="flex size-10 items-center justify-center rounded-lg bg-blue-50">
                  <uc.icon className="size-5 text-blue-600" />
                </div>
                <span className="text-xs font-semibold uppercase tracking-wide text-gray-400">{uc.industry}</span>
              </div>
              <h2 className="mt-4 text-lg font-semibold text-gray-900">{uc.headline}</h2>
              <div className="mt-3 space-y-3">
                <div>
                  <p className="text-xs font-medium text-gray-400 uppercase tracking-wide">Desafío</p>
                  <p className="mt-1 text-sm text-gray-600">{uc.challenge}</p>
                </div>
                <div>
                  <p className="text-xs font-medium text-gray-400 uppercase tracking-wide">Solución</p>
                  <p className="mt-1 text-sm text-gray-600">{uc.solution}</p>
                </div>
              </div>
              <ul className="mt-4 space-y-1">
                {uc.outcomes.map((o) => (
                  <li key={o} className="flex items-start gap-2 text-sm text-gray-700">
                    <span className="text-green-500">✓</span>
                    {o}
                  </li>
                ))}
              </ul>
            </div>
          ))}
        </div>
      </section>

      <section className="bg-gray-50 px-4 py-16 sm:px-6 text-center">
        <div className="mx-auto max-w-xl">
          <h2 className="text-2xl font-bold text-gray-900">¿Tu rubro no está en la lista?</h2>
          <p className="mt-3 text-sm text-gray-600">CRM PRO AI es configurable para cualquier equipo comercial. Cuéntanos tu caso.</p>
          <div className="mt-6 flex flex-wrap items-center justify-center gap-4">
            <Link href="/demo" className="rounded-lg bg-blue-600 px-6 py-3 text-sm font-semibold text-white hover:bg-blue-700 transition-colors">
              Solicitar demo
            </Link>
            <Link href="/login" className="rounded-lg border border-gray-300 px-6 py-3 text-sm font-semibold text-gray-700 hover:bg-gray-50 transition-colors">
              Empezar gratis
            </Link>
          </div>
        </div>
      </section>

      <PublicFooter />
    </div>
  );
}
