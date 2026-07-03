# Phase 39 — Meta Channels OAuth: Facebook Pages, Instagram Business y Messenger

## Objetivo

Implementar las primeras integraciones reales de Meta dentro del Integration Hub: Facebook Pages, Instagram Business y Messenger. Cada canal conecta mediante OAuth 2.0 de Facebook Login, almacena tokens cifrados y envía/recibe mensajes vía Meta Graph API v19.0.

---

## 1. Arquitectura

### Flujo OAuth

```
Usuario → /integrations/hub → "Conectar Facebook"
         → GET /api/integrations/meta/start?provider=facebook
         → Crea nonce en oauth_states
         → Redirect a facebook.com/v19.0/dialog/oauth
         → Meta redirige a /api/integrations/meta/callback?code=...&state=...
         → Valida nonce, intercambia code por token corto
         → Intercambia por token de larga duración (~60 días)
         → Obtiene páginas del usuario (/me/accounts)
         → Guarda connection + credenciales cifradas
         → Redirect a /integrations/hub?connected=facebook
```

### Tokens

| Credencial        | Descripción                                      |
|-------------------|--------------------------------------------------|
| `access_token`    | Token de usuario largo plazo (~60 días)          |
| `page_access_token` | Token de la Página primaria (sin expiración)   |
| `page_id`         | ID de la Página primaria conectada               |
| `ig_user_id`      | ID de la cuenta Instagram Business (si existe)   |

Todos cifrados con AES-256-GCM vía `storeCredential()`.

---

## 2. Proveedor de Integration Hub

### Providers implementados

| Clave       | Clase                    | Herramienta principal                   |
|-------------|--------------------------|------------------------------------------|
| `facebook`  | `RealFacebookProvider`   | `send_page_message`, `get_page_posts`, `reply_comment` |
| `instagram` | `RealInstagramProvider`  | `send_dm`, `get_media`, `reply_comment` |
| `messenger` | `RealMessengerProvider`  | `send_message`, `get_conversations`     |

Los stubs anteriores en `provider-registry.ts` han sido reemplazados por las implementaciones reales.

### Credencial usada en executeTool

- **`page_access_token`**: token de la Página de Facebook o Cuenta Instagram Business
- **`ig_user_id`**: requerido para Instagram DMs (identifica la cuenta IG)

Obtenidas vía `context.getCredential()` — el hub executor las descifra desde `integration_credentials`.

---

## 3. API de Meta Graph

### Archivo: `packages/integrations/src/meta/api.ts`

Wrappers sobre Graph API v19.0:

| Función                     | Endpoint                              |
|-----------------------------|---------------------------------------|
| `sendPageMessage()`         | `POST /me/messages` (Page token)      |
| `getPagePosts()`            | `GET /{pageId}/posts`                 |
| `replyToComment()`          | `POST /{commentId}/comments`          |
| `sendInstagramDm()`         | `POST /{igUserId}/messages`           |
| `getInstagramMedia()`       | `GET /{igUserId}/media`               |
| `replyToInstagramComment()` | `POST /{commentId}/replies`           |
| `sendMessengerMessage()`    | `POST /me/messages` (Messenger type)  |
| `getMessengerConversations()` | `GET /me/conversations`             |

---

## 4. Webhook Meta

### Ruta: `/api/webhooks/meta`

**GET** — verificación del webhook:
- Valida `hub.mode=subscribe` + `hub.verify_token` contra `META_VERIFY_TOKEN`
- Devuelve `hub.challenge`

**POST** — eventos entrantes:
- Verifica firma `X-Hub-Signature-256` con HMAC-SHA256 usando `META_APP_SECRET`
- Procesa `entry[].messaging[]` → Messenger DMs
- Procesa `entry[].changes[field=messages]` → Instagram DMs
- Ingesta mensajes en el inbox: find-or-create Contact → Conversation → Message
- Dispara automatizaciones: `message_received`, `conversation_created`
- Registra evento en `event_logs`

### Identificación de organización

El webhook busca la organización por el `page_id` de la entrada (`entry.id`) en `integration_connections.metadata.pages[].id`. Si no encuentra coincidencia, ignora el evento.

---

## 5. Variables de entorno requeridas

