"use client";
import { useIsMuted, useIsSpeaking, useParticipantAttributes, useParticipantInfo, useParticipants } from "@livekit/components-react";
import { Track, type Participant } from "livekit-client";
import { Hand, MicOff, Shield } from "lucide-react";
import { parseParticipantMeta } from "@kobi/shared";
import { avatarColor, initials } from "./util";

export function SpeakerGrid({ compact = false }: { compact?: boolean }) {
  const participants = useParticipants();
  if (compact) {
    return (
      <div className="flex gap-2 overflow-x-auto pb-1">
        {participants.map((p) => (
          <Tile key={p.identity} participant={p} small />
        ))}
      </div>
    );
  }
  const n = participants.length;
  const cols = n <= 1 ? "grid-cols-1 max-w-xs" : n <= 2 ? "grid-cols-2 max-w-xl" : n <= 4 ? "grid-cols-2 max-w-2xl" : n <= 9 ? "grid-cols-3 max-w-3xl" : "grid-cols-3 sm:grid-cols-4 max-w-5xl";
  return (
    <div className={`grid w-full gap-3 sm:gap-4 ${cols}`}>
      {participants.map((p) => (
        <Tile key={p.identity} participant={p} />
      ))}
    </div>
  );
}

function Tile({ participant, small = false }: { participant: Participant; small?: boolean }) {
  const speaking = useIsSpeaking(participant);
  const muted = useIsMuted({ participant, source: Track.Source.Microphone });
  const { attributes } = useParticipantAttributes({ participant });
  const { metadata } = useParticipantInfo({ participant });
  const host = parseParticipantMeta(metadata).role === "host";
  const name = participant.name || participant.identity;
  const hand = attributes?.hand === "1";

  if (small) {
    return (
      <div className="flex w-20 shrink-0 flex-col items-center gap-1" data-testid="speaker-tile">
        <div className={`grid h-12 w-12 place-items-center rounded-full text-sm font-semibold text-white ${speaking ? "speaking" : ""}`} style={{ background: avatarColor(participant.identity) }}>
          {initials(name)}
        </div>
        <p className="w-full truncate text-center text-[11px] text-slate-300">{name}</p>
      </div>
    );
  }

  return (
    <div
      className={`relative flex aspect-[4/3] flex-col items-center justify-center gap-3 rounded-2xl border bg-surface-2 p-4 transition ${
        speaking ? "border-brand-500/60" : "border-white/5"
      }`}
      data-testid="speaker-tile"
    >
      {hand && (
        <span className="absolute left-3 top-3 grid h-7 w-7 place-items-center rounded-full bg-amber-400 text-surface-0" aria-label="El kaldırdı">
          <Hand size={14} />
        </span>
      )}
      {host && (
        <span className="absolute right-3 top-3 grid h-6 w-6 place-items-center rounded-full bg-brand-600/20 text-brand-400" title="Moderatör">
          <Shield size={12} />
        </span>
      )}
      <div
        className={`grid h-16 w-16 place-items-center rounded-full text-xl font-semibold text-white sm:h-20 sm:w-20 sm:text-2xl ${speaking ? "speaking" : ""}`}
        style={{ background: avatarColor(participant.identity) }}
      >
        {initials(name)}
      </div>
      <p className="flex max-w-full items-center gap-1.5 truncate text-sm text-slate-200">
        {muted && <MicOff size={14} className="shrink-0 text-red-400" aria-label="Sessizde" />}
        <span className="truncate">{name}</span>
        {participant.isLocal && <span className="text-slate-500">(siz)</span>}
      </p>
    </div>
  );
}
