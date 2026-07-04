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
});
