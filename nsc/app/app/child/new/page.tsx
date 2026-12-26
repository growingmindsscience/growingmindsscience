import { createChild } from "@/app/app/assess/actions";
import { Card, Field, Input } from "@/components/ui";
import { SubmitButton } from "@/components/submit-button";
import { BirthMonthField } from "@/components/birth-month-field";
import { FormError } from "@/components/form-error";
import { localDateISO } from "@/lib/tz";
import { getTimeZone } from "@/lib/tz.server";

export const metadata = { title: "Add a child | Tallykin" };

export default async function NewChildPage({
  searchParams,
}: {
  searchParams: Promise<{ error?: string; at?: string }>;
}) {
  const { error, at } = await searchParams;
  const todayISO = localDateISO(new Date(), await getTimeZone());
  return (
    <main className="mx-auto flex min-h-screen max-w-md flex-col justify-center gap-6 px-6 py-12">
      <div className="text-center">
        <h1 className="text-3xl text-ink-deep sm:text-4xl">Add a child</h1>
        <p className="mt-2 text-ink-soft [text-wrap:pretty]">
          A nickname and a birth month are all we need. Home languages are optional.
        </p>
      </div>
      <Card>
        <form action={createChild} className="flex flex-col gap-4">
          {/* First, so it is on the screen when the page comes back. */}
          <FormError message={error} field={at === "month" ? "birth_month-m" : "nickname"}
            keep="nickname birth_month_m birth_month_y home_languages" />
          <Field label="Nickname" htmlFor="nickname" hint="Whatever you call them. Max 30 characters.">
            <Input id="nickname" name="nickname" maxLength={30} required />
          </Field>
          <BirthMonthField idPrefix="birth_month" todayISO={todayISO} />
          <Field
            label="Home languages"
            htmlFor="home_languages"
            hint="Optional, comma-separated. The counting steps carry across languages; each language’s first number words are learned on their own."
          >
            <Input id="home_languages" name="home_languages" placeholder="English, Spanish" />
          </Field>
          <SubmitButton className="mt-2">Save and continue</SubmitButton>
        </form>
      </Card>
    </main>
  );
}
