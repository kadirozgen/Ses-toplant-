import Link from "next/link";
import { headers } from "next/headers";
import { notFound, redirect } from "next/navigation";
import { PLANS, planLimits } from "@kobi/shared";
import { getSession } from "@/lib/auth";
import * as ws from "@/lib/workspaces";
import { Logo } from "@/components/Logo";
import { CopyButton } from "@/components/CopyButton";
import { createRoomAction, deleteRoomAction, removeMemberAction, resetInviteAction, signOutAction } from "../actions";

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
              Plan: <span className="font-medium">{PLANS[workspace.plan === "premium" ? "premium" : "free"].name}</span>
              {" · "}toplantı başına {limits.maxParticipants} kişi
              {limits.maxMeetingMinutes ? `, ${limits.maxMeetingMinutes} dakika` : ", süre sınırı yok"}
            </p>
          </div>
          {workspace.plan !== "premium" && <Link href="/premium" className="btn-secondary">Premium'a geç</Link>}
        </div>

        <section className="card">
          <h2 className="text-lg font-semibold">Toplantı odaları</h2>
          <p className="text-sm text-slate-600">Her odanın linki kalıcıdır. Linki paylaşın, misafirler hesap açmadan katılabilir.</p>
          <ul className="mt-4 divide-y divide-slate-100" data-testid="room-list">
            {rooms.map((r) => {
              const url = `${base}/t/${r.code}`;
              return (
                <li key={r.id} className="flex flex-wrap items-center justify-between gap-3 py-3">
                  <div className="min-w-0">
                    <p className="font-medium">{r.name}</p>
                    <p className="truncate font-mono text-xs text-slate-500" data-testid="room-url">{url}</p>
                  </div>
                  <div className="flex gap-2">
                    <CopyButton text={url} />
                    <Link href={`/t/${r.code}`} className="btn-primary">Başlat</Link>
                    {isOwner && rooms.length > 1 && (
                      <form action={deleteRoomAction.bind(null, id, r.id)}>
                        <button className="btn-secondary text-red-600" type="submit" aria-label={`${r.name} odasını sil`}>Sil</button>
                      </form>
                    )}
                  </div>
                </li>
              );
            })}
          </ul>
          <form action={createRoomAction.bind(null, id)} className="mt-4 flex gap-2">
            <input className="input" name="name" placeholder="Yeni oda adı (ör. Haftalık satış)" required minLength={2} maxLength={60} aria-label="Yeni oda adı" />
            <button className="btn-secondary shrink-0" type="submit">Oda ekle</button>
          </form>
        </section>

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
      </main>
    </div>
  );
}
