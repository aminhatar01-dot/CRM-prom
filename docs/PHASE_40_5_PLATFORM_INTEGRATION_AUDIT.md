# FASE 40.5 — Auditoría de Integración de Plataforma

Fecha: 2026-07-04  
Rama: `feature/phase-26-ai-credits`  
Tests: 977 passing (72 archivos)

---

## Metodología

Se realizó un recorrido sistemático de:
1. Todas las rutas existentes (`find … -name "page.tsx" | sort`)
2. El índice de navegación principal (`main-nav.ts`)
3. El layout del panel Admin (`/admin/layout.tsx`)
4. Los archivos de páginas de settings y configuración

---

## Módulos revisados

| Módulo | Ruta | Tipo |
|--------|------|------|
| Dashboard | `/dashboard` | CRM / usuario |
| Leads | `/leads`, `/leads/[id]`, `/leads/new` | CRM / usuario |
| Pipeline | `/pipeline` | CRM / usuario |
| Contactos | `/contacts`, `/contacts/[id]` | CRM / usuario |
| Inbox | `/inbox` | CRM / usuario |
| Cotizaciones | `/quotes`, `/quotes/[id]` | CRM / usuario |
| Asistentes IA | `/assistants`, `/assistants/[id]` | CRM / admin |
| Smart Tags | `/smart-tags` | CRM / admin |
| Variables | `/variables` | CRM / admin |
| Base de Conocimiento | `/knowledge` | CRM / admin |
| Automatizaciones | `/automations` | CRM / admin |
| Integraciones | `/integrations` | CRM / admin |
| Integration Hub | `/integrations/hub` | CRM / admin |
| Mi Perfil | `/settings/profile` | Settings / usuario |
| Privacidad | `/settings/privacy` | Settings / usuario |
| Plan | `/settings/plan` | Settings / usuario |
| **Facturación** | `/settings/billing` | Settings / usuario ← CORREGIDO |
| Soporte | `/settings/support` | Settings / usuario |
| Equipo | `/settings/team` | Settings / admin |
| Organización | `/settings/organization` | Settings / admin |
| **Créditos IA** | `/settings/credits` | Settings / admin ← CORREGIDO |
| **Operaciones** | `/settings/operations` | Settings / admin ← CORREGIDO |
| WhatsApp | `/settings/channels/whatsapp` | Settings / admin |
| WebChat | `/settings/channels/webchat` | Settings / admin |
| Configuración | `/settings/setup` | Settings / admin |
| System Status | `/settings/system-status` | Settings / admin |
| Orchestrator v2 | `/settings/orchestration` | Settings / admin |
| Admin Dashboard | `/admin` | Admin |
| Admin Organizaciones | `/admin/organizations` | Admin |
| Admin Planes | `/admin/plans` | Admin |
| Admin Créditos | `/admin/credits` | Admin |
| Admin Facturación | `/admin/billing` | Admin |
| Admin Privacidad | `/admin/privacy` | Admin |
| Admin Soporte | `/admin/support` | Admin |
| Admin Observabilidad | `/admin/observability` | Admin |
| Admin Sistema | `/admin/system` | Admin |

---

## Problemas encontrados

### 1. Páginas huérfanas en navegación CRM (CORREGIDAS)

| Página | FASE | Problema | Corrección |
|--------|------|----------|------------|
| `/settings/billing` | FASE 31 | Existía pero no aparecía en la navegación. | Agregada con icono `CreditCard`, `adminOnly: false`. |
| `/settings/credits` | FASE 26 | Existía pero no aparecía en la navegación. | Agregada con icono `Zap`, `adminOnly: true`. |
| `/settings/operations` | FASE 38 | Existía pero no aparecía en la navegación. | Agregada con icono `Activity`, `adminOnly: true`. |

### 2. Integration Hub sin acceso desde UI (CORREGIDO)

