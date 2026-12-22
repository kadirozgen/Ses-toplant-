"use client";
import { useRoomContext } from "@livekit/components-react";
import { RoomEvent } from "livekit-client";
import { Download, ExternalLink, FileText, StickyNote, Trash2, Upload } from "lucide-react";
import { useCallback, useEffect, useRef, useState } from "react";
import { useModerationContext } from "./ModerationContext";
import { useToast } from "./Toasts";

export type RoomDoc = {
  id: string;
  kind: "file" | "text";
  title: string;
  body: string | null;
  mimeType: string | null;
  sizeBytes: number | null;
  createdByName: string | null;
  createdAt: string;
};

/** Odadaki belgeler; yeni belge gelince haber verir */
export function useRoomDocs(onNew: (title: string) => void) {
  const { token } = useModerationContext();
  const room = useRoomContext();
  const [docs, setDocs] = useState<RoomDoc[]>([]);
  const onNewRef = useRef(onNew);
  onNewRef.current = onNew;

  const refresh = useCallback(async () => {
    const res = await fetch("/api/room-docs", { headers: { authorization: `Bearer ${token}` } }).catch(() => null);
    if (res?.ok) setDocs(((await res.json()) as { docs: RoomDoc[] }).docs);
  }, [token]);

  useEffect(() => {
    refresh();
    const onData = (payload: Uint8Array, _p?: unknown, _k?: unknown, topic?: string) => {
      if (topic !== "docs") return;
      refresh();
      try {
        const m = JSON.parse(new TextDecoder().decode(payload)) as { title?: string };
        if (m.title) onNewRef.current(m.title);
      } catch {}
    };
    room.on(RoomEvent.DataReceived, onData);
    return () => {
      room.off(RoomEvent.DataReceived, onData);
    };
  }, [refresh, room]);

  return { docs, refresh };
}

const canPreview = (mime: string | null) => !!mime && (mime === "application/pdf" || mime.startsWith("image/"));

