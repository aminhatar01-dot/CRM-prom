# FASE 41 — Pruebas End-to-End Funcionales v1.0

Fecha: 2026-07-04  
Rama: `feature/phase-26-ai-credits`  
Tests Vitest: 983 passing (73 archivos)  
Tests E2E Playwright: `apps/web/tests/e2e/phase41-smoke.spec.ts` (requiere servidor)

---

## Resumen de auditoría

| Área | Estado | Issues encontrados | Issues corregidos |
|------|--------|--------------------|-------------------|
| Autenticación / rutas protegidas | ✅ OK | — | — |
| Navegación principal | ✅ OK | 4 páginas huérfanas (FASE 40.5) | ✅ Corregidos en FASE 40.5 |
| Panel Admin | ✅ OK | — | — |
| `createAdminClient` en renders | ✅ OK | — | — |
| Settings pages (10 auditadas) | ✅ OK | — | — |
| Integration Hub accesible | ✅ OK | Sin enlace desde /integrations (40.5) | ✅ Corregido |
| Smoke tests nuevas rutas | ✅ OK | — | — |
| Playwright spec FASE 41 | ✅ Creado | — | — |

---

## Checklist de prueba manual v1.0

### 1. Registro y login

- [ ] Abrir `/login`
- [ ] Crear cuenta nueva con email + contraseña
- [ ] Confirmar email si requerido
- [ ] Redirecciona a `/onboarding`
- [ ] Completar setup de organización (nombre, industria)
- [ ] Redirecciona a `/dashboard`
- [ ] Cerrar sesión desde botón "Salir"
- [ ] Re-login exitoso

### 2. Dashboard

- [ ] `/dashboard` carga sin error
- [ ] Muestra estadísticas básicas (leads, conversaciones, etc.)
- [ ] Sidebar visible con navegación completa
- [ ] Navegación móvil funciona

### 3. Perfil y settings de usuario

- [ ] `/settings/profile` carga
- [ ] Cambiar nombre completo → guarda correctamente
- [ ] Cambiar contraseña → mensaje de éxito
- [ ] `/settings/privacy` carga
- [ ] Política de privacidad visible
- [ ] Consentimiento de IA mostrado correctamente

### 4. Organización y equipo (admin)

- [ ] `/settings/organization` carga (solo admin)
- [ ] Editar nombre de organización → guarda
- [ ] `/settings/team` carga (solo admin)
- [ ] Invitar miembro por email → genera invitación
- [ ] `/invite/[token]` funciona (abrir enlace de invitación)

### 5. Plan y facturación

- [ ] `/settings/plan` carga — muestra plan actual
- [ ] Botón "Cambiar plan" muestra opciones
- [ ] `/settings/billing` carga — muestra facturas e historial
- [ ] Suscripción activa visible
- [ ] `/settings/credits` carga (solo admin) — muestra saldo IA
- [ ] Botón "Agregar créditos" visible

### 6. Soporte

- [ ] `/settings/support` carga
- [ ] Formulario de ticket visible
- [ ] Crear ticket → mensaje de éxito
- [ ] Historial de tickets mostrado

### 7. WhatsApp (FASE 3/17)

- [ ] `/settings/channels/whatsapp` carga
- [ ] Flujo Meta Embedded Signup visible (si no hay conexión)
- [ ] Estado de conexión mostrado (si ya conectado)
- [ ] Token de renovación visible

### 8. WebChat (FASE 8)

- [ ] `/settings/channels/webchat` carga
- [ ] Snippet de embed visible
- [ ] Botón de copiar funciona

### 9. Inbox

- [ ] `/inbox` carga
- [ ] Lista de conversaciones visible (o mensaje de vacío)
- [ ] Abrir conversación — historial visible
- [ ] Enviar mensaje manual → aparece en historial
- [ ] Sugerencia IA visible (si hay asistente activo)
- [ ] Botón "Enviar con IA" visible en conversaciones activas

### 10. Leads y Pipeline

- [ ] `/leads` carga — lista visible
- [ ] Crear lead manual → aparece en lista
- [ ] Editar lead → guarda cambios
- [ ] `/pipeline` carga — columnas Kanban visibles
- [ ] Drag-and-drop de lead entre columnas
- [ ] Cambio de estado persiste al recargar

### 11. Contactos

