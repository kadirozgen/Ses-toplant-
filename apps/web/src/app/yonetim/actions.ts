"use server";
import { revalidatePath } from "next/cache";
import * as admin from "@/lib/admin";

/** Her işlem yöneticiliği yeniden doğrular */
async function requireAdmin() {
  const me = await admin.getAdmin();
  if (!me) throw new Error("Yetkisiz");
  return me;
}

export async function blockUserAction(id: string, blocked: boolean) {
  const me = await requireAdmin();
  if (id !== me.id) await admin.setBlocked(id, blocked);
  revalidatePath("/yonetim");
}

export async function deleteUserAction(id: string) {
  const me = await requireAdmin();
  if (id !== me.id) await admin.deleteUser(id);
  revalidatePath("/yonetim");
}

export async function setPlanAction(id: string, plan: "free" | "premium") {
  await requireAdmin();
  await admin.setPlan(id, plan === "premium" ? "premium" : "free");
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
  await requireAdmin();
  await admin.endMeeting(id);
  revalidatePath("/yonetim");
}

export async function deleteRecordingAction(id: string) {
  await requireAdmin();
  await admin.deleteRecording(id);
  revalidatePath("/yonetim");
}
