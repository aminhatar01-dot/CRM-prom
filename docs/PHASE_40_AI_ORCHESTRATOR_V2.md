# FASE 40 — AI Orchestrator v2

Supervisor inteligente de asistentes con planificación estructurada, memoria operativa, validación automática (Auto QA) y decisión de derivación humana.

---

## Arquitectura

### Filosofía: no reemplaza, envuelve

El Orchestrator v2 **no reemplaza** el router y orchestrator existentes. Los envuelve:

```
Mensaje entrante
    │
    ▼
runOrchestratorV2()          ← server-side runner (apps/web/src/lib/ai/)
    │
    ├─ getOrchestrationConfig()    ← DB fetch, fallback a defaults
    ├─ loadMemoryForConversation() ← si memoryEnabled
    │
    ▼
OrchestratorV2.analyze()     ← puro, sin DB, sin OpenAI
    │
    ├─ analyzeEnhancedIntent()    ← regex-based, 13 intenciones
    ├─ routeAssistant()           ← reutiliza el router EXISTENTE
    ├─ buildPlan()                ← pasos, herramientas, riesgo
    └─ decideHandoff()            ← política preliminar
    │
    ▼  (si no es hard-block)
checkCreditsOrThrow()         ← FASE 26
AIOrchestrator.generateReply()  ← orchestrator EXISTENTE
    │
    ▼  (si autoQaEnabled)
OrchestratorV2.validateReply()  ← post-generation QA
OrchestratorV2.finalizeHandoff() ← decisión final
    │
    ├─ persistMemoryRecords()   ← non-fatal
    └─ logOrchestrationRun()    ← non-fatal
```

### Modos de operación

| Modo | Comportamiento | Cuándo usar |
|------|----------------|-------------|
| `legacy_router` | Exactamente igual al comportamiento pre-FASE 40. | Producción segura, default. |
| `orchestrator_v2_draft` | Análisis completo, siempre genera borrador. | Pruebas, validación. |
| `orchestrator_v2_auto` | Auto-envía si riesgo bajo + confianza alta + QA OK. | Solo tras validar en modo borrador. |

**El modo por defecto de todas las organizaciones es `legacy_router`.** No hay cambio funcional sin configuración explícita.

---

## Componentes

### Intent Analyzer (`packages/ai/src/orchestrator-v2/intent-analyzer.ts`)

Análisis basado en regex, sin llamadas a OpenAI. 13 tipos de intención:

| Tipo | Prioridad | Flags de sensibilidad |
|------|-----------|----------------------|
| `legal_sensitive` | 1 (más alta) | legal |
| `angry_frustrated` | 2 | complaint, angry |
| `support_complaint` | 3 | complaint |
| `collections_payment` | 4 | payment |
| `quote_request` | 5 | — |
| `price_check` | 6 | — |
| `product_inquiry` | 7 | — |
| `order_status` | 8 | — |
| `scheduling` | 9 | — |
| `general_question` | 10 | — |
| `feedback_review` | 11 | — |
| `cancellation` | 12 | — |
| `greeting` | 13 (más baja) | — |

### Planner (`packages/ai/src/orchestrator-v2/planner.ts`)

Genera un `OrchestrationPlan` con:
- `steps[]` — pasos específicos por intención
- `tools_required` / `tools_available` / `tools_blocked`
- `risk_level` — `low | medium | high`
- `send_policy` — política preliminar
- `tools_blocked` — herramientas no implementadas bloqueadas

**Herramientas no implementadas (bloqueadas automáticamente):**
`meta_ads.get_campaigns`, `tiktok.get_videos`, `mercadolibre.get_listings`, `tiendanube.get_orders`, `shopify.get_orders`, `google_ads.get_campaigns`

**Cálculo de riesgo:**
- `high` — legal_sensitive, angry_frustrated
- `medium` — collections_payment, support_complaint, confianza < 0.6
- `low` — resto

### Response Validator / Auto QA (`packages/ai/src/orchestrator-v2/response-validator.ts`)

Evalúa la respuesta generada ANTES de enviarla. Flags posibles:

| Flag | Deducción de score | Trigger |
|------|-------------------|---------|
| `hallucinated_price` | -0.35 | Precio en respuesta + sin RAG + sin incertidumbre |
| `hallucinated_stock` | -0.25 | "en stock/disponible" + sin RAG |
| `missing_knowledge` | -0.20 | price_check/quote_request + sin RAG |
| `angry_tone_detected` | -0.15 | Intent angry + respuesta corta sin empatía |
| `payment_mentioned` | -0.20 | Colecciones mencionadas en respuesta |
| `legal_sensitive` | -0.40 | Intent legal + sin transferencia explícita |
| `policy_violation` | -0.45 | Combinación crítica |
| `empty_reply` | -1.00 | Respuesta vacía |

Recomendación final: `send | draft | block | clarify`

