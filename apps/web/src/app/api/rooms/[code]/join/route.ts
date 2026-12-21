import { NextResponse } from "next/server";
import { z } from "zod";
import { isRoomCode } from "@kobi/shared";
import { auth } from "@/lib/auth";
import { joinRoom } from "@/lib/join";
import { roomIdFromLivekitName } from "@/lib/livekit";
import { processScheduled } from "@/lib/recording";

const Body = z.object({ name: z.string().max(50).optional(), reference: z.string().max(60).optional(), passes: z.array(z.string().max(100)).max(30).optional() });

/** Web ve mobil uygulama buradan oda token'ı alır. Misafirler hesap olmadan girebilir. */
export async function POST(req: Request, ctx: { params: Promise<{ code: string }> }) {
  const { code } = await ctx.params;
  if (!isRoomCode(code)) return NextResponse.json({ code: "not_found", error: "Toplantı bulunamadı" }, { status: 404 });

  const parsed = Body.safeParse(await req.json().catch(() => ({})));
  if (!parsed.success) return NextResponse.json({ code: "bad_request", error: "Geçersiz istek" }, { status: 400 });

  const session = await auth.api.getSession({ headers: req.headers });
  const result = await joinRoom({
    code,
    displayName: parsed.data.name,
    reference: parsed.data.reference,
    user: session ? { id: session.user.id, name: session.user.name } : null,
    passes: parsed.data.passes,
  });
  // Planlı kayıt: ilk kişi bağlandıktan kısa süre sonra kaydı başlat (cron'u beklemeden)
  if (result.ok && "roomName" in result.data) {
    const roomId = roomIdFromLivekitName(result.data.roomName);
    if (roomId) setTimeout(() => processScheduled(roomId).catch(() => undefined), 6000);
  }
  return NextResponse.json(result.data, { status: result.ok ? 200 : result.status });
}
