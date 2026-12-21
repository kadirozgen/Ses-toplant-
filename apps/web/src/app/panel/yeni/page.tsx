import { redirect } from "next/navigation";
import { getSession } from "@/lib/auth";
import { findPersonalWorkspace } from "@/lib/workspaces";
import { NewWorkspaceChoice } from "../NewWorkspaceChoice";

export default async function NewWorkspacePage() {
  const session = await getSession();
  if (!session) redirect("/giris?next=/panel/yeni");
  const personal = await findPersonalWorkspace(session.user.id);
  return <NewWorkspaceChoice first={false} hasPersonal={!!personal} />;
}
