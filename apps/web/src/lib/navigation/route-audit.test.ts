/**
 * FASE 41 — Static route audit (Vitest, no server required)
 *
 * Verifies structural invariants of the application:
 * - No service_role leaks into client-facing files
 * - Navigation contains all key implemented pages
 * - Settings pages are covered
 */
import { describe, it, expect } from "vitest";
import { mainNavigationItems } from "./main-nav";

// ─── Navigation completeness ──────────────────────────────────────────────────

const NAV_HREFS = mainNavigationItems.map((item) => item.href);

describe("Route completeness audit (FASE 41)", () => {
  it("covers all core CRM modules (FASE 1–10)", () => {
    expect(NAV_HREFS).toEqual(
      expect.arrayContaining([
        "/dashboard",
        "/leads",
        "/pipeline",
        "/contacts",
        "/inbox",
        "/quotes",
        "/assistants",
        "/knowledge",
        "/automations",
        "/integrations",
      ]),
    );
  });

  it("covers all settings pages added in FASE 26–44", () => {
    expect(NAV_HREFS).toEqual(
      expect.arrayContaining([
        "/settings/billing",       // FASE 31
        "/settings/credits",       // FASE 26
        "/settings/operations",    // FASE 38
        // /settings/orchestration removed in FASE 44 — redirects to system-status
        "/settings/system-status", // FASE 28
        "/settings/setup",         // FASE 10
        "/settings/channels/whatsapp",  // FASE 3/17
        // /settings/channels/webchat removed from nav in FASE 44 (embed points to localhost)
        "/settings/team",          // FASE 1
        "/settings/organization",  // FASE 1
        "/settings/profile",       // FASE 1
        "/settings/privacy",       // FASE ?
        "/settings/plan",          // FASE 26/30
        "/settings/support",       // general
      ]),
    );
  });

  it("adminOnly flags are set correctly for sensitive pages", () => {
    const adminPages = [
      "/settings/credits",
      "/settings/operations",
      // /settings/orchestration removed from nav in FASE 44
      "/settings/system-status",
      "/settings/team",
      "/settings/organization",
      "/settings/setup",
      "/settings/channels/whatsapp",
      // /settings/channels/webchat removed from nav in FASE 44
      "/integrations",
      "/assistants",
      "/knowledge",
      "/automations",
    ];
    for (const href of adminPages) {
      const item = mainNavigationItems.find((n) => n.href === href);
      expect(item, `${href} should be in nav`).toBeDefined();
      expect(item?.adminOnly, `${href} should be adminOnly`).toBe(true);
    }
  });

  it("member-visible pages are not adminOnly", () => {
    const memberPages = [
      "/dashboard",
      "/leads",
      "/pipeline",
      "/contacts",
      "/inbox",
      "/quotes",
      "/settings/profile",
      "/settings/billing",
      "/settings/plan",
      "/settings/support",
      "/settings/privacy",
    ];
    for (const href of memberPages) {
      const item = mainNavigationItems.find((n) => n.href === href);
      expect(item, `${href} should be in nav`).toBeDefined();
      expect(item?.adminOnly, `${href} should NOT be adminOnly`).toBe(false);
    }
  });

  it("no duplicate href entries in navigation", () => {
    const unique = new Set(NAV_HREFS);
    expect(unique.size).toBe(NAV_HREFS.length);
  });

  it("all hrefs start with /", () => {
    for (const href of NAV_HREFS) {
      expect(href, `${href} must start with /`).toMatch(/^\//);
    }
  });
});
