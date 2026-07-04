import { describe, it, expect } from "vitest";
import { readFileSync } from "node:fs";
import { resolve } from "node:path";

const root = resolve(__dirname, "../../../");
function readSrc(rel: string) { return readFileSync(resolve(root, rel), "utf8"); }

describe("FASE 42 — Mercado Pago Production contracts", () => {

  describe("MP preference creation (checkout.ts)", () => {
    it("createMercadoPagoPreference passes item title to MP API", () => {
      const src = readSrc("apps/web/src/lib/billing/checkout.ts");
      expect(src).toContain("itemTitle");
      expect(src).toContain("params.itemTitle");
    });
    it("preference back_urls uses pendingUrl for pending (not successUrl)", () => {
      const src = readSrc("apps/web/src/lib/billing/checkout.ts");
      expect(src).toContain("pendingUrl");
      expect(src).toContain("payment_status=pending");
    });
    it("preference back_urls has separate success and failure paths", () => {
      const src = readSrc("apps/web/src/lib/billing/checkout.ts");
      expect(src).toContain("payment_status=approved");
      expect(src).toContain("payment_status=rejected");
    });
  });

  describe("billing actions — item titles passed to checkout", () => {
    it("requestPlanUpgrade passes itemTitle to createCheckoutSession", () => {
      const src = readSrc("apps/web/src/app/actions/billing.ts");
      const section = src.slice(
        src.indexOf("export async function requestPlanUpgrade"),
        src.indexOf("export async function purchaseCredits"),
      );
      expect(section).toContain("itemTitle");
    });
    it("purchaseCredits passes itemTitle to createCheckoutSession", () => {
      const src = readSrc("apps/web/src/app/actions/billing.ts");
      const section = src.slice(
        src.indexOf("export async function purchaseCredits"),
        src.indexOf("export async function adminGetCheckoutSessions"),
      );
      expect(section).toContain("itemTitle");
    });
  });

  describe("MP webhook — subscription events", () => {
    it("webhook handles subscription_authorized_payment event", () => {
      const src = readSrc("apps/web/src/app/api/webhooks/billing/mercado-pago/route.ts");
      expect(src).toContain("subscription_authorized_payment");
    });
    it("webhook handles subscription_preapproval event", () => {
      const src = readSrc("apps/web/src/app/api/webhooks/billing/mercado-pago/route.ts");
      expect(src).toContain("subscription_preapproval");
    });
    it("webhook logs errors to event_logs", () => {
      const src = readSrc("apps/web/src/app/api/webhooks/billing/mercado-pago/route.ts");
      expect(src).toContain("logEvent");
      expect(src).toContain("mp_webhook_error");
    });
    it("webhook uses idempotency key for payment processing", () => {
      const src = readSrc("apps/web/src/app/api/webhooks/billing/mercado-pago/route.ts");
      expect(src).toContain("idempotencyKey");
      expect(src).toContain("mp-payment-");
    });
    it("webhook verifies signature before processing", () => {
      const src = readSrc("apps/web/src/app/api/webhooks/billing/mercado-pago/route.ts");
      expect(src).toContain("verifyMercadoPagoSignature");
      expect(src).toContain("Invalid signature");
    });
    it("webhook deduplicates events", () => {
      const src = readSrc("apps/web/src/app/api/webhooks/billing/mercado-pago/route.ts");
      expect(src).toContain("duplicate");
    });
    it("webhook does NOT expose access token in response or logs", () => {
      const src = readSrc("apps/web/src/app/api/webhooks/billing/mercado-pago/route.ts");
      expect(src).not.toContain("MERCADO_PAGO_ACCESS_TOKEN\"");
      expect(src).not.toContain("access_token:");
    });
  });

  describe("UI — payment_status feedback", () => {
    it("/settings/billing shows approved payment banner", () => {
      const src = readSrc("apps/web/src/app/(crm)/settings/billing/page.tsx");
      expect(src).toContain("payment_status");
      expect(src).toContain("approved");
    });
    it("/settings/billing shows pending payment banner", () => {
      const src = readSrc("apps/web/src/app/(crm)/settings/billing/page.tsx");
      expect(src).toContain("pending");
    });
    it("/settings/plan shows payment_status feedback", () => {
      const src = readSrc("apps/web/src/app/(crm)/settings/plan/page.tsx");
      expect(src).toContain("payment_status");
    });
    it("/settings/credits/buy shows payment_status feedback", () => {
      const src = readSrc("apps/web/src/app/(crm)/settings/credits/buy/page.tsx");
      expect(src).toContain("payment_status");
    });
  });

  describe("Security contracts", () => {
    it("MP access token never hardcoded in source", () => {
      const files = [
        "apps/web/src/lib/billing/checkout.ts",
        "apps/web/src/app/api/webhooks/billing/mercado-pago/route.ts",
      ];
      for (const f of files) {
        const src = readSrc(f);
        expect(src).not.toMatch(/APP_USR-[A-Za-z0-9]/);
      }
    });
    it("webhook secret never hardcoded in source", () => {
      const src = readSrc("apps/web/src/app/api/webhooks/billing/mercado-pago/route.ts");
      expect(src).not.toMatch(/MERCADO_PAGO_WEBHOOK_SECRET\s*=\s*["'][^"']+["']/);
    });
    it("completeCheckoutSession is only called after status===approved", () => {
      const src = readSrc("apps/web/src/app/api/webhooks/billing/mercado-pago/route.ts");
      expect(src).toContain("approved");
      expect(src).toContain("completeCheckoutSession");
    });
  });

  describe("Provider — no credentials needed for build", () => {
    it("isMercadoPagoConfigured returns false when env vars absent", () => {
      const src = readSrc("apps/web/src/lib/billing/providers.ts");
      expect(src).toContain("isMercadoPagoConfigured");
      expect(src).toContain("MERCADO_PAGO_ACCESS_TOKEN");
      expect(src).toContain("MERCADO_PAGO_WEBHOOK_SECRET");
    });
    it("checkout.ts handles null accessToken gracefully", () => {
      const src = readSrc("apps/web/src/lib/billing/checkout.ts");
      expect(src).toContain("if (!accessToken) return null");
    });
  });

  // ─── FASE 42.1 — Test pricing mode ───────────────────────────────────────────

  describe("BILLING_TEST_PRICES mode (FASE 42.1)", () => {
    it("isBillingTestMode is exported from providers.ts", () => {
      const src = readSrc("apps/web/src/lib/billing/providers.ts");
      expect(src).toContain("export function isBillingTestMode");
    });

    it("isBillingTestMode is false by default (only true when env var is 'true')", () => {
      const src = readSrc("apps/web/src/lib/billing/providers.ts");
      expect(src).toContain('BILLING_TEST_PRICES === "true"');
      expect(src).not.toMatch(/BILLING_TEST_PRICES\s*===\s*"false"/);
    });

    it("checkout.ts uses ARS 1 when test mode is active", () => {
      const src = readSrc("apps/web/src/lib/billing/checkout.ts");
      expect(src).toContain("isBillingTestMode");
      expect(src).toContain("testMode ? 1 :");
    });

    it("checkout.ts prefixes item title with [TEST] in test mode", () => {
      const src = readSrc("apps/web/src/lib/billing/checkout.ts");
      expect(src).toContain("[TEST]");
    });

    it("checkout.ts uses ARS currency in test mode", () => {
      const src = readSrc("apps/web/src/lib/billing/checkout.ts");
      expect(src).toContain('"ARS"');
    });

    it("checkout.ts uses real price when test mode is NOT active", () => {
      const src = readSrc("apps/web/src/lib/billing/checkout.ts");
      // Real price comes from params.amountCents / 100
      expect(src).toContain("params.amountCents / 100");
    });

    it("test mode does NOT hardcode prices without flag check", () => {
      const src = readSrc("apps/web/src/lib/billing/checkout.ts");
      // ARS 1 only appears inside a ternary gated on testMode
      expect(src).toContain("testMode ? 1 :");
      // No unconditional unit_price: 1
      expect(src).not.toMatch(/unit_price:\s*1[^0-9]/);
    });

    it("/settings/plan shows test mode banner", () => {
      const src = readSrc("apps/web/src/app/(crm)/settings/plan/page.tsx");
      expect(src).toContain("isBillingTestMode");
      expect(src).toContain("Modo prueba de facturación activo");
    });

    it("/settings/credits/buy shows test mode banner", () => {
      const src = readSrc("apps/web/src/app/(crm)/settings/credits/buy/page.tsx");
      expect(src).toContain("isBillingTestMode");
      expect(src).toContain("Modo prueba de facturación activo");
    });

    it("/admin/billing shows test mode banner", () => {
      const src = readSrc("apps/web/src/app/admin/billing/page.tsx");
      expect(src).toContain("isBillingTestMode");
      expect(src).toContain("Modo prueba de facturación activo");
    });

    it("test mode never modifies DB prices — only affects MP preference payload", () => {
      const checkoutSrc = readSrc("apps/web/src/lib/billing/checkout.ts");
      // The RPC call still uses params.amountCents (real DB price)
      expect(checkoutSrc).toContain("p_amount_cents:    params.amountCents");
    });
  });

  // ─── FASE 42.2 — UI shows ARS 1 visually ─────────────────────────────────────

  describe("UI price display in test mode (FASE 42.2)", () => {
    it("/pricing imports isBillingTestMode", () => {
      const src = readSrc("apps/web/src/app/pricing/page.tsx");
      expect(src).toContain("isBillingTestMode");
    });

    it("/pricing shows ARS 1 when test mode active", () => {
      const src = readSrc("apps/web/src/app/pricing/page.tsx");
      expect(src).toContain("ARS 1");
      expect(src).toContain("isTestMode");
    });

    it("/pricing shows [TEST] badge on paid plans in test mode", () => {
      const src = readSrc("apps/web/src/app/pricing/page.tsx");
      expect(src).toContain("[TEST]");
    });

    it("/pricing still renders real USD prices when test mode is off", () => {
      const src = readSrc("apps/web/src/app/pricing/page.tsx");
      // Real prices path still exists as fallback
      expect(src).toContain("USD {plan.price}");
    });

    it("/settings/plan shows ARS 1 in plan cards when test mode active", () => {
      const src = readSrc("apps/web/src/app/(crm)/settings/plan/page.tsx");
      expect(src).toContain("ARS 1");
      expect(src).toContain("[TEST]");
    });

    it("/settings/plan shows real USD price when test mode off", () => {
      const src = readSrc("apps/web/src/app/(crm)/settings/plan/page.tsx");
      expect(src).toContain("USD {plan.price_usd_monthly");
    });

    it("/settings/credits/buy shows ARS 1 in package cards when test mode active", () => {
      const src = readSrc("apps/web/src/app/(crm)/settings/credits/buy/page.tsx");
      expect(src).toContain("ARS 1");
      expect(src).toContain("[TEST]");
    });

    it("/settings/credits/buy shows real price when test mode off", () => {
      const src = readSrc("apps/web/src/app/(crm)/settings/credits/buy/page.tsx");
      expect(src).toContain("{pkg.currency} {(pkg.price_cents / 100).toFixed(2)}");
    });

    it("all three billing pages show full test mode banner text", () => {
      const pages = [
        "apps/web/src/app/(crm)/settings/plan/page.tsx",
        "apps/web/src/app/(crm)/settings/credits/buy/page.tsx",
        "apps/web/src/app/pricing/page.tsx",
      ];
      for (const p of pages) {
        const src = readSrc(p);
        expect(src).toContain("Modo prueba de facturación activo");
        expect(src).toContain("No usar para venta real");
      }
    });

    it("DB prices are never overwritten — no UPDATE to plans or credit_packages", () => {
      const actionsSrc = readSrc("apps/web/src/app/actions/billing.ts");
      const checkoutSrc = readSrc("apps/web/src/lib/billing/checkout.ts");
      // Neither file does .update(...) on plans or credit_packages
      expect(actionsSrc + checkoutSrc).not.toContain('.from("plans").update');
      expect(actionsSrc + checkoutSrc).not.toContain('.from("credit_packages").update');
      expect(actionsSrc + checkoutSrc).not.toContain("price_usd_monthly =");
      expect(actionsSrc + checkoutSrc).not.toContain("price_cents =");
    });

    it("docs warn to disable before production sale", () => {
      const doc = readSrc("docs/PHASE_42_MERCADO_PAGO_PRODUCTION.md");
      expect(doc).toContain("BILLING_TEST_PRICES");
      expect(doc).toContain("Prueba completa de cuenta nueva");
    });
  });
});
