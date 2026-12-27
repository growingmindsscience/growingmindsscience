import { GiftCode } from "@/components/gift-code";
import { PrintButton } from "@/components/print-button";
import { normalizeGiftCode } from "@/lib/gift.server";

export const metadata = { title: "Tallykin gift card | From Little Onward" };

/** A printable card the buyer hands over. Public: it only displays the code
 *  passed in the link (the buyer's own), it grants nothing. */
export default async function GiftCardPage({
  searchParams,
}: {
  searchParams: Promise<{ code?: string | string[] }>;
}) {
  const { code } = await searchParams;
  // A damaged link can carry the code twice (a list) or as a bare space.
  const shown = typeof code === "string" && code.trim() ? normalizeGiftCode(code) : "NP-XXXX-XXXX";

  return (
    <main className="light-only min-h-screen bg-white px-4 py-8 text-ink-deep sm:px-8">
      <div className="mx-auto max-w-xl">
        <div className="mb-6 flex flex-wrap items-center justify-between gap-3 print:hidden">
          <h1 className="text-2xl">Your gift card</h1>
          <PrintButton />
        </div>

        <div className="rounded-3xl border-2 border-teal px-5 py-8 text-center sm:p-10">
          <h2 className="text-3xl">Tallykin</h2>
          <p className="mt-1">A gift for you</p>
          <p className="mx-auto mt-3 max-w-sm text-[15px] leading-relaxed">
            All you need is ten minutes, a bowl, ten blocks and any stuffed
            animal. It&rsquo;s a <span className="whitespace-nowrap">hands-on</span> way to share numbers with your
            little one, and it&rsquo;s yours for good, with no subscription.
          </p>
          <div className="mx-auto my-7 h-px w-24 bg-line" />
          <p className="text-sm">Redeem your code at</p>
          <p className="font-semibold text-teal sm:text-lg">
            fromlittleonward.com<wbr />/nsc/redeem
          </p>
          <p className="mt-4 font-mono text-2xl font-bold tracking-[0.12em] text-teal max-sm:text-[min(1.5rem,13vw)] sm:tracking-[0.25em]">
            <GiftCode code={shown} />
          </p>
        </div>
      </div>
    </main>
  );
}
