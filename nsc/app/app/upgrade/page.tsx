import Link from "next/link";
import { requireAuth } from "@/lib/auth";
import { hasFullAccess } from "@/lib/entitlements.server";
import { startCheckout } from "./actions";
import { PurchaseTerms } from "@/components/purchase-terms";
import { Card, LinkButton } from "@/components/ui";
import { SubmitButton } from "@/components/submit-button";
import { TALLYKIN_REFUND_POLICY } from "@/lib/refund-policy";
import { PRICE_DISPLAY } from "@/lib/stripe";
import { brand } from "@/lib/config/brand";

export const metadata = { title: "Tallykin’s full plan | From Little Onward" };

/** What the purchase unlocks (the check-in, re-check-ins, one weekly game
 * and today's prompt are free for everyone, and so is the age comparison on
 * a check-in's last screen; the plan keeps it on the progress page). */
const INCLUDED = [
  "All three games each week, matched to your child",
  "The whole week of number-talk prompts, to read ahead",
  "From about 2½ to 5, where they sit in the typical range for their age, kept on their progress page",
  "The printable pack: board game, dot cards, ladder poster, prompt cards",
];

export default async function UpgradePage({
  searchParams,
}: {
  searchParams: Promise<{ error?: string }>;
}) {
  await requireAuth();
  const { error } = await searchParams;
  if (await hasFullAccess()) {
    return (
      <main className="mx-auto flex min-h-screen max-w-md flex-col justify-center gap-4 px-6 text-center">
        <h1 className="text-3xl text-ink-deep sm:text-4xl">You&rsquo;re all set</h1>
        <p className="text-ink">You have full access to {brand.productName}.</p>
        <LinkButton href="/app" className="w-full self-center sm:w-auto">Back to your children</LinkButton>
      </main>
    );
  }

  return (
    <main className="mx-auto flex max-w-md flex-col gap-6 px-6 py-8 sm:min-h-screen sm:justify-center sm:py-12">
      <div className="sm:text-center">
        <h1 className="text-3xl text-ink-deep sm:text-4xl">
          The full plan
        </h1>
        <p className="mt-2 text-ink-soft">{brand.productName}. One payment, yours for good.</p>
      </div>

      <Card>
        <p className="font-display text-4xl text-ink-deep sm:text-center">{PRICE_DISPLAY}</p>
        <ul className="mt-5 flex flex-col gap-3">
          {INCLUDED.map((item) => (
            <li key={item} className="flex gap-2 text-ink">
              <span aria-hidden className="text-teal">
                ✓
              </span>
              <span>{item}</span>
            </li>
          ))}
        </ul>
        <p className="mt-4 text-sm text-ink-muted">
          The check-in, every re-check-in, one matched game a week and today&rsquo;s prompt stay free.
        </p>
        {error && (
          <p className="mt-4 text-sm text-danger" role="alert">
            {error}
          </p>
        )}
        <form action={startCheckout} className="mt-6">
          <SubmitButton className="w-full" pendingLabel="Opening checkout…">
            Get {brand.productName}, {PRICE_DISPLAY}
          </SubmitButton>
        </form>
        <p className="mt-3 text-[0.9375rem] text-ink-soft sm:text-center">{TALLYKIN_REFUND_POLICY}</p>
        <PurchaseTerms className="mt-1 sm:text-center" />
      </Card>

      <Link href="/app" className="inline-flex min-h-11 items-center self-start text-sm underline sm:mx-auto">
        Maybe later
      </Link>
      <p className="text-sm text-ink-muted sm:text-center">
        Buying it for someone else?{" "}
        <Link href="/gift" className="inline-flex min-h-11 items-center underline">
          Give it as a gift
        </Link>
      </p>
      <p className="text-sm text-ink-muted sm:text-center">
        Have a gift code?{" "}
        <Link href="/redeem" className="inline-flex min-h-11 items-center underline">
          Redeem it here
        </Link>
      </p>
    </main>
  );
}
