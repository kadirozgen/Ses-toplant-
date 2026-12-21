import { NextResponse } from "next/server";
import { eq, inArray } from "drizzle-orm";
import { meetingEndsAt } from "@kobi/shared";
import { db, schema } from "@/lib/db";
import { roomIdFromLivekitName, roomService } from "@/lib/livekit";

/**
 * Süresi dolan ücretsiz toplantıları kapatır. Sunucuda dakikada bir çağrılır
 * (deploy/docker-compose.yml içindeki "cron" servisi).
 */
export async function POST(req: Request) {
  const secret = process.env.CRON_SECRET;
  if (!secret || req.headers.get("authorization") !== `Bearer ${secret}`) {
    return NextResponse.json({ error: "Yetkisiz" }, { status: 401 });
  }
  const rs = roomService();
  const rooms = await rs.listRooms();
  const ids = rooms.map((r) => roomIdFromLivekitName(r.name)).filter((x): x is string => !!x);
  if (!ids.length) return NextResponse.json({ closed: [] });

  const rows = await db
    .select({ id: schema.room.id, plan: schema.workspace.plan })
    .from(schema.room)
    .innerJoin(schema.workspace, eq(schema.workspace.id, schema.room.workspaceId))
    .where(inArray(schema.room.id, ids));
  const planById = new Map(rows.map((r) => [r.id, r.plan]));

  const now = Date.now();
  const closed: string[] = [];
  for (const r of rooms) {
    const id = roomIdFromLivekitName(r.name);
    const endsAt = meetingEndsAt((id && planById.get(id)) || "free", Number(r.creationTime) * 1000);
    if (endsAt != null && now >= endsAt) {
      await rs.deleteRoom(r.name).catch(() => undefined);
      closed.push(r.name);
    }
  }
  return NextResponse.json({ closed });
}
