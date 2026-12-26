import Link from "next/link";
import { signup } from "@/app/auth/actions";
import { Card, Field, Input } from "@/components/ui";
import { FormError } from "@/components/form-error";
import { PasswordInput } from "@/components/password-input";
import { SubmitButton } from "@/components/submit-button";
import { brand } from "@/lib/config/brand";

export const metadata = { title: "Create your account | Tallykin" };

export default async function SignupPage({
  searchParams,
}: {
  searchParams: Promise<{ error?: string; next?: string }>;
}) {
  const { error, next } = await searchParams;
  return (
    <main className="mx-auto flex min-h-screen max-w-md flex-col justify-center gap-6 px-6 py-12">
      <div className="text-center">
        <h1 className="text-3xl text-ink-deep sm:text-4xl">Create your account</h1>
        <p className="mt-2 text-ink-soft">{brand.productName}. {brand.tagline}</p>
      </div>
      <Card>
        <form action={signup} className="flex flex-col gap-4">
          <input type="hidden" name="next" value={next ?? "/app"} />
          <Field label="Email" htmlFor="email">
            <Input id="email" name="email" type="email" autoComplete="email" required />
          </Field>
          <Field label="Password" htmlFor="password" hint="At least 10 characters.">
            <PasswordInput id="password" name="password" autoComplete="new-password" minLength={10} aria-describedby="password-hint" required />
          </Field>
          <FormError message={error} field="password" keep="email" />
          <SubmitButton className="mt-2">Create account</SubmitButton>
        </form>
      </Card>
      <p className="text-center text-sm text-ink-muted">
        Already have an account?{" "}
        <Link href={`/login?next=${encodeURIComponent(next ?? "/app")}`} className="inline-flex min-h-11 items-center underline">
          Sign in
        </Link>
      </p>
    </main>
  );
}
