import type { HubProvider, HubConnection, HubToolDefinition, HubToolResult, ConnectionHealth, ToolContext } from "../hub-provider";
import * as facebookApi from "./api";
import * as instagramApi from "./api";
import * as messengerApi from "./api";

async function getPageToken(context: ToolContext | undefined, connectionId: string): Promise<string> {
  const token = await context?.getCredential?.("page_access_token");
  if (!token) throw new Error(`No page access token for connection ${connectionId}. Please reconnect this Meta integration.`);
  return token;
}

async function getIgUserId(context: ToolContext | undefined, connectionId: string): Promise<string> {
  const igId = await context?.getCredential?.("ig_user_id");
  if (!igId) throw new Error(`No Instagram user ID for connection ${connectionId}. Please reconnect this integration.`);
  return igId;
}

// ─── Facebook Pages ────────────────────────────────────────────────────────────

export class RealFacebookProvider implements HubProvider {
  readonly key         = "facebook";
  readonly name        = "Facebook Pages";
  readonly category    = "social" as const;
  readonly authType    = "oauth2" as const;
  readonly description = "Publicaciones, comentarios y mensajes de Páginas de Facebook.";
  readonly iconEmoji   = "📘";

  getToolDefinitions(): HubToolDefinition[] {
    return [
      {
        key:         "send_page_message",
        name:        "Enviar mensaje de página",
        description: "Envía un mensaje desde la Página de Facebook a un usuario.",
        inputSchema: {
          recipient_id: { type: "string", description: "ID del destinatario en Facebook", required: true },
          message:      { type: "string", description: "Texto del mensaje",                required: true },
        },
      },
      {
        key:         "get_page_posts",
        name:        "Obtener publicaciones",
        description: "Lista las publicaciones recientes de la Página.",
        inputSchema: {
          limit: { type: "number", description: "Máximo de publicaciones (default 10)" },
        },
      },
      {
        key:         "reply_comment",
        name:        "Responder comentario",
        description: "Responde a un comentario en una publicación de la Página.",
        inputSchema: {
          comment_id: { type: "string", description: "ID del comentario", required: true },
          message:    { type: "string", description: "Texto de la respuesta",      required: true },
        },
      },
    ];
  }

  async executeTool(toolKey: string, input: Record<string, unknown>, connection: HubConnection, context?: ToolContext): Promise<HubToolResult> {
    const start = Date.now();
    try {
      const pageToken = await getPageToken(context, connection.id);

      if (toolKey === "send_page_message") {
        const data = await facebookApi.sendPageMessage(
          pageToken,
          input.recipient_id as string,
          input.message as string,
        );
        return { success: true, data, durationMs: Date.now() - start };
      }

      if (toolKey === "get_page_posts") {
        const pageId = (connection.metadata as Record<string, string> | null)?.page_id ?? "me";
        const data = await facebookApi.getPagePosts(pageToken, pageId, (input.limit as number) ?? 10);
        return { success: true, data, durationMs: Date.now() - start };
      }

      if (toolKey === "reply_comment") {
        const data = await facebookApi.replyToComment(pageToken, input.comment_id as string, input.message as string);
        return { success: true, data, durationMs: Date.now() - start };
      }

      return { success: false, error: `Unknown tool: ${toolKey}`, durationMs: 0 };
    } catch (err) {
      return { success: false, error: err instanceof Error ? err.message : String(err), durationMs: Date.now() - start };
    }
  }

  async healthCheck(connection: HubConnection): Promise<ConnectionHealth> {
    return {
      healthy:   connection.status === "connected",
      message:   connection.status === "connected" ? "Página de Facebook conectada." : `Estado: ${connection.status}.`,
      checkedAt: new Date().toISOString(),
    };
  }

  // eslint-disable-next-line @typescript-eslint/no-unused-vars
  async disconnect(_conn: HubConnection): Promise<void> {
    // Token revocation handled by disconnect_integration_connection DB function
  }
}

// ─── Instagram Business ────────────────────────────────────────────────────────

export class RealInstagramProvider implements HubProvider {
  readonly key         = "instagram";
  readonly name        = "Instagram Business";
  readonly category    = "social" as const;
  readonly authType    = "oauth2" as const;
  readonly description = "Mensajes directos, comentarios y publicaciones de Instagram Business.";
  readonly iconEmoji   = "📸";

