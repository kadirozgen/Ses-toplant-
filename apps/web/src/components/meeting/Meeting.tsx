"use client";
import "@livekit/components-styles";
import { LiveKitRoom } from "@livekit/components-react";
import { DisconnectReason, VideoPresets, type RoomOptions } from "livekit-client";
import Link from "next/link";
import { useEffect, useMemo, useRef, useState } from "react";
import {
  JOIN_ERROR_MESSAGES,
  LOBBY_MESSAGE_MAX,
  LOBBY_MESSAGES_LIMIT,
  type JoinErrorResponse,
  type JoinResponse,
  type LobbyMessage,
  type LobbyStatusResponse,
} from "@kobi/shared";
import { Logo } from "@/components/Logo";
import { MeetingRoom } from "./MeetingRoom";
import { ModerationProvider } from "./ModerationContext";
import { PreJoin } from "./PreJoin";
import { ToastProvider } from "./Toasts";

type Phase =
  | { kind: "prejoin" }
  | { kind: "joining" }
  | { kind: "waiting"; requestId: string; secret: string }
  | { kind: "in"; join: JoinResponse }
  | { kind: "left"; reason?: DisconnectReason; timeUp?: boolean };

const NAME_KEY = "toplanti:name";
const MIC_KEY = "toplanti:mic";
const PASS_KEY = "toplanti:passes";

function readPasses(): string[] {
  try {
    const v = JSON.parse(localStorage.getItem(PASS_KEY) ?? "[]");
    return Array.isArray(v) ? v.filter((x) => typeof x === "string").slice(-20) : [];
  } catch {
    return [];
  }
}

const inKey = (code: string) => `toplanti:in:${code}`;

