"use client";
import { Bell, BellRing } from "lucide-react";
import { useEffect, useState } from "react";

const fmtLeft = (ms: number) => {
  const m = Math.max(0, Math.round(ms / 60_000));
  if (m < 60) return `${m} dakika`;
  const h = Math.floor(m / 60);
  if (h < 24) return `${h} saat ${m % 60} dakika`;
  return `${Math.floor(h / 24)} gün ${h % 24} saat`;
};

/** Sayfa açıkken geri sayım ve 15 dakika kala tarayıcı bildirimi */
export function Reminder({ startsAt, title, joinUrl }: { startsAt: string; title: string; joinUrl: string }) {
  const start = new Date(startsAt).getTime();
  const [now, setNow] = useState<number | null>(null);
  const [armed, setArmed] = useState(false);

  useEffect(() => {
    setNow(Date.now());
    const t = setInterval(() => setNow(Date.now()), 15_000);
    return () => clearInterval(t);
  }, []);

  useEffect(() => {
    if (!armed) return;
    const fire = () => {
      const n = new Notification("Toplantınız 15 dakika sonra", { body: title, tag: joinUrl });
      n.onclick = () => window.open(joinUrl, "_self");
    };
    const wait = start - 15 * 60_000 - Date.now();
    if (wait <= 0) return;
    const t = setTimeout(fire, wait);
    return () => clearTimeout(t);
  }, [armed, start, title, joinUrl]);

  if (now == null) return null;
  const left = start - now;
  const soon = left <= 15 * 60_000 && left > -3 * 3600_000;

  return (
    <div className="space-y-3">
      {left > 0 ? (
        <p className={`rounded-xl px-4 py-3 text-lg ${soon ? "bg-amber-50 font-semibold text-amber-800" : "bg-slate-50 text-slate-700"}`} data-testid="countdown-to-start">
          {soon ? `Toplantınız ${fmtLeft(left)} sonra başlıyor` : `Başlamasına ${fmtLeft(left)} var`}
        </p>
      ) : left > -3 * 3600_000 ? (
        <p className="rounded-xl bg-brand-50 px-4 py-3 text-lg font-semibold text-brand-700">Toplantı başladı, katılabilirsiniz.</p>
      ) : (
        <p className="rounded-xl bg-slate-50 px-4 py-3 text-lg text-slate-600">Bu toplantının saati geçti.</p>
      )}
      {left > 15 * 60_000 && typeof Notification !== "undefined" && (
        <button
          className="btn-secondary w-full"
          disabled={armed}
          onClick={async () => {
            if ((await Notification.requestPermission()) === "granted") setArmed(true);
          }}
        >
          {armed ? <><BellRing size={18} /> 15 dakika önce hatırlatılacak (bu sayfa açık kalmalı)</> : <><Bell size={18} /> 15 dakika önce bana hatırlat</>}
        </button>
      )}
    </div>
  );
}
