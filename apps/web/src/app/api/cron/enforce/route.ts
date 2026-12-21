import { NextResponse } from "next/server";
import { eq, inArray } from "drizzle-orm";
import { meetingEndsAt } from "@kobi/shared";
import { db, schema } from "@/lib/db";
import { roomService } from "@/lib/livekit";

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
  const codes = rooms.map((r) => r.name.replace(/^room_/, "")).filter(Boolean);
  if (!codes.length) return NextResponse.json({ closed: [] });

  const rows = await db
    .select({ code: schema.room.code, plan: schema.workspace.plan })
    .from(schema.room)
    .innerJoin(schema.workspace, eq(schema.workspace.id, schema.room.workspaceId))
    .where(inArray(schema.room.code, codes));
  const planByCode = new Map(rows.map((r) => [r.code, r.plan]));

  const now = Date.now();
  const closed: string[] = [];
  for (const r of rooms) {
    const code = r.name.replace(/^room_/, "");
    const endsAt = meetingEndsAt(planByCode.get(code) ?? "free", Number(r.creationTime) * 1000);
    if (endsAt != null && now >= endsAt) {
      await rs.deleteRoom(r.name).catch(() => undefined);
      closed.push(code);
    }
  }
  return NextResponse.json({ closed });
}
