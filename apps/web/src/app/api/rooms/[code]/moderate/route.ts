import { NextResponse } from "next/server";
import { TrackSource } from "livekit-server-sdk";
import { z } from "zod";
import { auth } from "@/lib/auth";
import { livekitRoomName, roomService } from "@/lib/livekit";
import { isValidHostKey } from "@/lib/join";
import { findRoomByCode, getMembership } from "@/lib/workspaces";

const Body = z.object({
  action: z.enum(["mute", "stop_screen", "remove"]),
  identity: z.string().min(1).max(100),
  moderatorKey: z.string().max(100).optional(),
});

/**
 * Yalnızca moderatörler başkasını sessize alabilir ya da çıkarabilir:
 * çalışma alanı üyeleri ya da odanın güncel moderatör linkini kullananlar.
 */
export async function POST(req: Request, ctx: { params: Promise<{ code: string }> }) {
  const { code } = await ctx.params;
  const parsed = Body.safeParse(await req.json().catch(() => null));
  if (!parsed.success) return NextResponse.json({ error: "Geçersiz istek" }, { status: 400 });
  const { action, identity, moderatorKey } = parsed.data;

  const room = await findRoomByCode(code);
  if (!room) return NextResponse.json({ error: "Toplantı bulunamadı" }, { status: 404 });

  let allowed = isValidHostKey(room.hostKey, moderatorKey);
  if (!allowed) {
    const session = await auth.api.getSession({ headers: req.headers });
    if (!session) return NextResponse.json({ error: "Giriş gerekli" }, { status: 401 });
    allowed = !!(await getMembership(room.workspaceId, session.user.id));
  }
  if (!allowed) return NextResponse.json({ error: "Yetkiniz yok" }, { status: 403 });

  const rs = roomService();
  const lkName = livekitRoomName(room.code);
  try {
    if (action === "remove") {
      await rs.removeParticipant(lkName, identity);
    } else {
      const p = await rs.getParticipant(lkName, identity);
      const wanted = action === "mute" ? [TrackSource.MICROPHONE] : [TrackSource.SCREEN_SHARE, TrackSource.SCREEN_SHARE_AUDIO];
      for (const t of p.tracks) {
        if (wanted.includes(t.source) && !t.muted) await rs.mutePublishedTrack(lkName, identity, t.sid, true);
      }
    }
  } catch {
    return NextResponse.json({ error: "Katılımcı bulunamadı" }, { status: 404 });
  }
  return NextResponse.json({ ok: true });
}
