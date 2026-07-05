-- Phase 44 bug fix: add 'cancelled' to plan_upgrade_requests status check constraint
-- Needed to allow users to cancel orphaned / checkout_pending requests from the UI.

ALTER TABLE public.plan_upgrade_requests
  DROP CONSTRAINT plan_upgrade_requests_status_check,
  ADD CONSTRAINT plan_upgrade_requests_status_check
    CHECK (status IN ('pending', 'approved', 'rejected', 'checkout_pending', 'completed', 'cancelled'));
