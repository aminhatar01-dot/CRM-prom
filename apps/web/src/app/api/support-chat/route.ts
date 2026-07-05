"use server";
import { NextRequest, NextResponse } from "next/server";
import { createClient } from "@/lib/supabase/server";

const SYSTEM_PROMPT = `Eres el asistente de soporte de CRM PRO AI, un SaaS de CRM conversacional con IA para equipos de ventas en Argentina y Latinoamérica.

Conocimiento del sistema:
- **Inbox**: bandeja central de conversaciones de WhatsApp. Permite ver, responder y gestionar chats.
- **Contactos y Leads**: base de datos de clientes y prospectos con campos personalizados.
- **Pipeline**: gestión visual del proceso comercial (Kanban).
- **Asistentes IA**: bots personalizados con OpenAI que responden automáticamente vía WhatsApp.
- **Base de conocimiento (RAG)**: documentos, CSVs, PDFs e imágenes que el asistente usa para responder preguntas.
- **Automatizaciones**: flujos automáticos disparados por eventos (nuevo lead, mensaje recibido, etc.).
- **Smart Tags**: etiquetas inteligentes para clasificar contactos y conversaciones.
- **WhatsApp**: integración via Meta Business API. Cada organización conecta su propio número.
- **Plan y créditos**: sistema de suscripción mensual + créditos IA consumibles.
- **Facturación**: integración con Mercado Pago para pagos en Argentina.
- **Equipo**: gestión de miembros y roles (admin, agente, viewer).

Errores comunes y soluciones:
- "No puedo crear cuenta nueva": ir a /login?mode=register, usar el botón "Crear cuenta", confirmar el email.
- "El pago queda pendiente": esperar 1-2 minutos y recargar la página. Si persiste, ir a /settings/billing.
- "WhatsApp no conecta": en /settings/channels/whatsapp seguir el flujo de Meta Embedded Signup con cuenta Business verificada.
- "Los créditos no se acreditan": verificar en /settings/credits que el pago fue procesado.

Responde siempre en español, de forma clara y concisa. Si no puedes resolver el problema, ofrece contacto por WhatsApp.`;

export async function POST(req: NextRequest): Promise<NextResponse> {
  const supabase = await createClient();
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) return NextResponse.json({ error: "No autorizado" }, { status: 401 });

  let messages: Array<{ role: string; content: string }>;
  try {
    const body = await req.json() as { messages: Array<{ role: string; content: string }> };
    messages = body.messages ?? [];
  } catch {
    return NextResponse.json({ error: "Cuerpo inválido" }, { status: 400 });
  }

  if (!messages.length || messages.length > 20) {
    return NextResponse.json({ error: "Historial de mensajes inválido" }, { status: 400 });
  }

  const apiKey = process.env.OPENAI_API_KEY;
  if (!apiKey) return NextResponse.json({ error: "Servicio no disponible" }, { status: 503 });

  const res = await fetch("https://api.openai.com/v1/chat/completions", {
    method: "POST",
    headers: { Authorization: `Bearer ${apiKey}`, "Content-Type": "application/json" },
    body: JSON.stringify({
      model: "gpt-4o-mini",
      messages: [
        { role: "system", content: SYSTEM_PROMPT },
        ...messages.map(m => ({ role: m.role, content: m.content })),
      ],
      max_tokens: 600,
      temperature: 0.4,
    }),
  });

  if (!res.ok) return NextResponse.json({ error: "Error del servicio IA" }, { status: 502 });

  const data = await res.json() as { choices: Array<{ message: { content: string } }> };
  const reply = data.choices?.[0]?.message?.content ?? "No pude generar una respuesta.";
  return NextResponse.json({ reply });
}
