"use server";
import { redirect } from "next/navigation";
import { revalidatePath } from "next/cache";
import { z } from "zod";
import { auth, getSession } from "@/lib/auth";
import * as ws from "@/lib/workspaces";
import * as meetings from "@/lib/meetings";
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

export async function setRoomLobbyAction(workspaceId: string, roomId: string, lobby: boolean) {
  const user = await requireUser();
  if (!(await ws.getMembership(workspaceId, user.id))) throw new Error("Yetkiniz yok");
  await ws.setRoomLobby(workspaceId, roomId, lobby);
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

async function requireMember(workspaceId: string) {
  const user = await requireUser();
  if (!(await ws.getMembership(workspaceId, user.id))) throw new Error("Yetkiniz yok");
  return user;
}

export type ScheduleState = { error?: string; ok?: boolean };

export async function scheduleMeetingAction(workspaceId: string, _prev: ScheduleState, form: FormData): Promise<ScheduleState> {
  const user = await requireMember(workspaceId);
  const title = String(form.get("title") ?? "").trim() || "Toplantı";
  const startsAt = meetings.parseIstanbulLocal(String(form.get("startsAt") ?? ""));
  if (!startsAt) return { error: "Tarih ve saati seçin." };
  if (startsAt.getTime() < Date.now() - 5 * 60_000) return { error: "Geçmiş bir saat seçtiniz." };
  await meetings.scheduleMeeting(workspaceId, user.id, {
    roomId: String(form.get("roomId") ?? ""),
    title: title.slice(0, 80),
    startsAt,
    autoRecord: form.get("autoRecord") === "on",
  });
  revalidatePath(`/panel/${workspaceId}`);
  return { ok: true };
}

export async function deleteScheduledAction(workspaceId: string, id: string) {
  await requireMember(workspaceId);
  await meetings.deleteScheduled(workspaceId, id);
  revalidatePath(`/panel/${workspaceId}`);
}

export async function deleteRecordingAction(workspaceId: string, id: string) {
  await requireMember(workspaceId);
  await meetings.deleteRecording(workspaceId, id);
  revalidatePath(`/panel/${workspaceId}`);
}

export async function signOutAction() {
  await auth.api.signOut({ headers: await headers() });
  redirect("/");
}
