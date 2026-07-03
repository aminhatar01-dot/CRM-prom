import { NextRequest, NextResponse } from "next/server";
import { createAdminClient } from "@/lib/supabase/admin";
import {
  exchangeMetaCode,
  getLongLivedToken,
  getMetaUserInfo,
  getMetaPages,
  type MetaProviderKey,
} from "@crm-pro-ai/integrations/meta/oauth";
import { storeCredential } from "@/lib/integrations/credentials";
import { logEvent } from "@/lib/observability/event-log";

const APP_URL = process.env.NEXT_PUBLIC_APP_URL ?? "";

export async function GET(req: NextRequest): Promise<NextResponse> {
  const { searchParams } = req.nextUrl;
  const code     = searchParams.get("code");
  const nonce    = searchParams.get("state");
  const errParam = searchParams.get("error");

  if (errParam) {
    return NextResponse.redirect(`${APP_URL}/integrations/hub?error=${encodeURIComponent(errParam)}`);
  }
  if (!code || !nonce) {
    return NextResponse.redirect(`${APP_URL}/integrations/hub?error=missing_params`);
  }

  const adminSupabase = createAdminClient();

  try {
    // Validate and claim the OAuth state nonce
    const { data: stateRow, error: lookupError } = await adminSupabase
      .from("oauth_states")
      .select("id, nonce, organization_id, connection_id, provider_key, user_id, expires_at, used_at")
      .eq("nonce", nonce)
      .is("used_at", null)
      .gt("expires_at", new Date().toISOString())
      .single();

    if (lookupError || !stateRow) {
      return NextResponse.redirect(`${APP_URL}/integrations/hub?error=invalid_state`);
    }

    await adminSupabase
      .from("oauth_states")
      .update({ used_at: new Date().toISOString() })
      .eq("id", stateRow.id);

    const orgId       = stateRow.organization_id as string;
    const providerKey = stateRow.provider_key as MetaProviderKey;
    const userId      = stateRow.user_id as string;

    const appId       = process.env.META_APP_ID!;
    const appSecret   = process.env.META_APP_SECRET!;
    const redirectUri = process.env.META_OAUTH_REDIRECT_URI!;

    if (!appId || !appSecret || !redirectUri) {
      return NextResponse.redirect(`${APP_URL}/integrations/hub?error=server_config`);
    }

    // Exchange code for short-lived token, then for long-lived token (~60 days)
    const shortToken = await exchangeMetaCode({ code, appId, appSecret, redirectUri });
    const longToken  = await getLongLivedToken({ shortToken: shortToken.access_token, appId, appSecret });

    // Get user info and managed pages
    const userInfo = await getMetaUserInfo(longToken.access_token);
    const pages    = await getMetaPages(longToken.access_token);
    const primaryPage = pages[0] ?? null;

    const displayName = primaryPage
      ? `${primaryPage.name} (${providerKey})`
      : `${userInfo.name} (${providerKey})`;

    let connectionId = stateRow.connection_id as string | null;

    const metadata: Record<string, unknown> = {
      meta_user_id:   userInfo.id,
      meta_user_name: userInfo.name,
      pages:          pages.map((p) => ({ id: p.id, name: p.name, category: p.category })),
    };
    if (primaryPage?.instagram_business_account) {
      metadata.ig_user_id = primaryPage.instagram_business_account.id;
    }

    if (!connectionId) {
      const { data: conn, error: connError } = await adminSupabase
        .from("integration_connections")
        .insert({
          organization_id: orgId,
          provider_key:    providerKey,
          display_name:    displayName,
          status:          "connected",
          connected_by:    userId,
          metadata,
        })
        .select("id")
        .single();
      if (connError || !conn) {
        throw new Error(`Failed to create connection: ${connError?.message}`);
      }
      connectionId = conn.id as string;
    } else {
      await adminSupabase
        .from("integration_connections")
        .update({ status: "connected", display_name: displayName, metadata })
        .eq("id", connectionId)
        .eq("organization_id", orgId);
    }

    // Store encrypted credentials
    const expiresAt = new Date(Date.now() + longToken.expires_in * 1000);
    await storeCredential(adminSupabase, connectionId, orgId, "access_token", longToken.access_token, expiresAt);

    if (primaryPage) {
      await storeCredential(adminSupabase, connectionId, orgId, "page_access_token", primaryPage.access_token);
      await storeCredential(adminSupabase, connectionId, orgId, "page_id", primaryPage.id);
    }

    if (primaryPage?.instagram_business_account) {
      await storeCredential(adminSupabase, connectionId, orgId, "ig_user_id", primaryPage.instagram_business_account.id);
    }

    await logEvent(adminSupabase, {
      organizationId: orgId,
      severity:       "info",
      source:         "integration",
      eventType:      "meta_oauth_connected",
      message:        `Meta ${providerKey} connected for ${userInfo.name}`,
      entityType:     "integration_connection",
      entityId:       connectionId,
      metadata:       { provider_key: providerKey, meta_user_id: userInfo.id, page_count: pages.length },
    });

    return NextResponse.redirect(`${APP_URL}/integrations/hub?connected=${providerKey}`);
  } catch (err) {
    console.error("[meta/callback]", err);
    return NextResponse.redirect(`${APP_URL}/integrations/hub?error=oauth_failed`);
  }
}
