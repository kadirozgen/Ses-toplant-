import { buildIcs, getScheduledPublic } from "@/lib/meetings";
import { siteOrigin } from "@/lib/origin";

export async function GET(_req: Request, ctx: { params: Promise<{ id: string }> }) {
  const { id } = await ctx.params;
  const m = await getScheduledPublic(id);
  if (!m) return new Response("Bulunamadı", { status: 404 });
  const base = await siteOrigin();
  const ics = buildIcs({
    id: m.id,
    title: m.title,
    startsAt: m.startsAt,
    joinUrl: `${base}/t/${m.roomCode}`,
    organizer: m.workspaceKind === "personal" ? m.roomName : m.workspaceName,
  });
  return new Response(ics, {
    headers: { "content-type": "text/calendar; charset=utf-8", "content-disposition": 'attachment; filename="toplanti.ics"' },
  });
}
