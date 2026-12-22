import "server-only";
import fs from "node:fs";
import { and, count, desc, eq, ilike, inArray, or } from "drizzle-orm";
import type { PlanId } from "@kobi/shared";
import { getSession } from "./auth";
import { db, schema } from "./db";
import { docFile } from "./documents";
import { livekitRoomName, roomIdFromLivekitName, roomService } from "./livekit";
import { recordingFile, stopRecording } from "./recording";

const { user, session, workspace, room, recording, roomDocument } = schema;

/** Site yöneticileri: sunucudaki ADMIN_EMAILS (virgülle ayrılmış). Boşsa yönetici paneli kapalıdır. */
export function isAdmin(u: { email: string; emailVerified: boolean } | null | undefined) {
  if (!u?.emailVerified) return false;
  const list = (process.env.ADMIN_EMAILS ?? "").split(",").map((e) => e.trim().toLowerCase()).filter(Boolean);
  return list.includes(u.email.toLowerCase());
}

export async function isAdminId(userId: string) {
  const [u] = await db.select({ email: user.email, emailVerified: user.emailVerified }).from(user).where(eq(user.id, userId));
  return isAdmin(u);
}

export type Staff = { id: string; role: "admin" | "moderator" };

/** Yönetici paneline girebilen kişi: site sahibi (admin) ya da onun atadığı site moderatörü */
export async function staffOf(u: { id: string; email: string; emailVerified: boolean }): Promise<Staff | null> {
  if (isAdmin(u)) return { id: u.id, role: "admin" };
  if (!u.emailVerified) return null;
  const [row] = await db.select({ mod: user.siteModerator, blocked: user.blocked }).from(user).where(eq(user.id, u.id));
  return row?.mod && !row.blocked ? { id: u.id, role: "moderator" } : null;
}

export async function getStaff() {
  const s = await getSession();
  return s ? staffOf(s.user) : null;
}

/** Yönetici ve site moderatörü hesapları engellenemez; yönetici moderatörlüğü önce kaldırır */
export async function isStaffAccount(userId: string) {
  const [u] = await db.select({ email: user.email, emailVerified: user.emailVerified, mod: user.siteModerator }).from(user).where(eq(user.id, userId));
  return !!u && (u.mod || isAdmin(u));
}

export async function setSiteModerator(userId: string, siteModerator: boolean) {
  // Adresi doğrulanmamış ya da engelli hesap moderatör yapılamaz
  await db
    .update(user)
    .set({ siteModerator })
    .where(siteModerator ? and(eq(user.id, userId), eq(user.emailVerified, true), eq(user.blocked, false)) : eq(user.id, userId));
}

export const LIST_LIMIT = 100;

export async function overview(search: string) {
  const like = `%${search.replace(/[\\%_]/g, "\\$&")}%`;
  const [[users], [workspaces], [rooms], [recordings], userRows, workspaceRows, roomRows, recordingRows, live] = await Promise.all([
    db.select({ n: count() }).from(user),
    db.select({ n: count() }).from(workspace),
    db.select({ n: count() }).from(room),
    db.select({ n: count() }).from(recording),
    db
      .select({ id: user.id, name: user.name, email: user.email, verified: user.emailVerified, blocked: user.blocked, moderator: user.siteModerator, createdAt: user.createdAt })
      .from(user)
      .where(search ? or(ilike(user.name, like), ilike(user.email, like)) : undefined)
      .orderBy(desc(user.createdAt))
      .limit(LIST_LIMIT),
    db
      .select({ id: workspace.id, name: workspace.name, plan: workspace.plan, kind: workspace.kind, owner: user.email })
      .from(workspace)
      .innerJoin(user, eq(user.id, workspace.ownerId))
      .where(search ? or(ilike(workspace.name, like), ilike(user.email, like)) : undefined)
      .orderBy(desc(workspace.createdAt))
      .limit(LIST_LIMIT),
    db
      .select({ id: room.id, name: room.name, workspaceName: workspace.name, owner: user.email })
      .from(room)
      .innerJoin(workspace, eq(workspace.id, room.workspaceId))
      .innerJoin(user, eq(user.id, workspace.ownerId))
      .where(search ? or(ilike(room.name, like), ilike(workspace.name, like), ilike(user.email, like)) : undefined)
      .orderBy(desc(room.createdAt))
      .limit(LIST_LIMIT),
    db
      .select({ id: recording.id, title: recording.title, status: recording.status, sizeBytes: recording.sizeBytes, workspaceName: workspace.name })
      .from(recording)
      .innerJoin(workspace, eq(workspace.id, recording.workspaceId))
      .orderBy(desc(recording.startedAt))
      .limit(LIST_LIMIT),
    liveMeetings(),
  ]);
  const rowsWithRole = userRows.map((u) => ({ ...u, admin: isAdmin({ email: u.email, emailVerified: u.verified }) }));
  return {
    totals: { users: users.n, workspaces: workspaces.n, rooms: rooms.n, recordings: recordings.n },
    users: rowsWithRole,
    workspaces: workspaceRows,
    rooms: roomRows,
    recordings: recordingRows,
    live,
  };
}

