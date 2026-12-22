import "server-only";
import { and, asc, count, eq, isNull, or } from "drizzle-orm";
import { canAddMember, generateRoomCode } from "@kobi/shared";
import { db, schema } from "./db";
import { newId, newToken } from "./ids";

const { workspace, workspaceMember, room, user } = schema;

export async function listWorkspacesForUser(userId: string) {
  return db
    .select({ id: workspace.id, name: workspace.name, plan: workspace.plan, kind: workspace.kind, role: workspaceMember.role })
    .from(workspaceMember)
    .innerJoin(workspace, eq(workspace.id, workspaceMember.workspaceId))
    .where(eq(workspaceMember.userId, userId))
    .orderBy(asc(workspace.createdAt));
}

export async function getMembership(workspaceId: string, userId: string) {
  const [row] = await db
    .select()
    .from(workspaceMember)
    .where(and(eq(workspaceMember.workspaceId, workspaceId), eq(workspaceMember.userId, userId)));
  return row ?? null;
}

export async function getWorkspace(workspaceId: string) {
  const [row] = await db.select().from(workspace).where(eq(workspace.id, workspaceId));
  return row ?? null;
}

export async function createWorkspace(ownerId: string, name: string, kind: "company" | "personal" = "company") {
  const id = newId();
  await db.transaction(async (tx) => {
    await tx.insert(workspace).values({ id, name, kind, ownerId, inviteToken: newToken() });
    await tx.insert(workspaceMember).values({ workspaceId: id, userId: ownerId, role: "owner" });
    await tx.insert(room).values({
      id: newId(),
      workspaceId: id,
      name: kind === "personal" ? "Kişisel salonum" : "Genel toplantı",
      code: generateRoomCode(),
      hostCode: generateRoomCode(),
      createdBy: ownerId,
    });
  });
  return id;
}

/** Kullanıcının kişisel alanı varsa onu döndürür (her kullanıcıya en fazla bir tane). */
export async function findPersonalWorkspace(userId: string) {
  const [row] = await db
    .select({ id: workspace.id })
    .from(workspace)
    .where(and(eq(workspace.ownerId, userId), eq(workspace.kind, "personal")));
  return row ?? null;
}

export async function listMembers(workspaceId: string) {
  return db
    .select({ id: user.id, name: user.name, email: user.email, role: workspaceMember.role })
    .from(workspaceMember)
    .innerJoin(user, eq(user.id, workspaceMember.userId))
    .where(eq(workspaceMember.workspaceId, workspaceId))
    .orderBy(asc(workspaceMember.createdAt));
}

export async function listRooms(workspaceId: string) {
  // Eski odalarda moderatör linki yoksa oluştur
  const missing = await db.select({ id: room.id }).from(room).where(and(eq(room.workspaceId, workspaceId), isNull(room.hostCode)));
  for (const r of missing) await resetRoomCode(workspaceId, r.id, "host");
  return db.select().from(room).where(eq(room.workspaceId, workspaceId)).orderBy(asc(room.createdAt));
}

export async function createRoom(workspaceId: string, userId: string, name: string) {
  // Çakışma olasılığı çok düşük ama yine de birkaç kez dene
  for (let i = 0; i < 5; i++) {
    const code = generateRoomCode();
    const inserted = await db
      .insert(room)
      .values({ id: newId(), workspaceId, name, code, hostCode: generateRoomCode(), createdBy: userId })
      .onConflictDoNothing()
      .returning({ code: room.code });
    if (inserted.length) return inserted[0].code;
  }
  throw new Error("Salon kodu üretilemedi");
}

export type LinkKind = "guest" | "host";

/** Misafir ya da moderatör linkini yeniler: eski link artık çalışmaz, süren toplantı etkilenmez. */
export async function resetRoomCode(workspaceId: string, roomId: string, which: LinkKind = "guest") {
  for (let i = 0; i < 5; i++) {
    const code = generateRoomCode();
    try {
      const updated = await db
        .update(room)
        .set(which === "host" ? { hostCode: code } : { code })
        .where(and(eq(room.id, roomId), eq(room.workspaceId, workspaceId)))
        .returning({ code: room.code, hostCode: room.hostCode });
      return (which === "host" ? updated[0]?.hostCode : updated[0]?.code) ?? null;
    } catch {
      /* nadir kod çakışması, tekrar dene */
    }
  }
  throw new Error("Salon kodu üretilemedi");
}

