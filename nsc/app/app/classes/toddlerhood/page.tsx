import Link from "next/link";
import { requireClassAuth } from "@/lib/auth";
import { classSalesOpen, hasClassAccess, progressForUser, publishedLessons } from "@/lib/classes.server";
import { TODDLER_COURSE } from "@/lib/classes";
import { ClassOffer } from "@/components/class-offer";
import { ClassOutline, ClassResume } from "@/components/class-outline";
import { startClassCheckout } from "./actions";

export const dynamic = "force-dynamic";
export const metadata = { title: "Toddler years class" };

export default async function ToddlerClassPage({ searchParams }: {
  searchParams: Promise<{ error?: string }>;
}) {
  const user = await requireClassAuth("/app/classes/toddlerhood");
  const owned = await hasClassAccess(user.id);
  const [lessons, progress] = await Promise.all([
    publishedLessons(), owned ? progressForUser(user.id) : [],
  ]);
  const salesOpen = owned ? false : await classSalesOpen(TODDLER_COURSE.slug, user.id);
  const { error } = await searchParams;

  return (
    <main className="mx-auto flex max-w-3xl flex-col gap-7 px-6 py-10">
      <header>
        <Link href="/app/classes" className="inline-flex min-h-11 items-center text-sm text-ink-muted underline">← My classes</Link>
        <h1 className="mt-2 text-3xl text-ink-deep sm:text-4xl">{TODDLER_COURSE.title}</h1>
        <p className={`mt-3 text-ink${owned ? " max-sm:hidden" : ""}`}>A self-paced class for ages 1 to 3. {TODDLER_COURSE.blurb}</p>
      </header>
      {!owned ? (
        <ClassOffer courseSlug="toddlerhood" lessons={lessons} salesOpen={salesOpen} error={error} checkout={startClassCheckout} />
      ) : (
        <ClassResume lessons={lessons} progress={progress} courseSlug="toddlerhood" modules={TODDLER_COURSE.modules} />
      )}
      {!owned && lessons.length > 0 && <p className="-mb-3 text-sm font-semibold text-ink-muted">What is inside</p>}
      {(owned || lessons.length > 0) && (
        <ClassOutline modules={TODDLER_COURSE.modules} lessons={lessons} progress={progress} courseSlug="toddlerhood" locked={!owned} />
      )}
    </main>
  );
}
