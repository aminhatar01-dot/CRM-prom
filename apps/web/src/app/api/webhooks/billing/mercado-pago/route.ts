import { NextRequest, NextResponse } from "next/server";
import { createAdminClient } from "@/lib/supabase/admin";
import {
  isMercadoPagoConfigured,
  isMercadoPagoTestMode,
  verifyMercadoPagoSignature,
  parseMercadoPagoEvent,
} from "@/lib/billing/providers";
import { recordWebhookEvent } from "@/lib/billing/core";
import { completeCheckoutSession } from "@/lib/billing/checkout";
import { logEvent } from "@/lib/observability/event-log";

const MP_SYSTEM_USER = "00000000-0000-0000-0000-000000000001";

export async function POST(req: NextRequest): Promise<NextResponse> {
  if (!isMercadoPagoConfigured()) {
    return NextResponse.json({ status: "not_configured" }, { status: 200 });
  }

  const rawBody   = await req.text();
  const signature = req.headers.get("x-signature");
  const requestId = req.headers.get("x-request-id");
  const secret    = process.env.MERCADO_PAGO_WEBHOOK_SECRET;

  // Signature bypass ONLY when MERCADO_PAGO_TEST_MODE=true is explicitly set.
  // If absent/false AND secret is missing → reject with 401 and log critical (fail closed).
  if (!isMercadoPagoTestMode()) {
    if (!secret) {
      await logEvent(createAdminClient(), {
        eventType: "mp_webhook_secret_missing",
        severity:  "critical",
        source:    "billing",
        metadata:  { message: "MERCADO_PAGO_WEBHOOK_SECRET not configured — all webhooks rejected" },
      });
      return NextResponse.json({ error: "Webhook not configured" }, { status: 401 });
    }
    const valid = await verifyMercadoPagoSignature(rawBody, signature, requestId, secret);
    if (!valid) {
      await logEvent(createAdminClient(), {
        eventType: "mp_webhook_signature_failed",
        severity:  "warning",
        source:    "billing",
        metadata:  { has_signature: Boolean(signature), has_request_id: Boolean(requestId) },
      });
      return NextResponse.json({ error: "Invalid signature" }, { status: 401 });
    }
  }

  let body: Record<string, unknown>;
  try {
    body = JSON.parse(rawBody) as Record<string, unknown>;
  } catch {
    return NextResponse.json({ error: "Invalid JSON" }, { status: 400 });
  }

  const event         = parseMercadoPagoEvent(body);
  const adminSupabase = createAdminClient();

  const result = await recordWebhookEvent(
    adminSupabase,
    "mercado_pago",
    event.externalId,
    event.eventType,
    body,
  );

  if (result.duplicate) {
    return NextResponse.json({ status: "duplicate" }, { status: 200 });
  }

  try {
    const dataId = String((body.data as Record<string, unknown> | undefined)?.id ?? "");

    if (
      (event.eventType === "payment" || event.eventType === "payment.updated") &&
      dataId &&
      process.env.MERCADO_PAGO_ACCESS_TOKEN
    ) {
      await handlePaymentEvent(adminSupabase, dataId, result.event_id);
    } else if (
      event.eventType === "subscription_authorized_payment" &&
      dataId &&
      process.env.MERCADO_PAGO_ACCESS_TOKEN
    ) {
      await handleSubscriptionPaymentEvent(adminSupabase, dataId, result.event_id);
    } else if (
      event.eventType === "subscription_preapproval" &&
      dataId &&
      process.env.MERCADO_PAGO_ACCESS_TOKEN
    ) {
      await handleSubscriptionPreapprovalEvent(adminSupabase, dataId, result.event_id);
    }
  } catch (err) {
    const errorMessage = err instanceof Error ? err.message : String(err);
    await adminSupabase
      .from("billing_webhook_events")
      .update({ error_message: errorMessage })
      .eq("id", result.event_id);

    await logEvent(adminSupabase, {
      eventType:      "mp_webhook_error",
      severity:       "error",
      source:         "billing",
      metadata:       { event_type: event.eventType, data_id: (body.data as Record<string, unknown>)?.id, error: errorMessage },
    });
  }

  return NextResponse.json({ status: "ok", event_id: result.event_id }, { status: 200 });
}

