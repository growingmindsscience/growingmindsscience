import Link from "next/link";
import { requireClassAuth } from "@/lib/auth";
import { classSalesOpen, hasClassAccess, progressForUser, publishedLessons } from "@/lib/classes.server";
import { INFANT_COURSE } from "@/lib/classes";
import { ClassOffer } from "@/components/class-offer";
import { ClassOutline, ClassResume } from "@/components/class-outline";
import { startInfantClassCheckout } from "./actions";

export const dynamic = "force-dynamic";
export const metadata = { title: "Birth to 12 months class" };

export default async function InfantClassPage({ searchParams }: {
  searchParams: Promise<{ error?: string }>;
}) {
  const user = await requireClassAuth("/app/classes/infant");
  const owned = await hasClassAccess(user.id, "infant");
  const [lessons, progress] = await Promise.all([
    publishedLessons("infant"), owned ? progressForUser(user.id) : [],
  ]);
  const salesOpen = owned ? false : await classSalesOpen("infant", user.id);
  const { error } = await searchParams;

  return (
    <main className="mx-auto flex max-w-3xl flex-col gap-7 px-6 py-10">
      <header>
        <Link href="/app/classes" className="inline-flex min-h-11 items-center text-sm text-ink-muted underline">← My classes</Link>
        <h1 className="mt-2 text-3xl text-ink-deep sm:text-4xl">{INFANT_COURSE.title}</h1>
        <p className={`mt-3 text-ink${owned ? " max-sm:hidden" : ""}`}>A self-paced class for birth to 12 months. Four modules on the first year of development and everyday connection.</p>
      </header>
      {!owned ? (
        <ClassOffer courseSlug="infant" lessons={lessons} salesOpen={salesOpen} error={error} checkout={startInfantClassCheckout} />
      ) : (
        <ClassResume lessons={lessons} progress={progress} courseSlug="infant" modules={INFANT_COURSE.modules} />
      )}
      {!owned && lessons.length > 0 && <p className="-mb-3 text-sm font-semibold text-ink-muted">What is inside</p>}
      {(owned || lessons.length > 0) && (
        <ClassOutline modules={INFANT_COURSE.modules} lessons={lessons} progress={progress} courseSlug="infant" locked={!owned} />
      )}
    </main>
  );
}
