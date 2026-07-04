import { describe, expect, it } from "vitest";
import { mainNavigationItems, navigationForRole } from "./main-nav";

describe("main navigation smoke test", () => {
  it("contains the core production sections", () => {
    expect(mainNavigationItems.map((item) => item.href)).toEqual(
      expect.arrayContaining([
        "/dashboard",
        "/leads",
        "/pipeline",
        "/inbox",
        "/quotes",
        "/assistants",
        "/knowledge",
        "/integrations",
        "/settings/system-status",
        "/settings/setup",
      ]),
    );
  });

  it("hides admin-only setup from agents", () => {
    const agentLinks = navigationForRole("agent").map((item) => item.href);

    expect(agentLinks).toContain("/inbox");
    expect(agentLinks).toContain("/pipeline");
    expect(agentLinks).toContain("/quotes");
    expect(agentLinks).not.toContain("/integrations");
    expect(agentLinks).not.toContain("/settings/system-status");
  });

  // Regression: pages implemented in FASE 26–40 must be reachable from nav
  it("includes billing and credits pages (FASE 26/31)", () => {
    const hrefs = mainNavigationItems.map((item) => item.href);
    expect(hrefs).toContain("/settings/billing");
    expect(hrefs).toContain("/settings/credits");
  });

  it("includes operations monitoring (FASE 38)", () => {
    const hrefs = mainNavigationItems.map((item) => item.href);
    expect(hrefs).toContain("/settings/operations");
  });

  it("includes AI orchestrator settings (FASE 40)", () => {
    const hrefs = mainNavigationItems.map((item) => item.href);
    expect(hrefs).toContain("/settings/orchestration");
  });

  it("billing page visible to all members, not only admins", () => {
    const agentLinks = navigationForRole("agent").map((item) => item.href);
    expect(agentLinks).toContain("/settings/billing");
  });

  it("credits, operations, orchestration are admin-only", () => {
    const agentLinks = navigationForRole("agent").map((item) => item.href);
    expect(agentLinks).not.toContain("/settings/credits");
    expect(agentLinks).not.toContain("/settings/operations");
    expect(agentLinks).not.toContain("/settings/orchestration");
  });

  it("no duplicate hrefs in navigation", () => {
    const hrefs = mainNavigationItems.map((item) => item.href);
    const unique = new Set(hrefs);
    expect(unique.size).toBe(hrefs.length);
  });
});
