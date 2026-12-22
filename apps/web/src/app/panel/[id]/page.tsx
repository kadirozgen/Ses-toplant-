import Link from "next/link";
import { headers } from "next/headers";
import { notFound, redirect } from "next/navigation";
import { PLANS, planId, planLimits } from "@kobi/shared";
import { getSession } from "@/lib/auth";
import * as ws from "@/lib/workspaces";
import { Logo } from "@/components/Logo";
import { CopyButton } from "@/components/CopyButton";
import { WhatsAppButton } from "@/components/WhatsAppButton";
import { VerifyEmailBanner } from "@/components/PasswordForms";
import { ConfirmButton, ScheduleForm } from "@/components/ScheduleForm";
import { mailUiEnabled } from "@/lib/mail";
import { formatTr, listRecordings, listUpcoming } from "@/lib/meetings";
import { staffOf } from "@/lib/admin";
import { shareKey } from "@/lib/recording";
import { recordingExpiresAt } from "@/lib/recording-rules";
import { setRoomLobbyAction, createRoomAction, deleteRecordingAction, deleteRoomAction, deleteScheduledAction, scheduleMeetingAction, resetRoomLinkAction, removeMemberAction, resetInviteAction, signOutAction } from "../actions";

async function origin() {
  const h = await headers();
  const host = h.get("x-forwarded-host") ?? h.get("host");
  const proto = h.get("x-forwarded-proto") ?? "http";
  return process.env.BETTER_AUTH_URL ?? `${proto}://${host}`;
}

