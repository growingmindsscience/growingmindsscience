import { type ReactNode } from "react";
import { ClassHeader, ClassShell } from "@/components/class-chrome";
import { getUser } from "@/lib/auth";
import { hasFullAccess } from "@/lib/entitlements.server";
import { createClient } from "@/lib/supabase/server";

export const metadata = { title: { default: "My classes", template: "%s | From Little Onward Classes" } };

/**
 * The classes area has its own chrome. Each page still gates itself with
 * requireClassAuth; the layout only decides what the header shows.
 */
export default async function ClassesLayout({ children }: { children: ReactNode }) {
  const user = await getUser();
  // The link to Tallykin appears only for an account that uses it: one that has added a child, or bought its plan.
  let usesTallykin = false;
  if (user) {
    const [children, fullPlan] = await Promise.all([
      createClient().then((db) => db.from("nsc_children").select("id").limit(1)).then(({ data }) => data ?? [], () => []),
      hasFullAccess(),
    ]);
    usesTallykin = children.length > 0 || fullPlan;
  }
  return (
    <ClassShell header={user && <ClassHeader showNumberPath={usesTallykin} />}>
      {children}
    </ClassShell>
  );
}
