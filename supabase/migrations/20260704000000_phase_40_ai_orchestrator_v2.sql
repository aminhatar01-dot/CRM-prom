-- Phase 40: AI Orchestrator v2 — Supervisor, planning, memory, assistant coordination
-- Migration: incremental, no reset. All tables with RLS.

-- ─── orchestration_configs ──────────────────────────────────────────────────
-- Per-org orchestration settings. Defaults keep legacy behavior.

CREATE TABLE IF NOT EXISTS public.orchestration_configs (
  id                        uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  organization_id           uuid NOT NULL REFERENCES public.organizations(id) ON DELETE CASCADE,

  -- Mode: legacy_router (default) | orchestrator_v2_draft | orchestrator_v2_auto
  mode                      text NOT NULL DEFAULT 'legacy_router'
    CHECK (mode IN ('legacy_router', 'orchestrator_v2_draft', 'orchestrator_v2_auto')),

  -- Feature flags (all disabled by default)
  supervisor_enabled        boolean NOT NULL DEFAULT false,
  memory_enabled            boolean NOT NULL DEFAULT false,
  planning_enabled          boolean NOT NULL DEFAULT false,
  auto_qa_enabled           boolean NOT NULL DEFAULT false,
  tool_planning_enabled     boolean NOT NULL DEFAULT false,

  -- Thresholds
  confidence_threshold      numeric(4,3) NOT NULL DEFAULT 0.700
    CHECK (confidence_threshold BETWEEN 0 AND 1),
  human_handoff_threshold   numeric(4,3) NOT NULL DEFAULT 0.400
    CHECK (human_handoff_threshold BETWEEN 0 AND 1),
  max_plan_steps            integer NOT NULL DEFAULT 5
    CHECK (max_plan_steps BETWEEN 1 AND 20),

  -- Which assistants can act as supervisor (JSON array of assistant UUIDs)
  supervisor_assistant_ids  jsonb NOT NULL DEFAULT '[]'::jsonb,

  created_at                timestamptz NOT NULL DEFAULT now(),
  updated_at                timestamptz NOT NULL DEFAULT now(),

  UNIQUE (organization_id)
);

ALTER TABLE public.orchestration_configs ENABLE ROW LEVEL SECURITY;

CREATE POLICY orchestration_configs_org_select ON public.orchestration_configs
  FOR SELECT TO authenticated
  USING (is_org_member(organization_id));

CREATE POLICY orchestration_configs_org_update ON public.orchestration_configs
  FOR UPDATE TO authenticated
  USING (is_org_admin(organization_id))
  WITH CHECK (is_org_admin(organization_id));

CREATE POLICY orchestration_configs_org_insert ON public.orchestration_configs
  FOR INSERT TO authenticated
  WITH CHECK (is_org_admin(organization_id));

CREATE INDEX IF NOT EXISTS idx_orchestration_configs_org
  ON public.orchestration_configs (organization_id);

-- ─── orchestration_memory ───────────────────────────────────────────────────
-- Multi-tenant operational memory. No secrets, no PII beyond what's operationally necessary.

CREATE TABLE IF NOT EXISTS public.orchestration_memory (
  id               uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  organization_id  uuid NOT NULL REFERENCES public.organizations(id) ON DELETE CASCADE,
  conversation_id  uuid REFERENCES public.conversations(id) ON DELETE CASCADE,
  contact_id       uuid REFERENCES public.contacts(id) ON DELETE SET NULL,
  assistant_id     uuid,                         -- soft reference to assistants

  memory_type      text NOT NULL
    CHECK (memory_type IN (
      'preference',     -- user preference detected (e.g. channel, schedule)
      'commerce',       -- commercial data confirmed (product, price, quantity)
      'objection',      -- objection raised by contact
      'interest',       -- topic of interest detected
      'decision',       -- decision made in this conversation
      'tool_used',      -- which tool was used successfully
      'error',          -- error or retry logged
      'handoff',        -- human handoff event
      'summary'         -- AI-generated conversation summary
    )),

  key              text NOT NULL,                 -- e.g. "preferred_channel", "last_product"
  value            text NOT NULL,                 -- JSON-serialized, max 2000 chars
  confidence       numeric(4,3) NOT NULL DEFAULT 0.800
    CHECK (confidence BETWEEN 0 AND 1),
  source           text NOT NULL DEFAULT 'ai_extracted'
    CHECK (source IN ('ai_extracted', 'user_confirmed', 'system')),

  expires_at       timestamptz,                   -- NULL = permanent
  created_at       timestamptz NOT NULL DEFAULT now(),
  updated_at       timestamptz NOT NULL DEFAULT now()
);

ALTER TABLE public.orchestration_memory ENABLE ROW LEVEL SECURITY;

CREATE POLICY orchestration_memory_org_select ON public.orchestration_memory
  FOR SELECT TO authenticated
  USING (is_org_member(organization_id));

CREATE POLICY orchestration_memory_org_insert ON public.orchestration_memory
  FOR INSERT TO authenticated
  WITH CHECK (is_org_member(organization_id));

CREATE POLICY orchestration_memory_org_update ON public.orchestration_memory
  FOR UPDATE TO authenticated
  USING (is_org_member(organization_id))
  WITH CHECK (is_org_member(organization_id));

