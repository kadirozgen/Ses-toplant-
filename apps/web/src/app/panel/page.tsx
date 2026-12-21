import { redirect } from "next/navigation";
import { getSession } from "@/lib/auth";
import { listWorkspacesForUser } from "@/lib/workspaces";
import { Logo } from "@/components/Logo";
import { createWorkspaceAction } from "./actions";

export default async function PanelHome() {
  const session = await getSession();
  if (!session) redirect("/giris?next=/panel");
  const list = await listWorkspacesForUser(session.user.id);
  if (list.length) redirect(`/panel/${list[0].id}`);

  return (
    <main className="mx-auto max-w-md px-5 py-12">
      <Logo />
      <h1 className="mt-8 text-2xl font-bold">Şirketini oluştur</h1>
      <p className="mt-1 text-slate-600">Toplantı odaların ve ekibin burada olacak. Daha sonra değiştirebilirsin.</p>
      <form action={createWorkspaceAction} className="card mt-6 space-y-4">
        <div>
          <label className="label" htmlFor="name">Şirket adı</label>
          <input className="input" id="name" name="name" required minLength={2} maxLength={60} placeholder="Örn. Özgen Danışmanlık" />
        </div>
        <button className="btn-primary w-full" type="submit">Oluştur</button>
      </form>
    </main>
  );
}
