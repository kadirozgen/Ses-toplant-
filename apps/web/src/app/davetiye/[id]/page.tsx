import Link from "next/link";
import { notFound } from "next/navigation";
import { CalendarPlus, Download, LogIn } from "lucide-react";
import { Logo } from "@/components/Logo";
import { CopyButton } from "@/components/CopyButton";
import { WhatsAppButton } from "@/components/WhatsAppButton";
import { Reminder } from "@/components/Reminder";
import { formatTr, getScheduledPublic, googleCalendarUrl } from "@/lib/meetings";
import { siteOrigin } from "@/lib/origin";

export const dynamic = "force-dynamic";
export const metadata = { title: "Toplantı daveti · Toplantı" };

export default async function InvitePage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const m = await getScheduledPublic(id);
  if (!m) notFound();
  const base = await siteOrigin();
  const joinUrl = `${base}/t/${m.roomCode}`;
  const organizer = m.workspaceKind === "personal" ? m.roomName : m.workspaceName;
  const inviteUrl = `${base}/davetiye/${m.id}`;

  return (
    <main className="mx-auto max-w-lg px-5 py-10">
      <Logo />
      <div className="card mt-6 space-y-5">
        <div>
          <p className="text-slate-500">Toplantı daveti · {organizer}</p>
          <h1 className="mt-1 text-2xl font-bold" data-testid="invite-title">{m.title}</h1>
          <p className="mt-2 text-xl text-slate-800" data-testid="invite-when">{formatTr(m.startsAt)}</p>
          {m.autoRecord && <p className="mt-1 text-sm text-slate-500">Bu toplantı kaydedilecek.</p>}
        </div>
        <Reminder startsAt={m.startsAt.toISOString()} title={m.title} joinUrl={joinUrl} />
        <Link href={`/t/${m.roomCode}`} className="btn-primary w-full py-4 text-lg"><LogIn size={20} /> Toplantıya katıl</Link>
        <div className="grid gap-2 sm:grid-cols-2">
          <a href={googleCalendarUrl({ title: m.title, startsAt: m.startsAt, joinUrl, organizer })} target="_blank" rel="noopener noreferrer" className="btn-secondary" data-testid="add-google">
            <CalendarPlus size={18} /> Google Takvim&apos;e ekle
          </a>
          <a href={`/api/davetiye/${m.id}/ics`} className="btn-secondary" data-testid="add-ics">
            <Download size={18} /> Telefon takvimine ekle
          </a>
        </div>
        <p className="text-sm text-slate-500">Takvime eklerseniz telefonunuz toplantıdan 15 dakika önce sizi uyarır.</p>
        <div className="flex items-center justify-between gap-2 rounded-xl bg-slate-50 px-4 py-3">
          <p className="min-w-0 truncate text-sm text-slate-600">Bu daveti başkalarına gönderin</p>
          <div className="flex flex-wrap gap-2">
            <CopyButton text={inviteUrl} />
            <WhatsAppButton url={inviteUrl} label="WhatsApp" message={`${m.title} toplantısına davetlisiniz (${formatTr(m.startsAt)}). Davetiye:`} testId="invite-whatsapp" />
          </div>
        </div>
      </div>
    </main>
  );
}
