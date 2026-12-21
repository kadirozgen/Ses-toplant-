import { notFound } from "next/navigation";
import { isRoomCode } from "@kobi/shared";
import { getSession } from "@/lib/auth";
import { findRoomByCode } from "@/lib/workspaces";
import { Meeting } from "@/components/meeting/Meeting";

export default async function MeetingPage({ params, searchParams }: { params: Promise<{ code: string }>; searchParams: Promise<{ m?: string }> }) {
  const { code } = await params;
  const { m } = await searchParams;
  if (!isRoomCode(code)) notFound();
  const room = await findRoomByCode(code);
  if (!room) notFound();
  const session = await getSession();
  return <Meeting code={code} title={`${room.workspaceName} · ${room.name}`} defaultName={session?.user.name ?? ""} signedIn={!!session} moderatorKey={typeof m === "string" ? m : undefined} />;
}
