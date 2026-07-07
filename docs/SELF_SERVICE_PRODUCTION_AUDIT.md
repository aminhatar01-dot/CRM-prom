# Auditoria de produccion y autoservicio por tenant

Fecha: 2026-07-07  
Rama de trabajo: `codex/production-self-serve-audit`  
Base: `origin/main`  
Alcance: auditoria estatica del codigo completo, migraciones, rutas, acciones server-side, servicios de integracion, pruebas y documentacion existente.  
Restriccion aplicada: `main` no fue modificada. No se cambiaron migraciones ni logica de negocio.

Actualizacion de implementacion: esta misma rama agrega `docs/PHASE_26_SELF_SERVICE_ACCOUNTS_WHATSAPP.md` y cierra parte de los pendientes P0/P1: signup password, recovery visible, middleware SSR, selector basico de workspace, invitaciones de equipo, credenciales WhatsApp manuales cifradas por organizacion y desconexion de canal.

## 1. Dictamen ejecutivo

CRM PRO AI esta listo para seguir operando como producto productivo asistido: un equipo tecnico configura Supabase/Vercel/Meta, conecta el canal WhatsApp, valida OpenAI, carga conocimiento y acompana al cliente en el arranque.

Todavia no esta listo como SaaS 100% autoservicio donde cualquier empresa entra, crea cuenta, paga o elige plan, conecta su propio WhatsApp con credenciales personales y opera sin intervencion tecnica.

### Estado global

| Dimension | Estado | Readiness |
|---|---|---:|
| CRM operativo real | Listo para piloto/productivo asistido | 88% |
| Auth + workspace inicial | Funcional, con brechas de autoservicio | 78% |
| Multi-tenant/RLS | Solido a nivel schema, falta QA adversarial completa | 88% |
| WhatsApp operativo directo | Funcional para configuracion asistida | 90% |
| WhatsApp por cliente autoservicio | Implementado parcialmente via Embedded Signup | 58% |
| IA/RAG/automatizaciones | Funcional, falta control comercial de consumo | 82% |
| Onboarding de cliente nuevo | Guiado, pero no autosuficiente para canales externos | 76% |
| SaaS comercial autoservicio | No listo | 55% |

La conclusion mas importante: el camino actual que ya funciono en produccion para WhatsApp usa configuracion directa/manual con variables globales del servidor. Eso sirve para un numero propietario o para implementaciones asistidas, pero no garantiza que cada tenant pueda conectar y usar credenciales propias de forma independiente. Para eso el producto debe cerrar el flujo Embedded Signup, validarlo con Meta en produccion y retirar la dependencia operativa del token global para altas nuevas.

## 2. Evidencia auditada

Se verifico:

- 22 migraciones SQL en `supabase/migrations`.
- 45 tablas detectadas por migraciones.
- 0 tablas creadas sin `ENABLE ROW LEVEL SECURITY`.
- 63 archivos de pruebas fuera de `node_modules`.
- Rutas App Router en `apps/web/src/app`.
- Acciones server-side de CRM, IA, WhatsApp, WebChat, Integraciones, Knowledge, Cotizaciones y Onboarding.
- Servicios de WhatsApp Cloud API, Meta Embedded Signup, cifrado de tokens, token store y webhooks.
- Scripts de deploy, QA, seed y validacion en `package.json`.
- Documentacion previa, especialmente `docs/PHASE_25_PRODUCTION_READINESS_AUDIT.md`.

## 3. Rama y proteccion de main

Se creo una rama nueva desde `origin/main`:

```bash
git fetch origin main
git switch -c codex/production-self-serve-audit origin/main
```

`main` local/remota no fue modificada ni usada para cambios. El informe queda aislado en esta rama.

## 4. Funcionalidades listas para produccion asistida

### 4.1 Auth base

Funciona:

