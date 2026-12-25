import Link from "next/link";
import { requireClassAuth } from "@/lib/auth";
import { classSalesOpen, hasClassAccess, progressForUser, publishedLessons } from "@/lib/classes.server";
import { PRESCHOOL_COURSE } from "@/lib/classes";
import { ClassOffer } from "@/components/class-offer";
import { ClassOutline, ClassResume } from "@/components/class-outline";
import { startPreschoolClassCheckout } from "./actions";

export const dynamic = "force-dynamic";
export const metadata = { title: "Preschool years class" };

export default async function PreschoolClassPage({ searchParams }: {
  searchParams: Promise<{ error?: string }>;
}) {
  const user = await requireClassAuth("/app/classes/preschool");
  const owned = await hasClassAccess(user.id, "preschool");
  const [lessons, progress] = await Promise.all([
    publishedLessons("preschool"), owned ? progressForUser(user.id) : [],
  ]);
  const salesOpen = owned ? false : await classSalesOpen("preschool", user.id);
  const { error } = await searchParams;

  return (
    <main className="mx-auto flex max-w-3xl flex-col gap-7 px-6 py-10">
      <header>
        <Link href="/app/classes" className="inline-flex min-h-11 items-center text-sm text-ink-muted underline">← My classes</Link>
        <h1 className="mt-2 text-3xl text-ink-deep sm:text-4xl">{PRESCHOOL_COURSE.title}</h1>
        <p className={`mt-3 text-ink${owned ? " max-sm:hidden" : ""}`}>A self-paced class for ages 3 to 5. {PRESCHOOL_COURSE.blurb}</p>
      </header>
      {!owned ? (
        <ClassOffer courseSlug="preschool" lessons={lessons} salesOpen={salesOpen} error={error} checkout={startPreschoolClassCheckout} />
      ) : (
        <ClassResume lessons={lessons} progress={progress} courseSlug="preschool" modules={PRESCHOOL_COURSE.modules} />
      )}
      {!owned && lessons.length > 0 && <p className="-mb-3 text-sm font-semibold text-ink-muted">What is inside</p>}
      {(owned || lessons.length > 0) && (
        <ClassOutline modules={PRESCHOOL_COURSE.modules} lessons={lessons} progress={progress} courseSlug="preschool" locked={!owned} />
      )}
    </main>
  );
}
