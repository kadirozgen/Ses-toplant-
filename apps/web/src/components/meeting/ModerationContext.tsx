"use client";
import { createContext, useCallback, useContext, useEffect, useMemo, useState } from "react";
import { useLocalParticipant, useParticipantInfo, useRoomContext, useRoomInfo } from "@livekit/components-react";
import { RoomEvent } from "livekit-client";
import { parseParticipantMeta, parseRoomSettings, type ModerationAction, type RoomSettings } from "@kobi/shared";

interface Ctx {
  token: string;
  code: string;
  setCode: (c: string) => void;
}

const ModCtx = createContext<Ctx | null>(null);

export function ModerationProvider({ token, code, setCode, children }: Ctx & { children: React.ReactNode }) {
  const value = useMemo(() => ({ token, code, setCode }), [token, code, setCode]);
  return <ModCtx.Provider value={value}>{children}</ModCtx.Provider>;
}

export function useModerationContext() {
  const c = useContext(ModCtx);
  if (!c) throw new Error("ModerationProvider eksik");
  return c;
}

/** Yerel katılımcının canlı rolü ve oda ayarları */
export function useMyRole() {
  const { localParticipant } = useLocalParticipant();
  const { metadata } = useParticipantInfo({ participant: localParticipant });
  const meta = parseParticipantMeta(metadata);
  return { isHost: meta.role === "host", meta };
}

export function useRoomSettings(): RoomSettings {
  const { metadata } = useRoomInfo();
  return parseRoomSettings(metadata);
}

/** Moderatör işlemi gönderir; hata mesajını döndürür */
export function useModerate() {
  const { token } = useModerationContext();
  return useCallback(
    async (action: ModerationAction): Promise<string | null> => {
      const res = await fetch("/api/moderate", {
        method: "POST",
        headers: { "content-type": "application/json", authorization: `Bearer ${token}` },
        body: JSON.stringify(action),
      }).catch(() => null);
      if (!res) return "Sunucuya ulaşılamadı";
      if (res.ok) return null;
      const d = (await res.json().catch(() => ({}))) as { error?: string };
      return d.error ?? "İşlem başarısız";
    },
    [token],
  );
}

/** Toplantı kaydediliyor mu (herkes görür) */
export function useIsRecording() {
  const room = useRoomContext();
  const [rec, setRec] = useState(room.isRecording);
  useEffect(() => {
    setRec(room.isRecording);
    const on = (v: boolean) => setRec(v);
    room.on(RoomEvent.RecordingStatusChanged, on);
    return () => {
      room.off(RoomEvent.RecordingStatusChanged, on);
    };
  }, [room]);
  return rec;
}

/** Kaydı başlat/durdur (yalnız moderatör; sunucu da denetler) */
export function useRecordingAction() {
  const { token } = useModerationContext();
  return useCallback(
    async (action: "start" | "stop"): Promise<string | null> => {
      const res = await fetch("/api/recording", {
        method: "POST",
        headers: { "content-type": "application/json", authorization: `Bearer ${token}` },
        body: JSON.stringify({ action }),
      }).catch(() => null);
      if (!res) return "Sunucuya ulaşılamadı";
      if (res.ok) return null;
      const d = (await res.json().catch(() => ({}))) as { error?: string };
      return d.error ?? "İşlem başarısız";
    },
    [token],
  );
}
