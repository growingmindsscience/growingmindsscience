import Link from "next/link";
import { getUser } from "@/lib/auth";
import { redeemGift } from "./actions";
import { Card, EnrichmentFooter, Field, Input, LinkButton } from "@/components/ui";
import { FormError } from "@/components/form-error";
import { SubmitButton } from "@/components/submit-button";
import { brand } from "@/lib/config/brand";

export const metadata = { title: "Redeem a gift | Tallykin" };

export default async function RedeemPage({
  searchParams,
}: {
  searchParams: Promise<{ error?: string }>;
}) {
  const { error } = await searchParams;
  const user = await getUser();

  return (
    <main className="mx-auto flex min-h-screen max-w-md flex-col justify-center gap-6 px-6 py-12">
      <div className="text-center">
        <h1 className="text-3xl text-ink-deep sm:text-4xl">
          Redeem your gift
        </h1>
        <p className="mt-2 text-ink-soft">{brand.productName}</p>
      </div>

      {user ? (
        <Card>
          <form action={redeemGift} className="flex flex-col gap-4">
            <Field label="Gift code" htmlFor="code" hint="Like NP-7Q4K-2M8P">
              <Input
                id="code"
                name="code"
                autoComplete="off"
                autoCapitalize="characters"
                placeholder="NP-••••-••••"
                required
              />
            </Field>
            <FormError message={error} field="code" />
            <SubmitButton className="mt-2">Unlock the full plan</SubmitButton>
          </form>
        </Card>
      ) : (
        <Card className="text-center">
          <p className="text-ink">
            First, sign in or create a free account. The gift opens on that
            account, and it&rsquo;s yours for good.
          </p>
          <div className="mt-5 flex flex-col items-center justify-center gap-x-5 gap-y-2 sm:flex-row">
            <LinkButton href="/signup?next=/redeem" className="w-full sm:w-auto">Create account</LinkButton>
            <Link href="/login?next=/redeem" className="inline-flex min-h-11 items-center underline">Sign in</Link>
          </div>
        </Card>
      )}

      <EnrichmentFooter text={brand.enrichmentFooter} />
    </main>
  );
}
