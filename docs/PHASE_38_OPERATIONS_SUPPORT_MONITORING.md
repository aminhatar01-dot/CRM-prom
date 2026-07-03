# Phase 38 — Operación comercial, soporte, monitoreo y preparación operativa

## Objetivo

Preparar CRM PRO AI para operación comercial real: soporte a clientes, monitoreo de incidentes, alertas internas, observabilidad de eventos y runtime audit de páginas críticas.

---

## 1. Runtime Audit de páginas críticas

### Diagnóstico

Se auditaron todas las páginas de Settings y Admin para detectar uso de `createAdminClient()` durante el render (que lanza excepción cuando `SUPABASE_SERVICE_ROLE_KEY` está ausente en preview).

| Página | Estado antes | Fix aplicado |
|---|---|---|
| `/settings/profile` | ❌ crash | ✅ Corregido (FASE 37 hotfix) |
| `/settings/plan` | ❌ crash | ✅ Corregido (FASE 37 hotfix) |
| `/settings/privacy` | ❌ crash | ✅ Corregido (FASE 37 hotfix) |
| `/settings/operations` | ❌ crash | ✅ Corregido en FASE 38 |
| `/settings/team` | ✅ OK | — |
| `/settings/organization` | ✅ OK | — |
| `/settings/credits` | ✅ OK | — |
| `/settings/setup` | ✅ OK | — |
| `/settings/billing` | ✅ OK | — |
| `/settings/system-status` | ✅ OK | — |
| `/admin/*` | Requieren `service_role` | Esperado — solo acceso en producción |

### Fix aplicado en `/settings/operations`

`getOperationsDashboard()` y `getSystemEventLogs()` en `actions/operations.ts` usaban `createAdminClient()` para lecturas de `job_queue` y `event_logs`. Las políticas RLS de FASE 28 otorgan SELECT a `authenticated`, así que se cambió a usar el cliente del usuario (`supabase` de `requireUser()`).

Las mutaciones (`retryDeadLetterJobAction`, `cancelJobAction`) conservan `createAdminClient()` ya que requieren UPDATE sobre `job_queue` (solo service_role puede escribir).

---

## 2. Centro de soporte

### Tablas

**`support_tickets`**
- Multi-tenant: `organization_id` + RLS `is_org_member(organization_id)`
- Campos: `subject`, `category`, `status`, `priority`, `assigned_to`
- Categorías: bug, billing, integration, whatsapp, ai, other
- Estados: open → in_progress → waiting_user → resolved → closed
- Prioridades: low, normal, high, urgent

**`support_ticket_messages`**
- `author_role`: 'user' | 'admin'
- `is_internal`: notas internas solo visibles a admins (política RLS bloquea SELECT de mensajes internos a usuarios)

### Rutas

| Ruta | Descripción |
|---|---|
| `/settings/support` | Cliente crea tickets, agrega mensajes, ve estado |
| `/admin/support` | Admin ve todos los tickets, cambia estado, responde, agrega notas internas |

### Actions (`apps/web/src/app/actions/support.ts`)

- `createSupportTicket(formData)` — crea ticket + mensaje inicial (user client)
- `getMyTickets()` — lista tickets de la org (user client)
- `getTicketDetail(id)` — ticket con mensajes no-internos (user client)
- `addTicketMessage(formData)` — agrega mensaje del usuario
- `adminGetAllTickets(opts)` — todos los tickets con filtros (admin client)
- `adminGetTicketDetail(ticketId)` — con mensajes internos (admin client)
- `adminUpdateTicket(formData)` — cambia estado/prioridad, asigna al admin
- `adminReplyTicket(formData)` — responde público o nota interna

---

## 3. Incidentes del sistema

### Tabla `system_incidents`

- `status`: investigating → identified → monitoring → resolved
- `severity`: minor, major, critical
- `affected_services`: array de strings
- `is_public`: true = visible para todos los autenticados
- `organization_id`: NULL = afecta toda la plataforma

### Flujo

