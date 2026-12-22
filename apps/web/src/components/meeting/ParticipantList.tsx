"use client";
import { ConnectionQualityIndicator, useIsMuted, useIsSpeaking, useParticipantAttributes, useParticipantInfo, useParticipants } from "@livekit/components-react";
import { Track, type Participant } from "livekit-client";
import { Hand, MicOff, MonitorUp, MoreVertical, Shield } from "lucide-react";
import { parseParticipantMeta } from "@kobi/shared";
import { useModerate, useMyRole, useRoomSettings } from "./ModerationContext";
import { Menu, MenuItem, MenuSeparator } from "./Menu";
import { useToast } from "./Toasts";
import { avatarColor, initials } from "./util";

/** El kaldıranlar en üstte, sonra moderatörler, sonra diğerleri */
function useSortedParticipants() {
  const participants = useParticipants();
  const score = (p: Participant) => (p.attributes?.hand === "1" ? 0 : parseParticipantMeta(p.metadata).role === "host" ? 1 : 2);
  return [...participants].sort((a, b) => score(a) - score(b) || (a.name ?? "").localeCompare(b.name ?? "", "tr"));
}

export function ParticipantList() {
  const participants = useSortedParticipants();
  const { isHost } = useMyRole();
  const moderate = useModerate();
  const toast = useToast();
  const hands = participants.filter((p) => p.attributes?.hand === "1").length;
  return (
    <div>
      {isHost && hands > 1 && (
        <div className="flex items-center justify-between border-b border-line px-4 py-2 text-xs text-slate-400">
          {hands} kişi söz istiyor
          <button
            className="rounded px-2 py-1 text-brand-400 hover:bg-white/5"
            onClick={async () => {
              const e = await moderate({ action: "lower_all_hands" });
              if (e) toast({ text: e, tone: "warn" });
            }}
          >
            Tüm elleri indir
          </button>
        </div>
      )}
      <ul className="divide-y divide-line/60" data-testid="participant-list">
        {participants.map((p) => (
          <Row key={p.identity} participant={p} canModerate={isHost} />
        ))}
      </ul>
    </div>
  );
}

