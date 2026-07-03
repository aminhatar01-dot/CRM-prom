/** Meta Graph API helpers — thin wrappers over the v19.0 API */

const GRAPH_BASE = "https://graph.facebook.com/v19.0";

async function graphGet(path: string, accessToken: string, params?: Record<string, string>): Promise<unknown> {
  const url = new URL(`${GRAPH_BASE}${path}`);
  url.searchParams.set("access_token", accessToken);
  if (params) {
    for (const [k, v] of Object.entries(params)) url.searchParams.set(k, v);
  }
  const res = await fetch(url.toString());
  if (!res.ok) throw new Error(`Graph API GET ${path} error: ${await res.text()}`);
  return res.json();
}

async function graphPost(path: string, accessToken: string, body: Record<string, unknown>): Promise<unknown> {
  const res = await fetch(`${GRAPH_BASE}${path}?access_token=${encodeURIComponent(accessToken)}`, {
    method:  "POST",
    headers: { "Content-Type": "application/json" },
    body:    JSON.stringify(body),
  });
  if (!res.ok) throw new Error(`Graph API POST ${path} error: ${await res.text()}`);
  return res.json();
}

// ─── Facebook Pages ────────────────────────────────────────────────────────────

export async function sendPageMessage(pageToken: string, recipientId: string, message: string): Promise<{ message_id: string }> {
  return graphPost("/me/messages", pageToken, {
    recipient: { id: recipientId },
    message:   { text: message },
  }) as Promise<{ message_id: string }>;
}

export async function getPagePosts(pageToken: string, pageId: string, limit = 10): Promise<unknown[]> {
  const data = await graphGet(`/${pageId}/posts`, pageToken, {
    fields: "id,message,created_time,permalink_url",
    limit:  String(limit),
  }) as { data?: unknown[] };
  return data.data ?? [];
}

export async function replyToComment(pageToken: string, commentId: string, message: string): Promise<unknown> {
  return graphPost(`/${commentId}/comments`, pageToken, { message });
}

// ─── Instagram Business ────────────────────────────────────────────────────────

export async function sendInstagramDm(pageToken: string, igUserId: string, recipientId: string, message: string): Promise<unknown> {
  return graphPost(`/${igUserId}/messages`, pageToken, {
    recipient: { id: recipientId },
    message:   { text: message },
  });
}

export async function getInstagramMedia(pageToken: string, igUserId: string, limit = 10): Promise<unknown[]> {
  const data = await graphGet(`/${igUserId}/media`, pageToken, {
    fields: "id,caption,media_type,timestamp,permalink",
    limit:  String(limit),
  }) as { data?: unknown[] };
  return data.data ?? [];
}

export async function replyToInstagramComment(pageToken: string, commentId: string, message: string): Promise<unknown> {
  return graphPost(`/${commentId}/replies`, pageToken, { message });
}

// ─── Messenger ─────────────────────────────────────────────────────────────────

export async function sendMessengerMessage(pageToken: string, recipientId: string, message: string): Promise<{ message_id: string }> {
  return graphPost("/me/messages", pageToken, {
    recipient: { id: recipientId },
    message:   { text: message },
    messaging_type: "RESPONSE",
  }) as Promise<{ message_id: string }>;
}

export async function getMessengerConversations(pageToken: string, limit = 10): Promise<unknown[]> {
  const data = await graphGet("/me/conversations", pageToken, {
    fields:   "id,participants,updated_time,snippet",
    platform: "messenger",
    limit:    String(limit),
  }) as { data?: unknown[] };
  return data.data ?? [];
}
