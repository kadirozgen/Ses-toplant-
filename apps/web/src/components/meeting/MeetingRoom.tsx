"use client";
import {
  ConnectionQualityIndicator,
  RoomAudioRenderer,
  StartAudio,
  VideoTrack,
  useChat,
  useConnectionState,
  useLocalParticipant,
  useParticipants,
  useTracks,
} from "@livekit/components-react";
import { ConnectionState, Track } from "livekit-client";
import { Lock, X } from "lucide-react";
import { useEffect, useState } from "react";
import { ChatPanel } from "./ChatPanel";
import { useGuestLink } from "./useGuestLink";
import { ControlBar } from "./ControlBar";
import { Countdown } from "./Countdown";
import { HostMenu } from "./HostMenu";
import { InviteLink } from "./InviteLink";
import { useIsRecording, useMyRole, useRoomSettings } from "./ModerationContext";
import { LobbyProvider, LobbyRequests } from "./Lobby";
import { DocsPanel, useRoomDocs } from "./DocsPanel";
import { useToast } from "./Toasts";
import { MutedSpeakingHint } from "./MutedSpeakingHint";
import { ParticipantList } from "./ParticipantList";
import { RoomEvents } from "./RoomEvents";
import { SpeakerGrid } from "./SpeakerGrid";