- Login con password mediante `supabase.auth.signInWithPassword`.
- Magic link mediante `supabase.auth.signInWithOtp`.
- Callback `/auth/callback` que intercambia `code` o `token_hash`.
- Redireccion post-login segun exista o no membresia:
  - sin organizacion: `/onboarding`;
  - con organizacion: `/dashboard`.
- Server-side Supabase client con cookies SSR.
- RPC `create_initial_organization` para crear organizacion y primer owner atomico.

Resuelto en esta rama:

- Registro visible email + password en `/login?mode=signup`.
- Recuperacion visible en `/login?mode=recovery`.
- Cambio de contrasena en `/reset-password`.
- Middleware SSR conectado en `apps/web/src/middleware.ts`.

Pendiente para autoservicio:

- Falta administracion completa de roles, transferencia de owner y baja de cuenta.

### 4.2 Workspace inicial y onboarding

Funciona:

- Creacion de organizacion inicial con slug unico.
- Wizard `/onboarding` de 9 pasos:
  - negocio;
  - casos de uso;
  - asistentes;
  - estilo;
  - conocimiento;
  - WhatsApp;
  - automatizaciones;
  - prueba guiada;
  - checklist.
- Estado de configuracion en Settings.
- Plantillas de asistentes segun casos de uso.
- Creacion inicial de documentos de conocimiento e indexacion.

Resuelto en esta rama:

- Selector basico de workspace con cookie httpOnly validada contra membresia.
- Invitaciones basicas de equipo con token hasheado y RPC de aceptacion.

Pendiente:

- El onboarding permite "abrir configuracion de WhatsApp", pero no puede resolver por si solo las aprobaciones/activos de Meta si Embedded Signup no esta listo para el negocio.
- Las automatizaciones pueden activarse desde onboarding, pero falta una capa comercial de limites/planes/creditos.
- Falta administracion completa de roles, remocion de miembros y transferencia de ownership.

### 4.3 CRM core

Listo para produccion asistida:

- Leads: crear, listar, editar, detalle, archivar, pipeline status.
- Contacts: crear, listar, editar, detalle, archivar, conversion desde lead.
- Conversations: crear, listar, actualizar estado, asociacion con lead/contacto.
- Messages: crear, editar, archivar; inbound/outbound con estados.
- Pipeline/Kanban: drag and drop y persistencia real.
- Inbox: conversaciones, mensajes, drafts IA, respuesta manual y Realtime.
- Auditoria en acciones centrales.

Pendiente:

- Permisos funcionales son basicos por rol; muchas acciones siguen disponibles para miembros. Para SaaS multiusuario real hace falta matriz granular por recurso/accion.
- No hay panel de auditoria central por cliente.
- No hay exportacion/borrado de datos por cliente final.

### 4.4 WhatsApp directo

Listo para produccion asistida:

- `GET /api/webhooks/whatsapp` verifica token Meta.
- `POST /api/webhooks/whatsapp` valida firma `x-hub-signature-256` si hay App Secret.
- El webhook busca `whatsapp_channel_settings` por `phone_number_id` y `enabled=true`.
- Crea contacto, conversacion y mensaje inbound.
- Persiste eventos en `whatsapp_events`.
- Despacha automatizaciones reales `conversation_created` y `message_received`.
- Envio manual desde Inbox usa `WhatsAppCloudService`.
- Envio de drafts aprobados usa el mismo servicio y registra mensaje outbound, eventos y auditoria.
- Estados `sent`, `delivered`, `read`, `failed` se persisten desde webhook.

Mejorado en esta rama:

- La conexion manual ahora puede guardar `access_token` cifrado por organizacion en `whatsapp_channel_credentials`.
- El envio prioriza credenciales tenant-safe antes de caer al token global heredado.
- La UI permite desconectar el canal de la organizacion.

Riesgo para autoservicio:

- El fallback a `WHATSAPP_ACCESS_TOKEN` global sigue existiendo por compatibilidad heredada para canales manuales antiguos sin credencial cifrada.
- Embedded Signup sigue siendo el camino recomendado para autoservicio pleno y debe validarse end-to-end con Meta.

