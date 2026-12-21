import { redirect } from "next/navigation";
import { getSession } from "@/lib/auth";
import { listWorkspacesForUser } from "@/lib/workspaces";
import { Logo } from "@/components/Logo";
import { createPersonalWorkspaceAction, createWorkspaceAction } from "./actions";

export default async function PanelHome() {
  const session = await getSession();
  if (!session) redirect("/giris?next=/panel");
  const list = await listWorkspacesForUser(session.user.id);
  if (list.length) redirect(`/panel/${list[0].id}`);

  return (
    <main className="mx-auto max-w-md px-5 py-12">
      <Logo />
      <h1 className="mt-8 text-2xl font-bold">Nasıl kullanacaksın?</h1>
      <p className="mt-1 text-slate-600">Bireysel kullanımda şirket adı gerekmez. Şirket hesabında ekibini davet edebilirsin.</p>

      <form action={createPersonalWorkspaceAction} className="card mt-6">
        <h2 className="text-lg font-semibold">Bireysel</h2>
        <p className="mt-1 text-sm text-slate-600">Kendi adına toplantı odası aç, linki paylaş.</p>
        <button className="btn-primary mt-4 w-full" type="submit" data-testid="personal-start">Bireysel devam et</button>
      </form>

      <form action={createWorkspaceAction} className="card mt-4 space-y-4">
        <h2 className="text-lg font-semibold">Şirket</h2>
        <div>
          <label className="label" htmlFor="name">Şirket adı</label>
          <input className="input" id="name" name="name" required minLength={2} maxLength={60} placeholder="Örn. Özgen Danışmanlık" />
        </div>
        <button className="btn-secondary w-full" type="submit">Şirketi oluştur</button>
      </form>
    </main>
  );
}
