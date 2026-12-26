import { requirePaid } from "@/lib/entitlements.server";
import { PrintButton } from "@/components/print-button";

/** Number Path board — a linear 1–20 track (Ramani & Siegler linear-board design). */
export const metadata = { title: "Number Path board game | Tallykin" };

export default async function BoardSheet() {
  await requirePaid();
  const cells = Array.from({ length: 20 }, (_, i) => i + 1);

  return (
    <main className="light-only min-h-screen bg-white px-4 py-8 text-ink-deep sm:px-8">
      <div className="mx-auto max-w-3xl">
        <div className="mb-6 flex flex-wrap items-center justify-between gap-3 print:hidden">
          <h1 className="text-2xl">Number Path board game</h1>
          <PrintButton />
        </div>
        <p className="mb-6 text-sm text-ink print:mb-3">
          Print, grab a token each and a die or spinner. Take turns moving, and
          say the number on every space you land on. That saying is the whole
          game.
        </p>
        <div className="grid grid-cols-5 gap-2">
          {cells.map((n) => (
            <div
              key={n}
              className="flex aspect-square items-center justify-center rounded-xl border-2 border-teal text-2xl font-bold odd:bg-tint even:bg-rung-glow"
            >
              {n}
            </div>
          ))}
        </div>
        <p className="mt-6 text-center text-sm text-ink">
          Start at 1, finish at 20
        </p>
      </div>
    </main>
  );
}
