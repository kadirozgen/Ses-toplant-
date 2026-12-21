import { NextResponse } from "next/server";
import { z } from "zod";
import { authorizeModerator, moderate } from "@/lib/moderation";

const id = z.string().min(1).max(100);
const Body = z.discriminatedUnion("action", [
  z.object({ action: z.literal("mute"), identity: id }),
  z.object({ action: z.literal("mute_all") }),
  z.object({ action: z.literal("ask_unmute"), identity: id }),
  z.object({ action: z.literal("stop_screen"), identity: id }),
  z.object({ action: z.literal("camera_off"), identity: id }),
  z.object({ action: z.literal("camera_off_all") }),
  z.object({ action: z.literal("remove"), identity: id }),
  z.object({ action: z.literal("promote"), identity: id }),
  z.object({ action: z.literal("demote"), identity: id }),
  z.object({ action: z.literal("allow_speak"), identity: id }),
  z.object({ action: z.literal("revoke_speak"), identity: id }),
  z.object({ action: z.literal("lower_hand"), identity: id }),
  z.object({ action: z.literal("lower_all_hands") }),
  z.object({ action: z.literal("rename"), identity: id, name: z.string().min(1).max(50) }),
  z.object({
    action: z.literal("settings"),
    settings: z
      .object({
        locked: z.boolean(),
        audioLock: z.boolean(),
        guestScreenShare: z.boolean(),
        guestChat: z.boolean(),
        muteOnEntry: z.boolean(),
        guestCamera: z.boolean(),
      })
      .partial(),
  }),
  z.object({ action: z.literal("end") }),
]);

/**
 * Toplantı içi moderatör işlemleri. Kimlik, katılımcının LiveKit token'ıyla doğrulanır;
 * yetki, odadaki canlı rolüne (moderatör) bakılarak verilir. Böylece şirket üyeleri,
 * moderatör linkiyle gelenler ve toplantıda moderatör yapılanlar aynı yetkilere sahip olur.
 */
export async function POST(req: Request) {
  const actor = await authorizeModerator(req.headers.get("authorization"));
  if (!actor) return NextResponse.json({ error: "Yetkiniz yok" }, { status: 401 });
  const parsed = Body.safeParse(await req.json().catch(() => null));
  if (!parsed.success) return NextResponse.json({ error: "Geçersiz istek" }, { status: 400 });
  const result = await moderate(actor.room, actor.identity, parsed.data);
  return result.ok
    ? NextResponse.json({ ok: true, settings: result.settings })
    : NextResponse.json({ error: result.error }, { status: result.status });
}
