-- FASE 37: Landing pública, pricing y flujo de conversión
-- Creates demo_leads table for contact/demo form submissions from the public site.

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

CREATE INDEX IF NOT EXISTS demo_leads_email_idx  ON public.demo_leads(email);
CREATE INDEX IF NOT EXISTS demo_leads_status_idx ON public.demo_leads(status);

ALTER TABLE public.demo_leads ENABLE ROW LEVEL SECURITY;

-- Anyone (anon + authenticated) can submit a demo lead from the public form.
CREATE POLICY "demo_leads_insert" ON public.demo_leads
  FOR INSERT WITH CHECK (true);

-- Only service_role can read/manage leads (no SELECT policy for authenticated role).