- [ ] `/contacts` carga
- [ ] Crear contacto → aparece en lista
- [ ] Editar contacto → guarda
- [ ] Vincular conversación a contacto

### 12. Cotizaciones (FASE 23)

- [ ] `/quotes` carga
- [ ] Crear cotización manual → guarda
- [ ] `/q/[token]` — URL pública de cotización funciona
- [ ] Descarga PDF si está implementado

### 13. Asistentes IA (FASE 4/21)

- [ ] `/assistants` carga
- [ ] Crear asistente → nombre, tono, instrucciones
- [ ] Editar asistente → capacidades (precio, cotizaciones)
- [ ] Probar asistente con mensaje de prueba
- [ ] Modo (human / ai / draft) configurable

### 14. Base de conocimiento (FASE 19/22)

- [ ] `/knowledge` carga
- [ ] Crear documento manual → guarda
- [ ] `/knowledge/import` — importación por URL
- [ ] Documento aparece en lista
- [ ] Asistente usa base de conocimiento en respuesta (probar desde Inbox)

### 15. Smart Tags (FASE 5)

- [ ] `/smart-tags` carga
- [ ] Crear tag → aparece en lista
- [ ] Asignar tag a lead o conversación

### 16. Variables inteligentes (FASE 6)

- [ ] `/variables` carga
- [ ] Crear variable → aparece en lista
- [ ] Variable se extrae de conversación

### 17. Automatizaciones (FASE 7/18)

- [ ] `/automations` carga
- [ ] Crear automatización → trigger + acción
- [ ] Editar automatización → guarda
- [ ] Historial de ejecuciones visible

### 18. Integraciones (FASE 9/27)

- [ ] `/integrations` carga
- [ ] Botón "Integration Hub" lleva a `/integrations/hub`
- [ ] Botón "Google Sheets" lleva a `/integrations/google-sheets`
- [ ] Botón "Custom Connect" lleva a `/integrations/new`
- [ ] `/integrations/hub` carga — catálogo de providers visible
- [ ] Ver detalle de un provider (Gmail, Google Calendar, etc.)

### 19. Google OAuth (FASE 29)

- [ ] `/api/integrations/google/start?provider=gmail` inicia flujo OAuth
- [ ] Redirecciona a Google consent
- [ ] Callback funciona → conexión registrada
- [ ] Credenciales cifradas (no visibles en UI)

### 20. Meta OAuth (FASE 39)

- [ ] `/api/integrations/meta/start?provider=facebook` inicia flujo OAuth
- [ ] Redirecciona a Meta consent
- [ ] Callback funciona → conexión registrada
- [ ] Webhook Meta responde a verificación

### 21. AI Orchestrator v2 (FASE 40)

- [ ] `/settings/orchestration` carga (solo admin)
- [ ] Modo "Legacy Router" seleccionado por defecto
- [ ] Cambiar a "Modo Borrador" → guarda
- [ ] Activar "Validación automática" → guarda
- [ ] Enviar mensaje desde WhatsApp/Inbox
- [ ] Tabla de ejecuciones muestra el run (intención, riesgo, decisión)
- [ ] Probar mensaje legal → política = handoff_human
- [ ] Probar saludo → política = create_draft (modo borrador)

### 22. Créditos IA (FASE 26)

- [ ] `/settings/credits` carga (solo admin)
- [ ] Saldo actual visible
- [ ] Historial de uso visible
- [ ] Botón "Agregar créditos" → formulario
- [ ] Agregar créditos manualmente → saldo actualizado
- [ ] Llamada IA descuenta créditos correctamente

### 23. Operaciones (FASE 28/38)

- [ ] `/settings/operations` carga (solo admin)
- [ ] Job queue visible (pendientes, running, DLQ)
- [ ] Event log visible
- [ ] Botón "Reintentar DLQ" funciona

### 24. System Status (FASE 10/28)

- [ ] `/settings/system-status` carga (solo admin)
- [ ] Muestra estado de BD, WhatsApp, IA
- [ ] `/api/health` responde con `{"status":"ok"}`

### 25. Panel Admin (FASE 30)

