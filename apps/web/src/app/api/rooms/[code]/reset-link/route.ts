import { NextResponse } from "next/server";
import { z } from "zod";
import { auth } from "@/lib/auth";
import { livekitRoomName } from "@/lib/livekit";
import { authorizeModerator } from "@/lib/moderation";
import { canModerate, findRoomByCode, resetRoomCode } from "@/lib/workspaces";

const Body = z.object({ which: z.enum(["guest", "host"]).default("guest") });

/** Moderatör misafir ya da moderatör linkini yeniler. Eski link geçersiz olur, süren toplantı devam eder. */
export async function POST(req: Request, ctx: { params: Promise<{ code: string }> }) {
  const { code } = await ctx.params;
  const session = await auth.api.getSession({ headers: req.headers });
  const room = await findRoomByCode(code);
  if (!room) return NextResponse.json({ error: "Toplantı bulunamadı" }, { status: 404 });
  const lk = await authorizeModerator(req.headers.get("authorization"));
  const viaMeeting = lk?.room === livekitRoomName(room.id);
  if (!viaMeeting && !(await canModerate(room, session?.user.id))) {
    return NextResponse.json({ error: "Yetkiniz yok" }, { status: session ? 403 : 401 });
  }
  const parsed = Body.safeParse(await req.json().catch(() => ({})));
  if (!parsed.success) return NextResponse.json({ error: "Geçersiz istek" }, { status: 400 });
  const newCode = await resetRoomCode(room.workspaceId, room.id, parsed.data.which);
  return NextResponse.json({ code: newCode, which: parsed.data.which });
}
