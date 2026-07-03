import { NextResponse } from "next/server";
import { createAdminClient } from "@/lib/supabase/admin";
import { verifyMetaSignature } from "@crm-pro-ai/integrations/meta/oauth";
import { dispatchAutomationEvent } from "@/lib/automation/real-engine";
import { logEvent } from "@/lib/observability/event-log";

// ─── Webhook verification (GET) ───────────────────────────────────────────────

export async function GET(request: Request) {
  const url       = new URL(request.url);
  const mode      = url.searchParams.get("hub.mode");
  const token     = url.searchParams.get("hub.verify_token");
  const challenge = url.searchParams.get("hub.challenge");

  const verifyToken = process.env.META_VERIFY_TOKEN;
  if (mode === "subscribe" && token && token === verifyToken && challenge) {
    return new Response(challenge, { status: 200 });
  }

  return new Response("Forbidden", { status: 403 });
}

// ─── Webhook events (POST) ────────────────────────────────────────────────────

export async function POST(request: Request) {
  const appSecret = process.env.META_APP_SECRET;
  if (!appSecret) {
    return NextResponse.json({ error: "Server misconfiguration" }, { status: 500 });
  }

  const rawBody = await request.text();

  if (!verifyMetaSignature(rawBody, request.headers.get("x-hub-signature-256"), appSecret)) {
    return NextResponse.json({ error: "Invalid signature" }, { status: 401 });
  }

  let payload: MetaWebhookPayload;
  try {
    payload = JSON.parse(rawBody) as MetaWebhookPayload;
  } catch {
    return NextResponse.json({ error: "Invalid JSON" }, { status: 400 });
  }

  const supabase = createAdminClient();

  for (const entry of payload.entry ?? []) {
    // Messenger / Facebook messages
    for (const msg of entry.messaging ?? []) {
      if (!msg.message?.text) continue;
      await ingestMetaMessage(supabase, {
        pageId:      entry.id,
        senderId:    msg.sender.id,
        recipientId: msg.recipient.id,
        messageId:   msg.message.mid,
        text:        msg.message.text,
        timestamp:   msg.timestamp,
        channel:     "messenger",
      });
    }

    // Instagram DMs
    for (const change of entry.changes ?? []) {
      if (change.field !== "messages") continue;
      const val = change.value;
      if (!val?.messages) continue;
      for (const igMsg of val.messages) {
        if (!igMsg.message) continue;
        await ingestMetaMessage(supabase, {
          pageId:      entry.id,
          senderId:    igMsg.from.id,
          recipientId: entry.id,
          messageId:   igMsg.id,
          text:        igMsg.message,
          timestamp:   igMsg.timestamp,
          channel:     "instagram",
        });
      }
    }
  }

  return NextResponse.json({ ok: true });
}

// ─── Inbox ingestion ──────────────────────────────────────────────────────────

type IngestOpts = {
  pageId:      string;
  senderId:    string;
  recipientId: string;
  messageId:   string;
  text:        string;
  timestamp:   number;
  channel:     "messenger" | "instagram" | "facebook";
};

async function ingestMetaMessage(
  supabase: ReturnType<typeof createAdminClient>,
  opts: IngestOpts,
) {
  try {
    // Look up which org owns this page
    const { data: conn } = await supabase
      .from("integration_connections")
      .select("organization_id, id, provider_key")
      .eq("provider_key", opts.channel)
      .eq("status", "connected")
      .contains("metadata", { pages: [{ id: opts.pageId }] })
      .maybeSingle();

    // Fallback: match by any connected provider of this channel type
    const orgId = conn?.organization_id;
    if (!orgId) return;

    // Find or create contact
    const { data: existingContact } = await supabase
      .from("contacts")
      .select("id")
      .eq("organization_id", orgId)
      .eq("external_id", opts.senderId)
      .is("archived_at", null)
      .maybeSingle<{ id: string }>();

    const contactId =
      existingContact?.id ??
      (
        await supabase
          .from("contacts")
          .insert({
            organization_id: orgId,
            first_name:      opts.senderId,
            full_name:       opts.senderId,
            external_id:     opts.senderId,
          })
          .select("id")
          .single<{ id: string }>()
      ).data?.id;

    if (!contactId) return;

    // Find or create conversation
    const { data: existingConversation } = await supabase
      .from("conversations")
      .select("id")
      .eq("organization_id", orgId)
      .eq("channel", opts.channel)
      .eq("external_contact_id", opts.senderId)
      .is("archived_at", null)
      .neq("status", "cerrada")
      .order("updated_at", { ascending: false })
      .limit(1)
      .maybeSingle<{ id: string }>();

    let conversationCreated = false;
    let conversationId = existingConversation?.id;

    if (!conversationId) {
      conversationCreated = true;
      conversationId = (
        await supabase
          .from("conversations")
          .insert({
            organization_id:    orgId,
            contact_id:         contactId,
            channel:            opts.channel,
            status:             "abierta",
            ai_status:          "human",
            external_contact_id: opts.senderId,
          })
          .select("id")
          .single<{ id: string }>()
      ).data?.id;
    }

    if (!conversationId) return;

    // Insert message
    const { data: createdMessage } = await supabase
      .from("messages")
      .insert({
        organization_id:     orgId,
        conversation_id:     conversationId,
        direction:           "inbound",
        sender_type:         "contact",
        body:                opts.text,
        channel:             opts.channel,
        status:              "delivered",
        external_message_id: opts.messageId,
        metadata:            { meta_sender_id: opts.senderId, meta_page_id: opts.pageId },
      })
      .select("id")
      .single<{ id: string }>();

    if (!createdMessage?.id) return;

    await logEvent(supabase, {
      organizationId: orgId,
      severity:       "info",
      source:         "webhook",
      eventType:      `${opts.channel}_message_received`,
      message:        `Inbound ${opts.channel} message from ${opts.senderId}`,
      entityType:     "conversation",
      entityId:       conversationId,
      metadata:       { message_id: opts.messageId, channel: opts.channel },
    });

    if (conversationCreated) {
      await triggerSafely(supabase, {
        organizationId: orgId,
        trigger:        "conversation_created",
        eventId:        conversationId,
        conversationId,
        contactId,
        messageId:      createdMessage.id,
      });
    }

    await triggerSafely(supabase, {
      organizationId: orgId,
      trigger:        "message_received",
      eventId:        opts.messageId,
      conversationId,
      contactId,
      messageId:      createdMessage.id,
      metadata:       { channel: opts.channel, meta_message_id: opts.messageId },
    });
  } catch (err) {
    console.error("[meta/webhook] ingestMetaMessage error", err);
  }
}

async function triggerSafely(
  supabase: ReturnType<typeof createAdminClient>,
  event: Parameters<typeof dispatchAutomationEvent>[1],
) {
  try {
    await dispatchAutomationEvent(supabase, event);
  } catch (err) {
    console.error("[meta/webhook] automation dispatch error", err);
  }
}

// ─── Types ────────────────────────────────────────────────────────────────────

type MetaWebhookPayload = {
  object: string;
  entry:  MetaEntry[];
};

type MetaEntry = {
  id:        string;
  time:      number;
  messaging?: MetaMessagingEvent[];
  changes?:   MetaChange[];
};

type MetaMessagingEvent = {
  sender:    { id: string };
  recipient: { id: string };
  timestamp: number;
  message?:  { mid: string; text?: string };
};

type MetaChange = {
  field: string;
  value?: {
    messaging_product?: string;
    messages?: Array<{
      id:        string;
      from:      { id: string; username?: string };
      timestamp: number;
      message?:  string;
      type?:     string;
    }>;
  };
};