export default async function WorkspacePage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const session = await getSession();
  if (!session) redirect(`/giris?next=/panel/${id}`);
  const membership = await ws.getMembership(id, session.user.id);
  if (!membership) notFound();

  const [workspace, rooms, members, all, upcoming, recordings] = await Promise.all([
    ws.getWorkspace(id),
    ws.listRooms(id),
    ws.listMembers(id),
    ws.listWorkspacesForUser(session.user.id),
    listUpcoming(id),
    listRecordings(id),
  ]);
  if (!workspace) notFound();
  const base = await origin();
  const staff = await staffOf(session.user);
  const isOwner = membership.role === "owner";
  const isPersonal = workspace.kind === "personal";
  const limits = planLimits(workspace.plan);
  const inviteUrl = `${base}/davet/${workspace.inviteToken}`;
  const memberLimitReached = limits.maxMembers != null && members.length >= limits.maxMembers;

  return (
    <div className="min-h-screen">
      <header className="border-b border-slate-200 bg-white">
        <div className="mx-auto flex max-w-5xl items-center justify-between px-5 py-3">
          <Logo />
          <div className="flex items-center gap-3 text-sm">
            <nav className="hidden gap-3 sm:flex">
              {all.length > 1 &&
                all.map((w) => (
                  <Link key={w.id} href={`/panel/${w.id}`} className={w.id === id ? "font-semibold" : "text-slate-500"}>
                    {w.kind === "personal" ? "Kişisel" : w.name}
                  </Link>
                ))}
              <Link href="/panel/yeni" className="text-brand-700">+ Yeni alan</Link>
            </nav>
            {staff && <Link href="/yonetim" className="font-semibold text-brand-700">Yönetici</Link>}
            <span className="text-slate-600">{session.user.name}</span>
            <form action={signOutAction}>
              <button className="btn-secondary py-1.5" type="submit">Çıkış</button>
            </form>
          </div>
        </div>
      </header>
      {!session.user.emailVerified && mailUiEnabled() && <VerifyEmailBanner email={session.user.email} />}

      <main className="mx-auto max-w-5xl space-y-6 px-5 py-8">
        {upcoming
          .filter((m) => m.startsAt.getTime() - Date.now() <= 15 * 60_000 && Date.now() - m.startsAt.getTime() <= 60 * 60_000)
          .map((m) => {
            const mins = Math.round((m.startsAt.getTime() - Date.now()) / 60_000);
            return (
              <div key={m.id} className="flex flex-wrap items-center justify-between gap-3 rounded-2xl bg-amber-50 px-5 py-4 ring-1 ring-amber-200" data-testid="soon-banner">
                <p className="text-lg font-semibold text-amber-900">
                  {mins > 0 ? `Toplantınız ${mins} dakika sonra: ` : "Toplantı saati geldi: "}
                  {m.title}
                </p>
                <Link href={`/t/${m.roomCode}`} className="btn-primary">Toplantıya gir</Link>
              </div>
            );
          })}
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <h1 className="text-2xl font-bold">{isPersonal ? "Kişisel alanım" : workspace.name}</h1>
            <p className="text-sm text-slate-600">
              Plan: <span className="font-medium">{PLANS[planId(workspace.plan)].name}</span>
              {" · "}toplantı başına {limits.maxParticipants} kişi
              {limits.maxMeetingMinutes ? `, ${limits.maxMeetingMinutes} dakika` : ", süre sınırı yok"}
            </p>
          </div>
          {planId(workspace.plan) === "free" && <Link href="/premium" className="btn-secondary">Premium'a geç</Link>}
        </div>

        <section className="card">
          <h2 className="text-lg font-semibold">Toplantı salonları</h2>
          <p className="text-sm text-slate-600">Her salonun bir misafir, bir moderatör linki var. Linkler siz yenileyene kadar geçerlidir; yenilenince eski link çalışmaz, süren toplantı etkilenmez.</p>
          <ul className="mt-4 divide-y divide-slate-100" data-testid="room-list">
            {rooms.map((r) => {
              const url = `${base}/t/${r.code}`;
              const hostUrl = r.hostCode ? `${base}/t/${r.hostCode}` : null;
              return (
                <li key={r.id} className="py-4" data-testid="room-item">
                  <div className="flex flex-wrap items-center justify-between gap-3">
                    <p className="font-medium">{r.name}</p>
                    <div className="flex gap-2">
                      <Link href={`/t/${r.code}`} className="btn-primary">Başlat</Link>
                      {isOwner && rooms.length > 1 && (
                        <form action={deleteRoomAction.bind(null, id, r.id)}>
                          <button className="btn-secondary text-red-600" type="submit" aria-label={`${r.name} salonunu sil`}>Sil</button>
                        </form>
                      )}
                    </div>
                  </div>
                  <LinkRow label="Misafir linki" hint="Hesap açmadan katılır" url={url} testId="room-url" share reset={resetRoomLinkAction.bind(null, id, r.id, "guest")} />
                  <form action={setRoomLobbyAction.bind(null, id, r.id, !r.lobby)} className="mt-2 flex flex-wrap items-center justify-between gap-2 rounded-lg bg-slate-50 px-3 py-2">
                    <p className="text-sm text-slate-700">
                      <b>Bekleme salonu:</b> {r.lobby ? "Açık. Misafirler siz kabul edince girer, bir kez kabul edilen bir daha beklemez." : "Kapalı. Misafirler linkle doğrudan girer."}
                    </p>
                    <button className="btn-secondary" type="submit" data-testid="lobby-toggle">{r.lobby ? "Kapat" : "Aç"}</button>
                  </form>
                  {hostUrl && (
                    <LinkRow label="Moderatör linki" hint="Bu linkle gelen moderatör olur; yalnızca güvendiğiniz kişilere verin" url={hostUrl} testId="room-host-url" reset={resetRoomLinkAction.bind(null, id, r.id, "host")} />
                  )}
                </li>
              );
            })}
          </ul>
          <form action={createRoomAction.bind(null, id)} className="mt-4 flex gap-2">
            <input className="input" name="name" placeholder="Yeni salon adı (ör. Haftalık satış)" required minLength={2} maxLength={60} aria-label="Yeni salon adı" />
            <button className="btn-secondary shrink-0" type="submit">Salon ekle</button>
          </form>
        </section>


        <section className="card" data-testid="schedule-section">
          <h2 className="text-lg font-semibold">Planlı toplantılar</h2>
          <p className="text-slate-600">Tarih ve saati seçin. Saati gelince biri salona girdiğinde kayıt kendiliğinden başlar.</p>
          {upcoming.length > 0 && (
            <ul className="mt-4 divide-y divide-slate-100">
              {upcoming.map((m) => (
                <li key={m.id} className="flex flex-wrap items-center justify-between gap-3 py-3" data-testid="scheduled-item">
                  <div>
                    <p className="font-medium">{m.title}</p>
                    <p className="text-slate-600">
                      {formatTr(m.startsAt)}
                      {rooms.length > 1 && ` · ${m.roomName}`}
                    </p>
                    <p className="text-sm">
                      {m.recordStartedAt ? (
                        <span className="text-brand-700">● Kayıt başlatıldı</span>
                      ) : m.autoRecord ? (
                        <span className="text-slate-500">Kayıt saatinde başlayacak</span>
                      ) : (
                        <span className="text-slate-500">Kayıt yok</span>
                      )}
                    </p>
                  </div>
                  <div className="flex flex-wrap gap-2">
                    <Link href={`/davetiye/${m.id}`} className="btn-secondary" data-testid="invite-link">Davetiye ve takvim</Link>
                    <CopyButton text={`${base}/davetiye/${m.id}`} />
                    <WhatsAppButton url={`${base}/davetiye/${m.id}`} message={`${m.title} toplantısına davetlisiniz (${formatTr(m.startsAt)}). Davetiye:`} testId="scheduled-whatsapp" />
                    <form action={deleteScheduledAction.bind(null, id, m.id)}>
                      <ConfirmButton className="btn-secondary text-red-600" message="Planlı toplantı silinsin mi?">Sil</ConfirmButton>
                    </form>
                  </div>
                </li>
              ))}
            </ul>
          )}
          <ScheduleForm autoRecordDefault={planId(workspace.plan) !== "voice"} action={scheduleMeetingAction.bind(null, id)} rooms={rooms.map((r) => ({ id: r.id, name: r.name }))} />
        </section>

        <section className="card" data-testid="recordings-section">
          <h2 className="text-lg font-semibold">Kayıtlar</h2>
          <p className="text-slate-600">Toplantıda moderatör &quot;Yönetim → Kaydı başlat&quot; der. Bir kayıt en çok 2 saat sürer. Kayıt 24 saat sonra kendiliğinden silinir; saklamak istiyorsanız indirin. Kayıtları bu alanın üyeleri ve paylaşım linkini gönderdiğiniz kişiler görür.</p>
          {recordings.length === 0 ? (
            <p className="mt-4 rounded-xl bg-slate-50 px-4 py-6 text-center text-slate-500">Henüz kayıt yok.</p>
          ) : (
            <ul className="mt-4 divide-y divide-slate-100">
              {recordings.map((r) => (
                <li key={r.id} className="py-3" data-testid="recording-item" data-status={r.status}>
                  <div className="flex flex-wrap items-center justify-between gap-3">
                    <div>
                      <p className="font-medium">{r.title}</p>
                      <p className="text-sm text-slate-500">
                        {r.status === "complete"
                          ? `${r.durationSec != null ? `${Math.floor(r.durationSec / 60)} dk ${r.durationSec % 60} sn` : "Hazır"}${r.sizeBytes ? ` · ${(r.sizeBytes / 1048576).toFixed(1)} MB` : ""}`
                          : r.status === "failed"
                            ? "Kayıt alınamadı"
                            : "● Kayıt sürüyor"}
                        {r.startedByName && ` · ${r.startedByName}`}
                      </p>
                      {r.endedAt && <p className="text-sm text-amber-700">Silinme: {formatTr(recordingExpiresAt(r.endedAt))}</p>}
                    </div>
                    <div className="flex flex-wrap gap-2">
                      {r.status === "complete" && (
                        <>
                          <WhatsAppButton url={`${base}/izle/${r.id}?k=${shareKey(r.id)}`} message="Toplantı kaydı (24 saat içinde izleyin):" label="Paylaş" testId="recording-share" />
                          <CopyButton text={`${base}/izle/${r.id}?k=${shareKey(r.id)}`} label="Linki kopyala" />
                        </>
                      )}
                      {r.status === "complete" && (
                        <a href={`/api/recordings/${r.id}?indir=1`} className="btn-primary" data-testid="recording-download">İndir</a>
                      )}
                      {(r.status === "complete" || r.status === "failed") && (
                        <form action={deleteRecordingAction.bind(null, id, r.id)}>
                          <ConfirmButton className="btn-secondary text-red-600" message="Kayıt kalıcı olarak silinsin mi?">Sil</ConfirmButton>
                        </form>
                      )}
                    </div>
                  </div>
                  {r.status === "complete" && (
                    <video className="mt-3 w-full rounded-xl bg-black" controls preload="none" src={`/api/recordings/${r.id}`} />
                  )}
                </li>
              ))}
            </ul>
          )}
        </section>

        {isPersonal ? (
          <section className="card">
            <h2 className="text-lg font-semibold">Ekip lazım mı?</h2>
            <p className="text-sm text-slate-600">Kişisel alanda ekip üyesi yoktur. Ekibinle çalışmak için bir şirket alanı oluştur.</p>
            <Link href="/panel/yeni" className="btn-secondary mt-3">Şirket oluştur</Link>
          </section>
        ) : (
        <section className="card">
          <h2 className="text-lg font-semibold">Ekip</h2>
          <p className="text-sm text-slate-600">
            Ekip üyeleri toplantılarda moderatördür: başkalarını sessize alabilir ve çıkarabilir.
            {limits.maxMembers != null && ` Ücretsiz planda en fazla ${limits.maxMembers} üye.`}
          </p>
          <ul className="mt-4 divide-y divide-slate-100">
            {members.map((m) => (
              <li key={m.id} className="flex items-center justify-between py-2.5">
                <div>
                  <p className="font-medium">{m.name} {m.role === "owner" && <span className="ml-1 rounded bg-brand-50 px-1.5 py-0.5 text-xs text-brand-700">sahip</span>}</p>
                  <p className="text-xs text-slate-500">{m.email}</p>
                </div>
                {isOwner && m.role !== "owner" && (
                  <form action={removeMemberAction.bind(null, id, m.id)}>
                    <button className="text-sm text-red-600 hover:underline" type="submit">Çıkar</button>
                  </form>
                )}
              </li>
            ))}
          </ul>
          {isOwner && (
            <div className="mt-4 rounded-lg bg-slate-50 p-4">
              <p className="text-sm font-medium">Davet linki</p>
              {memberLimitReached ? (
                <p className="mt-1 text-sm text-amber-700">Üye sınırına ulaştınız. Daha fazla üye için Premium'a geçin.</p>
              ) : (
                <>
                  <p className="mt-1 break-all font-mono text-xs text-slate-600" data-testid="invite-url">{inviteUrl}</p>
                  <div className="mt-2 flex gap-2">
                    <CopyButton text={inviteUrl} />
                    <form action={resetInviteAction.bind(null, id)}>
                      <button className="btn-secondary" type="submit">Linki yenile</button>
                    </form>
                  </div>
                </>
              )}
            </div>
          )}
        </section>
        )}
      </main>
    </div>
  );
}

function LinkRow({ label, hint, url, testId, reset, share = false }: { label: string; hint: string; url: string; testId: string; reset: () => Promise<void>; share?: boolean }) {
  return (
    <div className="mt-2 flex flex-wrap items-center justify-between gap-2 rounded-lg bg-slate-50 px-3 py-2">
      <div className="min-w-0">
        <p className="text-xs font-medium text-slate-700">{label} <span className="font-normal text-slate-500">· {hint}</span></p>
        <p className="truncate font-mono text-xs text-slate-500" data-testid={testId}>{url}</p>
      </div>
      <div className="flex flex-wrap gap-2">
        <CopyButton text={url} />
        {share && <WhatsAppButton url={url} label="WhatsApp" testId={`${testId}-whatsapp`} />}
        <form action={reset}>
          <button className="btn-secondary" type="submit" title="Eski link çalışmaz hale gelir">Yenile</button>
        </form>
      </div>
    </div>
  );
}
