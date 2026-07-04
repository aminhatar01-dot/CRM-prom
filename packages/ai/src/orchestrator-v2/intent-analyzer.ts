/** Enhanced intent analysis for Orchestrator v2 */

import type { EnhancedIntent, EnhancedIntentType } from "./types";

function normalize(text: string) {
  return text
    .normalize("NFD")
    .replace(/[̀-ͯ]/g, "")
    .toLowerCase()
    .replace(/[!?.,;:]+/g, " ")
    .replace(/\s+/g, " ")
    .trim();
}

type IntentRule = {
  type:       EnhancedIntentType;
  pattern:    RegExp;
  confidence: number;
  flags?:     string[];
};

const INTENT_RULES: IntentRule[] = [
  // Sensitive intents first (highest priority)
  {
    type:       "legal_sensitive",
    pattern:    /\b(demanda|legal|abogado|denuncia|juicio|accion legal|amenaz|tribunal|ley|consumidor)\b/,
    confidence: 0.85,
    flags:      ["legal"],
  },
  {
    type:       "angry_frustrated",
    pattern:    /\b(esto es un robo|mentira|estafador|inaceptable|indignante|incompetentes|pesimos|una porqueria|harto|fastidio|rabia|enojad|furioso)\b/,
    confidence: 0.88,
    flags:      ["complaint", "angry"],
  },
  {
    type:       "support_complaint",
    pattern:    /\b(problema|error|falla|soporte|reclamo|garantia|roto|mal pedido|llego mal|no funciona|no anda|defecto|danado)\b/,
    confidence: 0.78,
    flags:      ["complaint"],
  },
  {
    type:       "collections_payment",
    pattern:    /\b(pago|deuda|factura|cobro|cuota|vencimiento|debe|adeuda|mora|transferencia|deposito)\b/,
    confidence: 0.82,
    flags:      ["payment"],
  },
  {
    type:       "quote_request",
    pattern:    /\b(cotiza|cotizacion|presupuesto|armame (un )?pedido|pedido de|\d+\s+(unidades?|cajas?|packs?|kilos?|litros?))\b/,
    confidence: 0.85,
  },
  {
    type:       "scheduling",
    pattern:    /\b(turno|cita|agenda|reserva|horario|visita|coordinar|entrega|retiro|logistica|programar|cuando pueden|disponibilidad)\b/,
    confidence: 0.80,
  },
  {
    type:       "price_check",
    pattern:    /\b(precio|costo|cuanto sale|cuanto cuesta|valor|cuanto es|precio de|sale|cuesta)\b/,
    confidence: 0.75,
  },
  {
    type:       "product_search",
    pattern:    /\b(tienen|busco|necesito|quiero|hay|disponible|stock|inventario|catalogo|modelo|marca)\b/,
    confidence: 0.68,
  },
  {
    type:       "after_sales",
    pattern:    /\b(postventa|devolucion|cambio|seguimiento|estado de mi (pedido|compra)|donde esta|cuando llega)\b/,
    confidence: 0.77,
  },
  {
    type:       "sales",
    pattern:    /\b(comprar|alquilar|contratar|interesa|producto|servicio|quiero uno|llevar|pedir)\b/,
    confidence: 0.65,
  },
  {
    type:       "greeting",
    pattern:    /^(hola|buen dia|buenos dias|buenas|buenas tardes|buenas noches|hey|holi|que tal|como estas|buenos dias|buenas tardes)(\s*[!.]*)?$/,
    confidence: 0.95,
  },
];

const SENSITIVITY_FLAGS: Array<{ flag: string; pattern: RegExp }> = [
  { flag: "payment",   pattern: /\b(pago|cobro|transferencia|factura|cuota)\b/ },
  { flag: "complaint", pattern: /\b(reclamo|queja|problema|error)\b/ },
  { flag: "legal",     pattern: /\b(legal|demanda|denuncia|abogado)\b/ },
  { flag: "angry",     pattern: /\b(enojado|furioso|harto|rabia|indignante)\b/ },
  { flag: "personal",  pattern: /\b(dni|cedula|pasaporte|cuenta bancaria|clave|contrasena)\b/ },
];

export function analyzeEnhancedIntent(
  message:          string,
  previousMessages: Array<{ direction: string; body: string }> = [],
): EnhancedIntent {
  const normalized = normalize(message);

  let matched:    IntentRule | undefined;
  let confidence = 0;

  for (const rule of INTENT_RULES) {
    if (rule.pattern.test(normalized)) {
      if (rule.confidence > confidence) {
        matched    = rule;
        confidence = rule.confidence;
      }
    }
  }

  const type: EnhancedIntentType = matched?.type ?? "general_inquiry";
  const finalConfidence = matched ? confidence : 0.45;

  const sensitivityFlags = SENSITIVITY_FLAGS
    .filter((item) => item.pattern.test(normalized))
    .map((item) => item.flag);

  const priorCount   = previousMessages.length;
  const isContinuation =
    priorCount > 0 &&
    message.trim().split(/\s+/).filter(Boolean).length <= 5 &&
    !["greeting", "legal_sensitive", "angry_frustrated"].includes(type);

  const requiresKnowledge = [
    "price_check",
    "quote_request",
    "product_search",
    "after_sales",
    "sales",
  ].includes(type);

  return {
    type,
    confidence:          finalConfidence,
    latestMessage:       message,
    sensitivityFlags,
    requiresKnowledge,
    isContinuation,
  };
}
