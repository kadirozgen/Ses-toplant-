import { redirect } from "next/navigation";
import { getSession } from "@/lib/auth";
import { listWorkspacesForUser } from "@/lib/workspaces";
import { NewWorkspaceChoice } from "./NewWorkspaceChoice";

export default async function PanelHome() {
  const session = await getSession();
  if (!session) redirect("/giris?next=/panel");
  const list = await listWorkspacesForUser(session.user.id);
  if (list.length) redirect(`/panel/${list[0].id}`);
  return <NewWorkspaceChoice first />;
}