export async function deleteRoom(workspaceId: string, roomId: string) {
  await db.delete(room).where(and(eq(room.id, roomId), eq(room.workspaceId, workspaceId)));
}

/** Misafir ya da moderatör linkinin koduyla odayı bulur. viaHostLink: moderatör linkiyle mi gelindi */
const roomFields = {
  id: room.id,
  name: room.name,
  code: room.code,
  hostCode: room.hostCode,
  lobby: room.lobby,
  workspaceId: room.workspaceId,
  plan: workspace.plan,
  kind: workspace.kind,
  workspaceName: workspace.name,
};

export type FoundRoom = NonNullable<Awaited<ReturnType<typeof findRoomByCode>>>;

export async function findRoomByCode(code: string) {
  const [row] = await db
    .select(roomFields)
    .from(room)
    .innerJoin(workspace, eq(workspace.id, room.workspaceId))
    .innerJoin(user, eq(user.id, workspace.ownerId))
    .where(and(or(eq(room.code, code), eq(room.hostCode, code)), eq(user.blocked, false)));
  return row ? { ...row, viaHostLink: row.hostCode === code } : null;
}

/** Bekleme salonundan kabul edilen misafir için (misafir linkiyle gelmiştir) */
export async function findRoomById(id: string) {
  const [row] = await db
    .select(roomFields)
    .from(room)
    .innerJoin(workspace, eq(workspace.id, room.workspaceId))
    .innerJoin(user, eq(user.id, workspace.ownerId))
    .where(and(eq(room.id, id), eq(user.blocked, false)));
  return row ? { ...row, viaHostLink: false } : null;
}

export async function setRoomLobby(workspaceId: string, roomId: string, lobby: boolean) {
  await db.update(room).set({ lobby }).where(and(eq(room.id, roomId), eq(room.workspaceId, workspaceId)));
}

/** Bu kod ile bu kullanıcı odada moderatör mü? (şirket üyesi ya da moderatör linki) */
export async function canModerate(found: { workspaceId: string; viaHostLink: boolean }, userId: string | null | undefined) {
  if (found.viaHostLink) return true;
  return !!userId && !!(await getMembership(found.workspaceId, userId));
}

export async function findWorkspaceByInvite(token: string) {
  const [row] = await db.select().from(workspace).where(eq(workspace.inviteToken, token));
  return row ?? null;
}

export type JoinWorkspaceResult = "joined" | "already_member" | "limit_reached" | "not_found";

export async function joinWorkspaceByInvite(token: string, userId: string): Promise<{ result: JoinWorkspaceResult; workspaceId?: string }> {
  const ws = await findWorkspaceByInvite(token);
  if (!ws || ws.kind === "personal") return { result: "not_found" };
  if (await getMembership(ws.id, userId)) return { result: "already_member", workspaceId: ws.id };
  const [{ n }] = await db.select({ n: count() }).from(workspaceMember).where(eq(workspaceMember.workspaceId, ws.id));
  if (!canAddMember(ws.plan, n)) return { result: "limit_reached", workspaceId: ws.id };
  await db.insert(workspaceMember).values({ workspaceId: ws.id, userId, role: "member" }).onConflictDoNothing();
  return { result: "joined", workspaceId: ws.id };
}

export async function removeMember(workspaceId: string, userId: string) {
  await db
    .delete(workspaceMember)
    .where(and(eq(workspaceMember.workspaceId, workspaceId), eq(workspaceMember.userId, userId), eq(workspaceMember.role, "member")));
}

export async function resetInvite(workspaceId: string) {
  await db.update(workspace).set({ inviteToken: newToken() }).where(eq(workspace.id, workspaceId));
}
