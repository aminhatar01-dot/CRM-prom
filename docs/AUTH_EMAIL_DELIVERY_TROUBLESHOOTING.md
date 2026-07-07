# Diagnostico de emails de Auth en produccion

Fecha: 2026-07-07

## Sintoma

Un usuario crea cuenta desde `/login?mode=signup`, la app muestra que la cuenta fue creada, pero no llega el correo de verificacion.

## Que hace la app

El registro usa:

```ts
supabase.auth.signUp({
  email,
  password,
  options: {
    emailRedirectTo: `${origin}/auth/callback`,
    data: { full_name }
  }
})
```

Si Supabase responde sin error, la app muestra confirmacion y ahora conserva el email en la URL para permitir reenviar.

## Fix agregado

Se agrego reenvio desde `/login?mode=signup`:

```ts
supabase.auth.resend({
  type: "signup",
  email,
  options: { emailRedirectTo: `${origin}/auth/callback` }
})
```

Esto no sustituye la configuracion SMTP. Solo permite reintentar de forma visible.

## Checklist en Supabase

Revisar en Supabase Dashboard:

1. Authentication > Users
   - Confirmar si el usuario fue creado.
   - Verificar si aparece como `Email confirmed` o pendiente.

2. Authentication > Logs
   - Buscar el email usado.
   - Confirmar si hay errores de envio, rate limit o redirect.

3. Authentication > URL Configuration
   - Site URL debe ser la URL productiva, por ejemplo:
     `https://crm-prom.vercel.app`
   - Redirect URLs deben incluir:
     `https://crm-prom.vercel.app/auth/callback`

4. Authentication > Emails / SMTP
   - En Supabase Free, el SMTP default tiene limites bajos y puede demorar o bloquear envios.
   - Para produccion conviene configurar SMTP propio.

## Causas probables

- El correo fue a spam/promociones.
- Rate limit del SMTP default de Supabase.
- SMTP no configurado o con error.
- Redirect URL no autorizada.
- El usuario ya existia sin confirmar y se esperaba un nuevo correo sin reenviar.

## Como probar despues del deploy

1. Abrir `/login?mode=signup`.
2. Crear cuenta con un email real.
3. Si no llega correo, pulsar `Reenviar confirmacion`.
4. Revisar Auth Logs en Supabase.
5. Confirmar que el enlace redirige a `/auth/callback` y luego a `/onboarding`.