/** Şu an süren toplantılar. Toplantı servisine ulaşılamazsa null. */
async function liveMeetings() {
  try {
    const list = (await roomService().listRooms()).filter((r) => r.numParticipants > 0);
    const ids = list.map((r) => roomIdFromLivekitName(r.name)).filter((x): x is string => !!x);
    if (!ids.length) return [];
    const rows = await db
      .select({ id: room.id, name: room.name, workspaceName: workspace.name })
      .from(room)
      .innerJoin(workspace, eq(workspace.id, room.workspaceId))
      .where(inArray(room.id, ids));
    return rows.map((r) => ({ ...r, people: list.find((l) => l.name === livekitRoomName(r.id))?.numParticipants ?? 0 }));
  } catch {
    return null;
  }
}

export async function endMeeting(roomId: string) {
  await stopRecording(roomId).catch(() => undefined);
  await roomService().deleteRoom(livekitRoomName(roomId)).catch(() => undefined);
}

/** Salonlar silinmeden önce: süren toplantıyı bitirir, veritabanı dışındaki dosyaları siler */
async function cleanRooms(roomIds: string[]) {
  if (!roomIds.length) return;
  for (const id of roomIds) await endMeeting(id);
  const docs = await db.select({ id: roomDocument.id }).from(roomDocument).where(inArray(roomDocument.roomId, roomIds));
  for (const d of docs) await fs.promises.rm(docFile(d.id), { force: true });
}

async function cleanWorkspaces(workspaceIds: string[]) {
  if (!workspaceIds.length) return;
  const rooms = await db.select({ id: room.id }).from(room).where(inArray(room.workspaceId, workspaceIds));
  await cleanRooms(rooms.map((r) => r.id));
  const recs = await db.select({ id: recording.id }).from(recording).where(inArray(recording.workspaceId, workspaceIds));
  for (const r of recs) await fs.promises.rm(recordingFile(r.id), { force: true });
}

const ownedWorkspaces = async (userId: string) =>
  (await db.select({ id: workspace.id }).from(workspace).where(eq(workspace.ownerId, userId))).map((w) => w.id);

export async function setBlocked(userId: string, blocked: boolean) {
  await db.update(user).set({ blocked }).where(eq(user.id, userId));
  if (!blocked) return;
  await db.delete(session).where(eq(session.userId, userId));
  const ids = await ownedWorkspaces(userId);
  if (!ids.length) return;
  const rooms = await db.select({ id: room.id }).from(room).where(inArray(room.workspaceId, ids));
  for (const r of rooms) await endMeeting(r.id);
}

/** Hesabı, sahibi olduğu alanları, salonları ve dosyaları kalıcı olarak siler */
export async function deleteUser(userId: string) {
  await cleanWorkspaces(await ownedWorkspaces(userId));
  await db.delete(user).where(eq(user.id, userId));
}

export async function deleteWorkspace(id: string) {
  await cleanWorkspaces([id]);
  await db.delete(workspace).where(eq(workspace.id, id));
}

export async function deleteRoom(id: string) {
  await cleanRooms([id]);
  await db.delete(room).where(eq(room.id, id));
}

export async function setPlan(workspaceId: string, plan: PlanId) {
  await db.update(workspace).set({ plan }).where(eq(workspace.id, workspaceId));
}

export async function deleteRecording(id: string) {
  const [rec] = await db.select().from(recording).where(and(eq(recording.id, id), inArray(recording.status, ["complete", "failed"])));
  if (!rec) return;
  await fs.promises.rm(recordingFile(rec.id), { force: true });
  await db.delete(recording).where(eq(recording.id, rec.id));
}
