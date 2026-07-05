"use client";

import { useState, useRef, useEffect } from "react";
import { Send, MessageCircle, ExternalLink } from "lucide-react";

type Message = { role: "user" | "assistant"; content: string };

const WHATSAPP_URL = "https://wa.me/543416857281";

export function SupportChat() {
  const [messages, setMessages] = useState<Message[]>([
    { role: "assistant", content: "Hola, soy el asistente de soporte de CRM PRO AI. ¿En qué puedo ayudarte hoy?" },
  ]);
  const [input, setInput] = useState("");
  const [loading, setLoading] = useState(false);
  const bottomRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    bottomRef.current?.scrollIntoView({ behavior: "smooth" });
  }, [messages]);

  async function send() {
    const text = input.trim();
    if (!text || loading) return;
    setInput("");
    const next: Message[] = [...messages, { role: "user", content: text }];
    setMessages(next);
    setLoading(true);
    try {
      const res = await fetch("/api/support-chat", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ messages: next }),
      });
      if (res.ok) {
        const data = await res.json() as { reply?: string };
        setMessages(prev => [...prev, { role: "assistant", content: data.reply ?? "Error al obtener respuesta." }]);
      } else {
        setMessages(prev => [...prev, { role: "assistant", content: "Ocurrió un error. Por favor, intentá más tarde o contacta por WhatsApp." }]);
      }
    } catch {
      setMessages(prev => [...prev, { role: "assistant", content: "Error de conexión. Verificá tu internet o contacta por WhatsApp." }]);
    } finally {
      setLoading(false);
    }
  }

  function handleKey(e: React.KeyboardEvent<HTMLTextAreaElement>) {
    if (e.key === "Enter" && !e.shiftKey) { e.preventDefault(); void send(); }
  }

  return (
    <div className="flex flex-col h-full max-h-[600px] rounded-lg border bg-card overflow-hidden">
      {/* Header */}
      <div className="flex items-center gap-2 border-b px-4 py-3 bg-muted/30">
        <MessageCircle className="size-4 text-primary" />
        <span className="text-sm font-medium">Asistente de soporte</span>
        <span className="ml-auto">
          <a
            href={WHATSAPP_URL}
            target="_blank"
            rel="noopener noreferrer"
            className="inline-flex items-center gap-1.5 rounded-md bg-green-600 px-3 py-1 text-xs font-medium text-white hover:bg-green-700 transition-colors"
          >
            <ExternalLink className="size-3" />
            WhatsApp directo
          </a>
        </span>
      </div>

      {/* Messages */}
      <div className="flex-1 overflow-y-auto px-4 py-3 space-y-3">
        {messages.map((m, i) => (
          <div key={i} className={`flex ${m.role === "user" ? "justify-end" : "justify-start"}`}>
            <div className={`max-w-[80%] rounded-lg px-3 py-2 text-sm leading-relaxed whitespace-pre-wrap ${
              m.role === "user"
                ? "bg-primary text-primary-foreground"
                : "bg-muted text-foreground"
            }`}>
              {m.content}
            </div>
          </div>
        ))}
        {loading && (
          <div className="flex justify-start">
            <div className="bg-muted rounded-lg px-3 py-2 text-sm text-muted-foreground animate-pulse">
              Escribiendo…
            </div>
          </div>
        )}
        <div ref={bottomRef} />
      </div>

      {/* Input */}
      <div className="border-t px-4 py-3 flex gap-2 items-end">
        <textarea
          value={input}
          onChange={e => setInput(e.target.value)}
          onKeyDown={handleKey}
          placeholder="Escribí tu consulta… (Enter para enviar)"
          rows={2}
          className="flex-1 resize-none rounded-md border bg-background px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-primary"
          disabled={loading}
        />
        <button
          onClick={() => void send()}
          disabled={!input.trim() || loading}
          className="shrink-0 rounded-md bg-primary p-2.5 text-primary-foreground hover:bg-primary/90 disabled:opacity-50 transition-colors"
        >
          <Send className="size-4" />
        </button>
      </div>

      {/* WhatsApp fallback */}
      <div className="border-t bg-muted/20 px-4 py-2 text-xs text-muted-foreground">
        ¿No encontrás la solución?{" "}
        <a href={WHATSAPP_URL} target="_blank" rel="noopener noreferrer" className="font-medium text-green-700 hover:underline">
          Escribinos por WhatsApp al 3416857281
        </a>
        {" "}(respuesta en horario comercial).
      </div>
    </div>
  );
}
