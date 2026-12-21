import fs from "node:fs";
import { Readable } from "node:stream";
import { NextResponse } from "next/server";
import { deleteDoc, docFile, getDoc } from "@/lib/documents";
import { roomIdFromLivekitName } from "@/lib/livekit";
import { authorizeParticipant } from "@/lib/moderation";

export async function GET(req: Request, ctx: { params: Promise<{ id: string }> }) {
  const { id } = await ctx.params;
  const me = await authorizeParticipant(req.headers.get("authorization"));
  const roomId = me ? roomIdFromLivekitName(me.room) : null;
  if (!roomId) return new NextResponse(null, { status: 401 });
  const doc = await getDoc(roomId, id);
  if (!doc || doc.kind !== "file") return new NextResponse(null, { status: 404 });
  let size: number;
  try {
    size = fs.statSync(docFile(doc.id)).size;
  } catch {
    return new NextResponse(null, { status: 404 });
  }
  return new NextResponse(Readable.toWeb(fs.createReadStream(docFile(doc.id))) as ReadableStream, {
    headers: {
      "content-type": doc.mimeType || "application/octet-stream",
      "content-length": String(size),
      "cache-control": "private, no-store",
      "x-content-type-options": "nosniff",
      "content-disposition": `attachment; filename="belge"; filename*=UTF-8''${encodeURIComponent(doc.title)}`,
    },
  });
}

export async function DELETE(req: Request, ctx: { params: Promise<{ id: string }> }) {
  const { id } = await ctx.params;
  const me = await authorizeParticipant(req.headers.get("authorization"));
  const roomId = me ? roomIdFromLivekitName(me.room) : null;
  if (!me?.host || !roomId) return NextResponse.json({ error: "Bu işlem için moderatör olmalısınız." }, { status: 401 });
  return (await deleteDoc(roomId, id)) ? NextResponse.json({ ok: true }) : NextResponse.json({ error: "Bulunamadı" }, { status: 404 });
}
