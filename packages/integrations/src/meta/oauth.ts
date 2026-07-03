/** Pure Meta OAuth helpers — no DB access, no encryption */

const META_AUTH_URL  = "https://www.facebook.com/v19.0/dialog/oauth";
const META_TOKEN_URL = "https://graph.facebook.com/v19.0/oauth/access_token";
const META_GRAPH_URL = "https://graph.facebook.com/v19.0";

export const META_PROVIDER_KEYS = ["facebook", "instagram", "messenger"] as const;
export type MetaProviderKey = typeof META_PROVIDER_KEYS[number];

export function isMetaProvider(key: string): key is MetaProviderKey {
  return META_PROVIDER_KEYS.includes(key as MetaProviderKey);
}

const SCOPES_BY_PROVIDER: Record<MetaProviderKey, string[]> = {
  facebook:  ["pages_show_list", "pages_read_engagement", "pages_messaging", "email"],
  instagram: ["pages_show_list", "instagram_basic", "instagram_manage_messages", "instagram_manage_comments", "email"],
  messenger: ["pages_show_list", "pages_messaging", "email"],
};

export function buildMetaAuthUrl(params: {
  appId: string;
  redirectUri: string;
  state: string;
  providerKey: MetaProviderKey;
}): string {
  const url = new URL(META_AUTH_URL);
  url.searchParams.set("client_id",     params.appId);
  url.searchParams.set("redirect_uri",  params.redirectUri);
  url.searchParams.set("response_type", "code");
  url.searchParams.set("scope",         SCOPES_BY_PROVIDER[params.providerKey].join(","));
  url.searchParams.set("state",         params.state);
  return url.toString();
}

export type MetaShortTokenResponse = {
  access_token: string;
  token_type:   string;
};

export type MetaLongTokenResponse = {
  access_token: string;
  token_type:   string;
  expires_in:   number;
};

export async function exchangeMetaCode(params: {
  code:        string;
  appId:       string;
  appSecret:   string;
  redirectUri: string;
}): Promise<MetaShortTokenResponse> {
  const url = new URL(META_TOKEN_URL);
  url.searchParams.set("client_id",     params.appId);
  url.searchParams.set("client_secret", params.appSecret);
  url.searchParams.set("redirect_uri",  params.redirectUri);
  url.searchParams.set("code",          params.code);
  const res = await fetch(url.toString());
  if (!res.ok) throw new Error(`Meta code exchange failed: ${await res.text()}`);
  return res.json() as Promise<MetaShortTokenResponse>;
}

export async function getLongLivedToken(params: {
  shortToken: string;
  appId:      string;
  appSecret:  string;
}): Promise<MetaLongTokenResponse> {
  const url = new URL(META_TOKEN_URL);
  url.searchParams.set("grant_type",      "fb_exchange_token");
  url.searchParams.set("client_id",       params.appId);
  url.searchParams.set("client_secret",   params.appSecret);
  url.searchParams.set("fb_exchange_token", params.shortToken);
  const res = await fetch(url.toString());
  if (!res.ok) throw new Error(`Meta long-lived token exchange failed: ${await res.text()}`);
  return res.json() as Promise<MetaLongTokenResponse>;
}

export type MetaUserInfo = {
  id:     string;
  name:   string;
  email?: string;
};

export async function getMetaUserInfo(accessToken: string): Promise<MetaUserInfo> {
  const url = new URL(`${META_GRAPH_URL}/me`);
  url.searchParams.set("fields",       "id,name,email");
  url.searchParams.set("access_token", accessToken);
  const res = await fetch(url.toString());
  if (!res.ok) throw new Error("Failed to get Meta user info");
  return res.json() as Promise<MetaUserInfo>;
}

export type MetaPage = {
  id:           string;
  name:         string;
  access_token: string;
  category?:    string;
  instagram_business_account?: { id: string };
};

export async function getMetaPages(userAccessToken: string): Promise<MetaPage[]> {
  const url = new URL(`${META_GRAPH_URL}/me/accounts`);
  url.searchParams.set("fields",       "id,name,access_token,category,instagram_business_account");
  url.searchParams.set("access_token", userAccessToken);
  const res = await fetch(url.toString());
  if (!res.ok) return [];
  const data = await res.json() as { data?: MetaPage[] };
  return data.data ?? [];
}

import crypto from "node:crypto";

export function verifyMetaSignature(rawBody: string, signatureHeader: string | null, appSecret: string): boolean {
  if (!signatureHeader?.startsWith("sha256=")) return false;
  const expected = "sha256=" + crypto.createHmac("sha256", appSecret).update(rawBody).digest("hex");
  const sigBuf  = Buffer.from(signatureHeader);
  const expBuf  = Buffer.from(expected);
  if (sigBuf.length !== expBuf.length) return false;
  try {
    return crypto.timingSafeEqual(sigBuf, expBuf);
  } catch {
    return false;
  }
}