- [ ] `/admin` carga (solo super_admin)
- [ ] Estadísticas de organizaciones, jobs, errores
- [ ] `/admin/organizations` — lista de orgs
- [ ] `/admin/organizations/[id]` — detalle de org
- [ ] `/admin/plans` — planes configurados
- [ ] `/admin/credits` — cargar créditos a organización
- [ ] `/admin/billing` — facturas de todos los clientes
- [ ] `/admin/billing/new` — crear factura manual
- [ ] `/admin/privacy` — solicitudes de privacidad
- [ ] `/admin/support` — tickets de soporte
- [ ] `/admin/observability` — event logs globales
- [ ] `/admin/system` — jobs y healthcheck

### 26. Configuración general (FASE 10)

- [ ] `/settings/setup` carga (solo admin)
- [ ] Configuraciones generales visibles

---

## Flujos manuales documentados

### Flujo 1: Alta de cliente nuevo

```
1. Registrar cuenta en /login
2. Completar onboarding en /onboarding (nombre org, industria)
3. Confirmar arribo a /dashboard
4. Ir a /settings/channels/whatsapp → conectar número
5. Ir a /assistants/new → crear asistente con nombre y tono
6. Ir a /knowledge/new → cargar documento de catálogo
7. Inbox listo para recibir mensajes
```

### Flujo 2: Activar WhatsApp y enviar mensaje

```
1. /settings/channels/whatsapp → "Conectar con Meta"
2. Completar Meta Embedded Signup (WABA ID + Phone Number ID)
3. Token guardado cifrado
4. Enviar mensaje test a número conectado
5. Aparece en /inbox como conversación nueva
6. Responder manualmente desde Inbox
```

### Flujo 3: IA automática en Inbox

```
1. Tener asistente creado + base de conocimiento cargada
2. Tener WhatsApp conectado
3. Recibir mensaje de cliente
4. AI procesa: toma contexto + consulta RAG + genera respuesta
5. Respuesta aparece como sugerencia (modo draft)
6. Admin aprueba y envía, o responde manualmente
```

### Flujo 4: Activar Orchestrator v2 modo borrador

```
1. /settings/orchestration → seleccionar "Modo Borrador"
2. Activar "Validación automática (QA)" + "Planificación estructurada"
3. Guardar
4. Enviar mensaje desde WhatsApp: "cuanto cuesta el producto X?"
5. Verificar en tabla de ejecuciones:
   - detected_intent: price_check
   - risk_level: low o medium
   - send_policy: create_draft (nunca send_auto en modo borrador)
   - validation_passed: depende de si hay RAG
6. Probar mensaje legal: "voy a hacer una denuncia"
   - send_policy: handoff_human
   - risk_level: high
```

### Flujo 5: Subir base de conocimiento

```
1. /knowledge/new → tipo "manual", pegar contenido del catálogo
2. Guardar → documento procesado con embeddings
3. O usar /knowledge/import → ingresar URL de página web
4. Ir a Inbox → chatear con asistente → mencionar producto del catálogo
5. Asistente debe citar la fuente (RAG)
```

### Flujo 6: Cotización conversacional

```
1. Configurar asistente con capacidad "canCreateQuotes: true"
2. Cliente envía: "necesito cotización de 50 unidades del producto A"
3. Asistente detecta intención quote_request
4. Genera cotización con datos del catálogo
5. Aparece en /quotes con estado "borrador"
6. Admin revisa y envía /q/[token] al cliente
```

### Flujo 7: Comprar créditos en modo manual

```
1. /settings/credits → verificar saldo bajo
2. Botón "Agregar créditos" → ingresar monto
3. (Modo manual: admin aplica directamente)
4. O /admin/credits → buscar organización → cargar créditos
5. Saldo actualizado en wallet
6. Historial en /settings/credits muestra el ajuste
```

### Flujo 8: Crear ticket de soporte

```
1. /settings/support → "Nuevo ticket"
2. Ingresar asunto + descripción
3. Enviar → mensaje de éxito
4. /admin/support → ticket aparece en lista de admin
5. Admin responde → notificación al cliente
```

### Flujo 9: Revisar panel Admin

```
1. Acceder a /admin (requiere super_admin en platform_users)
2. Dashboard: ver stats de orgs, jobs, errores
3. /admin/organizations → buscar org de prueba
4. /admin/credits → cargar 1000 créditos a la org
5. /admin/system → verificar jobs corriendo
6. /admin/observability → revisar event_logs recientes
7. /admin/billing → ver facturas pendientes
```

---

## Auditoría de seguridad de páginas

### `createAdminClient()` en renders de página

