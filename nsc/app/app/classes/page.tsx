import Link from "next/link";
import { type ReactNode } from "react";
import { requireClassAuth } from "@/lib/auth";
import { classSalesOpen, ownedClassSlugs, progressForUser, publishedLessons } from "@/lib/classes.server";
import { CLASS_AI_FAIR_USE_PER_DAY, CLASS_BUNDLE, CLASS_BUNDLE_FOUR, CLASS_COURSES, FREE_AI_QUESTIONS_PER_DAY, lessonPath, type ClassBundle, type ClassCourseSlug } from "@/lib/classes";
import { getEntitlementSummary } from "@/lib/entitlements.server";
import { sitePath } from "@/lib/site";
import { Card, LinkButton, buttonClasses } from "@/components/ui";
import { curly } from "@/lib/curly";
import { Horizon } from "@/components/horizon";
import { LessonMarks } from "@/components/lesson-marks";
import { SubmitButton } from "@/components/submit-button";
import { startInfantClassCheckout } from "./infant/actions";
import { startPreschoolClassCheckout } from "./preschool/actions";
import { startFamilyClassCheckout } from "./family/actions";
import { startClassCheckout } from "./toddlerhood/actions";
import { startAllFourCheckout, startBundleCheckout } from "./bundle/actions";
import { CLASS_REFUND_POLICY } from "@/lib/refund-policy";
import { bundleOffered, classJourney, journeyActionLabel, splitCatalog } from "@/lib/class-journey";
import { rowNoun } from "@/lib/class-parts";

export const dynamic = "force-dynamic";
export const metadata = { title: "My classes" };

const CHECKOUT = {
  infant: startInfantClassCheckout, toddlerhood: startClassCheckout, preschool: startPreschoolClassCheckout,
  family: startFamilyClassCheckout,
} as const;

/** Several classes in one enrollment: what is in it, what it costs, and one button. */
function BundleCard({ bundle, checkout, children }: {
  bundle: ClassBundle;
  checkout: () => Promise<void>;
  children: ReactNode;
}) {
  return (
    <Card className="row-on-phones flex flex-col">
      <h4 className="font-display text-xl text-ink-deep">{bundle.title}</h4>
      <p className="mt-1 text-sm text-ink-soft">
        {children} The bundle also raises Ask the research, the AI question tool, from {FREE_AI_QUESTIONS_PER_DAY} free questions a day to {CLASS_AI_FAIR_USE_PER_DAY}.
      </p>
      <p className="mt-3 text-sm text-ink-muted">
        <span className="font-display text-2xl text-ink-deep">{bundle.priceDisplay}</span> once, instead of {bundle.separateDisplay}. You save {bundle.savingsDisplay}.
      </p>
      <form action={checkout} className="mt-auto pt-5">
        <SubmitButton variant="peer" pendingLabel="Opening checkout…" className="max-sm:w-full">Enroll, {bundle.priceDisplay}<span className="sr-only"> for {bundle.title}</span></SubmitButton>
      </form>
    </Card>
  );
}

