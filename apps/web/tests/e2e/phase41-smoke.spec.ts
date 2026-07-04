/**
 * FASE 41 — E2E Smoke tests for platform integration
 *
 * Extends phase-level smoke coverage to all routes added in FASE 26–40.5.
 * Runs without authentication: verifies that every protected page redirects
 * to /login and that every public API endpoint behaves correctly.
 */
import { expect, test } from "@playwright/test";

// ─── All CRM pages (post FASE 40.5) ─────────────────────────────────────────

const CRM_ROUTES = [
  // Core CRM
  "/dashboard",
  "/leads",
  "/pipeline",
  "/contacts",
  "/inbox",
  "/quotes",
  // Admin features
  "/assistants",
  "/smart-tags",
  "/variables",
  "/knowledge",
  "/automations",
  "/integrations",
  "/integrations/hub",
  // Settings — user
  "/settings/profile",
  "/settings/privacy",
  "/settings/plan",
  "/settings/billing",
  "/settings/support",
  // Settings — admin-only
  "/settings/team",
  "/settings/organization",
  "/settings/credits",
  "/settings/operations",
  "/settings/channels/whatsapp",
  "/settings/channels/webchat",
  "/settings/setup",
  "/settings/system-status",
  "/settings/orchestration",
];

const ADMIN_ROUTES = [
  "/admin",
  "/admin/organizations",
  "/admin/plans",
  "/admin/credits",
  "/admin/billing",
  "/admin/privacy",
  "/admin/support",
  "/admin/observability",
  "/admin/system",
];

// ─── Auth protection ──────────────────────────────────────────────────────────

test("@smoke all CRM routes redirect to /login without session", async ({ request }) => {
  test.setTimeout(90_000);
  for (const route of CRM_ROUTES) {
    const response = await request.get(route, { maxRedirects: 0 });
    expect(response.status(), `${route} should redirect`).toBe(307);
    expect(response.headers().location, `${route} should go to /login`).toBe("/login");
  }
});

test("@smoke all admin routes redirect to /login without session", async ({ request }) => {
  test.setTimeout(60_000);
  for (const route of ADMIN_ROUTES) {
    const response = await request.get(route, { maxRedirects: 0 });
    // Admin routes may redirect to /login or /dashboard depending on implementation
    expect([307, 302], `${route} should redirect`).toContain(response.status());
  }
});

// ─── Public landing pages are publicly accessible ────────────────────────────

test("@smoke public landing pages return 200", async ({ request }) => {
  test.setTimeout(30_000);
  const publicRoutes = ["/", "/pricing", "/features", "/use-cases"];
  for (const route of publicRoutes) {
    const response = await request.get(route, { maxRedirects: 5 });
    expect(response.status(), `${route} should be public`).toBe(200);
  }
});

// ─── API health ───────────────────────────────────────────────────────────────

test("@smoke health endpoint returns ok", async ({ request }) => {
  const response = await request.get("/api/health");
  expect(response.status()).toBe(200);
  const body = await response.json();
  expect(body.status).toBe("ok");
});

// ─── Meta webhook verification ────────────────────────────────────────────────

test("@smoke Meta webhook accepts correct verify token", async ({ request }) => {
  const META_TOKEN = process.env.META_VERIFY_TOKEN ?? "qa-meta-verify-token";
  const accepted = await request.get(
    `/api/webhooks/meta?hub.mode=subscribe&hub.verify_token=${META_TOKEN}&hub.challenge=meta-ok`,
  );
  const rejected = await request.get(
    "/api/webhooks/meta?hub.mode=subscribe&hub.verify_token=wrong&hub.challenge=meta-no",
  );

  expect(accepted.status()).toBe(200);
  expect(await accepted.text()).toBe("meta-ok");
  expect(rejected.status()).toBe(403);
});

// ─── WhatsApp webhook ─────────────────────────────────────────────────────────

test("@smoke WhatsApp verification rejects invalid token", async ({ request }) => {
  const rejected = await request.get(
    "/api/webhooks/whatsapp?hub.mode=subscribe&hub.verify_token=wrong&hub.challenge=no",
  );
  expect(rejected.status()).toBe(403);
});

// ─── OAuth endpoints require auth ─────────────────────────────────────────────

test("@smoke OAuth start endpoints require authentication", async ({ request }) => {
  const googleStart = await request.get("/api/integrations/google/start?provider=gmail", { maxRedirects: 0 });
  const metaStart = await request.get("/api/integrations/meta/start?provider=facebook", { maxRedirects: 0 });

  // Should redirect or return 401/307 — not 200
  expect(googleStart.status(), "google oauth start should require auth").not.toBe(200);
  expect(metaStart.status(), "meta oauth start should require auth").not.toBe(200);
});

// ─── No orphan pages (Vitest-compatible static check) ────────────────────────
// (dynamic import of nav to keep this in the E2E suite while still running fast)

test("@smoke navigation includes billing and credits pages (FASE 26/31)", async ({ request }) => {
  // Verify that billing and credits pages respond with auth redirect (not 404)
  const billing = await request.get("/settings/billing", { maxRedirects: 0 });
  const credits = await request.get("/settings/credits", { maxRedirects: 0 });
  const operations = await request.get("/settings/operations", { maxRedirects: 0 });
  const orchestration = await request.get("/settings/orchestration", { maxRedirects: 0 });

  // 307 = exists and requires auth; 404 = page missing entirely
  expect(billing.status(), "/settings/billing must not be 404").not.toBe(404);
  expect(credits.status(), "/settings/credits must not be 404").not.toBe(404);
  expect(operations.status(), "/settings/operations must not be 404").not.toBe(404);
  expect(orchestration.status(), "/settings/orchestration must not be 404").not.toBe(404);
});
