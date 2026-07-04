# FASE 43 — Auth Audit + Simplificación Prometheo

## 1. Causa del bug de autenticación

### Síntoma

Al intentar crear una cuenta nueva con otro email, el usuario terminaba entrando con la cuenta anterior (aminhatar01). El email de confirmación parecía no funcionar correctamente y la sesión anterior persistía.

### Causa raíz

**El `auth/callback` no limpiaba la sesión existente antes de establecer la nueva.**

Flujo problemático:
1. Usuario A (Amin) tiene sesión activa en el navegador
2. Se solicita magic link para Usuario B (nuevo)
3. Usuario B hace clic en el email de confirmación
4. `/auth/callback` ejecuta `exchangeCodeForSession(code)` para Usuario B
5. Si el código ya expiró o ya fue usado → el exchange falla → redirect a `/login?error=callback`
6. El navegador ya tenía cookies de Usuario A → middleware las refresca → Usuario A sigue activo
7. Resultado: parece que "entró con la cuenta anterior"

**Causa secundaria — Supabase redirect URL mismatch:**
Si el email enviado contiene una URL que no está en la lista de "Redirect URLs" de Supabase Auth (ej: URL de preview de Vercel no whitelisted), Supabase usa el SITE_URL en su lugar. El usuario confirma su email en el entorno incorrecto (producción vs preview), crea sesión allí, y la otra ventana/pestaña sigue con la sesión vieja.

---

## 2. Fix aplicado

### `apps/web/src/app/auth/callback/route.ts`

```typescript
// Sign out any existing session before establishing the new one.
// Prevents the old user's session from persisting if a new user confirms their email
// in the same browser, or if the code exchange fails.
await supabase.auth.signOut({ scope: "local" });
```

Esto se ejecuta ANTES de `exchangeCodeForSession` o `verifyOtp`. Garantiza que independientemente del resultado del exchange, la sesión vieja queda limpiada.

### `apps/web/src/app/dashboard/actions.ts`

```typescript
await supabase.auth.signOut({ scope: "local" });
redirect("/login?signed_out=1");
```

- `scope: "local"` limpia solo la sesión del dispositivo actual (no cierra todas las sesiones del usuario en otros dispositivos).
- Redirect a `/login?signed_out=1` muestra banner de confirmación.

---

## 3. Flujo correcto de registro / login / logout

### Registro (cuenta nueva)

1. Ir a `/login?mode=register` o hacer clic en "Crear cuenta"
2. Ingresar email nuevo
3. Supabase envía email con magic link (`shouldCreateUser: true`)
4. Usuario hace clic en el link → `/auth/callback`
5. Callback: borra sesión existente → `exchangeCodeForSession` → crea nueva sesión
6. Si no tiene organización → `/onboarding`
7. Crear organización → `/dashboard`

### Login (cuenta existente)

1. Ir a `/login`
2. Opción A: email + contraseña → `signInWithPassword`
3. Opción B: email → magic link → `/auth/callback` → exchange
4. Si tiene organización → `/dashboard`
5. Si no → `/onboarding`

### Logout

1. Click "Cerrar sesión" en el header
2. `signOut({ scope: "local" })` limpia cookies de sesión
3. Redirect a `/login?signed_out=1`
4. Banner verde: "Sesión cerrada correctamente"

### Reset de contraseña

1. Click "¿Olvidaste tu contraseña?" en login
2. Ir a `/login?mode=reset`
3. Ingresar email → `resetPasswordForEmail`
4. Supabase envía email con link a `/auth/callback?type=recovery`
5. Callback borra sesión → establece sesión de recovery → redirect a `/dashboard`

---

## 4. Configuración Supabase requerida (no se hace desde código)

Para que los magic links funcionen correctamente en Vercel Preview y localmente:

**En Supabase Dashboard → Auth → URL Configuration:**

```
Site URL:        https://crm-prom.vercel.app
Redirect URLs:   https://crm-prom.vercel.app/**
                 https://*.vercel.app/**        ← permite todas las previews
                 http://localhost:3000/**        ← desarrollo local
```

**Sin la URL wildcard de Vercel Preview**, el magic link del preview usa la URL de producción, y el usuario confirma en un entorno diferente al que está probando.

---

## 5. Módulos visibles para cliente normal (dueño/admin)

### Siempre visibles — core del producto

| Módulo | Sección |
|---|---|
| Inbox | CRM |
| Contactos | CRM |
| Leads | CRM |
| Pipeline | CRM |
| Asistentes IA | IA & Automatización |
| Base de conocimiento | IA & Automatización |
| Automatizaciones | IA & Automatización |
| Smart Tags | IA & Automatización |
| Variables | IA & Automatización |
| WhatsApp | Canales |
| WebChat | Canales |
| Integraciones | Canales |
| Equipo | Equipo |
| Organización | Equipo |
| Plan y suscripción | Cuenta |
| Créditos IA | Cuenta |
| Facturación | Cuenta |
| Mi perfil | Cuenta |
| Soporte | Cuenta |

### Sección "Avanzado" (visible pero al final, claramente separada)

| Módulo | Razón para estar en Avanzado |
|---|---|
| Cotizaciones | Feature específico, no todo el mundo lo usa |
| Dashboard | Analytics — útil pero no es lo primero que un nuevo usuario necesita |
| Privacidad | Raro de tocar |
| Configuracion | Admin/setup |
| Operaciones | Monitoreo técnico |
| System Status | Healthcheck técnico |
| Orchestrator v2 | Desarrollo/experimental |

### Solo para agentes/miembros (roles no-admin)

Los roles "agent", "member", "supervisor", "viewer" solo ven:
- Dashboard, Leads, Pipeline, Contactos, Inbox, Cotizaciones
- Mi perfil, Privacidad, Plan, Facturación, Soporte

---

## 6. Qué queda igual a Prometheo

| Característica | Estado |
|---|---|
| Inbox como punto de entrada principal | ✅ (ahora es el primer item del nav) |
| WhatsApp como canal principal | ✅ (visible, en sección Canales) |
| Asistentes IA | ✅ (segunda sección del nav) |
| Automatizaciones | ✅ (en sección IA & Automatización) |
| Smart Tags y Variables | ✅ |
| Base de conocimiento RAG | ✅ |
| Contactos y conversaciones | ✅ |
| Plan/créditos simple | ✅ (sección Cuenta) |
| Navegación agrupada por sección | ✅ (nuevo en FASE 43) |

---

## 7. Qué queda para v2

| Feature | Razón |
|---|---|
| Analytics avanzado (Dashboard) | Requiere datos acumulados para ser útil |
| Integration Hub completo | Providers en beta |
| Cotizaciones IA avanzadas | Feature vertical específico |
| Orchestrator v2 | Aún en desarrollo |
| Operaciones / monitoreo en tiempo real | Admin técnico |

---

## 8. Cómo probar con cuenta nueva

1. Asegurarse de que en Supabase Auth → URL Configuration tiene `https://*.vercel.app/**` en Redirect URLs
2. Abrir el entorno de prueba (Vercel Preview o localhost)
3. Click "Cerrar sesión" si hay sesión activa → confirmar banner verde
4. Ir a `/login?mode=register`
5. Ingresar email nuevo
6. Revisar bandeja → click en el link (debe abrir en el mismo entorno donde se pidió)
7. Completar onboarding → crear organización nueva
8. Verificar que el dashboard muestra la org nueva, no datos de otra cuenta

---

## 9. Sin migración

No se crearon ni modificaron tablas. No se requiere `npm run db:push`.
