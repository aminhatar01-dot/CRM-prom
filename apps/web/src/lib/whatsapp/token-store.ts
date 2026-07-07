import { getServerEnv } from "@/lib/env";
import { createAdminClient } from "@/lib/supabase/admin";
import { decryptWhatsAppToken } from "./credentials";

export async function getWhatsAppAccessToken({
  organizationId,
  channelSettingId,
  connectionMethod
}: {
  organizationId: string;
  channelSettingId: string;
  connectionMethod: string;
}) {
  const env = getServerEnv();
  if (!env.WHATSAPP_TOKEN_ENCRYPTION_KEY) {
    return connectionMethod === "embedded_signup" ? null : env.WHATSAPP_ACCESS_TOKEN ?? null;
  }

  const admin = createAdminClient();
  const { data } = await admin
    .from("whatsapp_channel_credentials")
    .select("access_token_ciphertext")
    .eq("organization_id", organizationId)
    .eq("channel_setting_id", channelSettingId)
    .maybeSingle<{ access_token_ciphertext: string }>();

  if (!data) return connectionMethod === "embedded_signup" ? null : env.WHATSAPP_ACCESS_TOKEN ?? null;
  return decryptWhatsAppToken(data.access_token_ciphertext, env.WHATSAPP_TOKEN_ENCRYPTION_KEY);
}
