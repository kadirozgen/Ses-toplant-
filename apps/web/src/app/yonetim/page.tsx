import type { Metadata } from "next";
import { PLANS, planId, type PlanId } from "@kobi/shared";
import Link from "next/link";
import { notFound } from "next/navigation";
import { Logo } from "@/components/Logo";
import { ConfirmButton } from "@/components/ScheduleForm";
import { getStaff, LIST_LIMIT, overview } from "@/lib/admin";
import { formatTr } from "@/lib/meetings";
import * as act from "./actions";

export const metadata: Metadata = { title: "Yönetici paneli", robots: { index: false, follow: false } };

function Card({ title, empty, testId, children }: { title: string; empty: boolean; testId: string; children: React.ReactNode }) {
  return (
    <section className="card" data-testid={testId}>
      <h2 className="text-lg font-semibold">{title}</h2>
      {empty ? <p className="mt-3 text-slate-500">Kayıt yok.</p> : <ul className="mt-3 divide-y divide-slate-100">{children}</ul>}
    </section>
  );
}

function Row({ title, detail, children }: { title: string; detail: string; children: React.ReactNode }) {
  return (
    <li className="flex flex-wrap items-center justify-between gap-3 py-3">
      <div className="min-w-0">
        <p className="break-words font-medium">{title}</p>
        <p className="break-words text-sm text-slate-500">{detail}</p>
      </div>
      <div className="flex flex-wrap gap-2">{children}</div>
    </li>
  );
}

function Act({ action, label, ask, danger }: { action: () => Promise<void>; label: string; ask: string; danger?: boolean }) {
  return (
    <form action={action}>
      <ConfirmButton className={danger ? "btn-secondary text-red-600" : "btn-secondary"} message={ask}>{label}</ConfirmButton>
    </form>
  );
}

/** Alanın paketini değiştiren üç parçalı düğme; seçili olan dolu görünür */
function PlanSwitch({ id, name, current }: { id: string; name: string; current: PlanId }) {
  return (
    <div role="group" aria-label={`${name} paketi`} className="flex w-full overflow-hidden rounded-xl ring-1 ring-slate-300 sm:w-auto">
      {(["free", "premium", "voice"] as const).map((p) => (
        <form key={p} action={act.setPlanAction.bind(null, id, p)} className="flex flex-1 border-l border-slate-300 first:border-l-0">
          <ConfirmButton
            className={`w-full px-3 py-2 text-sm font-semibold ${p === current ? "pointer-events-none bg-brand-600 text-white" : "bg-white text-slate-700 hover:bg-slate-100"}`}
            message={`${name} paketi "${PLANS[p].name}" olsun mu?`}
          >
            <span aria-current={p === current ? "true" : undefined}>{PLANS[p].name}</span>
          </ConfirmButton>
        </form>
      ))}
    </div>
  );
}

