"use client";
import { useRoomContext } from "@livekit/components-react";
import { RoomEvent } from "livekit-client";
import { LOBBY_MESSAGE_MAX, type LobbyMessage } from "@kobi/shared";
import { DoorOpen, UserCheck } from "lucide-react";
import { createContext, useCallback, useContext, useEffect, useState } from "react";
import { useModerationContext } from "./ModerationContext";
import { useToast } from "./Toasts";

type Req = { id: string; name: string; reference: string | null; messages: LobbyMessage[] };
type LobbyCtx = {
  lobby: boolean;
  requests: Req[];
  setLobby: (v: boolean) => Promise<void>;
  decide: (id: string, action: "admit" | "deny") => Promise<void>;
  ask: (id: string, text: string) => Promise<boolean>;
};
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
      return !!res?.ok;
    },
    [token, toast, refresh],
  );

  const value: LobbyCtx = {
    lobby,
    requests,
    setLobby: async (v) => void (await post({ action: "set", lobby: v })),
    decide: async (id, action) => void (await post({ action, id })),
    ask: (id, text) => post({ action: "ask", id, text }),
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
        <LobbyCard key={r.id} r={r} l={l} />
      ))}
      {l.requests.length > 1 && (
        <button className="pointer-events-auto rounded-full bg-brand-600 px-5 py-2 text-sm font-semibold text-white shadow-xl" onClick={() => l.decide("all", "admit")}>
          Hepsini kabul et ({l.requests.length})
        </button>
      )}
    </div>
  );
}

function LobbyCard({ r, l }: { r: Req; l: LobbyCtx }) {
  const [text, setText] = useState("");
  const [open, setOpen] = useState(false);
  const chatting = open || r.messages.length > 0;
  return (
    <div className="pointer-events-auto w-full max-w-md rounded-2xl border border-brand-500/40 bg-surface-2 p-4 shadow-2xl" data-testid="lobby-request" data-name={r.name}>
      <div className="flex items-center gap-3">
        <span className="grid h-11 w-11 shrink-0 place-items-center rounded-full bg-brand-600/20 text-brand-400"><DoorOpen size={22} /></span>
        <div className="min-w-0 flex-1 text-base text-white">
          <p><b className="block truncate">{r.name}</b> girmek istiyor</p>
          {r.reference && (
            <p className="mt-0.5 flex items-center gap-1 truncate text-sm text-brand-300" data-testid="lobby-reference">
              <UserCheck size={15} className="shrink-0" /> Referans: {r.reference}
            </p>
          )}
        </div>
      </div>
      {chatting && (
        <div className="mt-3 rounded-xl bg-black/20 p-2" data-testid="lobby-host-chat">
          {r.messages.length > 0 && (
            <ul className="mb-2 max-h-36 space-y-1.5 overflow-y-auto">
              {r.messages.map((m, i) => (
                <li key={i} className={m.from === "host" ? "text-right" : "text-left"} data-testid={m.from === "host" ? "lobby-q" : "lobby-a"}>
                  <span className={`inline-block max-w-[85%] rounded-xl px-2.5 py-1.5 text-sm ${m.from === "host" ? "bg-brand-600 text-white" : "bg-surface-3 text-slate-100"}`}>
                    <b className="block text-[11px] opacity-70">{m.from === "host" ? "Siz" : r.name}</b>
                    {m.text}
                  </span>
                </li>
              ))}
            </ul>
          )}
          <form
            className="flex gap-2"
            onSubmit={async (e) => {
              e.preventDefault();
              const t = text.trim();
              if (t && (await l.ask(r.id, t))) setText("");
            }}
          >
            <input
              className="min-w-0 flex-1 rounded-lg border border-white/10 bg-surface-3 px-3 py-2 text-sm text-white placeholder:text-slate-400"
              value={text}
              onChange={(e) => setText(e.target.value)}
              maxLength={LOBBY_MESSAGE_MAX}
              placeholder="Sorunuzu yazın"
              aria-label="Sorunuzu yazın"
              autoFocus={open}
              data-testid="lobby-ask"
            />
            <button className="rounded-lg bg-brand-600 px-3 py-2 text-sm font-semibold text-white hover:bg-brand-500" type="submit" data-testid="lobby-ask-send">Sor</button>
          </form>
        </div>
      )}
      <div className="mt-3 flex gap-2">
        <button className="flex-1 rounded-xl bg-brand-600 px-4 py-2.5 font-semibold text-white hover:bg-brand-500" onClick={() => l.decide(r.id, "admit")} data-testid="lobby-admit">Kabul et</button>
        {!chatting && (
          <button className="rounded-xl bg-surface-3 px-3 py-2.5 font-semibold text-slate-200 hover:bg-white/10" onClick={() => setOpen(true)} data-testid="lobby-open-chat">Soru sor</button>
        )}
        <button className="rounded-xl bg-surface-3 px-3 py-2.5 font-semibold text-slate-200 hover:bg-white/10" onClick={() => l.decide(r.id, "deny")} data-testid="lobby-deny">Reddet</button>
      </div>
    </div>
  );
}
