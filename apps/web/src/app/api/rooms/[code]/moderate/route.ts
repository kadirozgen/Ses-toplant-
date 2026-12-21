import { NextResponse } from "next/server";
import { TrackSource } from "livekit-server-sdk";
import { z } from "zod";
import { auth } from "@/lib/auth";
import { livekitRoomName, roomService } from "@/lib/livekit";
import { canModerate, findRoomByCode } from "@/lib/workspaces";

const Body = z.object({
  action: z.enum(["mute", "stop_screen", "remove"]),
  identity: z.string().min(1).max(100),
});

/** Yalnızca moderatörler (şirket üyeleri ya da moderatör linkiyle gelenler) başkasını sessize alabilir ya da çıkarabilir. */
export async function POST(req: Request, ctx: { params: Promise<{ code: string }> }) {
  const { code } = await ctx.params;
  const session = await auth.api.getSession({ headers: req.headers });
  const room = await findRoomByCode(code);
  if (!room) return NextResponse.json({ error: "Toplantı bulunamadı" }, { status: 404 });
  if (!(await canModerate(room, session?.user.id))) {
    return NextResponse.json({ error: "Yetkiniz yok" }, { status: session ? 403 : 401 });
  }

  const parsed = Body.safeParse(await req.json().catch(() => null));
  if (!parsed.success) return NextResponse.json({ error: "Geçersiz istek" }, { status: 400 });
  const { action, identity } = parsed.data;

  const rs = roomService();
  const lkName = livekitRoomName(room.id);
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