El Integration Hub (`/integrations/hub`) existía como página funcional pero no tenía ningún enlace visible desde la aplicación.

**Corrección:** Agregado botón "Integration Hub" en la cabecera de `/integrations` que lleva a `/integrations/hub`.

---

## Correcciones aplicadas

### `apps/web/src/lib/navigation/main-nav.ts`

Iconos nuevos importados: `Activity`, `CreditCard`, `Zap`

Entradas nuevas:
```typescript
{ href: "/settings/billing",    label: "Facturación",  icon: CreditCard, adminOnly: false },
{ href: "/settings/credits",    label: "Créditos IA",  icon: Zap,        adminOnly: true  },
{ href: "/settings/operations", label: "Operaciones",  icon: Activity,   adminOnly: true  },
```

### `apps/web/src/app/(crm)/integrations/page.tsx`

Agregado botón "Integration Hub" en la cabecera de la página de integraciones.

### `apps/web/src/lib/navigation/main-nav.test.ts`

Agregados 6 tests de regresión que previenen páginas huérfanas en el futuro:
- `settings/billing` y `settings/credits` aparecen en el nav
- `settings/operations` aparece en el nav
- `settings/orchestration` aparece en el nav
- billing es visible para todos (no adminOnly)
- credits/operations/orchestration son admin-only
- no hay hrefs duplicados

---

## Estado del panel Admin

El panel Admin (`/admin`) tiene navegación completa en su layout:
- Dashboard, Organizaciones, Planes, Créditos, Facturación
- Privacidad, Soporte, Observabilidad, Sistema

**Sin páginas huérfanas en Admin.**

---

## Rutas públicas (landing)

Estas rutas son páginas de marketing, no CRM. No necesitan estar en la navegación interna:

| Ruta | Descripción |
|------|-------------|
| `/` | Home/landing |
| `/pricing` | Precios |
| `/features` | Características |
| `/use-cases` | Casos de uso |
| `/demo` | Demo |
| `/ai-agents` | Landing de asistentes IA |
| `/hub` | Landing de integraciones |
| `/legal/*` | Políticas legales |
| `/invite/[token]` | Invitaciones |
| `/q/[token]` | Cotizaciones públicas |
| `/onboarding` | Onboarding inicial |

---

## Inventario completo de rutas

### Públicas
- `GET /` — Landing
- `GET /pricing`
- `GET /features`
- `GET /use-cases`
- `GET /demo`
- `GET /ai-agents`
- `GET /hub`
- `GET /legal/cookies`, `/legal/privacy`, `/legal/terms`, `/legal/data-processing`
- `GET /invite/[token]`
- `GET /q/[token]` — cotización pública
- `GET /login`
- `GET /onboarding` — setup inicial de organización

### CRM (autenticado)
- `GET /dashboard`
- `GET /leads`, `/leads/new`, `/leads/[id]`, `/leads/[id]/edit`
- `GET /pipeline`
- `GET /contacts`, `/contacts/new`, `/contacts/[id]`, `/contacts/[id]/edit`
- `GET /inbox`
- `GET /quotes`, `/quotes/new`, `/quotes/[id]`, `/quotes/[id]/edit`
- `GET /assistants`, `/assistants/new`, `/assistants/[id]`, `/assistants/[id]/edit`
- `GET /smart-tags`, `/smart-tags/new`, `/smart-tags/[id]`, `/smart-tags/[id]/edit`
- `GET /variables`, `/variables/new`, `/variables/[id]`, `/variables/[id]/edit`
- `GET /knowledge`, `/knowledge/new`, `/knowledge/import`, `/knowledge/[id]`, `/knowledge/[id]/edit`
- `GET /automations`, `/automations/new`, `/automations/[id]`, `/automations/[id]/edit`
- `GET /integrations`, `/integrations/new`, `/integrations/hub`, `/integrations/hub/[id]`
- `GET /integrations/[id]`, `/integrations/[id]/edit`
- `GET /integrations/google-sheets`

