import { NextResponse } from "next/server";
import { z } from "zod";
import { isRoomCode } from "@kobi/shared";
import { auth } from "@/lib/auth";
import { joinRoom } from "@/lib/join";

const Body = z.object({ name: z.string().max(50).optional(), moderatorKey: z.string().max(100).optional() });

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
    moderatorKey: parsed.data.moderatorKey,
    user: session ? { id: session.user.id, name: session.user.name } : null,
  });
  return NextResponse.json(result.data, { status: result.ok ? 200 : result.status });
}
