# FASE 26 - Autoservicio de cuenta y WhatsApp por tenant

Fecha: 2026-07-07  
Rama: `codex/production-self-serve-audit`

## Objetivo

Cerrar las brechas mas urgentes detectadas en `docs/SELF_SERVICE_PRODUCTION_AUDIT.md` para acercar CRM PRO AI a un SaaS autoservicio:

- registro email + password;
- recuperacion de password;
- middleware Supabase SSR conectado;
- selector basico de workspace;
- invitaciones de equipo;
- WhatsApp manual tenant-safe con credencial cifrada por organizacion;
- desconexion de canal WhatsApp.

## Implementado

### Auth autoservicio

- `signUpWithPassword` en `/login?mode=signup`.
- `requestPasswordReset` en `/login?mode=recovery`.
- `/reset-password` para guardar nueva contrasena luego del callback de Supabase.
- Callback recovery redirige a `/reset-password`.
- `apps/web/src/middleware.ts` conecta `updateSession` de Supabase SSR.

### Workspace

- Cookie httpOnly `crm_pro_ai_active_org`.
- `getActiveOrganization` valida la cookie contra `organization_members`.
- Selector basico de workspace en el header cuando el usuario tiene mas de una organizacion.
- Server action `switchWorkspace` valida membresia antes de cambiar cookie.

### Equipo

- Nueva tabla `organization_invitations`.
- RLS por tenant/admin e invitado por email.
- Token de invitacion guardado como SHA-256, nunca en claro.
- RPC `accept_organization_invitation`.
- Pantalla `/settings/team`.
- Pantalla `/accept-invite?token=...`.
- Revocacion de invitaciones pendientes.

### WhatsApp por tenant

- La conexion manual puede guardar un access token por organizacion.
- El token se cifra server-side con `WHATSAPP_TOKEN_ENCRYPTION_KEY`.
- Se guarda en `whatsapp_channel_credentials`.
- `getWhatsAppAccessToken` ahora prioriza credenciales tenant-safe para cualquier `connection_method`.
- El fallback a `WHATSAPP_ACCESS_TOKEN` global queda solo como compatibilidad heredada para configuraciones manuales antiguas sin credencial cifrada.
- UI de desconexion del canal WhatsApp.
- Auditoria de guardado/desconexion.

## Migracion

Nueva migracion:

```text
supabase/migrations/20260707120000_phase_26_self_service_accounts.sql
```

Incluye:

- `organization_invitations`;
- indices tenant-safe;
- unique partial para invitaciones pendientes;
- RLS;
- RPC `accept_organization_invitation`;
- grants para `authenticated` y `service_role`.

## Variables requeridas

Para el flujo WhatsApp manual tenant-safe:

```text
WHATSAPP_TOKEN_ENCRYPTION_KEY
SUPABASE_SERVICE_ROLE_KEY
WHATSAPP_APP_SECRET
WHATSAPP_GRAPH_API_VERSION
```

`WHATSAPP_ACCESS_TOKEN` global sigue soportado solo para compatibilidad heredada. Para clientes nuevos se debe pegar el token del cliente en la pantalla de WhatsApp y guardarlo cifrado por organizacion, o usar Embedded Signup.

## Como probar

### Cuenta nueva

1. Abrir `/login?mode=signup`.
2. Crear usuario con email y password.
3. Confirmar email desde Supabase.
4. Ingresar con password.
5. Crear organizacion en `/onboarding`.

### Recuperacion

1. Abrir `/login?mode=recovery`.
2. Solicitar enlace.
3. Abrir enlace del correo.
4. Completar `/reset-password`.
5. Entrar con nueva contrasena.

### Equipo

1. Entrar como owner/admin.
2. Abrir `/settings/team`.
3. Crear invitacion.
4. Copiar enlace mostrado.
5. Entrar con el email invitado.
6. Abrir `/accept-invite?token=...`.
7. Confirmar que aparece el workspace y puede cambiarse desde el selector.

### WhatsApp tenant-safe

1. Entrar como owner/admin.
2. Abrir `/settings/channels/whatsapp`.
3. Completar Phone Number ID, WABA ID, telefono visible y Access Token.
4. Guardar conexion manual.
5. Enviar mensaje desde Inbox.
6. Confirmar que el envio usa la credencial cifrada del tenant.
7. Desconectar canal y confirmar que no se puede enviar hasta reconectar.

## Pendiente

- Validar Embedded Signup real end-to-end con Meta para tenants externos.
- Agregar envio de email transaccional propio para invitaciones.
- Agregar selector de workspace tambien en mobile.
- Agregar administracion de roles/remocion de miembros.
- Agregar planes/creditos/ledger para controlar costos de IA.
- Retirar completamente el fallback global `WHATSAPP_ACCESS_TOKEN` cuando todas las cuentas hayan migrado.

