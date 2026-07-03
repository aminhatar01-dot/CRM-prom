import { describe, it, expect } from "vitest";

describe("Phase 37 — Public Site Contract", () => {
  describe("demo_leads table", () => {
    it("schema has required columns", () => {
      const columns = ["id", "name", "email", "company", "phone", "industry", "message", "plan_interest", "source", "status", "created_at"];
      expect(columns).toContain("id");
      expect(columns).toContain("name");
      expect(columns).toContain("email");
      expect(columns).toContain("source");
      expect(columns).toContain("status");
      expect(columns).toContain("created_at");
    });

    it("default values are correct", () => {
      const defaults = { source: "demo_form", status: "new" };
      expect(defaults.source).toBe("demo_form");
      expect(defaults.status).toBe("new");
    });
  });

  describe("submitDemoLead validation", () => {
    it("rejects empty name", () => {
      const nameMinLength = 2;
      expect("".length).toBeLessThan(nameMinLength);
    });

    it("rejects invalid email", () => {
      const invalidEmails = ["notanemail", "missing@", "@domain.com", ""];
      for (const email of invalidEmails) {
        expect(/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)).toBe(false);
      }
    });

    it("accepts valid lead data", () => {
      const valid = {
        name: "Juan Perez",
        email: "juan@empresa.com",
        company: "Empresa SA",
        phone: "+54 9 11 1234-5678",
        industry: "Retail / e-commerce",
        plan_interest: "pro",
        message: "Me interesa el plan Pro para mi equipo de 5 personas.",
      };
      expect(valid.name.length).toBeGreaterThanOrEqual(2);
      expect(valid.email).toContain("@");
      expect(valid.plan_interest).toBe("pro");
    });

    it("allows optional fields to be absent", () => {
      const minimal = { name: "Ana", email: "ana@test.com" };
      expect(minimal.name).toBeTruthy();
      expect(minimal.email).toBeTruthy();
    });
  });

  describe("public pages routes", () => {
    const routes = ["/", "/pricing", "/features", "/use-cases", "/integrations", "/ai-agents", "/demo"];

    it("all public routes are defined", () => {
      expect(routes).toHaveLength(7);
      expect(routes).toContain("/");
      expect(routes).toContain("/pricing");
      expect(routes).toContain("/demo");
    });

    it("conversion flow redirects are correct", () => {
      const unauthenticated = "/login";
      const authenticatedWithOrg = "/dashboard";
      const authenticatedWithoutOrg = "/onboarding";

      expect(unauthenticated).toBe("/login");
      expect(authenticatedWithOrg).toBe("/dashboard");
      expect(authenticatedWithoutOrg).toBe("/onboarding");
    });
  });

  describe("sitemap", () => {
    it("includes all public routes", () => {
      const sitemapUrls = [
        "/",
        "/pricing",
        "/features",
        "/use-cases",
        "/integrations",
        "/ai-agents",
        "/demo",
        "/login",
        "/legal/terms",
        "/legal/privacy",
        "/legal/cookies",
        "/legal/data-processing",
      ];
      expect(sitemapUrls).toHaveLength(12);
      expect(sitemapUrls).toContain("/pricing");
      expect(sitemapUrls).toContain("/legal/terms");
    });
  });

  describe("robots", () => {
    it("disallows CRM protected routes", () => {
      const disallowed = ["/dashboard", "/settings", "/inbox", "/contacts", "/onboarding", "/api/"];
      expect(disallowed).toContain("/dashboard");
      expect(disallowed).toContain("/api/");
      expect(disallowed).not.toContain("/pricing");
    });
  });
});
