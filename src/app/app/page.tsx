import { requireUser } from "@/lib/auth";
import { goToFirstWorkspace } from "@/lib/workspace";

export default async function AppEntry() {
  const user = await requireUser();
  return goToFirstWorkspace(user.id);
}
