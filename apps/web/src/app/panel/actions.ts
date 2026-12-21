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
  const id = await ws.createWorkspace(user.id, name);
  redirect(`/panel/${id}`);
}

export async function createPersonalWorkspaceAction() {
  const user = await requireUser();
  const existing = await ws.findPersonalWorkspace(user.id);
  const id = existing?.id ?? (await ws.createWorkspace(user.id, `${user.name} · Kişisel`, "personal"));
  redirect(`/panel/${id}`);
}

export async function createRoomAction(workspaceId: string, form: FormData) {
  const user = await requireUser();
  if (!(await ws.getMembership(workspaceId, user.id))) throw new Error("Yetkiniz yok");
  await ws.createRoom(workspaceId, user.id, Name.parse(form.get("name")));
  revalidatePath(`/panel/${workspaceId}`);
}

export async function resetRoomLinkAction(workspaceId: string, roomId: string, which: ws.LinkKind) {
  const user = await requireUser();
  if (!(await ws.getMembership(workspaceId, user.id))) throw new Error("Yetkiniz yok");
  await ws.resetRoomCode(workspaceId, roomId, which);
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