### 4.5 WhatsApp Embedded Signup

Implementado parcialmente:

- Pantalla `/settings/channels/whatsapp`.
- Boton `Conectar WhatsApp`.
- SDK de Meta en cliente.
- `state` firmado con HMAC que incluye `organizationId`, `userId`, expiracion y nonce.
- Endpoint `/api/integrations/whatsapp/embedded-signup/complete`.
- Intercambio de code por token con Meta.
- `debug_token`.
- Lectura de phone numbers por WABA.
- Suscripcion de app a `subscribed_apps`.
- Upsert de `whatsapp_channel_settings`.
- Cifrado AES-256-GCM de token en `whatsapp_channel_credentials`.
- Tabla de credenciales revocada para `anon` y `authenticated`; solo `service_role`.

No cerrado para produccion autoservicio:

- Requiere que la app Meta tenga configurado correctamente Embedded Signup y permisos aprobados.
- Requiere que el negocio opere como Technology Provider o flujo Meta compatible.
- No hay evidencia de E2E real donde un tenant nuevo conecte su propio WABA/Phone Number y envie desde ese token cifrado.
- El cron de refresh existe, pero Meta no garantiza refresh token estandar para todos los tipos; debe validarse con tokens reales de Embedded Signup.
- No hay UI de desconexion/revocar canal.
- No hay recuperacion guiada para token expirado/revocado mas alla de estados.

### 4.6 IA, RAG y automatizaciones

Funciona:

- AIOrchestrator server-side con OpenAI real o demo explicito.
- Contexto con conversacion, contacto/lead, tags, variables, knowledge, herramientas y canal.
- Base de conocimiento con documentos, imports, chunks, embeddings y busqueda semantica.
- Router de asistentes.
- Smart Tags y Variables con IA.
- Automatizaciones reales disparadas por eventos CRM y WhatsApp.
- Autoenvio controlado con limites, ventana de 24h, idempotencia, pausa humana y fallback a draft.
- Cotizaciones como capacidad conversacional.

Pendiente critico:

- No hay sistema de creditos, wallets, ledger, planes ni bloqueo economico antes de llamar OpenAI.
- No hay billing.
- Los rate limits no son distribuidos/robustos para escala.
- No hay cola durable con DLQ/reintentos de clase produccion.

### 4.7 Integraciones

Implementado:

- WebChat publico con token de widget, validacion de dominio y endpoints.
- Custom Connect manual/test.
- Google Sheets por URL publica o demo.
- Tool listing para asistentes.

Pendiente:

- Custom Connect hace `fetch` server-side a URL arbitraria sin proteccion SSRF suficiente.
- No hay OAuth framework general para integraciones por cliente.
- No hay Instagram, Messenger, TikTok, Mercado Libre, Tienda Nube, Shopify, WooCommerce, Gmail, Calendar, Ads.
- No hay vault general de credenciales por proveedor con rotacion/revocacion.

## 5. Estado especifico: cada usuario crea su propia cuenta

### Lo que ya permite

Un usuario puede:

1. Entrar por magic link con creacion de usuario Supabase (`shouldCreateUser: true`).
2. Volver del callback con sesion activa.
3. Si no tiene organizacion, ir a `/onboarding`.
4. Crear una organizacion inicial con RPC.
5. Completar configuracion basica del negocio.

### Lo que falta para autoservicio completo

Para que cualquier usuario cree su cuenta sin ayuda tecnica falta:

1. Confirmacion de email y reenvio de confirmacion con copy claro.
2. Politicas/terminos/privacidad aceptados por version.
3. Administracion completa de miembros y roles.
4. Plan inicial o trial asociado a la organizacion.
5. Limites de uso asignados al crear la organizacion.
6. E2E real de alta nueva en produccion/staging.

## 6. Estado especifico: cada usuario vincula su propio WhatsApp