CREATE POLICY orchestration_memory_org_delete ON public.orchestration_memory
  FOR DELETE TO authenticated
  USING (is_org_admin(organization_id));

CREATE INDEX IF NOT EXISTS idx_orchestration_memory_org
  ON public.orchestration_memory (organization_id);
CREATE INDEX IF NOT EXISTS idx_orchestration_memory_conversation
  ON public.orchestration_memory (conversation_id)
  WHERE conversation_id IS NOT NULL;
CREATE INDEX IF NOT EXISTS idx_orchestration_memory_contact
  ON public.orchestration_memory (contact_id)
  WHERE contact_id IS NOT NULL;
CREATE INDEX IF NOT EXISTS idx_orchestration_memory_type
  ON public.orchestration_memory (organization_id, memory_type);
CREATE INDEX IF NOT EXISTS idx_orchestration_memory_expires
  ON public.orchestration_memory (expires_at)
  WHERE expires_at IS NOT NULL;

-- ─── orchestration_runs ─────────────────────────────────────────────────────
-- Lightweight log of each v2 orchestration run (one row per AI suggestion).

CREATE TABLE IF NOT EXISTS public.orchestration_runs (
  id                   uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  organization_id      uuid NOT NULL REFERENCES public.organizations(id) ON DELETE CASCADE,
  conversation_id      uuid REFERENCES public.conversations(id) ON DELETE SET NULL,
  ai_log_id            uuid,                          -- soft ref to ai_logs
  assistant_id         uuid,                          -- selected assistant

  mode                 text NOT NULL
    CHECK (mode IN ('legacy_router', 'orchestrator_v2_draft', 'orchestrator_v2_auto')),

  detected_intent      text,
  intent_confidence    numeric(4,3),
  selected_assistant_name text,
  candidates_count     integer,
  switched_assistant   boolean DEFAULT false,

  -- Plan fields
  plan_steps_count     integer,
  tools_considered     jsonb DEFAULT '[]'::jsonb,
  tools_used           jsonb DEFAULT '[]'::jsonb,
  risk_level           text CHECK (risk_level IN ('low', 'medium', 'high')),

  -- Validation
  validation_passed    boolean,
  validation_score     numeric(4,3),
  validation_flags     jsonb DEFAULT '[]'::jsonb,

  -- Decision
  send_policy          text CHECK (send_policy IN (
    'send_auto', 'create_draft', 'ask_clarification', 'handoff_human', 'block'
  )),
  handoff_reason       text,

  -- Cost
  prompt_tokens        integer DEFAULT 0,
  completion_tokens    integer DEFAULT 0,
  estimated_cost_usd   numeric(10,6) DEFAULT 0,

  created_at           timestamptz NOT NULL DEFAULT now()
);

ALTER TABLE public.orchestration_runs ENABLE ROW LEVEL SECURITY;

CREATE POLICY orchestration_runs_org_select ON public.orchestration_runs
  FOR SELECT TO authenticated
  USING (is_org_member(organization_id));

CREATE POLICY orchestration_runs_org_insert ON public.orchestration_runs
  FOR INSERT TO authenticated
  WITH CHECK (is_org_member(organization_id));

CREATE INDEX IF NOT EXISTS idx_orchestration_runs_org
  ON public.orchestration_runs (organization_id);
CREATE INDEX IF NOT EXISTS idx_orchestration_runs_conversation
  ON public.orchestration_runs (conversation_id)
  WHERE conversation_id IS NOT NULL;
CREATE INDEX IF NOT EXISTS idx_orchestration_runs_created
  ON public.orchestration_runs (organization_id, created_at DESC);

-- ─── updated_at helper (self-contained, no external dependency) ─────────────

CREATE OR REPLACE FUNCTION public.set_orchestration_updated_at()
RETURNS trigger LANGUAGE plpgsql AS $$
BEGIN
  NEW.updated_at = now();
  RETURN NEW;
END;
$$;

-- ─── updated_at triggers ────────────────────────────────────────────────────

CREATE OR REPLACE TRIGGER set_orchestration_configs_updated_at
  BEFORE UPDATE ON public.orchestration_configs
  FOR EACH ROW EXECUTE FUNCTION public.set_orchestration_updated_at();

CREATE OR REPLACE TRIGGER set_orchestration_memory_updated_at
  BEFORE UPDATE ON public.orchestration_memory
  FOR EACH ROW EXECUTE FUNCTION public.set_orchestration_updated_at();

-- ─── get_or_create_orchestration_config ─────────────────────────────────────
-- Returns the org's config, creating a default row if it doesn't exist yet.

CREATE OR REPLACE FUNCTION public.get_or_create_orchestration_config(p_organization_id uuid)
RETURNS public.orchestration_configs
LANGUAGE plpgsql SECURITY DEFINER
AS $$
DECLARE
  v_config public.orchestration_configs;
BEGIN
  SELECT * INTO v_config
  FROM public.orchestration_configs
  WHERE organization_id = p_organization_id;

  IF NOT FOUND THEN
    INSERT INTO public.orchestration_configs (organization_id)
    VALUES (p_organization_id)
    RETURNING * INTO v_config;
  END IF;

  RETURN v_config;
END;
$$;
