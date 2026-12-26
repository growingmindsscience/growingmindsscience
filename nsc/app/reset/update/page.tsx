import { redirect } from "next/navigation";
import { updatePassword } from "@/app/auth/actions";
import { getUser } from "@/lib/auth";
import { Card, Field } from "@/components/ui";
import { FormError } from "@/components/form-error";
import { PasswordInput } from "@/components/password-input";
import { SubmitButton } from "@/components/submit-button";
import { brand } from "@/lib/config/brand";
import { ClassShell } from "@/components/class-chrome";
import { classDestination } from "@/lib/class-paths";

export const metadata = { title: "Choose a new password | From Little Onward" };

export default async function UpdatePasswordPage({
  searchParams,
}: {
  searchParams: Promise<{ error?: string; class?: string; next?: string }>;
}) {
  const { error, class: classParam, next } = await searchParams;
  const classFlow = classParam === "1";
  // The recovery link signs the parent in via /auth/callback first; with no
  // session there is nothing to update.
  const user = await getUser();
  if (!user) redirect(`/reset?error=${encodeURIComponent("That link expired. Please request a fresh one.")}${classFlow ? `&class=1&next=${encodeURIComponent(classDestination(next))}` : ""}`);

  const page = (
    <main className={`mx-auto flex w-full max-w-md flex-col justify-center gap-6 px-6 py-12 ${classFlow ? "flex-1" : "min-h-screen"}`}>
      <div className="text-center">
        <h1 className="text-3xl text-ink-deep sm:text-4xl">
          Choose a new password
        </h1>
        {!classFlow && <p className="mt-2 text-ink-soft">{brand.productName}</p>}
      </div>
      <Card>
        <form action={updatePassword} className="flex flex-col gap-4">
          {classFlow && <input type="hidden" name="class_flow" value="1" />}
          {classFlow && <input type="hidden" name="next" value={classDestination(next)} />}
          <Field label="New password" htmlFor="password" hint="At least 10 characters.">
            <PasswordInput id="password" name="password" autoComplete="new-password" minLength={10} aria-describedby="password-hint" required />
          </Field>
          <FormError message={error} field="password" />
          <SubmitButton className="mt-2">Save and continue</SubmitButton>
        </form>
      </Card>
    </main>
  );
  // Class visitors keep the class look through a reset.
  return classFlow ? <ClassShell>{page}</ClassShell> : page;
}
