/**
 * FASE 41.1 — Regression tests for responsive nav and support fixes
 */
import { describe, it, expect } from "vitest";
import { mainNavigationItems } from "./main-nav";
import { readFileSync } from "fs";
import { resolve } from "path";

const ROOT = resolve(__dirname, "../../../../../");

function readSrc(rel: string) {
  return readFileSync(resolve(ROOT, "apps/web/src", rel), "utf8");
}

// ─── Sidebar scroll regression ────────────────────────────────────────────────

describe("Sidebar scroll regression (FASE 41.1)", () => {
  it("DesktopNavigation aside uses flex layout (not block)", () => {
    const nav = readSrc("app/(crm)/_components/crm-navigation.tsx");
    // Must be flex column so header stays fixed and nav scrolls
    expect(nav).toContain("lg:flex");
    expect(nav).not.toMatch(/lg:block(?!-)/);
  });

  it("sidebar nav has overflow-y-auto for scroll", () => {
    const nav = readSrc("app/(crm)/_components/crm-navigation.tsx");
    expect(nav).toContain("overflow-y-auto");
  });

  it("sidebar header has shrink-0 to stay fixed height", () => {
    const nav = readSrc("app/(crm)/_components/crm-navigation.tsx");
    expect(nav).toContain("shrink-0");
  });

  it("mobile dropdown has max-h and overflow-y-auto for small screens", () => {
    const nav = readSrc("app/(crm)/_components/crm-navigation.tsx");
    expect(nav).toContain("max-h-");
    expect(nav).toContain("overflow-y-auto");
  });

  it("nav contains enough items to require scroll (>15 items for admin)", () => {
    // Admin sees all items — there are now 26 nav items total
    const adminItems = mainNavigationItems;
    expect(adminItems.length).toBeGreaterThan(15);
  });
});

// ─── Support page resilience regression ──────────────────────────────────────

describe("Support page error resilience (FASE 41.1)", () => {
  it("/settings/support page wraps getMyTickets in try/catch", () => {
    const page = readSrc("app/(crm)/settings/support/page.tsx");
    expect(page).toContain("try {");
    expect(page).toContain("catch");
    expect(page).toContain("ticketsError");
  });

  it("/settings/support shows error banner when tickets unavailable", () => {
    const page = readSrc("app/(crm)/settings/support/page.tsx");
    expect(page).toContain("ticketsError &&");
  });

  it("/admin/support page wraps adminGetAllTickets in try/catch", () => {
    const page = readSrc("app/admin/support/page.tsx");
    expect(page).toContain("try {");
    expect(page).toContain("catch");
    expect(page).toContain("loadError");
  });

  it("support actions do NOT use createAdminClient for user-facing reads", () => {
    const actions = readSrc("app/actions/support.ts");
    // getMyTickets must use supabase (user client), not admin client
    const getMyTicketsSection = actions.slice(
      actions.indexOf("export async function getMyTickets"),
      actions.indexOf("export async function getTicketDetail"),
    );
    expect(getMyTicketsSection).not.toContain("createAdminClient");
  });
});

// ─── Billing page resilience regression (FASE 41.2) ──────────────────────────

describe("Billing page error resilience (FASE 41.2)", () => {
  it("/settings/billing page wraps getMyBillingStatus in try/catch", () => {
    const page = readSrc("app/(crm)/settings/billing/page.tsx");
    expect(page).toContain("try {");
    expect(page).toContain("catch");
    expect(page).toContain("billingError");
  });

  it("/settings/billing shows error banner when billing unavailable", () => {
    const page = readSrc("app/(crm)/settings/billing/page.tsx");
    expect(page).toContain("billingError &&");
  });

  it("getMyBillingStatus does NOT use createAdminClient for subscription/invoice/payment reads", () => {
    const actions = readSrc("app/actions/billing.ts");
    const getMyBillingSection = actions.slice(
      actions.indexOf("export async function getMyBillingStatus"),
      actions.indexOf("export async function getPlansAndCredits"),
    );
    // After fix: reads use supabase (user client), not adminSupabase
    expect(getMyBillingSection).not.toMatch(/getOrgBillingSubscription\(adminSupabase/);
    expect(getMyBillingSection).not.toMatch(/listOrgInvoices\(adminSupabase/);
    expect(getMyBillingSection).not.toMatch(/listOrgPayments\(adminSupabase/);
  });
});
