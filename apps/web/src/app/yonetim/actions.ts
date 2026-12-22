"use server";
import { revalidatePath } from "next/cache";
import { planId } from "@kobi/shared";
import * as admin from "@/lib/admin";

/** Her işlem yetkiyi yeniden doğrular. Silme, plan ve moderatör atama yalnız yöneticinindir. */
async function requireStaff() {
  const me = await admin.getStaff();
  if (!me) throw new Error("Yetkisiz");
  return me;
}

async function requireAdmin() {
  const me = await requireStaff();
  if (me.role !== "admin") throw new Error("Yetkisiz");
  return me;
}

export async function blockUserAction(id: string, blocked: boolean) {
  const me = await requireStaff();
  // Moderatör, yöneticiye ya da başka moderatöre dokunamaz
  if (id !== me.id && (me.role === "admin" || !(await admin.isStaffAccount(id)))) await admin.setBlocked(id, blocked);
  revalidatePath("/yonetim");
}

export async function deleteUserAction(id: string) {
  const me = await requireAdmin();
  if (id !== me.id) await admin.deleteUser(id);
  revalidatePath("/yonetim");
}

export async function setModeratorAction(id: string, moderator: boolean) {
  await requireAdmin();
  await admin.setSiteModerator(id, moderator);
  revalidatePath("/yonetim");
}

export async function setPlanAction(id: string, plan: string) {
  await requireAdmin();
  await admin.setPlan(id, planId(plan));
  revalidatePath("/yonetim");
}

export async function deleteWorkspaceAction(id: string) {
  await requireAdmin();
  await admin.deleteWorkspace(id);
  revalidatePath("/yonetim");
}

export async function deleteSalonAction(id: string) {
  await requireAdmin();
  await admin.deleteRoom(id);
  revalidatePath("/yonetim");
}

export async function endMeetingAction(id: string) {
  await requireStaff();
  await admin.endMeeting(id);
  revalidatePath("/yonetim");
}

export async function deleteRecordingAction(id: string) {
  await requireAdmin();
  await admin.deleteRecording(id);
  revalidatePath("/yonetim");
}
