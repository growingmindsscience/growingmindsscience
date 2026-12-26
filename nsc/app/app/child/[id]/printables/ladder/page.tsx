import { notFound } from "next/navigation";
import { requirePaid } from "@/lib/entitlements.server";
import { createClient } from "@/lib/supabase/server";
import { Ladder } from "@/components/ladder";
import { PrintButton } from "@/components/print-button";
import type { Placement } from "@/lib/titration";

/** The counting-ladder poster, with the child's current rung marked if known. */
export const metadata = { title: "The counting ladder | Tallykin" };

export default async function LadderSheet({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = await params;
  await requirePaid();
  const supabase = await createClient();

  const { data: child } = await supabase
    .from("nsc_children")
    .select("nickname")
    .eq("id", id)
    .maybeSingle();
  if (!child) notFound();

  // The poster marks a measured Give-N rung only; a Point and Seek read is
  // a soft signal and is never shown as a rung (amendment A5).
  const { data: latest } = await supabase
    .from("nsc_assessments")
    .select("placement, near_cp")
    .eq("child_id", id)
    .eq("status", "complete")
    .eq("instrument", "give_n")
    .order("completed_at", { ascending: false })
    .limit(1)
    .maybeSingle();

  return (
    <main className="light-only min-h-screen bg-white px-4 py-8 text-ink-deep sm:px-8">
      <div className="mx-auto max-w-md">
        <div className="mb-6 flex flex-wrap items-center justify-between gap-3 print:hidden">
          <h1 className="text-2xl">The counting ladder</h1>
          <PrintButton />
        </div>
        <p className="mb-6 text-center text-lg font-semibold">
          {child.nickname}&rsquo;s climb
        </p>
        <Ladder
          current={(latest?.placement as Placement) ?? undefined}
          nearCP={latest?.near_cp ?? false}
          className="w-full"
        />
        <p className="mt-8 text-center text-sm text-balance text-ink">
          Every child climbs one rung at a time, at their own pace.
        </p>
      </div>
    </main>
  );
}