| Página | Resultado |
|--------|-----------|
| `/settings/profile` | ✅ Solo en comentario (advertencia de uso incorrecto) |
| `/settings/organization` | ✅ Solo en comentario |
| `/settings/privacy` | ✅ No usa |
| `/settings/billing` | ✅ No usa (delega a `getMyBillingStatus`) |
| `/settings/credits` | ✅ No usa (delega a `getCreditsOverview`) |
| `/settings/operations` | ✅ No usa (delega a `getOperationsDashboard`) |
| `/settings/orchestration` | ✅ No usa |
| `/settings/support` | ✅ No usa |
| `/settings/system-status` | ✅ No usa |
| `/settings/plan` | ✅ No usa |

**Conclusión: ninguna página de render usa `createAdminClient()` directamente.** Todos los accesos con service_role están correctamente en Server Actions.

### Autenticación en CRM layout

El layout `/app/(crm)/layout.tsx` llama `requireUser()` en cada render, lo que garantiza que **toda la sección CRM requiere sesión activa**. Las páginas individuales no necesitan llamar a `requireUser()` para protección de auth, solo para obtener datos del usuario.

---

## Tests automatizados creados

### Vitest (no requiere servidor)

| Archivo | Tests | Qué verifica |
|---------|-------|--------------|
| `apps/web/src/lib/navigation/main-nav.test.ts` | 8 | Navegación correcta, roles, no duplicados |
| `apps/web/src/lib/navigation/route-audit.test.ts` | 6 | Cobertura completa de rutas FASE 1–40 |

### Playwright E2E (requiere servidor en puerto 3100)

| Archivo | Tests | Qué verifica |
|---------|-------|--------------|
| `apps/web/tests/e2e/phase41-smoke.spec.ts` | 7 | Protección de rutas, páginas públicas, APIs, OAuth, no-404 |

Para correr los tests Playwright:
```bash
cd apps/web
npx playwright test tests/e2e/phase41-smoke.spec.ts
```
Requiere servidor QA en `http://localhost:3100` con `.env.test`.

---

## Deuda técnica detectada (no bloqueante)

| Item | Prioridad | Descripción |
|------|-----------|-------------|
| Tests E2E autenticados | Media | Los Playwright tests actuales no tienen sesión real. Necesitan storage de cookies QA para probar flujos completos. |
| Refresh automático tokens Meta | Media | `api/cron/whatsapp-tokens` renueva WhatsApp, pero Meta OAuth (FB/IG) no tiene refresh cron. |
| Alert de producción | Media | No hay Slack/email para errores críticos de jobs o DLQ. |
| `/settings/credits/buy` | Baja | Sub-página de compra de créditos, accesible desde /settings/credits. No está en nav pero no es huérfana. |
| E2E de integración de IA completo | Alta (pre-v1.0) | Probar el flujo WhatsApp → Inbox → IA → Orchestrator v2 end-to-end con mensajes reales. |

---

## Bugs encontrados y corregidos

**FASE 40.5 (corregidos antes de esta fase):**
- `/settings/billing`, `/settings/credits`, `/settings/operations` eran páginas huérfanas — corregidas agregándolas a la navegación.
- `/integrations/hub` no tenía enlace desde ninguna UI — corregido con botón en `/integrations`.

**FASE 41:**
- No se encontraron bugs nuevos en el runtime audit de páginas settings.
- No se encontraron violaciones de `createAdminClient` en renders.
- No se encontraron rutas protegidas que no redirijan a `/login`.

---

## Resultado de validaciones

```
npm run lint         ✅ 0 errores, 0 warnings
npm run build        ✅ Compiled successfully
npm run test         ✅ 983 passing (73 archivos)
npm run deploy:check ✅ 12 passed, 2 warnings, 0 failed
```

---

## ¿Migración SQL requerida?

**No.** Esta fase no introduce cambios de schema.

## ¿Debo ejecutar `npx supabase db push`?

**No** — a menos que tengas pendiente la migración `20260704000000_phase_40_ai_orchestrator_v2.sql` de FASE 40. Si aún no la aplicaste, ejecuta `npx supabase db push` ahora.

## ¿Vercel debería quedar verde?

**Sí** — build limpio, lint clean, sin cambios de schema. El único warning en `deploy:check` es la ausencia de `NEXT_PUBLIC_SUPABASE_URL` en variables de entorno locales, lo cual es esperado.
