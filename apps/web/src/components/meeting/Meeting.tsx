"use client";
import "@livekit/components-styles";
import { LiveKitRoom } from "@livekit/components-react";
import { DisconnectReason, type RoomOptions } from "livekit-client";
import Link from "next/link";
import { useEffect, useMemo, useState } from "react";
import { JOIN_ERROR_MESSAGES, type JoinErrorResponse, type JoinResponse } from "@kobi/shared";
import { Logo } from "@/components/Logo";
import { MeetingRoom } from "./MeetingRoom";
import { ModerationProvider } from "./ModerationContext";
import { PreJoin } from "./PreJoin";
import { ToastProvider } from "./Toasts";

type Phase =
  | { kind: "prejoin" }
  | { kind: "joining" }
  | { kind: "in"; join: JoinResponse }
  | { kind: "left"; reason?: DisconnectReason; timeUp?: boolean };

const NAME_KEY = "toplanti:name";
const MIC_KEY = "toplanti:mic";

export function Meeting({ code: initialCode, title, defaultName, signedIn }: { code: string; title: string; defaultName: string; signedIn: boolean }) {
  const [phase, setPhase] = useState<Phase>({ kind: "prejoin" });
  const [code, setCode] = useState(initialCode);
  const [name, setName] = useState(defaultName);
  const [deviceId, setDeviceId] = useState("");
  const [joinMuted, setJoinMuted] = useState(false);
  const [error, setError] = useState("");
  const [micError, setMicError] = useState("");

  useEffect(() => {
    if (!defaultName) setName((current) => current || (localStorage.getItem(NAME_KEY) ?? ""));
    setDeviceId(localStorage.getItem(MIC_KEY) ?? "");
  }, [defaultName]);

  const roomOptions = useMemo<RoomOptions>(
    () => ({
      adaptiveStream: true,
      dynacast: true,
      audioCaptureDefaults: { echoCancellation: true, noiseSuppression: true, autoGainControl: true, deviceId: deviceId || undefined },
    }),
    [deviceId],
  );

  async function join() {
    setError("");
    setMicError("");
    setPhase({ kind: "joining" });
    localStorage.setItem(NAME_KEY, name.trim());
    localStorage.setItem(MIC_KEY, deviceId);
    const res = await fetch(`/api/rooms/${code}/join`, {
      method: "POST",
      headers: { "content-type": "application/json" },
      body: JSON.stringify({ name: name.trim() }),
    }).catch(() => null);
    if (!res) {
      setError("Sunucuya ulaşılamadı. İnternet bağlantınızı kontrol edin.");
      return setPhase({ kind: "prejoin" });
    }
    const data = (await res.json()) as JoinResponse | JoinErrorResponse;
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
        audio={!joinMuted && !j.muteOnEntry}
        video={false}
        options={roomOptions}
        onMediaDeviceFailure={() => setMicError("Mikrofona erişilemedi. Tarayıcı izinlerini kontrol edin; yine de dinleyebilirsiniz.")}
        onDisconnected={(reason) => setPhase((p) => (p.kind === "in" ? { kind: "left", reason } : p))}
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
      <p className="mt-1 text-sm text-slate-600">Kamera kullanılmaz, yalnızca ses ve ekran paylaşımı.</p>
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
        <PreJoin deviceId={deviceId} onDeviceChange={setDeviceId} muted={joinMuted} onMutedChange={setJoinMuted} />
        {error && <p className="rounded-lg bg-red-50 px-3 py-2 text-sm text-red-700" role="alert">{error}</p>}
        <button className="btn-primary w-full py-3 text-base" type="submit" disabled={phase.kind === "joining" || !name.trim()}>
          {phase.kind === "joining" ? "Bağlanıyor…" : "Katıl"}
        </button>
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
