"use client";
import { useRoomContext } from "@livekit/components-react";
import { RoomEvent, type Participant, type RemoteParticipant } from "livekit-client";
import { useEffect } from "react";
import { MOD_TOPIC, parseParticipantMeta, type ModMessage } from "@kobi/shared";
import { useToast } from "./Toasts";

/** Toplantı olaylarını bildirime çevirir; moderatör mesajlarını işler. */
export function RoomEvents({ isHost }: { isHost: boolean }) {
  const room = useRoomContext();
  const toast = useToast();

  useEffect(() => {
    const name = (p: Participant) => p.name || p.identity;
    const onJoin = (p: RemoteParticipant) => toast({ text: `${name(p)} katıldı` });
    const onLeave = (p: RemoteParticipant) => toast({ text: `${name(p)} ayrıldı` });
    const onAttr = (changed: Record<string, string>, p: Participant) => {
      if (isHost && !p.isLocal && changed.hand === "1") toast({ text: `✋ ${name(p)} söz istiyor` });
    };
    const onData = (payload: Uint8Array, _p?: RemoteParticipant, _k?: unknown, topic?: string) => {
      if (topic !== MOD_TOPIC) return;
      let msg: ModMessage;
      try {
        msg = JSON.parse(new TextDecoder().decode(payload));
      } catch {
        return;
      }
      if (msg.type === "muted_by_host") toast({ text: "Moderatör mikrofonunuzu kapattı", tone: "warn" });
      if (msg.type === "camera_off_by_host") toast({ text: "Moderatör kameranızı kapattı", tone: "warn" });
      if (msg.type === "promoted") toast({ text: "Artık moderatörsünüz" });
      if (msg.type === "demoted") toast({ text: "Moderatörlüğünüz kaldırıldı", tone: "warn" });
      if (msg.type === "ask_unmute")
        toast({
          text: "Moderatör konuşmanızı istiyor",
          action: { label: "Mikrofonu aç", onClick: () => room.localParticipant.setMicrophoneEnabled(true).catch(() => undefined) },
        });
    };
    const onMeta = (_prev: string | undefined, p: Participant) => {
      if (!p.isLocal) return;
      const m = parseParticipantMeta(p.metadata);
      if (m.role === "guest" && m.speak) toast({ text: "Söz size verildi, mikrofonunuzu açabilirsiniz" });
    };
    room.on(RoomEvent.ParticipantConnected, onJoin);
    room.on(RoomEvent.ParticipantDisconnected, onLeave);
    room.on(RoomEvent.ParticipantAttributesChanged, onAttr);
    room.on(RoomEvent.DataReceived, onData);
    room.on(RoomEvent.ParticipantMetadataChanged, onMeta);
    return () => {
      room.off(RoomEvent.ParticipantConnected, onJoin);
      room.off(RoomEvent.ParticipantDisconnected, onLeave);
      room.off(RoomEvent.ParticipantAttributesChanged, onAttr);
      room.off(RoomEvent.DataReceived, onData);
      room.off(RoomEvent.ParticipantMetadataChanged, onMeta);
    };
  }, [room, toast, isHost]);

  // Kayıt başlayınca/bitince herkese haber ver (KVKK: katılımcı bilgilendirilmeli)
  useEffect(() => {
    const on = (rec: boolean) => toast({ text: rec ? "🔴 Bu toplantı kaydediliyor" : "Kayıt durdu", tone: rec ? "warn" : undefined });
    room.on(RoomEvent.RecordingStatusChanged, on);
    return () => {
      room.off(RoomEvent.RecordingStatusChanged, on);
    };
  }, [room, toast]);

  // Toplantı sürerken ekran kararmasın (destekleyen tarayıcılarda)
  useEffect(() => {
    let lock: { release: () => Promise<void> } | null = null;
    const nav = navigator as Navigator & { wakeLock?: { request: (t: "screen") => Promise<{ release: () => Promise<void> }> } };
    const get = () => nav.wakeLock?.request("screen").then((l) => (lock = l)).catch(() => undefined);
    get();
    const onVis = () => document.visibilityState === "visible" && get();
    document.addEventListener("visibilitychange", onVis);
    return () => {
      document.removeEventListener("visibilitychange", onVis);
      lock?.release().catch(() => undefined);
    };
  }, []);

  return null;
}