export function MeetingRoom(props: { title: string; endsAt: number | null; micError: string; onTimeUp: () => void }) {
  const state = useConnectionState();
  const participants = useParticipants();
  const screenTracks = useTracks([Track.Source.ScreenShare], { onlySubscribed: false });
  const { localParticipant } = useLocalParticipant();
  const { isHost, meta } = useMyRole();
  const settings = useRoomSettings();
  const recording = useIsRecording();
  const [panel, setPanel] = useState<"people" | "chat" | "docs" | null>(null);
  const toast = useToast();
  const { docs, refresh: refreshDocs } = useRoomDocs((t) => {
    if (!isHost) toast({ text: `📄 Moderatör bir belge bıraktı: ${t}`, action: { label: "Aç", onClick: () => setPanel("docs") } });
  });
  // Geniş ekranda kişi listesi baştan açık: kim var, kim konuşuyor hemen görünsün
  useEffect(() => {
    if (window.innerWidth >= 1024) setPanel("people");
  }, []);
  const { chatMessages, send, isSending } = useChat();
  const guestLink = useGuestLink(isHost);
  const [seen, setSeen] = useState(0);

  useEffect(() => {
    if (panel === "chat") setSeen(chatMessages.length);
  }, [panel, chatMessages.length]);
  const unread = chatMessages.filter((m, i) => i >= seen && !m.from?.isLocal).length;

  // Geniş ekranda katılımcı listesi varsayılan olarak açık
  useEffect(() => {
    if (window.matchMedia("(min-width: 1024px)").matches) setPanel("people");
  }, []);

  const share = screenTracks[0];
  const sharerName = share ? (share.participant.isLocal ? "Siz" : share.participant.name || share.participant.identity) : null;
  const canSpeak = isHost || !!meta.speak || (!settings.voiceOnly && !settings.audioLock);

  return (
    <LobbyProvider enabled={isHost}>
    <div className="flex h-dvh flex-col bg-surface-0 text-slate-100">
      <RoomEvents isHost={isHost} />
      <LobbyRequests />
      <header className="flex flex-wrap items-center justify-between gap-2 px-4 py-3 sm:gap-3 sm:px-6">
        <div className="min-w-0">
          <p className="flex items-center gap-2 truncate text-sm font-semibold sm:text-base" data-testid="room-title">
            {settings.locked && <Lock size={14} className="shrink-0 text-amber-400" aria-label="Kilitli" />}
            {props.title}
            {recording && (
              <span className="flex shrink-0 items-center gap-1.5 rounded-full bg-red-600 px-2.5 py-0.5 text-xs font-bold text-white" data-testid="recording-badge">
                <span className="h-2 w-2 animate-pulse rounded-full bg-white" /> KAYIT
              </span>
            )}
          </p>
          <p className="flex items-center gap-2 text-xs text-slate-400">
            {state === ConnectionState.Connected ? (
              <>
                <span className="inline-block h-1.5 w-1.5 rounded-full bg-brand-500" />
                <span data-testid="participant-count">{participants.length} kişi</span>
              </>
            ) : state === ConnectionState.Reconnecting ? (
              <span className="text-amber-300">Bağlantı yeniden kuruluyor…</span>
            ) : (
              "Bağlanıyor…"
            )}
            {isHost && <span className="text-brand-400">· moderatör</span>}
            {settings.voiceOnly ? <span>· sesli sohbet</span> : settings.audioLock && <span>· konuşma kilidi</span>}
          </p>
        </div>
        <div className="ml-auto flex max-w-full shrink-0 flex-wrap items-center justify-end gap-2">
          <ConnectionQualityIndicator participant={localParticipant} className="hidden h-4 w-4 sm:block" />
          {isHost && <InviteLink />}
          {isHost && <HostMenu />}
          {props.endsAt && <Countdown endsAt={props.endsAt} onTimeUp={props.onTimeUp} />}
        </div>
      </header>

      {state === ConnectionState.Reconnecting && (
        <div className="bg-amber-500/15 px-4 py-1.5 text-center text-xs text-amber-200" role="status">İnternet bağlantınız zayıf, yeniden bağlanılıyor…</div>
      )}
      {props.micError && <div className="bg-amber-500/15 px-4 py-2 text-center text-sm text-amber-200">{props.micError}</div>}

      <div className="relative flex min-h-0 flex-1 gap-3 px-3 sm:px-4">
        <main className="flex min-w-0 flex-1 flex-col items-center justify-center py-2">
          {share ? (
            <div className="flex h-full w-full flex-col gap-3">
              <div className="relative min-h-0 flex-1 overflow-hidden rounded-2xl border border-white/5 bg-black">
                <p className="absolute left-3 top-3 z-10 rounded-full bg-black/60 px-3 py-1 text-xs text-slate-200 backdrop-blur" data-testid="screen-share-label">
                  {sharerName} ekranını paylaşıyor
                </p>
                {share.participant.isLocal ? (
                  <div className="grid h-full place-items-center text-center text-slate-300">
                    <div>
                      <p className="text-lg font-medium">Ekranınızı paylaşıyorsunuz</p>
                      <p className="mt-1 text-sm text-slate-400">Diğer katılımcılar ekranınızı görüyor.</p>
                    </div>
                  </div>
                ) : (
                  <VideoTrack trackRef={share} className="h-full w-full object-contain" data-testid="screen-share-video" />
                )}
              </div>
              <SpeakerGrid compact />
            </div>
          ) : (
            <SpeakerGrid />
          )}
        </main>

        {panel && (
          <aside className="absolute inset-x-0 bottom-0 top-0 z-30 flex flex-col overflow-hidden rounded-t-2xl border border-white/5 bg-surface-1 shadow-2xl lg:static lg:my-2 lg:w-80 lg:rounded-2xl">
            <div className="flex items-center border-b border-line text-sm">
              {(["people", "chat", "docs"] as const).map((p) => (
                <button
                  key={p}
                  className={`flex-1 px-3 py-3 transition ${panel === p ? "border-b-2 border-brand-500 font-medium text-white" : "text-slate-400 hover:text-slate-200"}`}
                  onClick={() => setPanel(p)}
                >
                  {p === "people" ? `Kişiler (${participants.length})` : p === "chat" ? `${settings.voiceOnly ? "Sorular" : "Sohbet"}${unread && panel !== "chat" ? ` (${unread})` : ""}` : `Belgeler${docs.length ? ` (${docs.length})` : ""}`}
                </button>
              ))}
              <button className="px-3 text-slate-400 hover:text-white lg:hidden" onClick={() => setPanel(null)} aria-label="Paneli kapat">
                <X size={18} />
              </button>
            </div>
            <div className={panel === "people" ? "min-h-0 flex-1 overflow-y-auto" : "hidden"}>
              <ParticipantList />
            </div>
            {panel === "docs" && <DocsPanel docs={docs} refresh={refreshDocs} isHost={isHost} />}
            {panel === "chat" && <ChatPanel messages={chatMessages} send={send} isSending={isSending} disabled={!isHost && !settings.guestChat} questions={settings.voiceOnly} shareUrl={guestLink} />}
          </aside>
        )}
      </div>

      <ControlBar panel={panel} unread={unread} onTogglePanel={(p) => setPanel((cur) => (cur === p ? null : p))} someoneElseSharing={!!share && !share.participant.isLocal} />
      <MutedSpeakingHint allowed={canSpeak} />
      <RoomAudioRenderer />
      <StartAudio label="Sesi açmak için dokunun" className="!fixed bottom-28 left-1/2 z-30 -translate-x-1/2 !rounded-full !bg-brand-600 !px-5 !py-2.5" />
      <span hidden data-testid="local-identity">{localParticipant.identity}</span>
    </div>
    </LobbyProvider>
  );
}