### Handoff Decider (`packages/ai/src/orchestrator-v2/handoff-decider.ts`)

Hard blocks (siempre `handoff_human`):
1. Intent `legal_sensitive`
2. Intent `angry_frustrated`
3. Intent `collections_payment`

Luego evalúa en cascada: alucinación de precio → pago mencionado → recomendación del validador → política del plan → modo.

Auto mode (`orchestrator_v2_auto`) solo envía si:
- riesgo = `low`
- validation score ≥ 0.75
- recomendación = `send`
- ningún hard block

### Memory Manager (`packages/ai/src/orchestrator-v2/memory-manager.ts`)

Extrae memoria del mensaje de forma heurística (sin OpenAI). Tipos:

| Tipo | Qué guarda |
|------|-----------|
| `commerce` | Cantidades, montos, productos mencionados |
| `objection` | Quejas, reclamos |
| `interest` | Productos/servicios de interés |
| `preference` | Preferencias de horario, formato |
| `handoff` | Registro de derivación humana |

**Protección de secretos:** `SECRET_PATTERNS` detecta y bloquea passwords, tokens, API keys, números de tarjeta. Un mensaje con secreto no genera ningún registro de memoria.

**Multi-tenancy:** cada `MemoryRecord` tiene `organization_id`. La query de carga filtra por `organization_id` antes de `conversation_id` o `contact_id`.

---

## Base de datos

Migración: `supabase/migrations/20260704000000_phase_40_ai_orchestrator_v2.sql`

### Tablas nuevas

**`orchestration_configs`** — configuración por organización
- 1 fila por org, creada automáticamente por `get_or_create_orchestration_config()`
- RLS: lectura para `is_org_member`, escritura para `is_org_admin`

**`orchestration_memory`** — memoria operativa multi-tenant
- Filtrada por `organization_id` + `conversation_id` / `contact_id`
- Soporta `expires_at` (caducidad automática en aplicación)
- RLS: lectura para `is_org_member`, escritura para `is_org_member`

**`orchestration_runs`** — log de ejecuciones
- Registro inmutable de cada ejecución del Orchestrator v2
- Usado en la tabla de ejecuciones recientes del settings page
- RLS: lectura para `is_org_member`, escritura para `service_role` únicamente

### Función DB

```sql
get_or_create_orchestration_config(p_organization_id uuid)
```

`SECURITY DEFINER` — inserta config por defecto si no existe, siempre retorna la fila. Evita race conditions en creación.

---

## UI

**Ruta:** `/settings/orchestration` (adminOnly)

Secciones:
1. **Modo de orquestación** — radio buttons + confirmación explícita para auto mode
2. **Capacidades** — checkboxes para features + sliders de umbrales
3. **Últimas ejecuciones** — tabla con intención, confianza, riesgo, decisión, QA score

---

## Créditos

`runOrchestratorV2()` llama a `checkCreditsOrThrow()` ANTES de llamar a OpenAI.

Los hard-blocks (legal/angry) retornan sin consumir créditos.

---

## Cómo activar en modo borrador

1. Ir a **Ajustes → Orchestrator v2** (solo administradores).
2. Seleccionar **Orchestrator v2 — Modo Borrador**.
3. Activar **Validación automática** y **Planificación estructurada**.
4. Guardar.
5. Enviar mensajes de prueba desde WhatsApp o Inbox.
6. Verificar la tabla de ejecuciones recientes.

---

## Cómo probar en WhatsApp

```
1. Activar modo borrador desde settings
2. Enviar: "cuanto cuesta el producto X?" → debe generar borrador con plan
3. Enviar: "voy a hacer una denuncia legal" → debe generar handoff_human sin llamar OpenAI
4. Enviar: "hola" → debe generar borrador con riesgo low
5. Verificar tabla de ejecuciones: intención, riesgo, política correctos
```

Para probar Auto QA:
```
1. Activar "Validación automática"
2. Hacer que el asistente responda sobre precios sin RAG configurado
3. El QA debe detectar hallucinated_price y downgrader a draft
```

---

## Límites actuales (v2.0)

- El análisis de intención es regex-based — no usa LLM. Puede errar en mensajes ambiguos.
- La memoria se extrae heurísticamente — no semánticamente. Cubre los casos principales.
- El modo supervisor (`supervisorEnabled`) está en los tipos y la DB pero no tiene implementación de coordinación activa aún. Está reservado para v2.1.
- `orchestrator_v2_auto` no debe activarse en producción sin validar en draft durante al menos 1 semana de volumen real.

---

## Roadmap v2.1

- Selector semántico de asistentes (embeddings vs regex)
- Memoria semántica con vector search
- Supervisor activo: un asistente "manager" que delega a especialistas
- Métricas de accuracy del QA vs feedback humano
- Dashboard de rendimiento por asistente + tipo de intención
