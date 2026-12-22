import { notFound } from "next/navigation";
import { isRoomCode } from "@kobi/shared";
import { getSession } from "@/lib/auth";
import { canModerate, findRoomByCode } from "@/lib/workspaces";
import { Meeting } from "@/components/meeting/Meeting";

export default async function MeetingPage({ params }: { params: Promise<{ code: string }> }) {
  const { code } = await params;
  if (!isRoomCode(code)) notFound();
  const room = await findRoomByCode(code);
  if (!room) notFound();
  const session = await getSession();
  // Bekleme salonundan geçecek misafire "referans kişi" alanı gösterilir
  const waitsInLobby = room.lobby && !(await canModerate(room, session?.user.id));
  return (
    <Meeting
      code={code}
      title={`${room.workspaceName} · ${room.name}`}
      defaultName={session?.user.name ?? ""}
      signedIn={!!session}
      askReference={waitsInLobby}
    />
  );
}
