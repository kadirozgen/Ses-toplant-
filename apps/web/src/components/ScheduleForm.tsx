"use client";
import { useActionState, useEffect, useRef } from "react";
import type { ScheduleState } from "@/app/panel/actions";

export function ScheduleForm({
  action,
  rooms,
  autoRecordDefault = true,
}: {
  action: (prev: ScheduleState, form: FormData) => Promise<ScheduleState>;
  rooms: { id: string; name: string }[];
  /** Sesli sohbette kayıt kapalı başlar */
  autoRecordDefault?: boolean;
}) {
  const [state, formAction, pending] = useActionState(action, {});
  const ref = useRef<HTMLFormElement>(null);
  useEffect(() => {
    if (state.ok) ref.current?.reset();
  }, [state]);

  return (
    <form ref={ref} action={formAction} className="mt-4 grid gap-4 rounded-xl bg-slate-50 p-4 sm:grid-cols-2" data-testid="schedule-form">
      <div>
        <label className="label" htmlFor="s-title">Toplantının adı</label>
        <input className="input" id="s-title" name="title" placeholder="ör. Haftalık toplantı" maxLength={80} />
      </div>
      <div>
        <label className="label" htmlFor="s-when">Tarih ve saat</label>
        <input className="input" id="s-when" name="startsAt" type="datetime-local" required />
      </div>
      {rooms.length > 1 ? (
        <div>
          <label className="label" htmlFor="s-room">Salon</label>
          <select className="input" id="s-room" name="roomId">
            {rooms.map((r) => (
              <option key={r.id} value={r.id}>{r.name}</option>
            ))}
          </select>
        </div>
      ) : (
        <input type="hidden" name="roomId" value={rooms[0]?.id} />
      )}
      <label className="flex cursor-pointer items-center gap-3 self-end rounded-xl bg-white px-4 py-3 ring-1 ring-slate-200">
        <input type="checkbox" name="autoRecord" defaultChecked={autoRecordDefault} className="h-5 w-5 accent-[#0b8668]" />
        <span className="text-base">Kayıt kendiliğinden başlasın</span>
      </label>
      {state.error && <p className="rounded-lg bg-red-50 px-3 py-2 text-red-700 sm:col-span-2" role="alert">{state.error}</p>}
      <button className="btn-primary sm:col-span-2" disabled={pending} type="submit">{pending ? "Kaydediliyor…" : "Toplantıyı planla"}</button>
    </form>
  );
}

export function ConfirmButton({ children, message, className }: { children: React.ReactNode; message: string; className?: string }) {
  return (
    <button
      type="submit"
      className={className}
      onClick={(e) => {
        if (!window.confirm(message)) e.preventDefault();
      }}
    >
      {children}
    </button>
  );
}