async function handlePaymentEvent(
  adminSupabase: ReturnType<typeof createAdminClient>,
  dataId: string,
  eventId: string | undefined,
): Promise<void> {
  const paymentRes = await fetch(`https://api.mercadopago.com/v1/payments/${dataId}`, {
    headers: { Authorization: `Bearer ${process.env.MERCADO_PAGO_ACCESS_TOKEN}` },
  });
  if (!paymentRes.ok) return;

  const payment   = await paymentRes.json() as Record<string, unknown>;
  const status    = String(payment.status ?? "");
  const sessionId = String(payment.external_reference ?? "");

  if (status === "approved" && sessionId) {
    const idempotencyKey = `mp-payment-${dataId}`;
    await completeCheckoutSession(adminSupabase, sessionId, MP_SYSTEM_USER, idempotencyKey);

    if (eventId) {
      await adminSupabase
        .from("billing_webhook_events")
        .update({ processed: true, processed_at: new Date().toISOString() })
        .eq("id", eventId);
    }
  }
}

async function handleSubscriptionPaymentEvent(
  adminSupabase: ReturnType<typeof createAdminClient>,
  dataId: string,
  eventId: string | undefined,
): Promise<void> {
  const res = await fetch(
    `https://api.mercadopago.com/authorized_payments/${dataId}`,
    { headers: { Authorization: `Bearer ${process.env.MERCADO_PAGO_ACCESS_TOKEN}` } },
  );
  if (!res.ok) return;

  const payment    = await res.json() as Record<string, unknown>;
  const status     = String(payment.status ?? "");
  const preapprovalId = String(payment.preapproval_id ?? "");

  if (status === "approved" && preapprovalId) {
    const { data: session } = await adminSupabase
      .from("billing_checkout_sessions")
      .select("id")
      .eq("external_id", preapprovalId)
      .eq("status", "pending")
      .maybeSingle();

    if (session) {
      const idempotencyKey = `mp-sub-payment-${dataId}`;
      await completeCheckoutSession(adminSupabase, session.id, MP_SYSTEM_USER, idempotencyKey);
    }

    if (eventId) {
      await adminSupabase
        .from("billing_webhook_events")
        .update({ processed: true, processed_at: new Date().toISOString() })
        .eq("id", eventId);
    }
  }
}

async function handleSubscriptionPreapprovalEvent(
  adminSupabase: ReturnType<typeof createAdminClient>,
  dataId: string,
  eventId: string | undefined,
): Promise<void> {
  const res = await fetch(
    `https://api.mercadopago.com/preapproval/${dataId}`,
    { headers: { Authorization: `Bearer ${process.env.MERCADO_PAGO_ACCESS_TOKEN}` } },
  );
  if (!res.ok) return;

  const preapproval = await res.json() as Record<string, unknown>;
  const status      = String(preapproval.status ?? "");
  const externalRef = String(preapproval.external_reference ?? "");

  const statusMap: Record<string, string> = {
    authorized:   "active",
    paused:       "past_due",
    cancelled:    "cancelled",
    pending:      "past_due",
  };
  const billingStatus = statusMap[status];

  if (billingStatus && externalRef) {
    const { data: session } = await adminSupabase
      .from("billing_checkout_sessions")
      .select("organization_id")
      .eq("id", externalRef)
      .maybeSingle();

    if (session?.organization_id) {
      await adminSupabase
        .from("billing_subscriptions")
        .update({ status: billingStatus, updated_at: new Date().toISOString() })
        .eq("organization_id", session.organization_id);
    }
  }

  if (eventId) {
    await adminSupabase
      .from("billing_webhook_events")
      .update({ processed: true, processed_at: new Date().toISOString() })
      .eq("id", eventId);
  }
}
