import { describe, it, expect } from "vitest";
import { readFileSync } from "fs";
import { resolve } from "path";

const root = resolve(__dirname, "../../../");

function readFile(rel: string) {
  return readFileSync(resolve(root, rel), "utf-8");
}

// ─── Meta OAuth helpers ───────────────────────────────────────────────────────

describe("Meta OAuth helpers (packages/integrations/src/meta/oauth.ts)", () => {
  const src = readFile("packages/integrations/src/meta/oauth.ts");

  it("exports META_PROVIDER_KEYS", () => {
    expect(src).toContain("META_PROVIDER_KEYS");
    expect(src).toContain("\"facebook\"");
    expect(src).toContain("\"instagram\"");
    expect(src).toContain("\"messenger\"");
  });

  it("exports isMetaProvider", () => {
    expect(src).toContain("export function isMetaProvider");
  });

  it("exports buildMetaAuthUrl", () => {
    expect(src).toContain("export function buildMetaAuthUrl");
  });

  it("uses Facebook OAuth dialog URL", () => {
    expect(src).toContain("facebook.com/v19.0/dialog/oauth");
  });

  it("exports exchangeMetaCode", () => {
    expect(src).toContain("export async function exchangeMetaCode");
  });

  it("exports getLongLivedToken with fb_exchange_token grant", () => {
    expect(src).toContain("export async function getLongLivedToken");
    expect(src).toContain("fb_exchange_token");
  });

  it("exports getMetaUserInfo", () => {
    expect(src).toContain("export async function getMetaUserInfo");
  });

  it("exports getMetaPages", () => {
    expect(src).toContain("export async function getMetaPages");
    expect(src).toContain("me/accounts");
  });

  it("exports verifyMetaSignature using HMAC sha256", () => {
    expect(src).toContain("export function verifyMetaSignature");
    expect(src).toContain("sha256=");
    expect(src).toContain("timingSafeEqual");
  });

  it("does not expose secrets in source", () => {
    expect(src).not.toContain("SUPABASE_SERVICE_ROLE_KEY");
    expect(src).not.toContain("META_APP_SECRET");
  });
});

// ─── Meta API helpers ─────────────────────────────────────────────────────────

describe("Meta Graph API helpers (packages/integrations/src/meta/api.ts)", () => {
  const src = readFile("packages/integrations/src/meta/api.ts");

  it("exports sendPageMessage", () => {
    expect(src).toContain("export async function sendPageMessage");
  });

  it("exports getPagePosts", () => {
    expect(src).toContain("export async function getPagePosts");
  });

  it("exports sendInstagramDm", () => {
    expect(src).toContain("export async function sendInstagramDm");
  });

  it("exports getInstagramMedia", () => {
    expect(src).toContain("export async function getInstagramMedia");
  });

  it("exports sendMessengerMessage", () => {
    expect(src).toContain("export async function sendMessengerMessage");
  });

  it("exports getMessengerConversations", () => {
    expect(src).toContain("export async function getMessengerConversations");
  });

  it("uses Graph API v19.0", () => {
    expect(src).toContain("graph.facebook.com/v19.0");
  });
});

// ─── Meta providers ───────────────────────────────────────────────────────────

describe("Meta Hub providers (packages/integrations/src/meta/providers.ts)", () => {
  const src = readFile("packages/integrations/src/meta/providers.ts");

  it("exports RealFacebookProvider", () => {
    expect(src).toContain("export class RealFacebookProvider");
  });

  it("exports RealInstagramProvider", () => {
    expect(src).toContain("export class RealInstagramProvider");
  });

  it("exports RealMessengerProvider", () => {
    expect(src).toContain("export class RealMessengerProvider");
  });

  it("Facebook provider has send_page_message tool", () => {
    expect(src).toContain("send_page_message");
  });

  it("Instagram provider has send_dm tool", () => {
    expect(src).toContain("send_dm");
  });

  it("Messenger provider has send_message tool", () => {
    expect(src).toContain("send_message");
  });

  it("providers use page_access_token credential key", () => {
    expect(src).toContain("page_access_token");
  });

  it("Instagram uses ig_user_id credential", () => {
    expect(src).toContain("ig_user_id");
  });
});

// ─── Provider registry ────────────────────────────────────────────────────────

describe("Provider registry uses real Meta providers", () => {
  const src = readFile("packages/integrations/src/provider-registry.ts");

  it("imports from meta/providers", () => {
    expect(src).toContain("from \"./meta/providers\"");
  });

  it("uses RealFacebookProvider", () => {
    expect(src).toContain("RealFacebookProvider");
  });

  it("uses RealInstagramProvider", () => {
    expect(src).toContain("RealInstagramProvider");
  });

  it("uses RealMessengerProvider", () => {
    expect(src).toContain("RealMessengerProvider");
  });
});

