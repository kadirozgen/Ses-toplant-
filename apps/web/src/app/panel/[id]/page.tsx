import Link from "next/link";
import { headers } from "next/headers";
import { notFound, redirect } from "next/navigation";
import { PLANS, planLimits } from "@kobi/shared";
import { getSession } from "@/lib/auth";
import * as ws from "@/lib/workspaces";
import { Logo } from "@/components/Logo";
import { CopyButton } from "@/components/CopyButton";
import {
  createRoomAction,
  deleteRoomAction,
  removeMemberAction,
  resetHostKeyAction,
  resetInviteAction,
  resetRoomCodeAction,
  signOutAction,
} from "../actions";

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

  const [workspace, rooms, members, all] = await Promise.all([
    ws.getWorkspace(id),
    ws.listRooms(id),
    ws.listMembers(id),
    ws.listWorkspacesForUser(session.user.id),
  ]);
  if (!workspace) notFound();
  const base = await origin();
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
            {all.length > 1 && (
              <nav className="hidden gap-2 sm:flex">
                {all.map((w) => (
                  <Link key={w.id} href={`/panel/${w.id}`} className={w.id === id ? "font-semibold" : "text-slate-500"}>
                    {w.name}
                  </Link>
                ))}
              </nav>
            )}
            <span className="text-slate-600">{session.user.name}</span>
            <form action={signOutAction}>
              <button className="btn-secondary py-1.5" type="submit">Çıkış</button>
            </form>
          </div>
        </div>
      </header>

      <main className="mx-auto max-w-5xl space-y-6 px-5 py-8">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <h1 className="text-2xl font-bold">{workspace.name}</h1>
            <p className="text-sm text-slate-600">
              {isPersonal ? "Bireysel hesap · " : ""}Plan: <span className="font-medium">{PLANS[workspace.plan === "premium" ? "premium" : "free"].name}</span>
              {" · "}toplantı başına {limits.maxParticipants} kişi
              {limits.maxMeetingMinutes ? `, ${limits.maxMeetingMinutes} dakika` : ", süre sınırı yok"}
            </p>
          </div>
          {workspace.plan !== "premium" && <Link href="/premium" className="btn-secondary">Premium'a geç</Link>}
        </div>

        <section className="card">
          <h2 className="text-lg font-semibold">Toplantı odaları</h2>
          <p className="text-sm text-slate-600">
            Her odanın iki linki var. <strong>Misafir linki</strong> ile hesap açmadan katılınır.{" "}
            <strong>Moderatör linki</strong> ile gelen kişi hesabı olmasa da moderatör olur: başkalarını sessize alabilir ve çıkarabilir.
            Linkler siz değiştirene kadar geçerli kalır.
          </p>
          <ul className="mt-4 divide-y divide-slate-100" data-testid="room-list">
            {rooms.map((r) => {
              const url = `${base}/t/${r.code}`;
              const hostUrl = `${url}?m=${r.hostKey}`;
              return (
                <li key={r.id} className="space-y-3 py-4">
                  <div className="flex flex-wrap items-center justify-between gap-3">
                    <p className="font-medium">{r.name}</p>
                    <div className="flex gap-2">
                      <Link href={`/t/${r.code}`} className="btn-primary">Başlat</Link>
                      {isOwner && rooms.length > 1 && (
                        <form action={deleteRoomAction.bind(null, id, r.id)}>
                          <button className="btn-secondary text-red-600" type="submit" aria-label={`${r.name} odasını sil`}>Sil</button>
                        </form>
                      )}
                    </div>
                  </div>
                  <LinkRow
                    label="Misafir linki"
                    url={url}
                    testId="room-url"
                    resetAction={resetRoomCodeAction.bind(null, id, r.id)}
                    resetLabel={`${r.name} misafir linkini değiştir`}
                  />
                  <LinkRow
                    label="Moderatör linki"
                    url={hostUrl}
                    testId="host-url"
                    resetAction={resetHostKeyAction.bind(null, id, r.id)}
                    resetLabel={`${r.name} moderatör linkini değiştir`}
                    warn="Yalnızca güvendiğiniz kişilerle paylaşın."
                  />
                </li>
              );
            })}
          </ul>
          <form action={createRoomAction.bind(null, id)} className="mt-4 flex gap-2">
            <input className="input" name="name" placeholder="Yeni oda adı (ör. Haftalık satış)" required minLength={2} maxLength={60} aria-label="Yeni oda adı" />
            <button className="btn-secondary shrink-0" type="submit">Oda ekle</button>
          </form>
        </section>

        {!isPersonal && (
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

function LinkRow(props: {
  label: string;
  url: string;
  testId: string;
  resetAction: () => Promise<void>;
  resetLabel: string;
  warn?: string;
}) {
  return (
    <div className="rounded-lg bg-slate-50 p-3">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <p className="text-sm font-medium">
          {props.label}
          {props.warn && <span className="ml-2 font-normal text-xs text-amber-700">{props.warn}</span>}
        </p>
        <div className="flex gap-2">
          <CopyButton text={props.url} />
          <form action={props.resetAction}>
            <button className="btn-secondary" type="submit" aria-label={props.resetLabel}>Değiştir</button>
          </form>
        </div>
      </div>
      <p className="mt-1 break-all font-mono text-xs text-slate-500" data-testid={props.testId}>{props.url}</p>
    </div>
  );
}
