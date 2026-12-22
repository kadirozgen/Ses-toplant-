"use client";
import { useLocalParticipant, useLocalParticipantPermissions, useParticipantAttributes, useRoomContext } from "@livekit/components-react";

import { Hand, Lock, LogOut, MessageSquare, Mic, MicOff, MonitorUp, MonitorX, Users, Video, VideoOff } from "lucide-react";
import { useCallback, useEffect, useState } from "react";
import { useToast } from "./Toasts";
import { useRoomSettings } from "./ModerationContext";
import { canShareScreen, isTypingTarget } from "./util";

export function ControlBar({
  panel,
  unread,
  onTogglePanel,
  someoneElseSharing,
}: {
  panel: "people" | "chat" | "docs" | null;
  unread: number;
  onTogglePanel: (p: "people" | "chat" | "docs") => void;
  someoneElseSharing: boolean;
}) {
  const room = useRoomContext();
  const { voiceOnly } = useRoomSettings();
  const { localParticipant, isMicrophoneEnabled, isScreenShareEnabled, isCameraEnabled } = useLocalParticipant();
  const perms = useLocalParticipantPermissions();
  const { attributes } = useParticipantAttributes({ participant: localParticipant });
  const toast = useToast();
  const handUp = attributes?.hand === "1";
  const [screenSupported, setScreenSupported] = useState(false);
  const [busy, setBusy] = useState<string | null>(null);

  // 2 = MICROPHONE, 3 = SCREEN_SHARE (LiveKit TrackSource)
  const sources = perms?.canPublishSources ?? [];
  const canMic = !perms || (perms.canPublish && (sources.length === 0 || sources.includes(2)));
  const canCamera = !perms || (perms.canPublish && (sources.length === 0 || sources.includes(1)));
  const canScreen = !perms || (perms.canPublish && (sources.length === 0 || sources.includes(3)));

  useEffect(() => {
    setScreenSupported(canShareScreen());
  }, []);

  const run = useCallback(
    async (key: string, fn: () => Promise<unknown>) => {
      setBusy(key);
      try {
        await fn();
      } catch (e) {
        const name = (e as Error)?.name;
        if (key === "mic") toast({ text: "Mikrofon açılamadı. Tarayıcı izinlerini kontrol edin.", tone: "warn" });
        else if (key === "camera") toast({ text: "Kamera açılamadı. Tarayıcı izinlerini kontrol edin.", tone: "warn" });
        else if (key === "screen" && name !== "NotAllowedError" && name !== "AbortError") toast({ text: "Ekran paylaşımı başlatılamadı.", tone: "warn" });
      } finally {
        setBusy(null);
      }
    },
    [toast],
  );

  const toggleMic = useCallback(() => {
    if (!canMic) return toast({ text: voiceOnly ? "Bu salonda yalnız moderatörler konuşur. Konuşmak isterseniz Söz iste düğmesine basın." : "Moderatör söz verince konuşabilirsiniz. Söz iste düğmesine basın.", tone: "warn" });
    run("mic", () => localParticipant.setMicrophoneEnabled(!isMicrophoneEnabled));
  }, [canMic, isMicrophoneEnabled, localParticipant, run, toast, voiceOnly]);
  const toggleHand = useCallback(() => run("hand", () => localParticipant.setAttributes({ hand: handUp ? "" : "1" })), [handUp, localParticipant, run]);

  // Klavye kısayolları: M mikrofon, H el kaldır
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.metaKey || e.ctrlKey || e.altKey || isTypingTarget(e.target)) return;
      if (e.key === "m" || e.key === "M") toggleMic();
      if (e.key === "h" || e.key === "H") toggleHand();
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [toggleMic, toggleHand]);

  const btn = "relative flex h-16 min-w-0 flex-1 basis-0 sm:flex-none sm:basis-auto text-center flex-col items-center justify-center gap-1 rounded-2xl px-0.5 text-[10px] min-[360px]:text-[11px] sm:px-2 sm:text-xs font-semibold leading-tight transition disabled:opacity-40 sm:min-w-[5.5rem] sm:text-sm";
  const neutral = "bg-surface-3 text-slate-100 hover:bg-white/10";

  return (
    <div className="safe-bottom pointer-events-none flex justify-center px-2 pt-2 sm:px-3">
      <div className="pointer-events-auto flex w-full max-w-md items-center gap-1 sm:w-auto sm:max-w-none rounded-2xl border border-white/5 bg-surface-2/90 p-1.5 shadow-2xl backdrop-blur sm:gap-2 sm:p-2">
        <button
          className={`${btn} ${!canMic ? "bg-surface-3 text-slate-400" : isMicrophoneEnabled ? neutral : "bg-red-500/90 text-white hover:bg-red-500"}`}
          disabled={busy === "mic"}
          onClick={toggleMic}
          aria-pressed={!isMicrophoneEnabled}
          title="Mikrofon (M)"
          data-testid="mic-toggle"
        >
          {!canMic ? <Lock size={22} /> : isMicrophoneEnabled ? <Mic size={22} /> : <MicOff size={22} />}
          <span>{!canMic ? (voiceOnly ? "Dinliyorsunuz" : "Söz bekleyin") : isMicrophoneEnabled ? "Sesimi kapat" : "Sesimi aç"}</span>
        </button>

        {canCamera && (
          <button
            className={`${btn} ${isCameraEnabled ? neutral : "bg-surface-3 text-slate-300 hover:bg-white/10"}`}
            disabled={busy === "camera"}
            onClick={() => run("camera", () => localParticipant.setCameraEnabled(!isCameraEnabled))}
            aria-pressed={isCameraEnabled}
            title="Kamera"
            data-testid="camera-toggle"
          >
            {isCameraEnabled ? <Video size={22} /> : <VideoOff size={22} />}
            <span>{isCameraEnabled ? "Kamerayı kapat" : "Kamerayı aç"}</span>
          </button>
        )}

        {screenSupported && canScreen && (
          <button
            className={`${btn} ${isScreenShareEnabled ? "bg-brand-600 text-white hover:bg-brand-500" : neutral}`}
            disabled={busy === "screen" || (someoneElseSharing && !isScreenShareEnabled)}
            title={someoneElseSharing ? "Başka biri ekran paylaşıyor" : "Ekranı paylaş"}
            onClick={() => run("screen", () => localParticipant.setScreenShareEnabled(!isScreenShareEnabled, { audio: true, selfBrowserSurface: "exclude" }))}
            data-testid="screen-toggle"
          >
            {isScreenShareEnabled ? <MonitorX size={22} /> : <MonitorUp size={22} />}
            <span>{isScreenShareEnabled ? "Paylaşımı durdur" : "Ekran paylaş"}</span>
          </button>
        )}

        <button
          className={`${btn} ${handUp ? "bg-amber-400 text-surface-0 hover:bg-amber-300" : neutral}`}
          disabled={busy === "hand"}
          onClick={toggleHand}
          aria-pressed={handUp}
          title="Söz iste (H)"
          data-testid="hand-toggle"
        >
          <Hand size={22} />
          <span>{handUp ? "İsteği geri al" : "Söz iste"}</span>
        </button>

        <div className="mx-0.5 hidden h-10 w-px bg-line sm:block" />

        <button className={`${btn} ${panel === "people" ? "bg-white/10 text-white" : neutral}`} onClick={() => onTogglePanel("people")} title="Katılımcılar" aria-pressed={panel === "people"}>
          <Users size={22} />
          <span>Kişiler</span>
        </button>
        <button
          className={`${btn} ${panel === "chat" ? "bg-white/10 text-white" : neutral}`}
          onClick={() => onTogglePanel("chat")}
          title={voiceOnly ? "Soru yaz" : "Sohbet"}
          aria-pressed={panel === "chat"}
          data-testid="chat-toggle"
        >
          <MessageSquare size={22} />
          <span>{voiceOnly ? "Soru yaz" : "Sohbet"}</span>
          {unread > 0 && (
            <span className="absolute -right-1 -top-1 grid h-5 min-w-5 place-items-center rounded-full bg-brand-500 px-1 text-[10px] font-bold text-white" data-testid="unread">
              {unread}
            </span>
          )}
        </button>

        <div className="mx-0.5 hidden h-10 w-px bg-line sm:block" />

        <button className={`${btn} bg-red-600 text-white hover:bg-red-500`} onClick={() => room.disconnect()} title="Toplantıdan çık" data-testid="leave">
          <LogOut size={22} />
          <span>Çık</span>
        </button>
      </div>
    </div>
  );
}