// ─── Package exports ──────────────────────────────────────────────────────────

describe("Integrations package exports Meta modules", () => {
  const pkg = readFile("packages/integrations/package.json");
  const parsed = JSON.parse(pkg) as { exports: Record<string, string> };

  it("exports meta/oauth", () => {
    expect(parsed.exports["./meta/oauth"]).toBeDefined();
  });

  it("exports meta/api", () => {
    expect(parsed.exports["./meta/api"]).toBeDefined();
  });

  it("exports meta/providers", () => {
    expect(parsed.exports["./meta/providers"]).toBeDefined();
  });
});

// ─── OAuth start route ────────────────────────────────────────────────────────

describe("Meta OAuth start route (apps/web/src/app/api/integrations/meta/start/route.ts)", () => {
  const src = readFile("apps/web/src/app/api/integrations/meta/start/route.ts");

  it("exports GET handler", () => {
    expect(src).toContain("export async function GET");
  });

  it("imports isMetaProvider and buildMetaAuthUrl", () => {
    expect(src).toContain("isMetaProvider");
    expect(src).toContain("buildMetaAuthUrl");
  });

  it("validates provider key before OAuth", () => {
    expect(src).toContain("!isMetaProvider(providerKey)");
  });

  it("creates oauth_states nonce", () => {
    expect(src).toContain("oauth_states");
    expect(src).toContain("nonce");
  });

  it("reads META_APP_ID and META_OAUTH_REDIRECT_URI from env", () => {
    expect(src).toContain("META_APP_ID");
    expect(src).toContain("META_OAUTH_REDIRECT_URI");
  });

  it("uses createAdminClient only for oauth_states insert (mutation)", () => {
    expect(src).toContain("createAdminClient");
  });
});

// ─── OAuth callback route ─────────────────────────────────────────────────────

describe("Meta OAuth callback route (apps/web/src/app/api/integrations/meta/callback/route.ts)", () => {
  const src = readFile("apps/web/src/app/api/integrations/meta/callback/route.ts");

  it("exports GET handler", () => {
    expect(src).toContain("export async function GET");
  });

  it("validates state nonce", () => {
    expect(src).toContain("oauth_states");
    expect(src).toContain("used_at");
  });

  it("exchanges code and gets long-lived token", () => {
    expect(src).toContain("exchangeMetaCode");
    expect(src).toContain("getLongLivedToken");
  });

  it("fetches pages from Meta", () => {
    expect(src).toContain("getMetaPages");
  });

  it("stores page_access_token credential encrypted", () => {
    expect(src).toContain("storeCredential");
    expect(src).toContain("page_access_token");
  });

  it("stores ig_user_id when Instagram page found", () => {
    expect(src).toContain("ig_user_id");
    expect(src).toContain("instagram_business_account");
  });

  it("logs integration event", () => {
    expect(src).toContain("logEvent");
    expect(src).toContain("meta_oauth_connected");
  });

  it("does not expose secrets in source", () => {
    expect(src).not.toContain("SUPABASE_SERVICE_ROLE_KEY");
  });
});

// ─── Meta webhook ─────────────────────────────────────────────────────────────

describe("Meta webhook (apps/web/src/app/api/webhooks/meta/route.ts)", () => {
  const src = readFile("apps/web/src/app/api/webhooks/meta/route.ts");

  it("exports GET and POST handlers", () => {
    expect(src).toContain("export async function GET");
    expect(src).toContain("export async function POST");
  });

  it("GET verifies hub.verify_token against META_VERIFY_TOKEN", () => {
    expect(src).toContain("META_VERIFY_TOKEN");
    expect(src).toContain("hub.mode");
    expect(src).toContain("hub.challenge");
  });

  it("POST verifies signature before processing", () => {
    expect(src).toContain("verifyMetaSignature");
    expect(src).toContain("Invalid signature");
  });

  it("ingests Messenger messaging events", () => {
    expect(src).toContain("messaging");
    expect(src).toContain("messenger");
  });

  it("ingests Instagram DM changes", () => {
    expect(src).toContain("instagram");
    expect(src).toContain("changes");
  });

  it("creates contacts and conversations in inbox", () => {
    expect(src).toContain("contacts");
    expect(src).toContain("conversations");
    expect(src).toContain("messages");
  });

  it("triggers automations after message ingestion", () => {
    expect(src).toContain("dispatchAutomationEvent");
    expect(src).toContain("message_received");
  });

  it("logs events to event_logs", () => {
    expect(src).toContain("logEvent");
  });
});
