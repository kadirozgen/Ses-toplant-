"use client";
import { Mic, MicOff, Volume2 } from "lucide-react";
import { useEffect, useRef, useState } from "react";

/** Katılım öncesi: mikrofon seçimi, canlı ses seviyesi, hoparlör testi, sessiz katıl */
export function PreJoin({
  deviceId,
  onDeviceChange,
  muted,
  onMutedChange,
}: {
  deviceId: string;
  onDeviceChange: (id: string) => void;
  muted: boolean;
  onMutedChange: (m: boolean) => void;
}) {
  const [devices, setDevices] = useState<MediaDeviceInfo[]>([]);
  const [level, setLevel] = useState(0);
  const [state, setState] = useState<"idle" | "ok" | "denied" | "nodevice">("idle");
  const raf = useRef(0);

  useEffect(() => {
    let stream: MediaStream | null = null;
    let ctx: AudioContext | null = null;
    let cancelled = false;
    navigator.mediaDevices
      ?.getUserMedia({ audio: deviceId ? { deviceId: { exact: deviceId } } : true })
      .then(async (s) => {
        if (cancelled) return s.getTracks().forEach((t) => t.stop());
        stream = s;
        setState("ok");
        const list = (await navigator.mediaDevices.enumerateDevices()).filter((d) => d.kind === "audioinput");
        setDevices(list);
        ctx = new AudioContext();
        const an = ctx.createAnalyser();
        an.fftSize = 256;
        ctx.createMediaStreamSource(s).connect(an);
        const buf = new Uint8Array(an.fftSize);
        const tick = () => {
          an.getByteTimeDomainData(buf);
          let sum = 0;
          for (const v of buf) sum += ((v - 128) / 128) ** 2;
          setLevel(Math.min(1, Math.sqrt(sum / buf.length) * 4));
          raf.current = requestAnimationFrame(tick);
        };
        tick();
      })
      .catch((e: Error) => setState(e?.name === "NotFoundError" ? "nodevice" : "denied"));
    return () => {
      cancelled = true;
      cancelAnimationFrame(raf.current);
      stream?.getTracks().forEach((t) => t.stop());
      ctx?.close().catch(() => undefined);
    };
  }, [deviceId]);

  function testSpeaker() {
    const ctx = new AudioContext();
    const o = ctx.createOscillator();
    const g = ctx.createGain();
    o.frequency.value = 660;
    g.gain.setValueAtTime(0.0001, ctx.currentTime);
    g.gain.exponentialRampToValueAtTime(0.2, ctx.currentTime + 0.05);
    g.gain.exponentialRampToValueAtTime(0.0001, ctx.currentTime + 0.6);
    o.connect(g).connect(ctx.destination);
    o.start();
    o.stop(ctx.currentTime + 0.65);
    setTimeout(() => ctx.close(), 800);
  }

  const bars = 12;
  return (
    <div className="space-y-3 rounded-xl border border-slate-200 bg-slate-50 p-4">
      {state === "denied" ? (
        <div className="text-sm text-amber-800">
          <p className="font-medium">Mikrofon izni verilmedi.</p>
          <p className="mt-1 text-amber-700">Adres çubuğundaki kilit simgesine tıklayın, Mikrofon iznini &quot;İzin ver&quot; yapın ve sayfayı yenileyin. İzin vermeden de katılıp dinleyebilirsiniz.</p>
        </div>
      ) : state === "nodevice" ? (
        <p className="text-sm text-amber-800">Mikrofon bulunamadı. Kulaklık ya da mikrofon takıp sayfayı yenileyin. Yine de dinleyici olarak katılabilirsiniz.</p>
      ) : (
        <>
          <div className="flex items-center gap-3">
            <Mic size={16} className="shrink-0 text-slate-500" />
            <div className="flex flex-1 items-end gap-1" aria-label="Mikrofon seviyesi" data-testid="mic-level">
              {Array.from({ length: bars }, (_, i) => (
                <span
                  key={i}
                  className={`h-3 flex-1 rounded-sm transition-colors ${level * bars > i ? (i > bars * 0.8 ? "bg-amber-500" : "bg-brand-500") : "bg-slate-200"}`}
                />
              ))}
            </div>
          </div>
          {devices.length > 1 && (
            <select className="input" value={deviceId} onChange={(e) => onDeviceChange(e.target.value)} aria-label="Mikrofon seçimi">
              <option value="">Varsayılan mikrofon</option>
              {devices.map((d) => (
                <option key={d.deviceId} value={d.deviceId}>
                  {d.label || "Mikrofon"}
                </option>
              ))}
            </select>
          )}
          <p className="text-xs text-slate-500">{state === "ok" ? "Konuşun: çubuklar hareket ediyorsa mikrofonunuz çalışıyor." : "Mikrofon izni bekleniyor…"}</p>
        </>
      )}
      <div className="flex flex-wrap gap-2">
        <button type="button" className="btn-secondary py-2.5 text-base" onClick={testSpeaker}>
          <Volume2 size={14} /> Hoparlörü dene
        </button>
        <button
          type="button"
          className={`btn py-2.5 text-base ${muted ? "bg-red-50 text-red-700 ring-1 ring-red-200" : "border border-slate-300 bg-white text-slate-800 hover:bg-slate-100"}`}
          onClick={() => onMutedChange(!muted)}
          aria-pressed={muted}
          data-testid="join-muted"
        >
          {muted ? <MicOff size={14} /> : <Mic size={14} />} {muted ? "Sessiz gireceğim" : "Mikrofonum açık girecek"}
        </button>
      </div>
    </div>
  );
}
