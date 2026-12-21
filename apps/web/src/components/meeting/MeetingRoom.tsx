"use client";
import {
  RoomAudioRenderer,
  StartAudio,
  VideoTrack,
  useChat,
  useConnectionState,
  useIsMuted,
  useIsSpeaking,
  useLocalParticipant,
  useParticipantAttributes,
  useParticipants,
  useTracks,
} from "@livekit/components-react";
import { ConnectionState, Track, type Participant } from "livekit-client";
import { useEffect, useState } from "react";
import type { ParticipantRole } from "@kobi/shared";
import { ChatPanel } from "./ChatPanel";
import { ControlBar } from "./ControlBar";
import { ParticipantList } from "./ParticipantList";
import { Countdown } from "./Countdown";
import { initials } from "./util";
import { InviteLink } from "./InviteLink";

export function MeetingRoom(props: {
  code: string;
  title: string;
  role: ParticipantRole;
  endsAt: number | null;
  micError: string;
  onTimeUp: () => void;
}) {
  const state = useConnectionState();
  const participants = useParticipants();
  const screenTracks = useTracks([Track.Source.ScreenShare], { onlySubscribed: false });
  const { localParticipant } = useLocalParticipant();
  const [panel, setPanel] = useState<"people" | "chat" | null>(null);
  const [code, setCode] = useState(props.code);
  const { chatMessages, send, isSending } = useChat();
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

  return (
    <div className="flex h-dvh flex-col bg-ink-900 text-slate-100">
      <header className="flex items-center justify-between gap-3 border-b border-ink-700 px-4 py-2.5">
        <div className="min-w-0">
          <p className="truncate text-sm font-medium" data-testid="room-title">{props.title}</p>
          <p className="text-xs text-slate-400">
            {state === ConnectionState.Connected ? (
              <span data-testid="participant-count">{participants.length} kişi</span>
            ) : state === ConnectionState.Reconnecting ? (
              "Bağlantı yeniden kuruluyor…"
            ) : (
              "Bağlanıyor…"
            )}
            {props.role === "host" && " · moderatör"}
          </p>
        </div>
        <div className="flex shrink-0 items-center gap-2">
          {props.role === "host" && <InviteLink code={code} onCodeChange={setCode} />}
          {props.endsAt && <Countdown endsAt={props.endsAt} onTimeUp={props.onTimeUp} />}
        </div>
      </header>

      {props.micError && <div className="bg-amber-500/15 px-4 py-2 text-sm text-amber-200">{props.micError}</div>}

      <div className="flex min-h-0 flex-1">
        <main className="flex min-w-0 flex-1 flex-col items-center justify-center p-3">
          {share ? (
            <div className="flex h-full w-full flex-col">
              <p className="mb-2 text-sm text-slate-300" data-testid="screen-share-label">{sharerName} ekranını paylaşıyor</p>
              <div className="relative min-h-0 flex-1 overflow-hidden rounded-xl bg-black">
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
            </div>
          ) : (
            <SpeakerGrid />
          )}
        </main>

        {panel && (
          <aside className="absolute inset-0 z-20 flex flex-col bg-ink-800 lg:static lg:w-80 lg:border-l lg:border-ink-700">
            <div className="flex border-b border-ink-700 text-sm">
              {(["people", "chat"] as const).map((p) => (
                <button
                  key={p}
                  className={`flex-1 px-3 py-2.5 ${panel === p ? "border-b-2 border-brand-500 font-medium" : "text-slate-400"}`}
                  onClick={() => setPanel(p)}
                >
                  {p === "people" ? `Katılımcılar (${participants.length})` : "Sohbet"}
                </button>
              ))}
              <button className="px-3 text-slate-400 lg:hidden" onClick={() => setPanel(null)} aria-label="Paneli kapat">✕</button>
            </div>
            <div className={panel === "people" ? "min-h-0 flex-1 overflow-y-auto" : "hidden"}>
              <ParticipantList code={code} isHost={props.role === "host"} />
            </div>
            {panel === "chat" && <ChatPanel messages={chatMessages} send={send} isSending={isSending} />}
          </aside>
        )}
      </div>

      <ControlBar
        panel={panel}
        unread={unread}
        onTogglePanel={(p) => setPanel((cur) => (cur === p ? null : p))}
        someoneElseSharing={!!share && !share.participant.isLocal}
      />
      <RoomAudioRenderer />
      <StartAudio label="Sesi açmak için dokunun" className="!fixed bottom-24 left-1/2 z-30 -translate-x-1/2 !rounded-full !bg-brand-600 !px-5 !py-2.5" />
      <span hidden data-testid="local-identity">{localParticipant.identity}</span>
    </div>
  );
}

function SpeakerGrid() {
  const participants = useParticipants();
  return (
    <div className="grid w-full max-w-4xl grid-cols-2 gap-3 sm:grid-cols-3 md:grid-cols-4">
      {participants.map((p) => (
        <SpeakerTile key={p.identity} participant={p} />
      ))}
    </div>
  );
}

function SpeakerTile({ participant }: { participant: Participant }) {
  const speaking = useIsSpeaking(participant);
  const muted = useIsMuted({ participant, source: Track.Source.Microphone });
  const { attributes } = useParticipantAttributes({ participant });
  const name = participant.name || participant.identity;
  return (
    <div className="flex aspect-square flex-col items-center justify-center gap-2 rounded-xl bg-ink-800 p-3" data-testid="speaker-tile">
      <div
        className={`grid h-16 w-16 place-items-center rounded-full bg-ink-700 text-xl font-semibold transition ${speaking ? "ring-4 ring-brand-500" : ""}`}
      >
        {initials(name)}
      </div>
      <p className="max-w-full truncate text-sm">
        {attributes?.hand === "1" && <span aria-label="El kaldırdı">✋ </span>}
        {name}
        {participant.isLocal && " (siz)"}
      </p>
      {muted && <p className="text-xs text-slate-400">Sessizde</p>}
    </div>
  );
}
