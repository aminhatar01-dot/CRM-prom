# Phase 37 — Landing comercial, pricing público y flujo de conversión

## Objetivo

Implementar el sitio público de marketing con landing, pricing, páginas de producto, flujo de conversión y formulario de demo.

---

## Páginas implementadas

| Ruta | Descripción |
|---|---|
| `/` | Landing page con hero, features, how it works, seguridad, pricing teaser y CTA |
| `/pricing` | Página de precios con 5 planes, tabla de features y FAQ |
| `/features` | Detalle de todas las funciones del producto con estado (Disponible / Beta / Próximamente) |
| `/use-cases` | Casos de uso por rubro (retail, salud, educación, logística, inmobiliaria, servicios) |
| `/integrations` | Hub de integraciones con estado por integración |
| `/ai-agents` | Página de asistentes IA: modos, principios y configuración |
| `/demo` | Formulario de contacto / demo con Server Action |

---

## Flujo de conversión

La landing page detecta el estado de autenticación sin llamar a `getActiveOrganization()` (que hace redirect interno):

```typescript
const supabase = await createClient();
const { data: { user } } = await supabase.auth.getUser();

let ctaHref = "/login";
if (user) {
  const { data: membership } = await supabase
    .from("organization_members")
    .select("organization_id")
    .eq("user_id", user.id)
    .limit(1)
    .maybeSingle();
  ctaHref = membership ? "/dashboard" : "/onboarding";
}
```

| Estado del usuario | CTA principal apunta a |
|---|---|
| No autenticado | `/login` |
| Autenticado con organización | `/dashboard` |
| Autenticado sin organización | `/onboarding` |

---

## Componentes compartidos

- `apps/web/src/components/public-nav.tsx` — Navegación sticky con logo, nav links y CTA
- `apps/web/src/components/public-footer.tsx` — Footer con 4 columnas y links legales

---

## Base de datos

### Nueva tabla: `demo_leads`

```sql
CREATE TABLE IF NOT EXISTS public.demo_leads (
  id            uuid        PRIMARY KEY DEFAULT gen_random_uuid(),
  name          text        NOT NULL,
  email         text        NOT NULL,
  company       text,
  phone         text,
  industry      text,
  message       text,
  plan_interest text,
  source        text        NOT NULL DEFAULT 'demo_form',
  status        text        NOT NULL DEFAULT 'new',
  created_at    timestamptz NOT NULL DEFAULT now()
);
```

**RLS:** INSERT abierto con `WITH CHECK (true)` — permite inserciones anónimas sin autenticación.
**SELECT:** Sin policy → solo accesible por `service_role` (admin).

Migración: `supabase/migrations/20260702000000_phase_37_public_site.sql`

### Aplicar migración

```bash
npm run db:push
```

---

## Server Action

`apps/web/src/app/actions/demo.ts` — `submitDemoLead(formData: FormData)`

- Valida con Zod (name min 2, email válido, campos opcionales con límites de longitud)
- Usa `createClient()` (anon key) — la policy RLS permite INSERT anónimo
- Retorna `{ ok: true }` o `{ ok: false; error: string }`

---

## SEO

- `apps/web/src/app/layout.tsx` — metadata global con title template, OG y twitter cards
- `apps/web/src/app/sitemap.ts` — sitemap con 12 rutas públicas
- `apps/web/src/app/robots.ts` — robots.txt que bloquea rutas del CRM y API

Cada página pública exporta su propio `metadata` con title y OG específicos.

---

## Tests

`packages/database/src/phase37-contract.test.ts` cubre:
- Schema de `demo_leads`
- Validación de `submitDemoLead`
- Flujo de conversión
- Sitemap y robots

---

## Planes mostrados

| Plan | Precio mensual | Créditos IA |
|---|---|---|
| Free | $0 | 1.000 |
| Starter | $29 | 5.000 |
| Pro | $79 | 20.000 |
| Business | $199 | 100.000 |
| Enterprise | A medida | 500.000+ |

**Nota honesta sobre integraciones:** Google Workspace disponible con OAuth real desde Pro. El resto del Hub está en Beta — la arquitectura está lista, los providers se activan progresivamente.

---

## Archivos modificados / creados

```
supabase/migrations/20260702000000_phase_37_public_site.sql  (nueva)
apps/web/src/app/actions/demo.ts                              (nueva)
apps/web/src/components/public-nav.tsx                        (nueva)
apps/web/src/components/public-footer.tsx                     (nueva)
apps/web/src/app/page.tsx                                     (reemplazada)
apps/web/src/app/pricing/page.tsx                             (nueva)
apps/web/src/app/features/page.tsx                            (nueva)
apps/web/src/app/use-cases/page.tsx                           (nueva)
apps/web/src/app/integrations/page.tsx                        (nueva)
apps/web/src/app/ai-agents/page.tsx                           (nueva)
apps/web/src/app/demo/page.tsx                                (nueva)
apps/web/src/app/sitemap.ts                                   (nueva)
apps/web/src/app/robots.ts                                    (nueva)
apps/web/src/app/layout.tsx                                   (modificada — mejor metadata)
packages/database/src/phase37-contract.test.ts                (nueva)
docs/PHASE_37_PUBLIC_SITE_AND_CONVERSION.md                   (esta doc)
```
