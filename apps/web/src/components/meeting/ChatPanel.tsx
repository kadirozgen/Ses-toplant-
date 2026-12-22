"use client";
import type { ReceivedChatMessage } from "@livekit/components-react";
import { useEffect, useRef, useState } from "react";
import { WhatsAppButton } from "@/components/WhatsAppButton";

export function ChatPanel({
  messages,
  send,
  isSending,
  disabled = false,
  shareUrl = null,
  questions = false,
}: {
  /** Sesli sohbet: dinleyiciler sorusunu buraya yazar */
  questions?: boolean;
  shareUrl?: string | null;
  disabled?: boolean;
  messages: ReceivedChatMessage[];
  send: (text: string) => Promise<unknown>;
  isSending: boolean;
}) {
  const [text, setText] = useState("");
  const endRef = useRef<HTMLDivElement>(null);
  useEffect(() => {
    endRef.current?.scrollIntoView({ block: "end" });
  }, [messages.length]);

  return (
    <div className="flex min-h-0 flex-1 flex-col">
      {shareUrl && (
        <div className="border-b border-line p-3">
          <WhatsAppButton url={shareUrl} label="Toplantı linkini WhatsApp ile gönder" className="w-full text-sm" testId="chat-whatsapp" />
        </div>
      )}
      <ul className="min-h-0 flex-1 space-y-3 overflow-y-auto p-4 text-sm" data-testid="chat-messages">
        {messages.length === 0 && <li className="text-slate-400">{questions ? "Henüz soru yok. Sorunuzu aşağıya yazın; konuşan uygun olunca cevaplar." : "Henüz mesaj yok. Mesajlar kaydedilmez, yalnızca toplantı süresince görünür."}</li>}
        {messages.map((m) => (
          <li key={m.id ?? `${m.timestamp}-${m.from?.identity}`}>
            <p className="text-xs text-slate-400">
              {m.from?.isLocal ? "Siz" : m.from?.name || m.from?.identity || "Bilinmeyen"} ·{" "}
              {new Date(m.timestamp).toLocaleTimeString("tr-TR", { hour: "2-digit", minute: "2-digit" })}
            </p>
            <p className="whitespace-pre-wrap break-words" data-testid="chat-message">{m.message}</p>
          </li>
        ))}
        <div ref={endRef} />
      </ul>
      {disabled ? (
        <p className="border-t border-line p-3 text-center text-xs text-slate-400" data-testid="chat-disabled">Moderatör sohbeti misafirlere kapattı.</p>
      ) : (
      <form
        className="flex gap-2 border-t border-line p-3"
        onSubmit={async (e) => {
          e.preventDefault();
          const t = text.trim();
          if (!t) return;
          setText("");
          await send(t);
        }}
      >
        <input
          className="input border-line bg-surface-1 text-slate-100 focus:ring-brand-500/20"
          value={text}
          onChange={(e) => setText(e.target.value)}
          placeholder={questions ? "Sorunuzu yazın" : "Mesaj yazın"}
          maxLength={1000}
          aria-label="Mesaj"
        />
        <button className="btn-primary" type="submit" disabled={isSending || !text.trim()}>Gönder</button>
      </form>
      )}
    </div>
  );
}
