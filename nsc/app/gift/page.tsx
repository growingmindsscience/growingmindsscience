import Link from "next/link";
import { startGiftCheckout } from "./actions";
import { Horizon } from "@/components/horizon";
import { PurchaseTerms } from "@/components/purchase-terms";
import { Card, EnrichmentFooter } from "@/components/ui";
import { SubmitButton } from "@/components/submit-button";
import { brand } from "@/lib/config/brand";
import { GIFT_REFUND_POLICY } from "@/lib/refund-policy";
import { PRICE_DISPLAY } from "@/lib/stripe";

export const metadata = {
  title: "Give Tallykin as a gift | From Little Onward",
  description:
    "Give a hands-on way to share early math at home. One payment, no subscription: a code the family redeems whenever they’re ready.",
};

export default async function GiftPage({
  searchParams,
}: {
  searchParams: Promise<{ error?: string }>;
}) {
  const { error } = await searchParams;
  return (
    <main className="mx-auto flex min-h-screen max-w-2xl flex-col gap-8 px-6 py-10 sm:gap-10 sm:py-16">
      <section className="flex flex-col gap-3 sm:items-center sm:gap-5 sm:text-center">
        <h1 className="text-4xl text-ink-deep">
          Give Tallykin
        </h1>
        <p className="max-w-md text-lg text-ink">
          A <span className="whitespace-nowrap">hands-on</span> way to share numbers with a two-to-five-year-old. It
          takes ten minutes, a bowl, ten blocks and any stuffed animal.
        </p>
      </section>

      <Horizon who="wave" at="mailbox" className="-mt-4 -mb-4 sm:-mt-10" />

      <Card className="sm:text-center">
        <h2 className="text-xl text-ink-deep">How the gift works</h2>
        <p className="mt-2 text-ink">
          The counting check-in is free for every family. This gift is the full
          plan: all three games each week, the whole week of small things to
          count or say, to read ahead, and a printable pack. From about age 2½
          to 5, it also keeps the child&rsquo;s place in the typical range for
          their age on their progress page.
        </p>
        <p className="mt-3 text-ink">
          You pay once ({PRICE_DISPLAY}) and get a code to hand over (on a
          printable card, or forwarded by email). The family makes a free
          account and enters the code whenever they&rsquo;re ready, and
          it&rsquo;s theirs for good. Nothing renews.
        </p>
        <form action={startGiftCheckout}>
          <SubmitButton className="mt-5 max-sm:w-full" pendingLabel="Opening checkout…">
            Buy a gift, {PRICE_DISPLAY}
          </SubmitButton>
        </form>
        {error && (
          <p className="mt-3 text-sm text-danger" role="alert">
            {error}
          </p>
        )}
        <p className="mt-3 text-[0.9375rem] text-ink-soft">{GIFT_REFUND_POLICY}</p>
        <p className="mt-2 text-sm text-ink-muted">
          No account needed to buy. We&rsquo;ll email your code and a card to
          print.
        </p>
        <PurchaseTerms className="mt-2" />
      </Card>

      <p className="text-sm text-ink-muted sm:text-center">
        Have a code to redeem?{" "}
        <Link href="/redeem" className="inline-flex min-h-11 items-center underline">
          Redeem it here
        </Link>
      </p>

      <EnrichmentFooter text={brand.enrichmentFooter} leftOnPhones />
    </main>
  );
}