export function DocsPanel({ docs, refresh, isHost }: { docs: RoomDoc[]; refresh: () => Promise<void>; isHost: boolean }) {
  const { token } = useModerationContext();
  const toast = useToast();
  const [busy, setBusy] = useState(false);
  const [mode, setMode] = useState<"none" | "text">("none");
  const fileRef = useRef<HTMLInputElement>(null);

  async function upload(form: FormData) {
    setBusy(true);
    const res = await fetch("/api/room-docs", { method: "POST", headers: { authorization: `Bearer ${token}` }, body: form }).catch(() => null);
    setBusy(false);
    if (!res?.ok) {
      const d = res ? ((await res.json().catch(() => ({}))) as { error?: string }) : {};
      return toast({ text: d.error ?? "Yüklenemedi", tone: "warn" });
    }
    toast({ text: "Belge salona bırakıldı. Herkes görebilir." });
    setMode("none");
    await refresh();
  }

  async function fetchBlob(d: RoomDoc) {
    const res = await fetch(`/api/room-docs/${d.id}`, { headers: { authorization: `Bearer ${token}` } }).catch(() => null);
    if (!res?.ok) {
      toast({ text: "Belge açılamadı", tone: "warn" });
      return null;
    }
    return new Blob([await res.blob()], { type: d.mimeType ?? "application/octet-stream" });
  }

  async function open(d: RoomDoc) {
    const w = window.open("", "_blank");
    const blob = await fetchBlob(d);
    if (!blob) return w?.close();
    const url = URL.createObjectURL(blob);
    if (w) w.location.href = url;
    setTimeout(() => URL.revokeObjectURL(url), 60_000);
  }

  async function download(d: RoomDoc) {
    const blob = await fetchBlob(d);
    if (!blob) return;
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = d.title;
    a.click();
    setTimeout(() => URL.revokeObjectURL(url), 10_000);
  }

  async function remove(d: RoomDoc) {
    if (!window.confirm(`"${d.title}" silinsin mi?`)) return;
    await fetch(`/api/room-docs/${d.id}`, { method: "DELETE", headers: { authorization: `Bearer ${token}` } }).catch(() => null);
    await refresh();
  }

  return (
    <div className="flex min-h-0 flex-1 flex-col" data-testid="docs-panel">
      <div className="min-h-0 flex-1 space-y-2 overflow-y-auto p-3">
        {docs.length === 0 && (
          <p className="px-2 py-8 text-center text-slate-400">{isHost ? "Salona henüz belge bırakmadınız." : "Moderatör henüz belge bırakmadı."}</p>
        )}
        {docs.map((d) => (
          <div key={d.id} className="rounded-xl bg-surface-2 p-3 ring-1 ring-white/5" data-testid="doc-item">
            <div className="flex items-start gap-2.5">
              <span className="mt-0.5 text-brand-400">{d.kind === "text" ? <StickyNote size={18} /> : <FileText size={18} />}</span>
              <div className="min-w-0 flex-1">
                <p className="truncate font-medium text-white">{d.title}</p>
                <p className="text-xs text-slate-500">
                  {d.createdByName ?? "Moderatör"}
                  {d.sizeBytes ? ` · ${(d.sizeBytes / 1048576).toFixed(1)} MB` : ""}
                </p>
              </div>
              {isHost && (
                <button className="text-slate-500 hover:text-red-400" onClick={() => remove(d)} aria-label="Sil">
                  <Trash2 size={16} />
                </button>
              )}
            </div>
            {d.kind === "text" ? (
              <p className="mt-2 whitespace-pre-wrap break-words text-sm text-slate-200" data-testid="doc-text">{d.body}</p>
            ) : (
              <div className="mt-2 flex gap-2">
                {canPreview(d.mimeType) && (
                  <button className="flex flex-1 items-center justify-center gap-1.5 rounded-lg bg-brand-600 px-3 py-2 text-sm font-semibold text-white hover:bg-brand-500" onClick={() => open(d)}>
                    <ExternalLink size={16} /> Aç
                  </button>
                )}
                <button className="flex flex-1 items-center justify-center gap-1.5 rounded-lg bg-surface-3 px-3 py-2 text-sm font-semibold text-slate-100 hover:bg-white/10" onClick={() => download(d)} data-testid="doc-download">
                  <Download size={16} /> İndir
                </button>
              </div>
            )}
          </div>
        ))}
      </div>

      {isHost && (
        <div className="border-t border-line p-3">
          {mode === "text" ? (
            <form
              className="space-y-2"
              onSubmit={(e) => {
                e.preventDefault();
                upload(new FormData(e.currentTarget));
              }}
            >
              <input name="title" className="w-full rounded-lg bg-surface-0 px-3 py-2 text-white ring-1 ring-white/10" placeholder="Başlık (ör. Gündem)" maxLength={120} aria-label="Başlık" />
              <textarea name="text" required rows={4} className="w-full rounded-lg bg-surface-0 px-3 py-2 text-white ring-1 ring-white/10" placeholder="Yazınız" aria-label="Yazı" />
              <div className="flex gap-2">
                <button className="flex-1 rounded-lg bg-brand-600 py-2.5 font-semibold text-white" disabled={busy} type="submit">Salona bırak</button>
                <button className="rounded-lg bg-surface-3 px-4 py-2.5 text-slate-200" type="button" onClick={() => setMode("none")}>Vazgeç</button>
              </div>
            </form>
          ) : (
            <div className="flex gap-2">
              <button className="flex flex-1 items-center justify-center gap-1.5 rounded-lg bg-brand-600 py-2.5 font-semibold text-white disabled:opacity-50" disabled={busy} onClick={() => fileRef.current?.click()} data-testid="doc-upload">
                <Upload size={16} /> {busy ? "Yükleniyor…" : "Dosya bırak"}
              </button>
              <button className="flex flex-1 items-center justify-center gap-1.5 rounded-lg bg-surface-3 py-2.5 font-semibold text-slate-100" onClick={() => setMode("text")} data-testid="doc-write">
                <StickyNote size={16} /> Yazı bırak
              </button>
              <input
                ref={fileRef}
                type="file"
                hidden
                accept=".pdf,.png,.jpg,.jpeg,.webp,.txt,.docx,.xlsx,.pptx"
                data-testid="doc-file"
                onChange={(e) => {
                  const f = e.target.files?.[0];
                  e.target.value = "";
                  if (!f) return;
                  const form = new FormData();
                  form.append("file", f);
                  upload(form);
                }}
              />
            </div>
          )}
        </div>
      )}
    </div>
  );
}
