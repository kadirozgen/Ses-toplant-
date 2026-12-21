import { NextResponse } from "next/server";
import { ALLOWED_TYPES, MAX_DOC_BYTES, addFileDoc, addTextDoc, listDocs } from "@/lib/documents";
import { roomIdFromLivekitName } from "@/lib/livekit";
import { authorizeParticipant } from "@/lib/moderation";

/** Odadaki herkes belgeleri görür */
export async function GET(req: Request) {
  const me = await authorizeParticipant(req.headers.get("authorization"));
  const roomId = me ? roomIdFromLivekitName(me.room) : null;
  if (!roomId) return NextResponse.json({ error: "Yetkisiz" }, { status: 401 });
  return NextResponse.json({ docs: await listDocs(roomId) });
}

/** Yalnız moderatör belge ya da yazı bırakır */
export async function POST(req: Request) {
  const me = await authorizeParticipant(req.headers.get("authorization"));
  const roomId = me ? roomIdFromLivekitName(me.room) : null;
  if (!me || !roomId || !me.host) return NextResponse.json({ error: "Bu işlem için moderatör olmalısınız." }, { status: 401 });
  const form = await req.formData().catch(() => null);
  if (!form) return NextResponse.json({ error: "Geçersiz istek" }, { status: 400 });
  const file = form.get("file");
  if (file instanceof File && file.size > 0) {
    if (file.size > MAX_DOC_BYTES) return NextResponse.json({ error: "Dosya en fazla 15 MB olabilir." }, { status: 413 });
    if (!ALLOWED_TYPES[file.type]) return NextResponse.json({ error: "Bu dosya türü desteklenmiyor. PDF, resim, Word, Excel ya da PowerPoint yükleyin." }, { status: 415 });
    const id = await addFileDoc(roomId, file, me.name || null);
    return NextResponse.json({ ok: true, id });
  }
  const text = String(form.get("text") ?? "").trim();
  if (!text) return NextResponse.json({ error: "Bir dosya seçin ya da yazı yazın." }, { status: 400 });
  const title = String(form.get("title") ?? "").trim().slice(0, 120) || "Not";
  const id = await addTextDoc(roomId, title, text.slice(0, 20_000), me.name || null);
  return NextResponse.json({ ok: true, id });
}
