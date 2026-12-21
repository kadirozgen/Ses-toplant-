"use client";
import { useLocalParticipant, useParticipantAttributes, useRoomContext } from "@livekit/components-react";
import { Hand, LogOut, MessageSquare, Mic, MicOff, MonitorUp, MonitorX, Users } from "lucide-react";
import { useEffect, useState } from "react";
import { canShareScreen } from "./util";

export function ControlBar({
  panel,
  unread,
  onTogglePanel,
  someoneElseSharing,
}: {
  panel: "people" | "chat" | null;
  unread: number;
  onTogglePanel: (p: "people" | "chat") => void;
  someoneElseSharing: boolean;
}) {
  const room = useRoomContext();
  const { localParticipant, isMicrophoneEnabled, isScreenShareEnabled } = useLocalParticipant();
  const { attributes } = useParticipantAttributes({ participant: localParticipant });
  const handUp = attributes?.hand === "1";
  const [screenSupported, setScreenSupported] = useState(false);
  const [busy, setBusy] = useState<string | null>(null);
  const [notice, setNotice] = useState("");

  useEffect(() => {
    setScreenSupported(canShareScreen());
  }, []);

  async function run(key: string, fn: () => Promise<unknown>) {
    setBusy(key);
    setNotice("");
    try {
      await fn();
    } catch (e) {
      const name = (e as Error)?.name;
      if (key === "mic") setNotice("Mikrofon açılamadı. Tarayıcı izinlerini kontrol edin.");
      else if (key === "screen" && name !== "NotAllowedError" && name !== "AbortError") setNotice("Ekran paylaşımı başlatılamadı.");
    } finally {
      setBusy(null);
    }
  }

  const base = "flex flex-col items-center gap-1 rounded-xl px-3 py-2 text-xs transition disabled:opacity-50 min-w-16";
  const off = "bg-ink-700 hover:bg-ink-800";

  return (
    <div className="border-t border-ink-700 bg-ink-900">
      {notice && <p className="px-4 pt-2 text-center text-xs text-amber-200">{notice}</p>}
      <div className="flex flex-wrap items-center justify-center gap-2 px-3 py-3">
        <button
          className={`${base} ${isMicrophoneEnabled ? off : "bg-red-600 hover:bg-red-700"}`}
          disabled={busy === "mic"}
          onClick={() => run("mic", () => localParticipant.setMicrophoneEnabled(!isMicrophoneEnabled))}
          aria-pressed={!isMicrophoneEnabled}
          data-testid="mic-toggle"
        >
          {isMicrophoneEnabled ? <Mic size={20} /> : <MicOff size={20} />}
          {isMicrophoneEnabled ? "Sessize al" : "Sesi aç"}
        </button>

        {screenSupported && (
          <button
            className={`${base} ${isScreenShareEnabled ? "bg-brand-600 hover:bg-brand-700" : off}`}
            disabled={busy === "screen" || (someoneElseSharing && !isScreenShareEnabled)}
            title={someoneElseSharing ? "Başka biri ekran paylaşıyor" : undefined}
            onClick={() =>
              run("screen", () => localParticipant.setScreenShareEnabled(!isScreenShareEnabled, { audio: true, selfBrowserSurface: "exclude" }))
            }
            data-testid="screen-toggle"
          >
            {isScreenShareEnabled ? <MonitorX size={20} /> : <MonitorUp size={20} />}
            {isScreenShareEnabled ? "Paylaşımı durdur" : "Ekranı paylaş"}
          </button>
        )}

        <button
          className={`${base} ${handUp ? "bg-amber-500 text-ink-900 hover:bg-amber-400" : off}`}
          disabled={busy === "hand"}
          onClick={() => run("hand", () => localParticipant.setAttributes({ hand: handUp ? "" : "1" }))}
          aria-pressed={handUp}
          data-testid="hand-toggle"
        >
          <Hand size={20} />
          {handUp ? "Eli indir" : "El kaldır"}
        </button>

        <button className={`${base} ${panel === "people" ? "bg-ink-800 ring-1 ring-brand-500" : off}`} onClick={() => onTogglePanel("people")}>
          <Users size={20} />
          Kişiler
        </button>

        <button
          className={`${base} relative ${panel === "chat" ? "bg-ink-800 ring-1 ring-brand-500" : off}`}
          onClick={() => onTogglePanel("chat")}
          data-testid="chat-toggle"
        >
          <MessageSquare size={20} />
          Sohbet
          {unread > 0 && (
            <span className="absolute -right-1 -top-1 grid h-5 min-w-5 place-items-center rounded-full bg-brand-500 px-1 text-[10px] font-bold" data-testid="unread">
              {unread}
            </span>
          )}
        </button>

        <button className={`${base} bg-red-600 hover:bg-red-700`} onClick={() => room.disconnect()} data-testid="leave">
          <LogOut size={20} />
          Ayrıl
        </button>
      </div>
    </div>
  );
}