export function Meeting({
  code: initialCode,
  title,
  defaultName,
  signedIn,
  askReference = false,
}: {
  code: string;
  title: string;
  defaultName: string;
  signedIn: boolean;
  askReference?: boolean;
}) {
  const [phase, setPhase] = useState<Phase>({ kind: "prejoin" });
  const [code, setCode] = useState(initialCode);
  const [name, setName] = useState(defaultName);
  const [reference, setReference] = useState("");
  const [lobbyMessages, setLobbyMessages] = useState<LobbyMessage[]>([]);
  const [deviceId, setDeviceId] = useState("");
  const [joinMuted, setJoinMuted] = useState(false);
  const [error, setError] = useState("");
  const [micError, setMicError] = useState("");
  // Sayfa yenilenince aynı toplantıya dönülür (yalnız bu sekmede). Mikrofon güvenlik için kapalı başlar.
  const [rejoined, setRejoined] = useState(false);
  const unloading = useRef(false);
  const autoJoinDone = useRef(false);

  useEffect(() => {
    if (!defaultName) setName((current) => current || (localStorage.getItem(NAME_KEY) ?? ""));
    setDeviceId(localStorage.getItem(MIC_KEY) ?? "");
  }, [defaultName]);

  useEffect(() => {
    // Yenileme sırasındaki bağlantı kopması "toplantıdan ayrıldım" sayılmasın
    const hide = () => (unloading.current = true);
    const show = () => (unloading.current = false);
    window.addEventListener("beforeunload", hide);
    window.addEventListener("pagehide", hide);
    window.addEventListener("pageshow", show);
    if (!autoJoinDone.current) {
      autoJoinDone.current = true;
      const saved = sessionStorage.getItem(inKey(initialCode));
      if (saved) {
        setName(saved);
        setRejoined(true);
        join(saved);
      }
    }
    return () => {
      window.removeEventListener("beforeunload", hide);
      window.removeEventListener("pagehide", hide);
      window.removeEventListener("pageshow", show);
    };
    // yalnız sayfa ilk açıldığında
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  useEffect(() => {
    if (unloading.current) return;
    if (phase.kind === "in") sessionStorage.setItem(inKey(code), name.trim());
    else if (phase.kind === "left") sessionStorage.removeItem(inKey(code));
  }, [phase, code, name]);

  const roomOptions = useMemo<RoomOptions>(
    () => ({
      adaptiveStream: true,
      dynacast: true,
      audioCaptureDefaults: { echoCancellation: true, noiseSuppression: true, autoGainControl: true, deviceId: deviceId || undefined },
      // Kamera: 540p yeterli ve bağlantıyı yormaz
      videoCaptureDefaults: { resolution: VideoPresets.h540.resolution },
      publishDefaults: { simulcast: true },
    }),
    [deviceId],
  );

  // Bekleme salonu: moderatör kabul edene kadar 2 saniyede bir sor
  useEffect(() => {
    if (phase.kind !== "waiting") return;
    let stop = false;
    const tick = async () => {
      if (stop) return;
      const res = await fetch(`/api/lobby/${phase.requestId}?s=${encodeURIComponent(phase.secret)}`).catch(() => null);
      const data = res ? ((await res.json().catch(() => null)) as LobbyStatusResponse | JoinErrorResponse | null) : null;
      if (stop) return;
      if (data && "status" in data) {
        if (data.status === "pending") setLobbyMessages(data.messages ?? []);
        if (data.status === "admitted") {
          if (data.pass) localStorage.setItem(PASS_KEY, JSON.stringify([...readPasses(), data.pass].slice(-20)));
          return setPhase({ kind: "in", join: data.join });
        }
        if (data.status === "denied") {
          setError(JOIN_ERROR_MESSAGES.denied);
          return setPhase({ kind: "prejoin" });
        }
        if (data.status === "expired") {
          setError("Bekleme süresi doldu. Tekrar katılmayı deneyin.");
          return setPhase({ kind: "prejoin" });
        }
      } else if (data && "code" in data) {
        setError(JOIN_ERROR_MESSAGES[data.code] ?? "Katılım başarısız.");
        return setPhase({ kind: "prejoin" });
      }
      setTimeout(tick, 2000);
    };
    const t = setTimeout(tick, 1500);
    return () => {
      stop = true;
      clearTimeout(t);
    };
  }, [phase]);

  async function join(as = name) {
    setError("");
    setMicError("");
    setPhase({ kind: "joining" });
    localStorage.setItem(NAME_KEY, as.trim());
    if (deviceId) localStorage.setItem(MIC_KEY, deviceId);
    const res = await fetch(`/api/rooms/${code}/join`, {
      method: "POST",
      headers: { "content-type": "application/json" },
      body: JSON.stringify({ name: as.trim(), reference: askReference ? reference.trim() || undefined : undefined, passes: readPasses() }),
    }).catch(() => null);
    if (!res) {
      setError("Sunucuya ulaşılamadı. İnternet bağlantınızı kontrol edin.");
      return setPhase({ kind: "prejoin" });
    }
    const data = (await res.json()) as JoinResponse | JoinErrorResponse;
    if ("code" in data && data.code === "lobby" && data.requestId && data.secret) {
      setLobbyMessages([]);
      return setPhase({ kind: "waiting", requestId: data.requestId, secret: data.secret });
    }
    if (!res.ok || "error" in data) {
      setError(JOIN_ERROR_MESSAGES[(data as JoinErrorResponse).code] ?? "Katılım başarısız.");
      return setPhase({ kind: "prejoin" });
    }
    setPhase({ kind: "in", join: data });
  }

  if (phase.kind === "in") {
    const { join: j } = phase;
    return (
      <LiveKitRoom
        serverUrl={j.serverUrl}
        token={j.token}
        connect
        audio={!rejoined && !joinMuted && !j.muteOnEntry}
        video={false}
        options={roomOptions}
        onMediaDeviceFailure={() => setMicError("Mikrofona erişilemedi. Tarayıcı izinlerini kontrol edin; yine de dinleyebilirsiniz.")}
        onDisconnected={(reason) => {
          if (unloading.current) return;
          setRejoined(false);
          setPhase((p) => (p.kind === "in" ? { kind: "left", reason } : p));
        }}
        className="h-dvh"
        data-lk-theme="default"
      >
        <ToastProvider>
          <ModerationProvider token={j.token} code={code} setCode={setCode}>
            <MeetingRoom title={j.roomTitle} endsAt={j.endsAt} micError={micError} onTimeUp={() => setPhase({ kind: "left", timeUp: true })} />
          </ModerationProvider>
        </ToastProvider>
      </LiveKitRoom>
    );
  }

  if (phase.kind === "waiting") {
    return (
      <Shell title={title}>
        <div className="py-6 text-center" data-testid="lobby-waiting">
          <span className="mx-auto block h-14 w-14 animate-spin rounded-full border-4 border-brand-100 border-t-brand-600" aria-hidden />
          <h1 className="mt-6 text-2xl font-bold">Moderatör sizi birazdan içeri alacak</h1>
          <p className="mt-2 text-lg text-slate-600">Lütfen bu sayfayı kapatmayın.</p>
        </div>
        <LobbyChat
          messages={lobbyMessages}
          onSend={async (text) => {
            const res = await fetch(`/api/lobby/${phase.requestId}?s=${encodeURIComponent(phase.secret)}`, {
              method: "POST",
              headers: { "content-type": "application/json" },
              body: JSON.stringify({ text }),
            }).catch(() => null);
            if (!res?.ok) return false;
            setLobbyMessages((m) => [...m, { from: "guest", text, at: Date.now() }]);
            return true;
          }}
        />
        <div className="mt-6 text-center">
          <button className="btn-secondary" onClick={() => setPhase({ kind: "prejoin" })}>Vazgeç</button>
        </div>
      </Shell>
    );
  }

  if (phase.kind === "left") {
    const msg = phase.timeUp
      ? "Toplantı süresi doldu. Ücretsiz planda toplantılar 60 dakika sürer."
      : phase.reason === DisconnectReason.PARTICIPANT_REMOVED
        ? "Moderatör sizi toplantıdan çıkardı."
        : phase.reason === DisconnectReason.ROOM_DELETED
          ? "Toplantı sona erdi."
          : "Toplantıdan ayrıldınız.";
    return (
      <Shell title={title}>
        <h1 className="text-xl font-bold" data-testid="left-message">{msg}</h1>
        <div className="mt-6 flex gap-2">
          <button className="btn-primary" onClick={() => setPhase({ kind: "prejoin" })}>Tekrar katıl</button>
          <Link className="btn-secondary" href={signedIn ? "/panel" : "/"}>Ana sayfa</Link>
        </div>
      </Shell>
    );
  }

  return (
    <Shell title={title}>
      <h1 className="text-xl font-bold">Toplantıya katıl</h1>
            <form
        className="mt-5 space-y-4"
        onSubmit={(e) => {
          e.preventDefault();
          if (name.trim()) join();
        }}
      >
        <div>
          <label className="label" htmlFor="display-name">Adınız</label>
          <input
            id="display-name"
            className="input"
            value={name}
            onChange={(e) => setName(e.target.value)}
            maxLength={50}
            required
            placeholder="Diğer katılımcılar bu adı görür"
            autoFocus
          />
        </div>
        {askReference && (
          <div>
            <label className="label" htmlFor="reference-name">Kimin referansıyla geliyorsunuz? (isteğe bağlı)</label>
            <input
              id="reference-name"
              className="input"
              value={reference}
              onChange={(e) => setReference(e.target.value)}
              maxLength={60}
              placeholder="Örnek: Ahmet Yılmaz"
            />
            <p className="mt-1 text-sm text-slate-500">Moderatör bu adı görür ve sizi içeri alır.</p>
          </div>
        )}
        <PreJoin deviceId={deviceId} onDeviceChange={setDeviceId} muted={joinMuted} onMutedChange={setJoinMuted} />
        {error && <p className="rounded-lg bg-red-50 px-3 py-2 text-sm text-red-700" role="alert">{error}</p>}
        <button className="btn-primary w-full py-3 text-base" type="submit" disabled={phase.kind === "joining" || !name.trim()}>
          {phase.kind === "joining" ? "Bağlanıyor…" : "Katıl"}
        </button>
        <p className="text-center text-sm text-slate-500">
          Toplantı moderatör tarafından kaydedilebilir; kayıt başlarsa size gösterilir. Veriler Almanya&apos;daki sunucularda işlenir.{" "}
          <Link href="/gizlilik" target="_blank" className="underline">Aydınlatma metni</Link>
        </p>
      </form>
    </Shell>
  );
}

function Shell({ title, children }: { title: string; children: React.ReactNode }) {
  return (
    <main className="min-h-dvh bg-surface-0 bg-[radial-gradient(ellipse_at_top,rgba(18,163,127,0.18),transparent_60%)] px-5 py-8">
      <div className="mx-auto max-w-md">
        <Logo dark />
        <p className="mt-8 text-sm text-slate-400">{title}</p>
        <div className="card mt-2 rounded-2xl p-6 shadow-2xl">{children}</div>
      </div>
    </main>
  );
}

/** Bekleme salonu: girmeden önce moderatörle kısa yazışma */
function LobbyChat({ messages, onSend }: { messages: LobbyMessage[]; onSend: (text: string) => Promise<boolean> }) {
  const [text, setText] = useState("");
  const [busy, setBusy] = useState(false);
  const [failed, setFailed] = useState(false);
  const full = messages.length >= LOBBY_MESSAGES_LIMIT;
  return (
    <div className="mt-2 rounded-2xl border border-slate-200 bg-slate-50 p-4" data-testid="lobby-chat">
      <h2 className="text-base font-semibold">Moderatörle yazışma</h2>
      {messages.length === 0 ? (
        <p className="mt-1 text-sm text-slate-500">Moderatör bir şey sorarsa burada görünür.</p>
      ) : (
        <ul className="mt-3 space-y-2">
          {messages.map((m, i) => (
            <li key={i} className={m.from === "host" ? "text-left" : "text-right"} data-testid={m.from === "host" ? "lobby-host-msg" : "lobby-guest-msg"}>
              <span className={`inline-block max-w-[85%] rounded-2xl px-3 py-2 text-base ${m.from === "host" ? "bg-white text-slate-900 shadow-sm" : "bg-brand-600 text-white"}`}>
                <b className="block text-xs opacity-70">{m.from === "host" ? "Moderatör" : "Siz"}</b>
                {m.text}
              </span>
            </li>
          ))}
        </ul>
      )}
      {!full && (
        <form
          className="mt-3 flex gap-2"
          onSubmit={async (e) => {
            e.preventDefault();
            const t = text.trim();
            if (!t || busy) return;
            setBusy(true);
            const ok = await onSend(t);
            setBusy(false);
            setFailed(!ok);
            if (ok) setText("");
          }}
        >
          <input
            className="input flex-1"
            value={text}
            onChange={(e) => setText(e.target.value)}
            maxLength={LOBBY_MESSAGE_MAX}
            placeholder="Moderatöre yazın"
            aria-label="Moderatöre yazın"
            data-testid="lobby-reply"
          />
          <button className="btn-primary" type="submit" disabled={busy || !text.trim()} data-testid="lobby-reply-send">Gönder</button>
        </form>
      )}
      {failed && <p className="mt-2 text-sm text-red-700">Mesaj gönderilemedi.</p>}
    </div>
  );
}