export default async function AdminPage({ searchParams }: { searchParams: Promise<{ ara?: string }> }) {
  const me = await getStaff();
  // Yetkisi olmayana sayfa yokmuş gibi davranılır
  if (!me) notFound();
  const isOwner = me.role === "admin";
  const search = ((await searchParams).ara ?? "").trim().slice(0, 80);
  const d = await overview(search);

  return (
    <div className="min-h-screen">
      <header className="border-b border-slate-200 bg-white">
        <div className="mx-auto flex max-w-5xl items-center justify-between px-5 py-3">
          <Logo />
          <Link href="/panel" className="btn-secondary">Panelime dön</Link>
        </div>
      </header>
      <main className="mx-auto max-w-5xl space-y-6 px-5 py-8">
        <h1 className="text-2xl font-bold">Yönetici paneli</h1>
        {!isOwner && <p className="text-slate-600">Site moderatörüsünüz: kullanıcıları engelleyebilir ve süren toplantıyı bitirebilirsiniz.</p>}
        <dl className="grid grid-cols-2 gap-3 sm:grid-cols-4">
          {[
            ["Kullanıcı", d.totals.users],
            ...(isOwner ? [["Alan", d.totals.workspaces]] : []),
            ["Salon", d.totals.rooms],
            ...(isOwner ? [["Toplantı kaydı", d.totals.recordings]] : []),
          ].map(([label, n]) => (
            <div key={label} className="card">
              <dt className="text-sm text-slate-500">{label}</dt>
              <dd className="text-3xl font-bold">{n}</dd>
            </div>
          ))}
        </dl>

        <form className="flex gap-2" role="search">
          <input className="input" name="ara" defaultValue={search} placeholder="Ad ya da e-posta ile ara" aria-label="Ara" />
          <button className="btn-primary shrink-0" type="submit">Ara</button>
        </form>
        <p className="text-sm text-slate-500">Her listede en yeni {LIST_LIMIT} satır görünür; daha eskisini arayarak bulun.</p>

        <Card title="Şu an süren toplantılar" testId="admin-live" empty={!d.live?.length}>
          {d.live?.map((m) => (
            <Row key={m.id} title={m.name} detail={`${m.workspaceName} · ${m.people} kişi`}>
              <Act action={act.endMeetingAction.bind(null, m.id)} label="Toplantıyı bitir" ask="Toplantı herkes için bitirilsin mi?" danger />
            </Row>
          ))}
        </Card>

        <Card title="Kullanıcılar" testId="admin-users" empty={!d.users.length}>
          {d.users.map((u) => (
            <Row
              key={u.id}
              title={`${u.name}${u.blocked ? " (engelli)" : ""}${u.admin ? " (yönetici)" : u.moderator ? " (site moderatörü)" : ""}${u.id === me.id ? " (siz)" : ""}`}
              detail={`${u.email} · ${u.verified ? "e-posta doğrulandı" : "doğrulanmadı"} · ${formatTr(u.createdAt)}`}
            >
              {u.id !== me.id && (isOwner || (!u.admin && !u.moderator)) && (
                <Act
                  action={act.blockUserAction.bind(null, u.id, !u.blocked)}
                  label={u.blocked ? "Engeli kaldır" : "Engelle"}
                  ask={u.blocked ? `${u.email} yeniden giriş yapabilsin mi?` : `${u.email} engellensin mi? Giriş yapamaz, salonları kapanır.`}
                />
              )}
              {isOwner && u.id !== me.id && !u.admin && (
                <>
                  {(u.moderator || (u.verified && !u.blocked)) && (
                    <Act
                      action={act.setModeratorAction.bind(null, u.id, !u.moderator)}
                      label={u.moderator ? "Moderatörlüğü al" : "Moderatör yap"}
                      ask={u.moderator ? `${u.email} artık yönetici paneline giremesin mi?` : `${u.email} yönetici paneline girebilsin mi? Kullanıcıları engelleyebilir ve toplantı bitirebilir.`}
                    />
                  )}
                  <Act action={act.deleteUserAction.bind(null, u.id)} label="Sil" ask={`${u.email} hesabı, salonları ve kayıtları KALICI olarak silinsin mi?`} danger />
                </>
              )}
            </Row>
          ))}
        </Card>

        {isOwner && (
        <Card title="Alanlar (kişisel ve şirket)" testId="admin-workspaces" empty={!d.workspaces.length}>
          {d.workspaces.map((w) => (
            <Row key={w.id} title={w.name} detail={`${w.kind === "personal" ? "Kişisel" : "Şirket"} · ${PLANS[planId(w.plan)].name} · ${w.owner}`}>
              <PlanSwitch id={w.id} name={w.name} current={planId(w.plan)} />
              <Act action={act.deleteWorkspaceAction.bind(null, w.id)} label="Sil" ask={`${w.name} alanı, salonları ve kayıtları KALICI olarak silinsin mi?`} danger />
            </Row>
          ))}
        </Card>

        )}

        <Card title="Toplantı salonları" testId="admin-rooms" empty={!d.rooms.length}>
          {d.rooms.map((r) => (
            <Row key={r.id} title={r.name} detail={`${r.workspaceName} · ${r.owner}`}>
              {isOwner && <Act action={act.deleteSalonAction.bind(null, r.id)} label="Sil" ask={`${r.name} salonu silinsin mi? Linkleri çalışmaz olur.`} danger />}
            </Row>
          ))}
        </Card>

        {isOwner && (
        <Card title="Toplantı kayıtları" testId="admin-recordings" empty={!d.recordings.length}>
          {d.recordings.map((r) => (
            <Row key={r.id} title={r.title} detail={`${r.workspaceName}${r.sizeBytes ? ` · ${(r.sizeBytes / 1048576).toFixed(1)} MB` : ""}`}>
              {(r.status === "complete" || r.status === "failed") && (
                <Act action={act.deleteRecordingAction.bind(null, r.id)} label="Sil" ask="Kayıt kalıcı olarak silinsin mi?" danger />
              )}
            </Row>
          ))}
        </Card>
        )}
      </main>
    </div>
  );
}
