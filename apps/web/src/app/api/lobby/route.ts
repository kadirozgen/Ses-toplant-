import { NextResponse } from "next/server";
import { z } from "zod";
import { eq } from "drizzle-orm";
import { db, schema } from "@/lib/db";
import { roomIdFromLivekitName } from "@/lib/livekit";
import { addLobbyMessage, decide, pendingRequests } from "@/lib/lobby";
import { authorizeModerator } from "@/lib/moderation";

async function moderatorRoom(req: Request) {
  const claims = await authorizeModerator(req.headers.get("authorization"));
  const roomId = claims ? roomIdFromLivekitName(claims.room) : null;
  return roomId;
}

/** Moderatör: bekleyenler ve bekleme salonu açık mı */
export async function GET(req: Request) {
  const roomId = await moderatorRoom(req);
  if (!roomId) return NextResponse.json({ error: "Yetkisiz" }, { status: 401 });
  const [room] = await db.select({ lobby: schema.room.lobby }).from(schema.room).where(eq(schema.room.id, roomId));
  return NextResponse.json({ lobby: room?.lobby ?? false, requests: await pendingRequests(roomId) });
}

const Body = z.discriminatedUnion("action", [
  z.object({ action: z.literal("set"), lobby: z.boolean() }),
  z.object({ action: z.enum(["admit", "deny"]), id: z.string().min(1).max(64) }),
  z.object({ action: z.literal("ask"), id: z.string().min(1).max(64), text: z.string().min(1).max(500) }),
]);

/** Moderatör: kabul et / reddet / herkesi kabul et ("all") / bekleme salonunı aç-kapat */
export async function POST(req: Request) {
  const roomId = await moderatorRoom(req);
  if (!roomId) return NextResponse.json({ error: "Bu işlem için moderatör olmalısınız." }, { status: 401 });
  const parsed = Body.safeParse(await req.json().catch(() => null));
  if (!parsed.success) return NextResponse.json({ error: "Geçersiz istek" }, { status: 400 });
  const b = parsed.data;
  if (b.action === "set") {
    await db.update(schema.room).set({ lobby: b.lobby }).where(eq(schema.room.id, roomId));
    // Bekleme salonu kapatılırsa bekleyenler içeri alınır
    if (!b.lobby) await decide(roomId, "all", "admit");
    return NextResponse.json({ ok: true });
  }
  if (b.action === "ask") {
    const ok = await addLobbyMessage(roomId, b.id, "host", b.text);
    return ok ? NextResponse.json({ ok: true }) : NextResponse.json({ error: "Mesaj gönderilemedi" }, { status: 404 });
  }
  const n = await decide(roomId, b.id, b.action);
  return n ? NextResponse.json({ ok: true, count: n }) : NextResponse.json({ error: "İstek bulunamadı" }, { status: 404 });
}