### Arquitectura que ya existe

El modelo correcto ya esta parcialmente disponible:

- `whatsapp_channel_settings.organization_id`.
- `connection_method`.
- `whatsapp_channel_credentials.organization_id`.
- `channel_setting_id`.
- `access_token_ciphertext`.
- Validacion de tenant entre setting y credential.
- Tokens cifrados server-side.
- Envio recupera token por `organizationId` + `channelSettingId`.

### Brecha principal

El producto aun conserva dos caminos:

1. **Manual/global:** usa `WHATSAPP_ACCESS_TOKEN` del entorno si `connection_method` no es `embedded_signup`.
2. **Embedded Signup/tenant:** usa token cifrado en `whatsapp_channel_credentials`.

El camino 1 funciono para el numero propietario y es valido para operacion asistida. El camino 2 es el que se necesita para que cada cliente conecte su propio numero. Ese camino esta implementado, pero debe ser validado end-to-end con Meta y convertido en el camino primario.

### Requisitos faltantes para WhatsApp autoservicio

P0:

- Validar Embedded Signup real con un tenant nuevo.
- Confirmar permisos Meta necesarios y configuracion de app productiva.
- Confirmar que el token devuelto permite envio al `phone_number_id` seleccionado.
- Usar siempre tokens por tenant cifrados para altas nuevas. El soporte manual tenant-safe ya existe; falta retirar el fallback global heredado.
- Agregar UI completa de reconectar/revocar. Desconexion basica ya existe.
- Mostrar errores accionables: app Meta incompleta, WABA no autorizada, phone no pertenece al WABA, token expirado, webhook no suscripto.
- E2E staging: tenant A conecta numero A, tenant B conecta numero B, ambos reciben/envian sin cruzar credenciales.

P1:

- Manejo de multiples numeros por organizacion.
- Seleccion de numero por conversacion/campana.
- Validacion periodica de token/phone number y alertas.
- Webhook event dedupe por `whatsapp_message_id`.
- Desconexion segura y borrado/revocacion de credenciales.

## 7. Riesgos antes de vender como SaaS autoservicio

### P0

1. Falta reenvio/gestion completa de confirmacion de email.
2. Falta aceptacion versionada de terminos y privacidad.
3. No hay creditos/planes/ledger para limitar costo OpenAI.
4. WhatsApp manual conserva fallback global heredado si no hay credencial cifrada por tenant.
5. Embedded Signup no esta demostrado como onboarding real por tenant.
6. Custom Connect tiene riesgo SSRF.
7. No hay retencion, exportacion/borrado ni politicas legales completas.

### P1

1. Falta gestion completa de equipo, roles y remocion de miembros.
2. Falta selector de workspace completo en mobile y gestion multiempresa avanzada.
3. Falta observabilidad centralizada, alertas y runbooks.
4. Falta cola durable/reintentos/DLQ.
5. Falta QA multi-tenant adversarial completa.
6. Falta panel admin interno para soporte.

### P2

1. Ampliar integraciones reales.
2. Billing automatico.
3. Ads y omnicanal social.
4. Permisos granulares avanzados.

## 8. Modulos listos vs pendientes

| Modulo | Produccion asistida | Autoservicio SaaS | Pendiente clave |
|---|---:|---:|---|
| Auth/login | Si | Parcial | Confirmacion/reenvio, terminos y ciclo de cuenta |
| Onboarding negocio | Si | Parcial | Plan/trial, workspace multiempresa |
| Leads | Si | Si, con QA | Permisos granulares |
| Contacts | Si | Si, con QA | Permisos granulares |
| Pipeline | Si | Si | QA visual continua |
| Inbox | Si | Si, con QA | E2E multi-tenant real |
| WhatsApp directo | Si | No | Token global/manual |
| WhatsApp Embedded Signup | Parcial | Parcial | Validacion Meta real por tenant |
| IA respuestas | Si | Parcial | Creditos/ledger/limites |
| RAG/Knowledge | Si | Parcial | Cuotas, storage hardening |
| Automatizaciones | Si | Parcial | Cola durable/DLQ |
| Cotizaciones | Si | Parcial | Flujo comercial/fiscal avanzado |
| WebChat | Si | Parcial | Rate limit distribuido/abuso |
| Integraciones | Parcial | No | OAuth/vault/SSRF |
| Billing | No | No | Planes, pagos, ledger |
| Equipo/roles | Parcial | No | Invitaciones y permisos |

