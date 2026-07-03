-- FASE 38: Operación comercial, soporte, monitoreo y preparación operativa
-- Creates: support_tickets, support_ticket_messages, system_incidents, internal_alerts

-- ─── 1. support_tickets ───────────────────────────────────────────────────────

CREATE TABLE IF NOT EXISTS public.support_tickets (
  id              uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  organization_id uuid NOT NULL REFERENCES organizations(id) ON DELETE CASCADE,
  created_by      uuid NOT NULL REFERENCES profiles(id) ON DELETE CASCADE,
  subject         text NOT NULL,
  category        text NOT NULL DEFAULT 'other',  -- bug, billing, integration, whatsapp, ai, other
  status          text NOT NULL DEFAULT 'open',   -- open, in_progress, waiting_user, resolved, closed
  priority        text NOT NULL DEFAULT 'normal', -- low, normal, high, urgent
  assigned_to     uuid REFERENCES profiles(id),
  resolved_at     timestamptz,
  created_at      timestamptz NOT NULL DEFAULT now(),
  updated_at      timestamptz NOT NULL DEFAULT now()
);

CREATE INDEX IF NOT EXISTS support_tickets_org_idx    ON public.support_tickets(organization_id, created_at DESC);
CREATE INDEX IF NOT EXISTS support_tickets_status_idx ON public.support_tickets(status, priority);

CREATE TRIGGER support_tickets_updated_at
  BEFORE UPDATE ON public.support_tickets
  FOR EACH ROW EXECUTE FUNCTION public.touch_updated_at();

ALTER TABLE public.support_tickets ENABLE ROW LEVEL SECURITY;

-- Org members can read their org's tickets
CREATE POLICY "support_tickets_org_select" ON public.support_tickets
  FOR SELECT USING (is_org_member(organization_id));

-- Org members can create tickets for their own org
CREATE POLICY "support_tickets_org_insert" ON public.support_tickets
  FOR INSERT WITH CHECK (
    is_org_member(organization_id)
    AND created_by = auth.uid()
  );

-- ─── 2. support_ticket_messages ───────────────────────────────────────────────

CREATE TABLE IF NOT EXISTS public.support_ticket_messages (
  id          uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  ticket_id   uuid NOT NULL REFERENCES support_tickets(id) ON DELETE CASCADE,
  author_id   uuid NOT NULL REFERENCES profiles(id) ON DELETE CASCADE,
  author_role text NOT NULL DEFAULT 'user',  -- user, admin
  body        text NOT NULL,
  is_internal boolean NOT NULL DEFAULT false, -- internal notes visible only to admins
  created_at  timestamptz NOT NULL DEFAULT now()
);

CREATE INDEX IF NOT EXISTS ticket_messages_ticket_idx ON public.support_ticket_messages(ticket_id, created_at ASC);

ALTER TABLE public.support_ticket_messages ENABLE ROW LEVEL SECURITY;

-- Users can read non-internal messages in their org's tickets
CREATE POLICY "ticket_messages_user_select" ON public.support_ticket_messages
  FOR SELECT USING (
    is_internal = false
    AND EXISTS (
      SELECT 1 FROM public.support_tickets t
      WHERE t.id = ticket_id
        AND is_org_member(t.organization_id)
    )
  );

-- Users can add messages to their org's tickets (non-internal, as 'user')
CREATE POLICY "ticket_messages_user_insert" ON public.support_ticket_messages
  FOR INSERT WITH CHECK (
    author_role = 'user'
    AND is_internal = false
    AND author_id = auth.uid()
    AND EXISTS (
      SELECT 1 FROM public.support_tickets t
      WHERE t.id = ticket_id
        AND is_org_member(t.organization_id)
    )
  );

-- ─── 3. system_incidents ──────────────────────────────────────────────────────

CREATE TABLE IF NOT EXISTS public.system_incidents (
  id                uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  title             text NOT NULL,
  message           text NOT NULL,
  status            text NOT NULL DEFAULT 'investigating', -- investigating, identified, monitoring, resolved
  severity          text NOT NULL DEFAULT 'minor',         -- minor, major, critical
  affected_services text[] NOT NULL DEFAULT '{}',
  is_public         boolean NOT NULL DEFAULT true,
  organization_id   uuid REFERENCES organizations(id) ON DELETE CASCADE, -- NULL = platform-wide
  started_at        timestamptz NOT NULL DEFAULT now(),
  resolved_at       timestamptz,
  created_by        uuid REFERENCES profiles(id),
  created_at        timestamptz NOT NULL DEFAULT now(),
  updated_at        timestamptz NOT NULL DEFAULT now()
);

CREATE INDEX IF NOT EXISTS incidents_status_idx  ON public.system_incidents(status, started_at DESC);
CREATE INDEX IF NOT EXISTS incidents_public_idx  ON public.system_incidents(is_public, status);

CREATE TRIGGER system_incidents_updated_at
  BEFORE UPDATE ON public.system_incidents
  FOR EACH ROW EXECUTE FUNCTION public.touch_updated_at();

ALTER TABLE public.system_incidents ENABLE ROW LEVEL SECURITY;

-- Authenticated users can read public incidents or incidents scoped to their org
CREATE POLICY "incidents_authenticated_read" ON public.system_incidents
  FOR SELECT USING (
    is_public = true
    OR (organization_id IS NOT NULL AND is_org_member(organization_id))
  );

-- ─── 4. internal_alerts ───────────────────────────────────────────────────────

CREATE TABLE IF NOT EXISTS public.internal_alerts (
  id              uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  organization_id uuid REFERENCES organizations(id) ON DELETE CASCADE, -- NULL = platform-level
  alert_type      text NOT NULL, -- dlq_overflow, webhook_failure, wa_disconnected, openai_error, credits_low, billing_failed, integration_expired
  severity        text NOT NULL DEFAULT 'warning', -- info, warning, error, critical
  title           text NOT NULL,
  message         text NOT NULL,
  metadata        jsonb NOT NULL DEFAULT '{}',
  resolved        boolean NOT NULL DEFAULT false,
  resolved_at     timestamptz,
  created_at      timestamptz NOT NULL DEFAULT now()
);

CREATE INDEX IF NOT EXISTS internal_alerts_unresolved_idx ON public.internal_alerts(resolved, created_at DESC);
CREATE INDEX IF NOT EXISTS internal_alerts_org_idx        ON public.internal_alerts(organization_id, created_at DESC);
CREATE INDEX IF NOT EXISTS internal_alerts_type_idx       ON public.internal_alerts(alert_type, resolved);

ALTER TABLE public.internal_alerts ENABLE ROW LEVEL SECURITY;
-- No SELECT policy for authenticated — only service_role reads internal alerts
-- Admin reads via createAdminClient() which bypasses RLS
