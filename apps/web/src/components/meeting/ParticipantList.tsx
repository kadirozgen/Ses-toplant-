"use client";
import { useIsMuted, useIsSpeaking, useParticipantAttributes, useParticipants } from "@livekit/components-react";
import { Track, type Participant } from "livekit-client";
import { useState } from "react";
import { initials, roleOf } from "./util";

export function ParticipantList({ code, isHost, moderatorKey }: { code: string; isHost: boolean; moderatorKey?: string }) {
  const participants = useParticipants();
  // El kaldıranlar üstte
  return (
    <ul className="divide-y divide-ink-700" data-testid="participant-list">
      {participants.map((p) => (
        <Row key={p.identity} participant={p} code={code} isHost={isHost} moderatorKey={moderatorKey} />
      ))}
    </ul>
  );
}

function Row({ participant, code, isHost, moderatorKey }: { participant: Participant; code: string; isHost: boolean; moderatorKey?: string }) {
  const speaking = useIsSpeaking(participant);
  const micMuted = useIsMuted({ participant, source: Track.Source.Microphone });
  const sharing = !!participant.getTrackPublication(Track.Source.ScreenShare);
  const { attributes } = useParticipantAttributes({ participant });
  const [busy, setBusy] = useState(false);
  const name = participant.name || participant.identity;
  const role = roleOf(participant.metadata);

  async function moderate(action: "mute" | "stop_screen" | "remove") {
    setBusy(true);
    await fetch(`/api/rooms/${code}/moderate`, {
      method: "POST",
      headers: { "content-type": "application/json" },
      body: JSON.stringify({ action, identity: participant.identity, moderatorKey }),
    }).catch(() => undefined);
    setBusy(false);
  }

  return (
    <li className="flex items-center gap-3 px-4 py-2.5" data-testid="participant-row" data-name={name}>
      <div className={`grid h-9 w-9 shrink-0 place-items-center rounded-full bg-ink-700 text-sm font-semibold ${speaking ? "ring-2 ring-brand-500" : ""}`}>
        {initials(name)}
      </div>
      <div className="min-w-0 flex-1">
        <p className="truncate text-sm">
          {attributes?.hand === "1" && <span data-testid="hand-raised" aria-label="El kaldırdı">✋ </span>}
          {name}
          {participant.isLocal && <span className="text-slate-400"> (siz)</span>}
        </p>
        <p className="text-xs text-slate-400">
          {role === "host" ? "Moderatör" : "Misafir"}
          {sharing && " · ekran paylaşıyor"}
          {micMuted && <span data-testid="muted"> · sessizde</span>}
        </p>
      </div>
      {isHost && !participant.isLocal && (
        <div className="flex gap-1">
          {!micMuted && (
            <button className="rounded px-2 py-1 text-xs hover:bg-ink-700" disabled={busy} onClick={() => moderate("mute")} title="Sessize al">
              Sustur
            </button>
          )}
          {sharing && (
            <button className="rounded px-2 py-1 text-xs hover:bg-ink-700" disabled={busy} onClick={() => moderate("stop_screen")}>
              Paylaşımı durdur
            </button>
          )}
          <button className="rounded px-2 py-1 text-xs text-red-300 hover:bg-ink-700" disabled={busy} onClick={() => moderate("remove")}>
            Çıkar
          </button>
        </div>
      )}
    </li>
  );
}
