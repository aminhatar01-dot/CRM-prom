# FASE 42 — Mercado Pago Production Checkout

## Scope

Production-hardening of the Mercado Pago integration built in FASE 31 (billing foundation) and FASE 36 (self-service checkout). No new migrations — existing schema from FASE 31+36 covers all requirements.

## Changes

### 1. `apps/web/src/lib/billing/checkout.ts`

**`createCheckoutSession` signature** — added three optional params (backward-compatible):
- `itemTitle?: string` — passed to MP preference item title (defaults to `"CRM PRO AI"`)
- `itemDescription?: string` — available for future use
- `pendingUrl?: string` — back_url for MP `pending` status

**`createMercadoPagoPreference` fixes:**
- `back_urls.pending` now uses `params.pendingUrl` instead of incorrectly reusing `params.successUrl`
- All three back_urls now use `payment_status=approved|rejected|pending` query params instead of the previous `success=1|cancelled=1|pending=1` inconsistency
- Added `statement_descriptor: "CRM PRO AI"` to the preference body

### 2. `apps/web/src/app/actions/billing.ts`

**`requestPlanUpgrade`** — passes to `createCheckoutSession`:
- `itemTitle: "Plan {plan.name}"`
- `successUrl`, `cancelUrl`, `pendingUrl` pointing to `/settings/plan?payment_status=...`

**`purchaseCredits`** — passes to `createCheckoutSession`:
- `itemTitle: typedPkg.name`
- `successUrl`, `cancelUrl`, `pendingUrl` pointing to `/settings/credits/buy?payment_status=...`

### 3. `apps/web/src/app/api/webhooks/billing/mercado-pago/route.ts`

Added subscription event handling:

| Event | Handler | Action |
|---|---|---|
| `payment` / `payment.updated` | `handlePaymentEvent` | Fetch payment from MP API, call `completeCheckoutSession` if `approved` |
| `subscription_authorized_payment` | `handleSubscriptionPaymentEvent` | Fetch authorized payment, look up session by `external_id`, call `completeCheckoutSession` |
| `subscription_preapproval` | `handleSubscriptionPreapprovalEvent` | Fetch preapproval, map MP status to billing status, update `billing_subscriptions` |

Error handling now logs to `event_logs` via `logEvent` with `eventType: "mp_webhook_error"` in addition to `billing_webhook_events.error_message`.

Idempotency keys used: `mp-payment-{dataId}` and `mp-sub-payment-{dataId}`.

### 4. UI pages — `?payment_status=` banners

All three billing pages now accept and render `payment_status` query param:

| Value | Color | Message |
|---|---|---|
| `approved` | emerald | Credits/plan will be applied shortly |
| `pending` | amber | Waiting for MP confirmation |
| `rejected` | red | Payment rejected, user can retry |

Pages updated:
- `/settings/billing/page.tsx`
- `/settings/plan/page.tsx`
- `/settings/credits/buy/page.tsx`

### 5. Tests

`packages/database/src/phase42-contract.test.ts` — contract tests verifying:
- MP preference uses `itemTitle` and correct back_url paths
- Actions pass `itemTitle` and per-page back_urls
- Webhook handles all three event types
- Error logging via `logEvent`
- Idempotency keys present
- Signature verification before processing
- Deduplication logic present
- No hardcoded credentials
- `completeCheckoutSession` only called after `approved` status

## Security invariants

- No credentials hardcoded
- `createAdminClient()` only in server actions and API routes
- `completeCheckoutSession` only called when payment `status === "approved"`
- Idempotency keys prevent double-crediting on retried webhooks
- Error metadata does not include raw token values

## No migration needed

All required tables (`billing_checkout_sessions`, `billing_subscriptions`, `billing_webhook_events`, `event_logs`) exist from FASE 31+36.

---

## Modo de prueba con ARS 1

### Qué hace

Cuando `BILLING_TEST_PRICES=true` está activo, la preference de Mercado Pago se crea con:
- `unit_price: 1` (ARS 1 en lugar del precio real)
- `currency_id: "ARS"`
- `title: "[TEST] <nombre real del plan o paquete>"`

Los precios comerciales en la base de datos **no se modifican**. El `amount_cents` real sigue guardándose en `billing_checkout_sessions` y `billing_invoices`. Solo el pago enviado a MP cambia.

La acreditación de créditos y la activación del plan funcionan igual que en producción.

### Cómo activar

En Vercel → Settings → Environment Variables, agregar:

```
BILLING_TEST_PRICES=true
```

Scope recomendado: **Preview** únicamente (no en Production).

Alternativa local:
```bash
# .env.local
BILLING_TEST_PRICES=true
```

