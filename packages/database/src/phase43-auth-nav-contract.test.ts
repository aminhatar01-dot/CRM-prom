import { describe, it, expect } from "vitest";
import { readFileSync } from "node:fs";
import { resolve } from "node:path";

const root = resolve(__dirname, "../../../");
function readSrc(rel: string) { return readFileSync(resolve(root, rel), "utf8"); }

describe("FASE 43 — Auth flow & navigation contracts", () => {

  describe("Auth callback — session isolation", () => {
    it("callback signs out existing session before establishing new one", () => {
      const src = readSrc("apps/web/src/app/auth/callback/route.ts");
      expect(src).toContain("signOut");
    });

    it("callback signs out with local scope only", () => {
      const src = readSrc("apps/web/src/app/auth/callback/route.ts");
      expect(src).toContain('scope: "local"');
    });

    it("callback sign-out happens BEFORE exchangeCodeForSession", () => {
      const src = readSrc("apps/web/src/app/auth/callback/route.ts");
      const signOutPos = src.indexOf("signOut");
      const exchangePos = src.indexOf("exchangeCodeForSession");
      const verifyOtpPos = src.indexOf("verifyOtp");
      expect(signOutPos).toBeGreaterThan(0);
      expect(signOutPos).toBeLessThan(exchangePos);
      expect(signOutPos).toBeLessThan(verifyOtpPos);
    });

    it("callback still checks org membership after successful auth", () => {
      const src = readSrc("apps/web/src/app/auth/callback/route.ts");
      expect(src).toContain("organization_members");
      expect(src).toContain("postAuthPath");
    });
  });

  describe("Login page — multiple modes", () => {
    it("login page supports register mode", () => {
      const src = readSrc("apps/web/src/app/login/page.tsx");
      expect(src).toContain('mode === "register"');
      expect(src).toContain("Crear cuenta");
    });

    it("login page supports password reset mode", () => {
      const src = readSrc("apps/web/src/app/login/page.tsx");
      expect(src).toContain('mode === "reset"');
      expect(src).toContain("Recuperar contraseña");
    });

    it("login page shows signed-out confirmation banner", () => {
      const src = readSrc("apps/web/src/app/login/page.tsx");
      expect(src).toContain("signed_out");
      expect(src).toContain("Sesión cerrada correctamente");
    });

    it("login page imports signUpWithEmail and resetPassword actions", () => {
      const src = readSrc("apps/web/src/app/login/page.tsx");
      expect(src).toContain("signUpWithEmail");
      expect(src).toContain("resetPassword");
    });
  });

  describe("Login actions — register and reset", () => {
    it("signUpWithEmail action exists with shouldCreateUser: true", () => {
      const src = readSrc("apps/web/src/app/login/actions.ts");
      expect(src).toContain("signUpWithEmail");
      expect(src).toContain("shouldCreateUser: true");
    });

    it("resetPassword action calls resetPasswordForEmail", () => {
      const src = readSrc("apps/web/src/app/login/actions.ts");
      expect(src).toContain("resetPassword");
      expect(src).toContain("resetPasswordForEmail");
    });

    it("resetPassword uses auth callback redirect", () => {
      const src = readSrc("apps/web/src/app/login/actions.ts");
      expect(src).toContain("/auth/callback?type=recovery");
    });
  });

  describe("signOut — proper cleanup", () => {
    it("signOut uses local scope", () => {
      const src = readSrc("apps/web/src/app/dashboard/actions.ts");
      expect(src).toContain('scope: "local"');
    });

    it("signOut redirects with signed_out=1 flag", () => {
      const src = readSrc("apps/web/src/app/dashboard/actions.ts");
      expect(src).toContain("signed_out=1");
    });
  });

  describe("Navigation — Prometheo simplification", () => {
    it("Inbox is the first nav item", () => {
      const src = readSrc("apps/web/src/lib/navigation/main-nav.ts");
      const inboxPos = src.indexOf('href: "/inbox"');
      const contactsPos = src.indexOf('href: "/contacts"');
      const dashboardPos = src.indexOf('href: "/dashboard"');
      expect(inboxPos).toBeLessThan(contactsPos);
      expect(inboxPos).toBeLessThan(dashboardPos);
    });

    it("Asistentes, Knowledge, Automatizaciones appear before Dashboard", () => {
      const src = readSrc("apps/web/src/lib/navigation/main-nav.ts");
      const assistantsPos = src.indexOf('href: "/assistants"');
      const dashboardPos = src.indexOf('href: "/dashboard"');
      expect(assistantsPos).toBeLessThan(dashboardPos);
    });

    it("WhatsApp appears before Dashboard", () => {
      const src = readSrc("apps/web/src/lib/navigation/main-nav.ts");
      const whatsappPos = src.indexOf('href: "/settings/channels/whatsapp"');
      const dashboardPos = src.indexOf('href: "/dashboard"');
      expect(whatsappPos).toBeLessThan(dashboardPos);
    });

    it("nav items have group property", () => {
      const src = readSrc("apps/web/src/lib/navigation/main-nav.ts");
      expect(src).toContain('group: "crm"');
      expect(src).toContain('group: "ia"');
      expect(src).toContain('group: "canales"');
      expect(src).toContain('group: "cuenta"');
      expect(src).toContain('group: "advanced"');
    });

    it("Operations and System Status are admin-only", () => {
      const src = readSrc("apps/web/src/lib/navigation/main-nav.ts");
      const opsLine = src.split("\n").find(l => l.includes('href: "/settings/operations"'));
      const statusLine = src.split("\n").find(l => l.includes('href: "/settings/system-status"'));
      expect(opsLine).toContain("adminOnly: true");
      expect(statusLine).toContain("adminOnly: true");
    });

    it("Orchestrator is not in the navigation (removed)", () => {
      const src = readSrc("apps/web/src/lib/navigation/main-nav.ts");
      const orchLine = src.split("\n").find(l => l.includes('href: "/settings/orchestration"'));
      expect(orchLine).toBeUndefined();
    });

    it("NAV_GROUP_LABELS exports group labels", () => {
      const src = readSrc("apps/web/src/lib/navigation/main-nav.ts");
      expect(src).toContain("NAV_GROUP_LABELS");
      expect(src).toContain('"CRM"');
      expect(src).toContain('"IA & Automatización"');
    });

    it("nav component renders group headers", () => {
      const src = readSrc("apps/web/src/app/(crm)/_components/crm-navigation.tsx");
      expect(src).toContain("NAV_GROUP_LABELS");
      expect(src).toContain("groupLabel");
      expect(src).toContain("isGroupStart");
    });

    it("nav logo links to /inbox not /dashboard", () => {
      const src = readSrc("apps/web/src/app/(crm)/_components/crm-navigation.tsx");
      expect(src).toContain('href="/inbox"');
    });
  });

  describe("CRM layout — user context", () => {
    it("layout shows user email in header", () => {
      const src = readSrc("apps/web/src/app/(crm)/layout.tsx");
      expect(src).toContain("user.email");
    });

    it("layout uses Cerrar sesión label", () => {
      const src = readSrc("apps/web/src/app/(crm)/layout.tsx");
      expect(src).toContain("Cerrar sesión");
    });
  });
});