| Variable                  | Descripción                                              |
|---------------------------|----------------------------------------------------------|
| `META_APP_ID`             | App ID de la App de Facebook (igual al Client ID)       |
| `META_APP_SECRET`         | App Secret de la App de Facebook                        |
| `META_OAUTH_REDIRECT_URI` | URL de callback, ej: `https://app.crmpro.ai/api/integrations/meta/callback` |
| `META_VERIFY_TOKEN`       | Token secreto de verificación del webhook               |

### Configurar en Vercel

```
META_APP_ID=123456789012345
META_APP_SECRET=abcdef1234567890...
META_OAUTH_REDIRECT_URI=https://app.crmpro.ai/api/integrations/meta/callback
META_VERIFY_TOKEN=mi-token-secreto-webhook
```

### Configurar en Meta for Developers

1. Ir a https://developers.facebook.com/apps
2. Crear o seleccionar la App → Configuración → Básica
3. En "Facebook Login" → Redirect URIs: agregar `META_OAUTH_REDIRECT_URI`
4. En "Webhooks" → agregar URL `https://app.crmpro.ai/api/webhooks/meta`
5. Verify Token = valor de `META_VERIFY_TOKEN`
6. Suscribir campos: `messages`, `messaging_postbacks`, `feed`

---

## 6. Scopes OAuth por proveedor

| Proveedor   | Scopes                                                                              |
|-------------|--------------------------------------------------------------------------------------|
| `facebook`  | `pages_show_list`, `pages_read_engagement`, `pages_messaging`, `email`             |
| `instagram` | `pages_show_list`, `instagram_basic`, `instagram_manage_messages`, `instagram_manage_comments`, `email` |
| `messenger` | `pages_show_list`, `pages_messaging`, `email`                                       |

---

## 7. Sin migración requerida

FASE 39 reutiliza tablas existentes:
- `oauth_states` (FASE 27) — nonce CSRF para flujo OAuth
- `integration_connections` (FASE 27) — un registro por proveedor conectado
- `integration_credentials` (FASE 27) — tokens cifrados AES-256-GCM
- `contacts`, `conversations`, `messages` — inbox existente

---

## 8. Tests

`packages/database/src/phase39-contract.test.ts` — 54 tests:
- Meta OAuth helpers: 10 tests
- Meta API helpers: 7 tests
- Meta providers: 8 tests
- Registry: 4 tests
- Package exports: 3 tests
- OAuth start route: 6 tests
- OAuth callback route: 8 tests
- Meta webhook: 8 tests

---

## 9. Pendientes v1.1

| Item | Descripción |
|------|-------------|
| Subscripción automática de webhooks | Llamar `/page_id/subscribed_apps` después de conectar |
| Renovación de tokens | Cron job para renovar long-lived tokens antes de expirar |
| Múltiples páginas | Selector de página primaria si el usuario gestiona varias |
| Envío de mensajes desde Inbox | UI para responder desde el inbox a Facebook/Instagram/Messenger |
| Meta Ads | Implementado como stub; OAuth real pendiente para FASE futura |
| Soporte de media | Imágenes y videos en mensajes entrantes |

---

## Checklist v1.0

- [x] Meta OAuth helpers (`buildMetaAuthUrl`, `exchangeMetaCode`, `getLongLivedToken`)
- [x] `getMetaPages` para obtener páginas y tokens de página
- [x] `verifyMetaSignature` para validar webhooks
- [x] `RealFacebookProvider` — enviar mensajes, obtener posts, responder comentarios
- [x] `RealInstagramProvider` — DMs, media, comentarios
- [x] `RealMessengerProvider` — mensajes, conversaciones
- [x] OAuth start: `/api/integrations/meta/start`
- [x] OAuth callback: `/api/integrations/meta/callback`
- [x] Webhook: `/api/webhooks/meta` con verificación de firma
- [x] Ingesta de mensajes en inbox (contacts → conversations → messages)
- [x] Dispatch de automatizaciones tras cada mensaje
- [x] Registry actualizado con proveedores reales
- [x] Package exports agregados
- [x] 54 tests passing
- [ ] Suscripción automática de webhooks por página
- [ ] Renovación automática de tokens
