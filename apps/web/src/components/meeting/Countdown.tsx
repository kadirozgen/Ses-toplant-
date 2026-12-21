"use client";
import { useEffect, useRef, useState } from "react";

export function Countdown({ endsAt, onTimeUp }: { endsAt: number; onTimeUp: () => void }) {
  const [now, setNow] = useState(() => Date.now());
  const fired = useRef(false);
  useEffect(() => {
    const t = setInterval(() => setNow(Date.now()), 1000);
    return () => clearInterval(t);
  }, []);
  const left = Math.max(0, endsAt - now);
  useEffect(() => {
    if (left === 0 && !fired.current) {
      fired.current = true;
      onTimeUp();
    }
  }, [left, onTimeUp]);
  const m = Math.floor(left / 60000);
  const s = Math.floor((left % 60000) / 1000);
  const warn = left < 5 * 60000;
  return (
    <div
      className={`shrink-0 rounded-full px-3 py-1 font-mono text-xs ${warn ? "bg-amber-500/20 text-amber-200" : "bg-surface-3 text-slate-300"}`}
      title="Ücretsiz planda toplantılar 60 dakika sürer"
      data-testid="countdown"
    >
      {String(m).padStart(2, "0")}:{String(s).padStart(2, "0")} kaldı
    </div>
  );
}
