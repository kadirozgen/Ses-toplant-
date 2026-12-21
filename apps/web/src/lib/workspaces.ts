import "server-only";
import { and, asc, count, eq } from "drizzle-orm";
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

export type WorkspaceKind = "company" | "personal";

export async function createWorkspace(ownerId: string, name: string, kind: WorkspaceKind = "company") {
  const id = newId();
  await db.transaction(async (tx) => {
    await tx.insert(workspace).values({ id, name, kind, ownerId, inviteToken: newToken() });
    await tx.insert(workspaceMember).values({ workspaceId: id, userId: ownerId, role: "owner" });
    await tx.insert(room).values({
      id: newId(),
      workspaceId: id,
      name: kind === "personal" ? "Toplantım" : "Genel toplantı",
      code: generateRoomCode(),
      hostKey: newToken(),
      createdBy: ownerId,
    });
  });
  return id;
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
  return db.select().from(room).where(eq(room.workspaceId, workspaceId)).orderBy(asc(room.createdAt));
}

export async function createRoom(workspaceId: string, userId: string, name: string) {
  // Çakışma olasılığı çok düşük ama yine de birkaç kez dene
  for (let i = 0; i < 5; i++) {
    const code = generateRoomCode();
    const inserted = await db
      .insert(room)
      .values({ id: newId(), workspaceId, name, code, hostKey: newToken(), createdBy: userId })
      .onConflictDoNothing()
      .returning({ code: room.code });
    if (inserted.length) return inserted[0].code;
  }
  throw new Error("Oda kodu üretilemedi");
}

export async function deleteRoom(workspaceId: string, roomId: string) {
  await db.delete(room).where(and(eq(room.id, roomId), eq(room.workspaceId, workspaceId)));
}

export async function findRoomByCode(code: string) {
  const [row] = await db
    .select({
      id: room.id,
      name: room.name,
      code: room.code,
      hostKey: room.hostKey,
      workspaceId: room.workspaceId,
      plan: workspace.plan,
      workspaceName: workspace.name,
    })
    .from(room)
    .innerJoin(workspace, eq(workspace.id, room.workspaceId))
    .where(eq(room.code, code));
  return row ?? null;
}

/** Misafir linkini değiştirir: eski /t/<kod> linki çalışmaz olur. */
export async function resetRoomCode(workspaceId: string, roomId: string) {
  for (let i = 0; i < 5; i++) {
    const updated = await db
      .update(room)
      .set({ code: generateRoomCode() })
      .where(and(eq(room.id, roomId), eq(room.workspaceId, workspaceId)))
      .returning({ code: room.code })
      .catch(() => []);
    if (updated.length) return updated[0].code;
  }
  throw new Error("Oda kodu üretilemedi");
}

/** Moderatör linkini değiştirir: eski moderatör linki misafir linki gibi davranır. */
export async function resetHostKey(workspaceId: string, roomId: string) {
  await db
    .update(room)
    .set({ hostKey: newToken() })
    .where(and(eq(room.id, roomId), eq(room.workspaceId, workspaceId)));
}

export async function findWorkspaceByInvite(token: string) {
  const [row] = await db.select().from(workspace).where(eq(workspace.inviteToken, token));
  return row ?? null;
}

export type JoinWorkspaceResult = "joined" | "already_member" | "limit_reached" | "not_found";

export async function joinWorkspaceByInvite(token: string, userId: string): Promise<{ result: JoinWorkspaceResult; workspaceId?: string }> {
  const ws = await findWorkspaceByInvite(token);
  if (!ws) return { result: "not_found" };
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