### Settings (autenticado)
- `GET /settings/profile`
- `GET /settings/privacy`
- `GET /settings/plan`
- `GET /settings/billing`
- `GET /settings/support`
- `GET /settings/team`
- `GET /settings/organization`
- `GET /settings/credits`, `/settings/credits/buy`
- `GET /settings/operations`
- `GET /settings/channels/whatsapp`
- `GET /settings/channels/webchat`
- `GET /settings/setup`
- `GET /settings/system-status`
- `GET /settings/orchestration`

### Admin (super_admin)
- `GET /admin`
- `GET /admin/organizations`, `/admin/organizations/[id]`
- `GET /admin/plans`
- `GET /admin/credits`
- `GET /admin/billing`, `/admin/billing/new`, `/admin/billing/invoice/[id]`, `/admin/billing/requests`
- `GET /admin/privacy`
- `GET /admin/support`
- `GET /admin/observability`
- `GET /admin/system`

### API
- `GET|POST /api/webhooks/whatsapp`
- `GET|POST /api/webhooks/meta`
- `POST /api/webhooks/billing/mercado-pago`
- `POST /api/webhooks/billing/stripe`
- `GET /api/integrations/google/start`, `/api/integrations/google/callback`
- `GET /api/integrations/meta/start`, `/api/integrations/meta/callback`
- `POST /api/integrations/whatsapp/embedded-signup/complete`
- `GET|POST /api/webchat/start`, `/api/webchat/message`, `/api/webchat/history`
- `POST /api/cron/automations`, `/api/cron/jobs`, `/api/cron/whatsapp-tokens`
- `GET /api/health`
- `GET /auth/callback`
- `GET /widget/crm-pro-ai-widget.js`

---

## Deuda técnica restante

| Item | Prioridad | Descripción |
|------|-----------|-------------|
| `/settings/credits/buy` | Baja | Sub-página de compra de créditos. Accesible desde `/settings/credits` via botón interno. No necesita entrada en nav. |
| Alertas de producción | Media | Slack/email para errores críticos. Pendiente desde FASE 31. |
| Archivado de event_logs | Baja | Logs > 90 días. Pendiente desde FASE 32. |
| Refresh automático de tokens Meta | Media | La renovación diaria de tokens WhatsApp existe, pero Meta OAuth (Facebook/Instagram) no tiene refresh automático aún. |
| Tests E2E de navegación | Media | Los tests actuales son unit tests de `main-nav.ts`. Faltarían E2E con Playwright verificando que las rutas respondan 200. |

---

## Migración SQL requerida

**No.** Esta fase no introduce tablas nuevas ni modificaciones de schema.

---

## Validaciones finales

```
npm run lint        ✅ 0 errors, 0 warnings
npm run build       ✅ Compiled successfully
npm run test        ✅ 977 tests passing (72 archivos)
npm run deploy:check ✅ 12 passed, 2 warnings, 0 failed
```

---

## Cómo probar manualmente la navegación

1. **Como agente** (miembro no-admin): confirmar que aparecen Inbox, Pipeline, Leads, Contactos, Cotizaciones, Perfil, Privacidad, Plan, **Facturación**, Soporte.

2. **Como admin**: confirmar que además aparecen Asistentes, Smart Tags, Variables, Conocimiento, Automatizaciones, Integraciones, Equipo, Organización, WhatsApp, WebChat, Configuración, System Status, **Créditos IA**, **Operaciones**, Orchestrator v2.

3. **Integration Hub**: desde `/integrations`, debe haber un botón "Integration Hub" que lleva a `/integrations/hub` con el catálogo de providers.

4. **Admin Panel**: acceder a `/admin` (requiere `super_admin`) y confirmar que el sidebar izquierdo enlaza a las 9 secciones: Dashboard, Organizaciones, Planes, Créditos, Facturación, Privacidad, Soporte, Observabilidad, Sistema.
