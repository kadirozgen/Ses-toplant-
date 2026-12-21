"use server";
import { redirect } from "next/navigation";
import { revalidatePath } from "next/cache";
import { z } from "zod";
import { auth, getSession } from "@/lib/auth";
import * as ws from "@/lib/workspaces";
import { headers } from "next/headers";

async function requireUser() {
  const session = await getSession();
  if (!session) redirect("/giris");
  return session.user;
}

async function requireOwner(workspaceId: string) {
  const user = await requireUser();
  const m = await ws.getMembership(workspaceId, user.id);
  if (!m || m.role !== "owner") throw new Error("Bu işlem için şirket sahibi olmalısınız");
  return user;
}

const Name = z.string().trim().min(2, "En az 2 karakter").max(60);

export async function createWorkspaceAction(form: FormData) {
  const user = await requireUser();
  const name = Name.parse(form.get("name"));
  const id = await ws.createWorkspace(user.id, name, "company");
  redirect(`/panel/${id}`);
}

/** Şirketi olmayanlar için: kişinin kendi adına tek kişilik alan. */
export async function createPersonalWorkspaceAction() {
  const user = await requireUser();
  const existing = (await ws.listWorkspacesForUser(user.id)).find((w) => w.kind === "personal" && w.role === "owner");
  if (existing) redirect(`/panel/${existing.id}`);
  const name = (user.name || "Kişisel").trim().slice(0, 60) || "Kişisel";
  const id = await ws.createWorkspace(user.id, name, "personal");
  redirect(`/panel/${id}`);
}

async function requireMember(workspaceId: string) {
  const user = await requireUser();
  if (!(await ws.getMembership(workspaceId, user.id))) throw new Error("Yetkiniz yok");
  return user;
}

/** Moderatör (ekip üyesi) misafir linkini değiştirebilir. */
export async function resetRoomCodeAction(workspaceId: string, roomId: string) {
  await requireMember(workspaceId);
  await ws.resetRoomCode(workspaceId, roomId);
  revalidatePath(`/panel/${workspaceId}`);
}

/** Moderatör (ekip üyesi) moderatör linkini değiştirebilir. */
export async function resetHostKeyAction(workspaceId: string, roomId: string) {
  await requireMember(workspaceId);
  await ws.resetHostKey(workspaceId, roomId);
  revalidatePath(`/panel/${workspaceId}`);
}

export async function createRoomAction(workspaceId: string, form: FormData) {
  const user = await requireUser();
  if (!(await ws.getMembership(workspaceId, user.id))) throw new Error("Yetkiniz yok");
  await ws.createRoom(workspaceId, user.id, Name.parse(form.get("name")));
  revalidatePath(`/panel/${workspaceId}`);
}

export async function deleteRoomAction(workspaceId: string, roomId: string) {
  await requireOwner(workspaceId);
  await ws.deleteRoom(workspaceId, roomId);
  revalidatePath(`/panel/${workspaceId}`);
}

export async function removeMemberAction(workspaceId: string, userId: string) {
  await requireOwner(workspaceId);
  await ws.removeMember(workspaceId, userId);
  revalidatePath(`/panel/${workspaceId}`);
}

export async function resetInviteAction(workspaceId: string) {
  await requireOwner(workspaceId);
  await ws.resetInvite(workspaceId);
  revalidatePath(`/panel/${workspaceId}`);
}

export async function signOutAction() {
  await auth.api.signOut({ headers: await headers() });
  redirect("/");
}
