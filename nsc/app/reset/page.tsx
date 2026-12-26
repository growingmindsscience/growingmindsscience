import type { Metadata } from "next";
import Link from "next/link";
import { requestPasswordReset } from "@/app/auth/actions";
import { Card, Field, Input } from "@/components/ui";
import { FormError } from "@/components/form-error";
import { SubmitButton } from "@/components/submit-button";
import { brand } from "@/lib/config/brand";
import { ClassShell } from "@/components/class-chrome";
import { classDestination } from "@/lib/class-paths";
import { sitePath } from "@/lib/site";

export async function generateMetadata({ searchParams }: {
  searchParams: Promise<{ class?: string }>;
}): Promise<Metadata> {
  const classFlow = (await searchParams).class === "1";
  return {
    title: "Reset your password | From Little Onward",
    description: `Reset the password for your From Little Onward ${classFlow ? "classes " : ""}account.`,
  };
}

export default async function ResetPage({
  searchParams,
}: {
  searchParams: Promise<{ error?: string; sent?: string; class?: string; next?: string }>;
}) {
  const { error, sent, class: classParam, next } = await searchParams;
  const classFlow = classParam === "1";
  // A parent who resets partway through enrolling returns to the same place.
  const destination = classDestination(next);
  const page = (
    <main className={`mx-auto flex w-full max-w-md flex-col justify-center gap-6 px-6 py-12 ${classFlow ? "flex-1" : "min-h-screen"}`}>
      <div className="text-center">
        <h1 className="text-3xl text-ink-deep sm:text-4xl">
          {sent ? "Check your email" : "Reset your password"}
        </h1>
        {!classFlow && <p className="mt-2 text-ink-soft">{brand.productName}</p>}
      </div>
      {sent ? (
        <div role="status" className="flex flex-col gap-3 rounded-card bg-tint px-5 py-4 text-center text-ink">
          <p>
            If that email has an account, a reset link is on its way. Open it
            on this device and you&rsquo;ll choose a new password.
          </p>
          <p className="text-sm">
            Nothing in your inbox after a minute or two? Check spam, then{" "}
            <a href={sitePath("/contact/")} className="underline">contact us</a> and we will help.
          </p>
        </div>
      ) : (
        <Card>
          <form action={requestPasswordReset} className="flex flex-col gap-4">
            {classFlow && <input type="hidden" name="class_flow" value="1" />}
            {classFlow && <input type="hidden" name="next" value={destination} />}
            <Field label="Email" htmlFor="email">
              <Input id="email" name="email" type="email" autoComplete="email" required />
            </Field>
            <FormError message={error} field="email" />
            <SubmitButton className="mt-2">Send reset link</SubmitButton>
          </form>
        </Card>
      )}
      <p className="text-center text-sm text-ink-muted">
        Remembered it?{" "}
        <Link href={classFlow ? `/class-login?next=${encodeURIComponent(destination)}` : "/login"} className="inline-flex min-h-11 items-center underline">
          Sign in
        </Link>
      </p>
    </main>
  );
  // Class visitors keep the class look through a reset.
  return classFlow ? <ClassShell>{page}</ClassShell> : page;
}