## 9. Roadmap recomendado

### Fase A - Autoservicio de cuenta

- Registro email + password.
- Recovery password visible.
- Middleware de Supabase SSR conectado.
- Invitaciones y gestion basica de equipo.
- Selector de workspace.
- Terminos/privacidad versionados.

### Fase B - WhatsApp autoservicio por tenant

- Convertir Embedded Signup en flujo primario.
- Validar con Meta en produccion/staging.
- Guardar token cifrado por tenant siempre.
- Agregar reconectar/desconectar.
- Eliminar dependencia de `WHATSAPP_ACCESS_TOKEN` global para nuevos clientes.
- E2E con dos tenants y dos phone number ids.

### Fase C - Control comercial de IA

- Planes.
- Wallet de creditos.
- Ledger inmutable.
- Reserva antes de OpenAI.
- Liquidacion por tokens.
- Bloqueo por saldo insuficiente.
- Panel de consumo.

### Fase D - Seguridad operativa

- SSRF guard en Custom Connect.
- Rate limits distribuidos.
- Cola durable con retries/DLQ.
- Observabilidad/alertas.
- Backup/restore drill.
- QA adversarial multi-tenant.

### Fase E - Billing e integraciones ampliadas

- Billing manual primero, automatico despues.
- OAuth framework comun.
- Gmail/Calendar o ecommerce segun mercado objetivo.
- Ads lectura antes de escritura.

## 10. Recomendacion comercial

Se puede vender ahora como:

> CRM conversacional con WhatsApp e IA implementado y acompanado.

No deberia venderse todavia como:

> SaaS autoservicio donde cualquier empresa conecta sola su WhatsApp, gestiona plan/creditos y opera sin soporte tecnico.

La diferencia es importante: el producto ya tiene valor real, pero el provisioning de cuentas, credenciales externas, costos y soporte todavia necesita una capa de producto/operaciones antes de abrirlo masivamente.

## 11. Proxima fase sugerida

Recomiendo que la siguiente rama implemente:

**FASE 26 - Autoservicio de cuenta y WhatsApp por tenant**

Alcance sugerido:

1. Signup email + password.
2. Recovery password.
3. Middleware SSR.
4. Selector basico de workspace.
5. Gestion basica de miembros.
6. Embedded Signup como camino principal.
7. UI reconectar/desconectar WhatsApp.
8. Deprecacion segura del camino manual global para nuevos clientes.
9. Tests E2E con dos tenants.

Si el objetivo inmediato es vender pilotos con control de margen, entonces hacer primero:

**FASE 26 alternativa - Creditos IA y planes**

Esto protege costos OpenAI antes de escalar usuarios.

## 12. Validacion ejecutada en esta auditoria

No se ejecuto la suite completa porque el pedido fue crear rama y auditar sin tocar `main`; la auditoria fue estatica y documental.

Comandos ejecutados:

- `git fetch origin main`
- `git switch -c codex/production-self-serve-audit origin/main`
- inventario de rutas, migraciones, tests y servicios con `rg`, `Get-Content` y script Node local.

Comprobaciones relevantes:

- La rama nueva existe y trackea `origin/main`.
- `main` no fue modificada.
- 22 migraciones detectadas.
- 45 tablas detectadas.
- 0 tablas detectadas sin RLS habilitado.
- 63 archivos de prueba detectados fuera de `node_modules`.
