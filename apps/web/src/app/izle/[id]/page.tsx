import type { Metadata } from "next";
import { eq } from "drizzle-orm";
import { notFound } from "next/navigation";
import { Logo } from "@/components/Logo";
import { db, schema } from "@/lib/db";
import { formatTr } from "@/lib/meetings";
import { validShareKey } from "@/lib/recording";
import { recordingExpiresAt } from "@/lib/recording-rules";

export const metadata: Metadata = { title: "Toplantı kaydı", robots: { index: false, follow: false }, referrer: "no-referrer" };

/** Moderatörün paylaştığı kayıt. Hesap gerekmez; kayıt silinince sayfa da kapanır. */
export default async function SharedRecordingPage({ params, searchParams }: { params: Promise<{ id: string }>; searchParams: Promise<{ k?: string }> }) {
  const { id } = await params;
  const { k } = await searchParams;
  if (!validShareKey(id, k)) notFound();
  const [rec] = await db.select().from(schema.recording).where(eq(schema.recording.id, id));
  if (!rec || rec.status !== "complete" || !rec.endedAt) notFound();
  const src = `/api/recordings/${rec.id}?k=${k}`;

  return (
    <main className="mx-auto max-w-3xl space-y-4 px-5 py-8">
      <Logo />
      <h1 className="text-xl font-semibold">{rec.title}</h1>
      <p className="text-slate-600">Bu kayıt {formatTr(recordingExpiresAt(rec.endedAt))} tarihinde silinecek.</p>
      <video className="w-full rounded-xl bg-black" controls preload="metadata" src={src} data-testid="shared-video" />
      <a href={`${src}&indir=1`} className="btn-primary" data-testid="shared-download">İndir</a>
    </main>
  );
}