export default async function MyClassesPage({ searchParams }: {
  searchParams: Promise<{ gift?: string; error?: string }>;
}) {
  const user = await requireClassAuth("/app/classes");
  const { gift, error } = await searchParams;
  const [owned, progress, summary] = await Promise.all([
    ownedClassSlugs(user.id), progressForUser(user.id), getEntitlementSummary(),
  ]);
  const { ownedCourses: catalogOwned, otherCourses: unowned } = splitCatalog(owned);
  const [lessonGroups, salesFlags] = await Promise.all([
    Promise.all(catalogOwned.map((slug) => publishedLessons(slug))),
    Promise.all(unowned.map((slug) => classSalesOpen(slug, user.id).catch(() => false))),
  ]);
  const salesOpen = Object.fromEntries(unowned.map((slug, index) => [slug, salesFlags[index]])) as Partial<Record<ClassCourseSlug, boolean>>;
  // Same rule as the bundle checkout: none of a bundle's classes owned, all of them on sale.
  // Family Systems is outside the three-class bundle, so owning it never hides that one.
  const bundleOpen = bundleOffered(owned, salesOpen);
  const allFourOpen = bundleOffered(owned, salesOpen, CLASS_BUNDLE_FOUR);
  // The class touched most recently comes first, so a parent back from an
  // interruption lands on their lesson; untouched classes keep catalog order.
  const ownedClasses = catalogOwned
    .map((slug, index) => ({ slug, lessons: lessonGroups[index], journey: classJourney(lessonGroups[index], progress) }))
    .sort((a, b) => (b.journey.lastActivity > a.journey.lastActivity ? 1 : b.journey.lastActivity < a.journey.lastActivity ? -1 : 0));
  // The three age classes always show (with "not open yet" when closed);
  // Family Systems is listed once its sales gate opens.
  const otherCourses = unowned.filter((slug) => slug !== "family" || salesOpen.family);
  const ownedCourses = ownedClasses.map(({ slug }) => slug);

  return (
    <main className="mx-auto flex max-w-4xl flex-col gap-10 px-6 py-8 sm:gap-12 sm:py-10">
      <header>
        <h1 className="text-3xl text-ink-deep sm:text-4xl">My classes</h1>
        {ownedCourses.length > 0 && <p className="mt-2 text-ink-soft">Everything you own, and where you left off.</p>}
        {gift === "ok" ? (
          <p role="status" className="mt-4 rounded-card bg-tint px-5 py-4 text-ink">
            Gift code accepted. Your unlocked classes are ready below, with Ask the research included.
          </p>
        ) : !ownedCourses.length && (
          <Link href="/app/classes/redeem" className="mt-1 inline-flex min-h-11 items-center text-sm underline">
            Have a gift code?
          </Link>
        )}
        {error === "not-open" && <p role="alert" className="mt-4 rounded-card bg-tint px-5 py-4 text-danger">Enrollment is not open for this account yet.</p>}
        {error === "checkout-unavailable" && <p role="alert" className="mt-4 rounded-card bg-tint px-5 py-4 text-danger">Checkout is unavailable right now. Please try again later.</p>}
        {error === "bundle-owned" && <p role="alert" className="mt-4 rounded-card bg-tint px-5 py-4 text-danger">You already own a class in this bundle, so it would charge you twice. Enroll in the others one at a time below.</p>}
      </header>
      {/* On a phone the hill waits under your classes, so the lesson you left is on the first screen.
          With none yet, it waits under the ones you could start. */}
      <Horizon who="walk" className="-my-6 max-sm:order-1 sm:-my-10" />

      <section aria-labelledby="owned-heading" className="flex flex-col gap-4">
        <h2 id="owned-heading" className="text-[1.75rem] text-ink-deep">Your classes</h2>
        {ownedCourses.length ? (
          <div className={`grid gap-4 ${ownedCourses.length > 1 ? "sm:grid-cols-2" : ""}`}>
            {ownedClasses.map(({ slug, lessons, journey }, index) => {
              const course = CLASS_COURSES[slug];
              const { next, complete, total } = journey;
              const lead = journey.watchedSeconds > 0 ? "Pick up where you left off" : journey.status === "not-started" ? "Start here" : "Up next";
              return (
                <Card key={slug} className="flex flex-col">
                  <h3 className="text-xl text-ink-deep">{course.shortTitle}</h3>
                  <p className="mt-1 text-sm text-ink-muted">{course.ages}. Lifetime access.</p>
                  {next ? (
                    <p className="mt-3 text-ink">
                      <span className="block text-sm text-ink-muted">{lead}</span>
                      <span className="block font-semibold leading-snug">{curly(next.title)}</span>
                      {journey.minutesLeft && (
                        <span className="block text-sm text-ink-muted">
                          {journey.watchedSeconds > 0 ? `About ${journey.minutesLeft} min left` : `${journey.minutesLeft} min`}
                        </span>
                      )}
                    </p>
                  ) : (
                    <p className="mt-3 text-sm text-ink-soft">
                      {lessons.length ? "You have finished every lesson. They all stay here for you." : "Lessons are being prepared for on-site viewing."}
                    </p>
                  )}
                  {total > 0 && (
                    <div className="mt-4 flex flex-wrap items-center gap-x-3 gap-y-1">
                      <LessonMarks complete={complete} total={total} label={`${course.shortTitle} progress`} />
                      <p className="text-sm text-ink-muted">{complete} of {total} {rowNoun(lessons)} done</p>
                    </div>
                  )}
                  <div className="mt-auto flex flex-wrap items-center gap-x-4 gap-y-2 pt-5">
                    <LinkButton href={next ? lessonPath(next.slug, slug) : `/app/classes/${slug}`} variant={index ? "peer" : "primary"} className="w-full sm:w-auto">
                      {journeyActionLabel(journey)}<span className="sr-only">, {course.shortTitle}</span>
                    </LinkButton>
                    {next && (
                      <Link href={`/app/classes/${slug}`} className="inline-flex min-h-11 items-center text-sm underline">
                        All lessons<span className="sr-only"> in {course.shortTitle}</span>
                      </Link>
                    )}
                  </div>
                </Card>
              );
            })}
          </div>
        ) : (
          <Card>
            <h3 className="text-lg text-ink-deep">No classes yet</h3>
            <p className="mt-2 text-sm text-ink-soft">
              A class appears here as soon as you enroll. If you bought one earlier and don&rsquo;t see it
              here, make sure you&rsquo;re signed in with the account you used at checkout, or{" "}
              <a href={sitePath("/contact/")} className="underline">write to us</a> and we&rsquo;ll match that
              purchase to your account.
            </p>
          </Card>
        )}
      </section>

      {otherCourses.length > 0 && (
        <section aria-labelledby="more-heading" className={`flex flex-col gap-4 ${ownedCourses.length ? "max-sm:order-2" : ""}`}>
          <h2 id="more-heading" className="text-[1.75rem] text-ink-deep">
            {ownedCourses.length ? "More classes" : "Available classes"}
          </h2>
          {otherCourses.some((slug) => salesOpen[slug]) && (
            <p className="-mt-2 max-w-[60ch] text-[0.9375rem] text-ink-soft">
              {!ownedCourses.length && <>Every class has one full lesson you can watch free. You&rsquo;ll find it under &ldquo;See what&rsquo;s inside.&rdquo;{" "}</>}
              Each enrollment is one payment with lifetime access. {CLASS_REFUND_POLICY}
            </p>
          )}
          <div className={`grid sm:gap-4 ${otherCourses.length > 1 ? "sm:grid-cols-2" : ""}`}>
            {otherCourses.map((slug) => {
              const course = CLASS_COURSES[slug];
              return (
                <Card key={slug} className="row-on-phones flex flex-col">
                  <h3 className="text-xl text-ink-deep">{course.shortTitle}</h3>
                  <p className="mt-1 text-sm text-ink-soft">{course.ages}. {course.blurb}</p>
                  <p className="mt-3 text-sm text-ink-muted"><span className="font-display text-2xl text-ink-deep">{course.priceDisplay}</span> once</p>
                  <div className="mt-auto flex flex-wrap items-center gap-x-5 gap-y-2 pt-5">
                    {salesOpen[slug] ? (
                      <form action={CHECKOUT[slug]} className="max-sm:w-full">
                        <SubmitButton variant="peer" pendingLabel="Opening checkout…" className="max-sm:w-full">Enroll, {course.priceDisplay}<span className="sr-only"> for {course.shortTitle}</span></SubmitButton>
                      </form>
                    ) : (
                      <p className="w-full text-sm text-ink-muted">Enrollment is not open yet.</p>
                    )}
                    <Link href={`/app/classes/${slug}`} className="inline-flex min-h-11 items-center text-sm underline">See what&rsquo;s inside<span className="sr-only"> {course.shortTitle}</span></Link>
                  </div>
                </Card>
              );
            })}
          </div>
          {(bundleOpen || allFourOpen) && (
            <>
              <h3 id="together-heading" className="mt-4 text-2xl text-ink-deep">Classes together</h3>
              <p className="-mt-2 max-w-[60ch] text-[0.9375rem] text-ink-soft">
                One payment for all of them, with lifetime access. {CLASS_REFUND_POLICY}
              </p>
              <div className={`grid sm:gap-4 ${bundleOpen && allFourOpen ? "sm:grid-cols-2" : ""}`}>
                {bundleOpen && (
                  <BundleCard bundle={CLASS_BUNDLE} checkout={startBundleCheckout}>
                    The baby, toddler, and preschool classes, ready as your child grows. The family class isn&rsquo;t included.
                  </BundleCard>
                )}
                {allFourOpen && (
                  <BundleCard bundle={CLASS_BUNDLE_FOUR} checkout={startAllFourCheckout}>
                    The three age classes plus the family class, ready as your child grows.
                  </BundleCard>
                )}
              </div>
            </>
          )}
        </section>
      )}

      <section aria-labelledby="also-heading" className="flex flex-col gap-4 max-sm:order-2">
        <h2 id="also-heading" className="text-[1.75rem] text-ink-deep">Also in your account</h2>
        <div className="grid gap-4 sm:grid-cols-2">
          <Card className="flex flex-col">
            <h3 className="text-lg text-ink-deep">Ask the research</h3>
            <p className="mt-1 text-sm text-ink-soft">
              {summary.unlimitedAi
                ? `Type a question and an AI writes the answer from published research. Your class raises the limit to ${CLASS_AI_FAIR_USE_PER_DAY} questions a day while you’re signed in.`
                : `Type a question and an AI writes the answer from published research. You get ${FREE_AI_QUESTIONS_PER_DAY} free questions a day.`}
            </p>
            <div className="mt-auto pt-5">
              <a href={sitePath("/tools/ask-the-research")} className={buttonClasses("peer", "sm")}>
                Open Ask the research
              </a>
            </div>
          </Card>
          {summary.membership && (
            <Card className="flex flex-col">
              <h3 className="text-lg text-ink-deep">Membership</h3>
              <p className="mt-1 text-sm text-ink-soft">Your membership is active. It includes unlimited Ask the research and Tallykin.</p>
              <div className="mt-auto pt-5">
                <LinkButton href="/app/classes/account" variant="peer" size="sm">Manage in Account</LinkButton>
              </div>
            </Card>
          )}
          {summary.numberPath && (
            <Card className="flex flex-col">
              <h3 className="text-lg text-ink-deep">Tallykin</h3>
              <p className="mt-1 text-sm text-ink-soft">You have full access to the early-math check-in, games, and weekly plans.</p>
              <div className="mt-auto pt-5">
                <LinkButton href="/app" variant="peer" size="sm">Open Tallykin</LinkButton>
              </div>
            </Card>
          )}
        </div>
        <p className="text-sm text-ink-muted">
          Receipts, password, and sign-in details are in{" "}
          <Link href="/app/classes/account" className="underline">Account</Link>.
          {ownedCourses.length > 0 && gift !== "ok" && (
            <>
              {" "}Have a gift code?{" "}
              <Link href="/app/classes/redeem" className="underline">Redeem it</Link>.
            </>
          )}
        </p>
      </section>
    </main>
  );
}