function Row({ participant, canModerate }: { participant: Participant; canModerate: boolean }) {
  const speaking = useIsSpeaking(participant);
  const micMuted = useIsMuted({ participant, source: Track.Source.Microphone });
  const { metadata } = useParticipantInfo({ participant });
  const { attributes } = useParticipantAttributes({ participant });
  const sharing = !!participant.getTrackPublication(Track.Source.ScreenShare);
  const camMuted = useIsMuted({ participant, source: Track.Source.Camera });
  const cameraOn = !!participant.getTrackPublication(Track.Source.Camera) && !camMuted;
  const name = participant.name || participant.identity;
  const meta = parseParticipantMeta(metadata);
  const settings = useRoomSettings();
  const moderate = useModerate();
  const toast = useToast();
  const hand = attributes?.hand === "1";

  const run = async (a: Parameters<typeof moderate>[0], done?: string) => {
    const err = await moderate(a);
    toast(err ? { text: err, tone: "warn" } : { text: done ?? "Yapıldı" });
  };

  return (
    <li className="group flex items-center gap-3 px-4 py-2.5" data-testid="participant-row" data-name={name}>
      <div
        className={`grid h-9 w-9 shrink-0 place-items-center rounded-full text-sm font-semibold text-white ${speaking ? "speaking" : ""}`}
        style={{ background: avatarColor(participant.identity) }}
      >
        {initials(name)}
      </div>
      <div className="min-w-0 flex-1">
        <p className="flex items-center gap-1.5 truncate text-sm">
          {hand && <Hand size={14} className="shrink-0 text-amber-400" data-testid="hand-raised" aria-label="El kaldırdı" />}
          <span className="truncate">{name}</span>
          {participant.isLocal && <span className="text-slate-500">(siz)</span>}
        </p>
        <p className="flex items-center gap-1.5 text-xs text-slate-400">
          {meta.role === "host" ? (
            <span className="inline-flex items-center gap-1 text-brand-400"><Shield size={11} /> Moderatör</span>
          ) : (
            <span>{settings.voiceOnly ? (meta.speak ? "Konuşmacı" : "Dinleyici") : `Misafir${settings.audioLock && meta.speak ? " · söz verildi" : ""}`}</span>
          )}
          {sharing && <span className="inline-flex items-center gap-1"><MonitorUp size={11} /> paylaşıyor</span>}
        </p>
      </div>
      {canModerate && !participant.isLocal && meta.role === "guest" && settings.voiceOnly && (hand || meta.speak) && (
        <button
          type="button"
          className={`shrink-0 rounded-lg px-2.5 py-2 text-sm font-semibold text-white ${meta.speak ? "bg-surface-3 hover:bg-white/10" : "bg-brand-600 hover:bg-brand-500"}`}
          data-testid={meta.speak ? "quick-revoke" : "quick-speak"}
          onClick={() => run({ action: meta.speak ? "revoke_speak" : "allow_speak", identity: participant.identity }, meta.speak ? "Söz geri alındı" : `${name} konuşabilir`)}
        >
          {meta.speak ? "Sözü al" : "Söz ver"}
        </button>
      )}
      <ConnectionQualityIndicator participant={participant} className="h-4 w-4 opacity-70" />
      {micMuted && <MicOff size={16} className="text-red-400" data-testid="muted" aria-label="Sessizde" />}
      {canModerate && !participant.isLocal && (
        <Menu
          label={`${name} için işlemler`}
          testId="participant-menu"
          trigger={<span className="flex h-9 items-center gap-1 rounded-lg bg-surface-3 px-2.5 text-sm font-medium text-slate-200 hover:bg-white/10"><MoreVertical size={16} />Yönet</span>}
        >
          {(close) => (
            <>
              {!micMuted && <MenuItem testId="act-mute" onClick={() => { close(); run({ action: "mute", identity: participant.identity }, `${name} sessize alındı`); }}>Sesini kapat</MenuItem>}
              {(settings.voiceOnly || settings.audioLock) && meta.role === "guest" && !meta.speak && (
                <MenuItem testId="act-allow-speak" onClick={() => { close(); run({ action: "allow_speak", identity: participant.identity }, `${name} konuşabilir`); }}>Söz ver</MenuItem>
              )}
              {(settings.voiceOnly || settings.audioLock) && meta.role === "guest" && meta.speak && (
                <MenuItem onClick={() => { close(); run({ action: "revoke_speak", identity: participant.identity }, "Söz geri alındı"); }}>Sözü geri al</MenuItem>
              )}
              {hand && <MenuItem onClick={() => { close(); run({ action: "lower_hand", identity: participant.identity }, "El indirildi"); }}>Elini indir</MenuItem>}
              {cameraOn && <MenuItem testId="act-camera-off" onClick={() => { close(); run({ action: "camera_off", identity: participant.identity }, `${name} kamerası kapatıldı`); }}>Kamerasını kapat</MenuItem>}
              {sharing && <MenuItem testId="act-stop-screen" onClick={() => { close(); run({ action: "stop_screen", identity: participant.identity }, "Paylaşım durduruldu"); }}>Ekran paylaşımını durdur</MenuItem>}
              <MenuSeparator />
              {meta.role === "guest" ? (
                <MenuItem testId="act-promote" onClick={() => { close(); run({ action: "promote", identity: participant.identity }, `${name} artık moderatör`); }}>Moderatör yap</MenuItem>
              ) : (
                <MenuItem testId="act-demote" onClick={() => { close(); run({ action: "demote", identity: participant.identity }, "Moderatörlük kaldırıldı"); }}>Moderatörlükten çıkar</MenuItem>
              )}
              <MenuSeparator />
              <MenuItem danger testId="act-remove" onClick={() => { close(); if (window.confirm(`${name} toplantıdan çıkarılsın mı?`)) run({ action: "remove", identity: participant.identity }, `${name} çıkarıldı`); }}>
                Toplantıdan çıkar
              </MenuItem>
            </>
          )}
        </Menu>
      )}
    </li>
  );
}
