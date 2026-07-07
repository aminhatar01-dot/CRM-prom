import { readFileSync } from "node:fs";
import { resolve } from "node:path";
import { describe, expect, it } from "vitest";

const root = resolve(__dirname, "../../..");
const migration = readFileSync(
  resolve(root, "supabase/migrations/20260707120000_phase_26_self_service_accounts.sql"),
  "utf8"
);
const organization = readFileSync(
  resolve(root, "apps/web/src/lib/organization.ts"),
  "utf8"
);
const workspaceActions = readFileSync(
  resolve(root, "apps/web/src/app/actions/workspaces.ts"),
  "utf8"
);
const teamActions = readFileSync(
  resolve(root, "apps/web/src/app/actions/team.ts"),
  "utf8"
);
const whatsappActions = readFileSync(
  resolve(root, "apps/web/src/app/actions/crm.ts"),
  "utf8"
);
const tokenStore = readFileSync(
  resolve(root, "apps/web/src/lib/whatsapp/token-store.ts"),
  "utf8"
);

describe("phase 26 self-service production contracts", () => {
  it("adds tenant-safe invitations with RLS and an accept RPC", () => {
    expect(migration).toContain("create table public.organization_invitations");
    expect(migration).toContain("organization_id uuid not null");
    expect(migration).toContain("token_hash text not null unique");
    expect(migration).toContain("enable row level security");
    expect(migration).toContain("accept_organization_invitation");
    expect(migration).toContain("auth.jwt() ->> 'email'");
    expect(migration).toContain("organization_invitations_pending_unique_idx");
  });

  it("uses a validated active workspace cookie", () => {
    expect(organization).toContain("crm_pro_ai_active_org");
    expect(organization).toContain("requestedOrganizationId");
    expect(workspaceActions).toContain("switchWorkspace");
    expect(workspaceActions).toContain(".eq(\"user_id\", user.id)");
    expect(workspaceActions).toContain(".eq(\"organization_id\", parsed.data.organization_id)");
  });

  it("creates revocable invitation links without storing raw tokens", () => {
    expect(teamActions).toContain("crypto.randomBytes");
    expect(teamActions).toContain("createHash(\"sha256\")");
    expect(teamActions).toContain("revokeTeamInvitation");
    expect(teamActions).toContain("acceptTeamInvitation");
    expect(teamActions).not.toContain("access_token");
  });

  it("stores manual WhatsApp credentials encrypted per organization", () => {
    expect(whatsappActions).toContain("encryptWhatsAppToken");
    expect(whatsappActions).toContain("whatsapp_channel_credentials");
    expect(whatsappActions).toContain("connection_method: \"manual\"");
    expect(whatsappActions).toContain("disconnectWhatsAppChannel");
    expect(tokenStore).toContain("channelSettingId");
    expect(tokenStore).toContain("connectionMethod === \"embedded_signup\" ? null : env.WHATSAPP_ACCESS_TOKEN");
  });
});