### Cómo probar un pago de ARS 1

1. Activar `BILLING_TEST_PRICES=true` en Vercel Preview y hacer redeploy.
2. Ir a `/settings/credits/buy` → aparece el banner naranja "Modo prueba de facturación activo".
3. Click en "Comprar ahora" en cualquier paquete.
4. En el checkout de Mercado Pago: el item aparece como `[TEST] <nombre>` por ARS 1.
5. Completar el pago con tarjeta de prueba o real.
6. Webhook procesa → créditos acreditados normalmente.
7. Verificar en `/settings/billing` que los créditos aumentaron.

**Tarjetas de prueba MP:**
- Mastercard aprobada: `5031 7557 3453 0604` · Vto: cualquier fecha futura · CVV: `123`
- Visa aprobada: `4509 9535 6623 3704` · Vto: cualquier fecha futura · CVV: `123`
- Rechazada: `4170 0688 1010 8020`

### Cómo desactivar antes de vender

1. En Vercel → eliminar o cambiar `BILLING_TEST_PRICES` a cualquier valor distinto de `"true"` (o simplemente eliminar la variable).
2. Hacer redeploy.
3. Los banners naranjas desaparecen.
4. Las preferences de MP vuelven a usar los precios reales.

### Qué NO hace el modo prueba

- No modifica precios en `plans`, `credit_packages` ni ninguna tabla.
- No afecta el provider `manual` ni Stripe.
- No registra en logs que fue pago de prueba (los créditos otorgados son reales — asegurate de usar una org de test o desactivar luego).
- No es un sandbox de MP — si pagas ARS 1 con tarjeta real, el cargo es real.

---

## Prueba completa de cuenta nueva con planes ARS 1

### Qué se ve en modo prueba

Con `BILLING_TEST_PRICES=true` activado, **todas las páginas de precios** muestran:

| Página | Qué cambia |
|---|---|
| `/pricing` | Banner naranja, precios muestran "ARS 1" con tachado del precio real, badge `[TEST]` en cada plan |
| `/settings/plan` | Banner naranja, planes muestran "ARS 1 /mes" con tachado USD real, badge `[TEST]` |
| `/settings/credits/buy` | Banner naranja, paquetes muestran "ARS 1" con tachado del precio real, badge `[TEST]` |
| `/admin/billing` | Banner oscuro advirtiendo al admin |
| Checkout MP | Item `[TEST] <nombre>` por ARS 1 |

### Flujo de prueba con cuenta nueva

1. **Activar `BILLING_TEST_PRICES=true`** en Vercel Preview y hacer redeploy.

2. **Crear cuenta nueva**:
   - Ir a `https://<tu-preview>.vercel.app/login`
   - Registrar nuevo usuario con email de prueba
   - Crear organización

3. **Ver planes**:
   - Ir a `/settings/plan` → todos los planes de pago muestran "ARS 1 /mes" con badge `[TEST]`
   - El banner naranja explica que es modo prueba

4. **Probar upgrade de plan**:
   - Click en "Mejorar a Pro" (o cualquier plan)
   - Redirige a Mercado Pago con item `[TEST] Plan Pro` por ARS 1
   - Completar pago con tarjeta de prueba (ver abajo)
   - Al regresar: banner verde "Pago aprobado"
   - Plan actualizado en la org

5. **Probar compra de créditos**:
   - Ir a `/settings/credits/buy` → paquetes muestran "ARS 1" con badge `[TEST]`
   - Click "Comprar ahora" → Mercado Pago con `[TEST] <nombre paquete>` por ARS 1
   - Completar pago
   - Créditos acreditados en la cuenta

6. **Verificar historial**:
   - `/settings/billing` → factura registrada con el monto real de BD (no ARS 1)
   - Esto es correcto: el ledger refleja el precio comercial real del plan/paquete

### Tarjetas de prueba Mercado Pago

| Resultado | Número | Vto | CVV |
|---|---|---|---|
| Aprobada (Mastercard) | `5031 7557 3453 0604` | cualquier fecha futura | `123` |
| Aprobada (Visa) | `4509 9535 6623 3704` | cualquier fecha futura | `123` |
| Rechazada | `4170 0688 1010 8020` | cualquier fecha futura | `123` |

Nombre del titular: cualquier nombre. DNI: cualquier número de 8 dígitos.

### Volver a precios reales

1. En Vercel → Environment Variables → eliminar `BILLING_TEST_PRICES` (o cambiar a cualquier valor distinto de `"true"`).
2. Hacer redeploy.
3. Los banners naranjas desaparecen, los precios reales vuelven a mostrarse, el checkout enviará el precio real a MP.
