import Link from "next/link";
import { Logo } from "@/components/Logo";
import { createPersonalWorkspaceAction, createWorkspaceAction } from "./actions";

export function NewWorkspaceChoice({ first, hasPersonal = false }: { first: boolean; hasPersonal?: boolean }) {
  return (
    <main className="mx-auto max-w-3xl px-5 py-12">
      <Logo />
      <h1 className="mt-8 text-2xl font-bold">{first ? "Nasıl kullanacaksın?" : "Yeni alan oluştur"}</h1>
      <p className="mt-1 text-slate-600">İstediğin zaman diğerini de ekleyebilirsin.</p>
      <div className="mt-6 grid gap-5 md:grid-cols-2">
        <section className="card flex flex-col">
          <h2 className="text-lg font-semibold">Bireysel</h2>
          <p className="mt-1 flex-1 text-sm text-slate-600">
            Şirket kurmadan kendi adına toplantı salonu aç. Serbest çalışanlar, danışmanlar ve kişisel görüşmeler için.
          </p>
          <form action={createPersonalWorkspaceAction} className="mt-4">
            <button className="btn-primary w-full" type="submit" data-testid="choose-personal">
              {hasPersonal ? "Kişisel alanıma git" : "Bireysel başla"}
            </button>
          </form>
        </section>
        <section className="card flex flex-col">
          <h2 className="text-lg font-semibold">Şirket</h2>
          <p className="mt-1 text-sm text-slate-600">Ekibini davet et, şirket adına kalıcı toplantı salonları oluştur.</p>
          <form action={createWorkspaceAction} className="mt-4 space-y-3">
            <div>
              <label className="label" htmlFor="name">Şirket adı</label>
              <input className="input" id="name" name="name" required minLength={2} maxLength={60} placeholder="Örn. Özgen Danışmanlık" />
            </div>
            <button className="btn-secondary w-full" type="submit">Şirketi oluştur</button>
          </form>
        </section>
      </div>
      {!first && (
        <Link href="/panel" className="mt-6 inline-block text-sm text-slate-600 underline">Panele dön</Link>
      )}
    </main>
  );
}