  getToolDefinitions(): HubToolDefinition[] {
    return [
      {
        key:         "send_dm",
        name:        "Enviar mensaje directo",
        description: "Envía un mensaje directo a un usuario de Instagram.",
        inputSchema: {
          recipient_id: { type: "string", description: "ID del destinatario en Instagram", required: true },
          message:      { type: "string", description: "Texto del mensaje",                 required: true },
        },
      },
      {
        key:         "get_media",
        name:        "Obtener publicaciones",
        description: "Lista las publicaciones recientes de la cuenta.",
        inputSchema: {
          limit: { type: "number", description: "Máximo de publicaciones (default 10)" },
        },
      },
      {
        key:         "reply_comment",
        name:        "Responder comentario",
        description: "Responde a un comentario en una publicación de Instagram.",
        inputSchema: {
          comment_id: { type: "string", description: "ID del comentario", required: true },
          message:    { type: "string", description: "Texto de la respuesta",      required: true },
        },
      },
    ];
  }

  async executeTool(toolKey: string, input: Record<string, unknown>, connection: HubConnection, context?: ToolContext): Promise<HubToolResult> {
    const start = Date.now();
    try {
      const pageToken = await getPageToken(context, connection.id);
      const igUserId  = await getIgUserId(context, connection.id);

      if (toolKey === "send_dm") {
        const data = await instagramApi.sendInstagramDm(
          pageToken,
          igUserId,
          input.recipient_id as string,
          input.message as string,
        );
        return { success: true, data, durationMs: Date.now() - start };
      }

      if (toolKey === "get_media") {
        const data = await instagramApi.getInstagramMedia(pageToken, igUserId, (input.limit as number) ?? 10);
        return { success: true, data, durationMs: Date.now() - start };
      }

      if (toolKey === "reply_comment") {
        const data = await instagramApi.replyToInstagramComment(pageToken, input.comment_id as string, input.message as string);
        return { success: true, data, durationMs: Date.now() - start };
      }

      return { success: false, error: `Unknown tool: ${toolKey}`, durationMs: 0 };
    } catch (err) {
      return { success: false, error: err instanceof Error ? err.message : String(err), durationMs: Date.now() - start };
    }
  }

  async healthCheck(connection: HubConnection): Promise<ConnectionHealth> {
    return {
      healthy:   connection.status === "connected",
      message:   connection.status === "connected" ? "Cuenta de Instagram Business conectada." : `Estado: ${connection.status}.`,
      checkedAt: new Date().toISOString(),
    };
  }

  // eslint-disable-next-line @typescript-eslint/no-unused-vars
  async disconnect(_conn: HubConnection): Promise<void> {}
}

// ─── Facebook Messenger ────────────────────────────────────────────────────────

export class RealMessengerProvider implements HubProvider {
  readonly key         = "messenger";
  readonly name        = "Facebook Messenger";
  readonly category    = "messaging" as const;
  readonly authType    = "oauth2" as const;
  readonly description = "Mensajería bidireccional vía Facebook Messenger.";
  readonly iconEmoji   = "💬";

  getToolDefinitions(): HubToolDefinition[] {
    return [
      {
        key:         "send_message",
        name:        "Enviar mensaje",
        description: "Envía un mensaje por Messenger al usuario.",
        inputSchema: {
          recipient_id: { type: "string", description: "ID del destinatario en Messenger", required: true },
          message:      { type: "string", description: "Texto del mensaje",                 required: true },
        },
      },
      {
        key:         "get_conversations",
        name:        "Obtener conversaciones",
        description: "Lista las conversaciones recientes en Messenger.",
        inputSchema: {
          limit: { type: "number", description: "Máximo de conversaciones (default 10)" },
        },
      },
    ];
  }

  async executeTool(toolKey: string, input: Record<string, unknown>, connection: HubConnection, context?: ToolContext): Promise<HubToolResult> {
    const start = Date.now();
    try {
      const pageToken = await getPageToken(context, connection.id);

      if (toolKey === "send_message") {
        const data = await messengerApi.sendMessengerMessage(
          pageToken,
          input.recipient_id as string,
          input.message as string,
        );
        return { success: true, data, durationMs: Date.now() - start };
      }

      if (toolKey === "get_conversations") {
        const data = await messengerApi.getMessengerConversations(pageToken, (input.limit as number) ?? 10);
        return { success: true, data, durationMs: Date.now() - start };
      }

      return { success: false, error: `Unknown tool: ${toolKey}`, durationMs: 0 };
    } catch (err) {
      return { success: false, error: err instanceof Error ? err.message : String(err), durationMs: Date.now() - start };
    }
  }

  async healthCheck(connection: HubConnection): Promise<ConnectionHealth> {
    return {
      healthy:   connection.status === "connected",
      message:   connection.status === "connected" ? "Messenger conectado." : `Estado: ${connection.status}.`,
      checkedAt: new Date().toISOString(),
    };
  }

  // eslint-disable-next-line @typescript-eslint/no-unused-vars
  async disconnect(_conn: HubConnection): Promise<void> {}
}
