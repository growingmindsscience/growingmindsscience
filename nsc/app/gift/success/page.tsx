import Link from "next/link";
import { giftCodeForSession } from "@/lib/gift.server";
import { GiftCode } from "@/components/gift-code";
import { Card, EnrichmentFooter, LinkButton } from "@/components/ui";
import { brand } from "@/lib/config/brand";

export const metadata = { title: "Your gift | Tallykin" };

export default async function GiftSuccessPage({
  searchParams,
}: {
  searchParams: Promise<{ session_id?: string }>;
}) {
  const { session_id } = await searchParams;
  const code = session_id ? await giftCodeForSession(session_id) : null;

  return (
    <main className="mx-auto flex min-h-screen max-w-xl flex-col justify-center gap-8 px-6 py-16 text-center">
      <div>
        <h1 className="text-3xl text-ink-deep sm:text-4xl">
          {code ? "Thank you. The gift is ready." : "Thank you. Your gift code is on its way."}
        </h1>
      </div>

      {code ? (
        <Card>
          <p className="text-sm text-ink-muted">The code to give</p>
          <p className="mt-2 font-mono text-2xl font-bold tracking-widest text-teal max-sm:text-[min(1.5rem,13vw)] sm:text-3xl">
            <GiftCode code={code} />
          </p>
          <p className="mt-4 text-ink">
            We&rsquo;ve emailed it to you as well. Print a card to hand over, or
            just pass along the code. The family redeems it whenever
            they&rsquo;re ready.
          </p>
          <div className="mt-5 flex flex-col items-center justify-center gap-x-5 gap-y-2 sm:flex-row">
            <LinkButton href={`/gift/card?code=${code}`} className="w-full sm:w-auto">
              Print a gift card
            </LinkButton>
            <Link
              href="/redeem"
              className="inline-flex min-h-11 items-center underline"
            >
              Where they redeem it
            </Link>
          </div>
        </Card>
      ) : (
        <Card>
          <p className="text-ink">
            Your payment went through. The code is being created. Check
            your email in a moment, or refresh this page.
          </p>
        </Card>
      )}

      <EnrichmentFooter text={brand.enrichmentFooter} />
    </main>
  );
}