1. Admin crea incidente desde `/admin/system`
2. Clientes ven incidentes activos en `/settings/system-status`
3. Banner de alerta aparece si hay incidentes no-resueltos
4. Admin actualiza estado hasta "resolved"

### Actions (`apps/web/src/app/actions/monitoring.ts`)

- `getPublicIncidents()` — user client, sin service_role
- `adminGetIncidents(includeResolved)` — admin
- `adminCreateIncident(formData)` — crea incidente
- `adminUpdateIncident(formData)` — actualiza estado/mensaje

---

## 4. Alertas internas

### Tabla `internal_alerts`

- `alert_type`: dlq_overflow, webhook_failure, wa_disconnected, openai_error, credits_low, billing_failed, integration_expired
- Sin política SELECT para authenticated — solo service_role
- Admin lee vía `createAdminClient()`

### Función pública

```typescript
createInternalAlert({
  alertType: "credits_low",
  severity: "warning",
  title: "Créditos bajos",
  message: "Organización X tiene menos de 100 créditos.",
  organizationId: org.id,
  metadata: { available: 95, threshold: 100 },
});
```

Es **non-fatal** — cualquier error interno se silencia con try/catch para no interrumpir el flujo principal.

### Panel

Visible en `/admin/system`. Admin puede resolver alertas individualmente.

---

## 5. Observabilidad — Event Logs admin

Nueva ruta `/admin/observability`:
- Muestra últimos 50 `event_logs`
- Filtros por severity y source
- Metadata sanitizada automáticamente (tokens, keys → `[redacted]`)
- Link a organización desde cada evento

---

## 6. Estado del sistema mejorado (`/settings/system-status`)

Ahora incluye:
- Incidentes activos con banner de color según severidad
- Banner verde "Todos los sistemas operativos" cuando no hay incidentes
- Integration Hub providers count
- Última migración

---

## 7. Admin sistema mejorado (`/admin/system`)

Nuevas secciones:
- **Alertas internas** con botón "Resolver" por alerta
- **Incidentes activos** con formulario de creación inline
- **Panel de mantenimiento** con checklist operativo
- Links rápidos a observabilidad y healthcheck API

---

## 8. Migración

```
supabase/migrations/20260703100000_phase_38_operations_support_monitoring.sql
```

Tablas creadas:
- `public.support_tickets`
- `public.support_ticket_messages`
- `public.system_incidents`
- `public.internal_alerts`

**Ejecutar en Supabase:** `npm run db:push`

---

## 9. Tests

70 archivos de tests, 877 tests passing.

`packages/database/src/phase38-contract.test.ts` — 67 tests:
- Migración: 11 tests
- Support actions: 11 tests
- Monitoring actions: 10 tests
- Operations runtime fix: 3 tests
- Páginas: 15 tests
- Nav y layout: 7 tests

---

## 10. Pendientes para v1.1

| Item | Descripción |
|---|---|
| Email de notificación de tickets | Requiere proveedor SMTP o Resend/SendGrid |
| Slack webhook para alertas | Requiere `SLACK_WEBHOOK_URL` env var |
| Sentry para errores de runtime | Requiere DSN de Sentry |
| Auto-alertas del job processor | Crear alerta automáticamente en DLQ overflow |
| Subscription update notifications | Email cuando cambia estado de suscripción |
| Portal de estado público | `/status` público (tipo statuspage.io) |
| Archivado de event_logs > 90 días | Cron job de limpieza |

---

## Checklist operativo v1.0

- [x] Runtime audit completado — todas las páginas de Settings cargan sin service_role en preview
- [x] Centro de soporte multi-tenant implementado
- [x] Incidentes — admin puede crear, usuarios ven en tiempo real
- [x] Alertas internas en DB — visibles desde admin
- [x] Observabilidad de eventos con redacción de secretos
- [x] Panel de mantenimiento con checklist
- [x] Estado del sistema con incidentes integrados
- [ ] Email para tickets de soporte
- [ ] Alertas automáticas desde cron/job processor
- [ ] Portal de estado público
