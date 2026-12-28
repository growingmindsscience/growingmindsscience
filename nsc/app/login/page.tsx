import Link from "next/link";
import { login } from "@/app/auth/actions";
import { Card, Field, Input } from "@/components/ui";
import { FormError } from "@/components/form-error";
import { PasswordInput } from "@/components/password-input";
import { SubmitButton } from "@/components/submit-button";
import { brand } from "@/lib/config/brand";

export const metadata = { title: "Sign in | Tallykin" };

export default async function LoginPage({
  searchParams,
}: {
  searchParams: Promise<{ error?: string; next?: string; confirm?: string }>;
}) {
  const { error, next, confirm } = await searchParams;
  return (
    <main className="mx-auto flex min-h-screen max-w-md flex-col justify-center gap-6 px-6 py-12">
      <div className="text-center">
        <h1 className="text-3xl text-ink-deep sm:text-4xl">{confirm ? "Check your email" : "Welcome back"}</h1>
        {!confirm && <p className="mt-2 text-ink-soft">{brand.productName}</p>}
      </div>
      {confirm && (
        <>
          <p role="status" className="rounded-xl bg-sea-glass/40 px-4 py-3 text-center text-ink">
            If this is a new account, we sent a link to confirm it. Open it on
            this device and it takes you straight to {brand.productName}.
          </p>
          <p className="-mb-2 mt-2 text-center text-sm text-ink-soft [text-wrap:balance]">
            Already confirmed, or had an account before? Sign in here.
          </p>
        </>
      )}
      <Card>
        <form action={login} className="flex flex-col gap-4">
          <input type="hidden" name="next" value={next ?? "/app"} />
          <Field label="Email" htmlFor="email">
            <Input id="email" name="email" type="email" autoComplete="email" required />
          </Field>
          <Field label="Password" htmlFor="password">
            <PasswordInput id="password" name="password" autoComplete="current-password" required />
          </Field>
          <FormError message={error} field="password" keep="email" />
          {/* Right after signing up, the next step is in the inbox, so this button is not the filled one. */}
          <SubmitButton variant={confirm ? "peer" : "primary"} className="mt-2">Sign in</SubmitButton>
          <Link
            href="/reset"
            className="mx-auto inline-flex min-h-11 items-center text-sm underline"
          >
            Forgot your password?
          </Link>
        </form>
      </Card>
      <p className="text-center text-sm text-ink-muted">
        New here?{" "}
        <Link href={`/signup?next=${encodeURIComponent(next ?? "/app")}`} className="inline-flex min-h-11 items-center underline">
          Create an account
        </Link>
      </p>
    </main>
  );
}
