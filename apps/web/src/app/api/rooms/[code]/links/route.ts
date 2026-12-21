import { NextResponse } from "next/server";
import { auth } from "@/lib/auth";
import { canModerate, findRoomByCode } from "@/lib/workspaces";

/** Moderatöre odanın misafir ve moderatör linklerini verir. */
export async function GET(req: Request, ctx: { params: Promise<{ code: string }> }) {
  const { code } = await ctx.params;
  const session = await auth.api.getSession({ headers: req.headers });
  const room = await findRoomByCode(code);
  if (!room) return NextResponse.json({ error: "Toplantı bulunamadı" }, { status: 404 });
  if (!(await canModerate(room, session?.user.id))) return NextResponse.json({ error: "Yetkiniz yok" }, { status: 403 });
  return NextResponse.json({ guest: room.code, host: room.hostCode });
}
