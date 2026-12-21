import Link from "next/link";
import { redirect } from "next/navigation";
import { getSession } from "@/lib/auth";
import { findWorkspaceByInvite, joinWorkspaceByInvite } from "@/lib/workspaces";
import { Logo } from "@/components/Logo";

async function accept(token: string) {
  "use server";
  const session = await getSession();
  if (!session) redirect(`/giris?next=/davet/${token}`);
  const { result, workspaceId } = await joinWorkspaceByInvite(token, session.user.id);
  if (result === "joined" || result === "already_member") redirect(`/panel/${workspaceId}`);
  redirect(`/davet/${token}?hata=${result}`);
}

export default async function InvitePage({ params, searchParams }: { params: Promise<{ token: string }>; searchParams: Promise<{ hata?: string }> }) {
  const { token } = await params;
  const { hata } = await searchParams;
  const ws = await findWorkspaceByInvite(token);
  const session = await getSession();

  return (
    <main className="mx-auto max-w-md px-5 py-12">
      <Logo />
      {!ws ? (
        <div className="card mt-8">
          <h1 className="text-xl font-bold">Davet geçersiz</h1>
          <p className="mt-2 text-slate-600">Bu davet linki yenilenmiş ya da hiç var olmamış olabilir. Şirket yöneticinizden yeni bir link isteyin.</p>
        </div>
      ) : (
        <div className="card mt-8">
          <h1 className="text-xl font-bold">{ws.name} sizi davet ediyor</h1>
          <p className="mt-2 text-slate-600">Katılınca şirketin toplantı odalarını görür ve toplantılarda moderatör olursunuz.</p>
          {hata === "limit_reached" && (
            <p className="mt-3 rounded-lg bg-amber-50 px-3 py-2 text-sm text-amber-800" role="alert">
              Bu şirket ücretsiz plandaki üye sınırına ulaştı. Yöneticinin Premium'a geçmesi gerekiyor.
            </p>
          )}
          {session ? (
            <form action={accept.bind(null, token)} className="mt-5">
              <button className="btn-primary w-full" type="submit">Daveti kabul et</button>
            </form>
          ) : (
            <div className="mt-5 flex gap-2">
              <Link className="btn-primary flex-1" href={`/kayit?next=/davet/${token}`}>Kayıt ol</Link>
              <Link className="btn-secondary flex-1" href={`/giris?next=/davet/${token}`}>Giriş yap</Link>
            </div>
          )}
        </div>
      )}
    </main>
  );
}
