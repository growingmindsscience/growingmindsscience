import Link from "next/link";
import { signup } from "@/app/auth/actions";
import { Card, Field, Input } from "@/components/ui";
import { FormError } from "@/components/form-error";
import { PasswordInput } from "@/components/password-input";
import { SubmitButton } from "@/components/submit-button";
import { sitePath } from "@/lib/site";

export const metadata = { title: "Create your free account | Tallykin" };

export default async function SignupPage({
  searchParams,
}: {
  searchParams: Promise<{ error?: string; next?: string }>;
}) {
  const { error, next } = await searchParams;
  return (
    <main className="mx-auto flex min-h-screen max-w-md flex-col justify-center gap-6 px-6 py-12">
      <div className="text-center">
        <h1 className="text-3xl text-ink-deep sm:text-4xl">Create your free account</h1>
        <p className="mt-2 text-ink-soft">
          Your account keeps what you enter about your child, like a nickname
          and a birth month, and their results, so Tallykin can pick the next
          games. <span className="whitespace-nowrap">No card.</span>{" "}
          <a href={sitePath("/privacy/")} className="py-3 underline">What we keep</a>
        </p>
      </div>
      <Card>
        <form action={signup} className="flex flex-col gap-4">
          <input type="hidden" name="next" value={next ?? "/app"} />
          <Field
            label="Email"
            htmlFor="email"
            hint="We’ll email a link to confirm your account. After a check-in we can send a short Monday note and a reminder for the next one, each with a link to stop them."
          >
            <Input id="email" name="email" type="email" autoComplete="email" aria-describedby="email-hint" required />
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
