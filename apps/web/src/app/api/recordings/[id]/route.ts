import fs from "node:fs";
import { Readable } from "node:stream";
import { eq } from "drizzle-orm";
import { NextResponse } from "next/server";
import { auth } from "@/lib/auth";
import { db, schema } from "@/lib/db";
import { recordingFile, validShareKey } from "@/lib/recording";
import { getMembership } from "@/lib/workspaces";

/** Kaydı alanın üyeleri ya da paylaşım linki (?k=) olan izler/indirir. ?indir=1 ile dosya olarak iner. */
export async function GET(req: Request, ctx: { params: Promise<{ id: string }> }) {
  const { id } = await ctx.params;
  const shared = validShareKey(id, new URL(req.url).searchParams.get("k"));
  const session = shared ? null : await auth.api.getSession({ headers: req.headers });
  if (!shared && !session) return new NextResponse(null, { status: 401 });
  const [rec] = await db.select().from(schema.recording).where(eq(schema.recording.id, id));
  if (!rec) return new NextResponse(null, { status: 404 });
  if (session && !(await getMembership(rec.workspaceId, session.user.id))) return new NextResponse(null, { status: 404 });

  const file = recordingFile(rec.id);
  let size: number;
  try {
    size = fs.statSync(file).size;
  } catch {
    return new NextResponse(null, { status: 404 });
  }
  const download = new URL(req.url).searchParams.has("indir");
  const fileName = `${rec.title.replace(/[^\p{L}\p{N} ._-]+/gu, "").trim() || "kayit"}.mp4`;
  const headers: Record<string, string> = {
    "content-type": "video/mp4",
    "accept-ranges": "bytes",
    "cache-control": "private, no-store",
    "content-disposition": `${download ? "attachment" : "inline"}; filename="kayit.mp4"; filename*=UTF-8''${encodeURIComponent(fileName)}`,
  };

  // Oynatıcıda ileri-geri sarabilmek için bayt aralığı desteği
  const range = req.headers.get("range")?.match(/bytes=(\d*)-(\d*)/);
  if (range && (range[1] || range[2])) {
    const start = range[1] ? Number(range[1]) : Math.max(0, size - Number(range[2]));
    const end = range[1] && range[2] ? Math.min(Number(range[2]), size - 1) : size - 1;
    if (start >= size || start > end) return new NextResponse(null, { status: 416, headers: { "content-range": `bytes */${size}` } });
    const stream = Readable.toWeb(fs.createReadStream(file, { start, end })) as ReadableStream;
    return new NextResponse(stream, {
      status: 206,
      headers: { ...headers, "content-length": String(end - start + 1), "content-range": `bytes ${start}-${end}/${size}` },
    });
  }
  const stream = Readable.toWeb(fs.createReadStream(file)) as ReadableStream;
  return new NextResponse(stream, { headers: { ...headers, "content-length": String(size) } });
}
