import "server-only";
import fs from "node:fs";
import { and, asc, desc, eq, gt } from "drizzle-orm";
import { db, schema } from "./db";
import { newId } from "./ids";
import { recordingFile, syncRecordings } from "./recording";

/** Türkiye saati (UTC+3, yaz saati yok): "2026-12-21T15:30" → Date */
export function parseIstanbulLocal(v: string) {
  if (!/^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}$/.test(v)) return null;
  const d = new Date(`${v}:00+03:00`);
  return Number.isNaN(d.getTime()) ? null : d;
}

export const formatTr = (d: Date, opts: Intl.DateTimeFormatOptions = { dateStyle: "full", timeStyle: "short" }) =>
  d.toLocaleString("tr-TR", { timeZone: "Europe/Istanbul", ...opts });

export async function listUpcoming(workspaceId: string) {
  return db
    .select({
      id: schema.scheduledMeeting.id,
      title: schema.scheduledMeeting.title,
      startsAt: schema.scheduledMeeting.startsAt,
      autoRecord: schema.scheduledMeeting.autoRecord,
      recordStartedAt: schema.scheduledMeeting.recordStartedAt,
      roomName: schema.room.name,
      roomCode: schema.room.code,
    })
    .from(schema.scheduledMeeting)
    .innerJoin(schema.room, eq(schema.room.id, schema.scheduledMeeting.roomId))
    .where(and(eq(schema.scheduledMeeting.workspaceId, workspaceId), gt(schema.scheduledMeeting.startsAt, new Date(Date.now() - 3 * 3600_000))))
    .orderBy(asc(schema.scheduledMeeting.startsAt));
}

export async function scheduleMeeting(workspaceId: string, userId: string, input: { roomId: string; title: string; startsAt: Date; autoRecord: boolean }) {
  const [room] = await db.select().from(schema.room).where(and(eq(schema.room.id, input.roomId), eq(schema.room.workspaceId, workspaceId)));
  if (!room) throw new Error("Oda bulunamadı");
  await db.insert(schema.scheduledMeeting).values({ id: newId(), workspaceId, createdBy: userId, ...input });
}

export async function deleteScheduled(workspaceId: string, id: string) {
  await db.delete(schema.scheduledMeeting).where(and(eq(schema.scheduledMeeting.id, id), eq(schema.scheduledMeeting.workspaceId, workspaceId)));
}

export async function listRecordings(workspaceId: string) {
  await syncRecordings(workspaceId).catch(() => undefined);
  return db.select().from(schema.recording).where(eq(schema.recording.workspaceId, workspaceId)).orderBy(desc(schema.recording.startedAt)).limit(50);
}

export async function deleteRecording(workspaceId: string, id: string) {
  const [rec] = await db.select().from(schema.recording).where(and(eq(schema.recording.id, id), eq(schema.recording.workspaceId, workspaceId)));
  if (!rec || rec.status === "active" || rec.status === "starting") return;
  await fs.promises.rm(recordingFile(rec.id), { force: true }).catch((e) => console.error("[kayıt sil]", e));
  await db.delete(schema.recording).where(eq(schema.recording.id, rec.id));
}
