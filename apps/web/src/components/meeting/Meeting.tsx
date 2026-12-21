"use client";
import "@livekit/components-styles";
import { LiveKitRoom } from "@livekit/components-react";
import { DisconnectReason, type RoomOptions } from "livekit-client";
import Link from "next/link";
import { useEffect, useMemo, useState } from "react";
import { JOIN_ERROR_MESSAGES, type JoinErrorResponse, type JoinResponse } from "@kobi/shared";
import { Logo } from "@/components/Logo";
import { MeetingRoom } from "./MeetingRoom";

type Phase =
  | { kind: "prejoin" }
  | { kind: "joining" }
  | { kind: "in"; join: JoinResponse }
  | { kind: "left"; reason?: DisconnectReason; timeUp?: boolean };

const NAME_KEY = "toplanti:name";

export function Meeting({
  code,
  title,
  defaultName,
  signedIn,
  moderatorKey,
}: {
  code: string;
  title: string;
  defaultName: string;
  signedIn: boolean;
  moderatorKey?: string;
}) {
  const [phase, setPhase] = useState<Phase>({ kind: "prejoin" });
  const [name, setName] = useState(defaultName);
  const [error, setError] = useState("");
  const [micError, setMicError] = useState("");

  useEffect(() => {
    if (!defaultName) setName(localStorage.getItem(NAME_KEY) ?? "");
  }, [defaultName]);

  const roomOptions = useMemo<RoomOptions>(
    () => ({
      adaptiveStream: true,
      dynacast: true,
      audioCaptureDefaults: { echoCancellation: true, noiseSuppression: true, autoGainControl: true },
    }),
    [],
  );

  async function join() {
    setError("");
    setMicError("");
    setPhase({ kind: "joining" });
    localStorage.setItem(NAME_KEY, name.trim());
    const res = await fetch(`/api/rooms/${code}/join`, {
      method: "POST",
      headers: { "content-type": "application/json" },
      body: JSON.stringify({ name: name.trim(), moderatorKey }),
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
        audio
        video={false}
        options={roomOptions}
        onMediaDeviceFailure={() => setMicError("Mikrofona erişilemedi. Tarayıcı izinlerini kontrol edin; yine de dinleyebilirsiniz.")}
        onDisconnected={(reason) => setPhase((p) => (p.kind === "in" ? { kind: "left", reason } : p))}
        className="h-dvh"
        data-lk-theme="default"
      >
        <MeetingRoom
          code={code}
          title={j.roomTitle}
          role={j.role}
          moderatorKey={moderatorKey}
          endsAt={j.endsAt}
          micError={micError}
          onTimeUp={() => setPhase({ kind: "left", timeUp: true })}
        />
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
      <h1 className="text-xl font-bold">{moderatorKey ? "Toplantıya moderatör olarak katıl" : "Toplantıya katıl"}</h1>
      <p className="mt-1 text-sm text-slate-600">Mikrofon izni istenecek. Kamera kullanılmaz.</p>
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
        {error && <p className="rounded-lg bg-red-50 px-3 py-2 text-sm text-red-700" role="alert">{error}</p>}
        <button className="btn-primary w-full" type="submit" disabled={phase.kind === "joining" || !name.trim()}>
          {phase.kind === "joining" ? "Bağlanıyor…" : "Katıl"}
        </button>
      </form>
    </Shell>
  );
}

function Shell({ title, children }: { title: string; children: React.ReactNode }) {
  return (
    <main className="min-h-dvh bg-ink-900 px-5 py-8">
      <div className="mx-auto max-w-md">
        <Logo dark />
        <p className="mt-8 text-sm text-slate-400">{title}</p>
        <div className="card mt-2">{children}</div>
      </div>
    </main>
  );
}
