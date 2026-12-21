"use client";
import { useRoomContext } from "@livekit/components-react";
import { RoomEvent } from "livekit-client";
import { DoorOpen } from "lucide-react";
import { createContext, useCallback, useContext, useEffect, useState } from "react";
import { useModerationContext } from "./ModerationContext";
import { useToast } from "./Toasts";

type Req = { id: string; name: string };
type LobbyCtx = { lobby: boolean; requests: Req[]; setLobby: (v: boolean) => Promise<void>; decide: (id: string, action: "admit" | "deny") => Promise<void> };
const Ctx = createContext<LobbyCtx | null>(null);
export const useLobby = () => useContext(Ctx);

/** Yalnız moderatörlerde çalışır: bekleyenleri izler */
export function LobbyProvider({ enabled, children }: { enabled: boolean; children: React.ReactNode }) {
  const { token } = useModerationContext();
  const room = useRoomContext();
  const toast = useToast();
  const [lobby, setLobbyState] = useState(false);
  const [requests, setRequests] = useState<Req[]>([]);

  const refresh = useCallback(async () => {
    const res = await fetch("/api/lobby", { headers: { authorization: `Bearer ${token}` } }).catch(() => null);
    if (!res?.ok) return;
    const d = (await res.json()) as { lobby: boolean; requests: Req[] };
    setLobbyState(d.lobby);
    setRequests(d.requests);
  }, [token]);

  useEffect(() => {
    if (!enabled) return;
    refresh();
    const t = setInterval(refresh, 4000);
    const onData = (_p: Uint8Array, _x?: unknown, _k?: unknown, topic?: string) => topic === "lobby" && refresh();
    room.on(RoomEvent.DataReceived, onData);
    return () => {
      clearInterval(t);
      room.off(RoomEvent.DataReceived, onData);
    };
  }, [enabled, refresh, room]);

  const post = useCallback(
    async (body: object) => {
      const res = await fetch("/api/lobby", {
        method: "POST",
        headers: { "content-type": "application/json", authorization: `Bearer ${token}` },
        body: JSON.stringify(body),
      }).catch(() => null);
      if (!res?.ok) toast({ text: "İşlem yapılamadı", tone: "warn" });
      await refresh();
    },
    [token, toast, refresh],
  );

  const value: LobbyCtx = {
    lobby,
    requests,
    setLobby: (v) => post({ action: "set", lobby: v }),
    decide: (id, action) => post({ action, id }),
  };
  return <Ctx.Provider value={enabled ? value : null}>{children}</Ctx.Provider>;
}

/** Moderatöre görünen büyük "girmek istiyor" kartları */
export function LobbyRequests() {
  const l = useLobby();
  if (!l || !l.requests.length) return null;
  const shown = l.requests.slice(0, 3);
  return (
    <div className="pointer-events-none fixed inset-x-0 top-16 z-40 flex flex-col items-center gap-2 px-3" aria-live="assertive">
      {shown.map((r) => (
        <div key={r.id} className="pointer-events-auto flex w-full max-w-md items-center gap-3 rounded-2xl border border-brand-500/40 bg-surface-2 p-4 shadow-2xl" data-testid="lobby-request" data-name={r.name}>
          <span className="grid h-11 w-11 shrink-0 place-items-center rounded-full bg-brand-600/20 text-brand-400"><DoorOpen size={22} /></span>
          <p className="min-w-0 flex-1 text-base text-white">
            <b className="block truncate">{r.name}</b> girmek istiyor
          </p>
          <button className="rounded-xl bg-brand-600 px-4 py-2.5 font-semibold text-white hover:bg-brand-500" onClick={() => l.decide(r.id, "admit")} data-testid="lobby-admit">Kabul et</button>
          <button className="rounded-xl bg-surface-3 px-3 py-2.5 font-semibold text-slate-200 hover:bg-white/10" onClick={() => l.decide(r.id, "deny")} data-testid="lobby-deny">Reddet</button>
        </div>
      ))}
      {l.requests.length > 1 && (
        <button className="pointer-events-auto rounded-full bg-brand-600 px-5 py-2 text-sm font-semibold text-white shadow-xl" onClick={() => l.decide("all", "admit")}>
          Hepsini kabul et ({l.requests.length})
        </button>
      )}
    </div>
  );
}
