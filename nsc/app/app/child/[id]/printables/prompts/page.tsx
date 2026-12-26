import { notFound } from "next/navigation";
import { requirePaid } from "@/lib/entitlements.server";
import { createClient } from "@/lib/supabase/server";
import { getPromptsDeck } from "@/lib/content.server";
import { ageBand } from "@/lib/age";
import { personalizePrompts } from "@/lib/routing";
import { PrintButton } from "@/components/print-button";
import { curly } from "@/lib/curly";

/** Number-talk cards for the child's current band, personalized and cut-ready. */
export const metadata = { title: "Number-talk cards | Tallykin" };

export default async function PromptsSheet({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = await params;
  await requirePaid();
  const supabase = await createClient();

  const { data: child } = await supabase
    .from("nsc_children")
    .select("nickname, birth_month")
    .eq("id", id)
    .maybeSingle();
  if (!child) notFound();

  const band = ageBand(child.birth_month, new Date());
  const deck = await getPromptsDeck();
  const prompts = personalizePrompts((deck.bands[band] ?? []).slice(0, 24), child.nickname);

  return (
    <main className="light-only min-h-screen bg-white px-4 py-8 text-ink-deep sm:px-8">
      <div className="mx-auto max-w-3xl">
        <div className="mb-6 flex flex-wrap items-center justify-between gap-3 print:hidden">
          <h1 className="text-2xl">Number-talk cards</h1>
          <PrintButton />
        </div>
        <p className="mb-6 text-sm text-ink print:mb-3">
          Cut these out and drop them by the table, the tub, the door. One a day
          is plenty.
        </p>
        <div className="grid grid-cols-2 gap-3 max-[18rem]:grid-cols-1 sm:grid-cols-3 print:gap-2">
          {prompts.map((p, i) => (
            <div
              key={i}
              className="flex min-h-24 items-center rounded-xl border border-dashed border-teal p-3 text-sm print:min-h-0 print:break-inside-avoid print:py-1.5"
            >
              {curly(p)}
            </div>
          ))}
        </div>
      </div>
    </main>
  );
}
