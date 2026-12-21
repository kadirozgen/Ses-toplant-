"use client";
import { useLocalParticipant } from "@livekit/components-react";
import { useEffect, useState } from "react";

/** Mikrofon kapalıyken konuşuluyorsa uyarır (ayrı bir mikrofon akışının seviyesini izler). */
export function MutedSpeakingHint({ allowed }: { allowed: boolean }) {
  const { isMicrophoneEnabled } = useLocalParticipant();
  const [show, setShow] = useState(false);

  useEffect(() => {
    if (isMicrophoneEnabled || !allowed) {
      setShow(false);
      return;
    }
    let stop = false;
    let stream: MediaStream | null = null;
    let ctx: AudioContext | null = null;
    let raf = 0;
    let loudSince = 0;
    let hideTimer: ReturnType<typeof setTimeout> | undefined;
    navigator.mediaDevices
      ?.getUserMedia({ audio: { echoCancellation: true, noiseSuppression: true } })
      .then((s) => {
        if (stop) return s.getTracks().forEach((t) => t.stop());
        stream = s;
        ctx = new AudioContext();
        const an = ctx.createAnalyser();
        an.fftSize = 512;
        ctx.createMediaStreamSource(s).connect(an);
        const buf = new Uint8Array(an.fftSize);
        const tick = () => {
          an.getByteTimeDomainData(buf);
          let sum = 0;
          for (const v of buf) sum += ((v - 128) / 128) ** 2;
          const rms = Math.sqrt(sum / buf.length);
          const now = performance.now();
          if (rms > 0.06) {
            if (!loudSince) loudSince = now;
            if (now - loudSince > 700) {
              setShow(true);
              clearTimeout(hideTimer);
              hideTimer = setTimeout(() => setShow(false), 3000);
            }
          } else loudSince = 0;
          raf = requestAnimationFrame(tick);
        };
        tick();
      })
      .catch(() => undefined);
    return () => {
      stop = true;
      cancelAnimationFrame(raf);
      clearTimeout(hideTimer);
      stream?.getTracks().forEach((t) => t.stop());
      ctx?.close().catch(() => undefined);
    };
  }, [isMicrophoneEnabled, allowed]);

  if (!show) return null;
  return (
    <div className="pointer-events-none fixed bottom-28 left-1/2 z-40 -translate-x-1/2 rounded-full bg-surface-3/95 px-4 py-2 text-sm text-slate-100 shadow-xl ring-1 ring-white/10" role="status">
      Sessizdesiniz. Konuşmak için <kbd className="rounded bg-white/10 px-1.5">M</kbd> tuşuna basın.
    </div>
  );
}
