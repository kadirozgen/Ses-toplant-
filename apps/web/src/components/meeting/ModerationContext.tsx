"use client";
import { createContext, useCallback, useContext, useMemo } from "react";
import { useLocalParticipant, useParticipantInfo, useRoomInfo } from "@livekit/components-react";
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
