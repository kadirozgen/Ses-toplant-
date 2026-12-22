import { NextResponse } from "next/server";
import { z } from "zod";
import { roomIdFromLivekitName, roomService } from "@/lib/livekit";
import { authorizeModerator } from "@/lib/moderation";
import { startRecording, stopRecording } from "@/lib/recording";

const Body = z.object({ action: z.enum(["start", "stop"]) });

/** Toplantı kaydını yalnız moderatör başlatır ve durdurur */
export async function POST(req: Request) {
  const claims = await authorizeModerator(req.headers.get("authorization"));
  if (!claims) return NextResponse.json({ error: "Bu işlem için moderatör olmalısınız." }, { status: 401 });
  const parsed = Body.safeParse(await req.json().catch(() => null));
  if (!parsed.success) return NextResponse.json({ error: "Geçersiz istek" }, { status: 400 });
  const roomId = roomIdFromLivekitName(claims.room);
  if (!roomId) return NextResponse.json({ error: "Salon bulunamadı." }, { status: 404 });

  try {
    if (parsed.data.action === "start") {
      const me = await roomService().getParticipant(claims.room, claims.identity).catch(() => null);
      const r = await startRecording(roomId, me?.name || null);
      return r.ok ? NextResponse.json({ ok: true }) : NextResponse.json({ error: r.error }, { status: 409 });
    }
    const r = await stopRecording(roomId);
    return r.ok ? NextResponse.json({ ok: true }) : NextResponse.json({ error: r.error }, { status: 409 });
  } catch (e) {
    console.error("[kayıt]", e);
    return NextResponse.json({ error: "Kayıt servisine ulaşılamadı. Biraz sonra tekrar deneyin." }, { status: 503 });
  }
}
