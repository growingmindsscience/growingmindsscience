import { Card } from "@/components/ui";
import { PurchaseTerms } from "@/components/purchase-terms";
import { SubmitButton } from "@/components/submit-button";
import { CLASS_AI_FAIR_USE_PER_DAY, CLASS_COURSES, FREE_AI_QUESTIONS_PER_DAY, type ClassCourseSlug, type ClassLesson } from "@/lib/classes";
import { lessonCount } from "@/lib/class-parts";
import { CLASS_REFUND_POLICY } from "@/lib/refund-policy";
import { sitePath } from "@/lib/site";

/**
 * The way into a class you don't own yet, the same on all four class pages:
 * what it costs, what that includes, one button with the price on it, and
 * everything you agree to right under the button. The details come last, as a
 * link. A message from checkout comes first, before anything else to read.
 */
export function ClassOffer({ courseSlug, lessons, salesOpen, error, checkout }: {
  courseSlug: ClassCourseSlug;
  lessons: readonly ClassLesson[];
  salesOpen: boolean;
  error?: string;
  checkout: () => Promise<void>;
}) {
  const course = CLASS_COURSES[courseSlug];
  return (
    <Card>
      <h2 className="text-2xl text-ink-deep">Get lifetime access</h2>
      {error === "not-open" && <p role="alert" className="mt-4 rounded-card bg-tint px-5 py-4 text-danger">Enrollment is not open for this account yet.</p>}
      {error === "checkout-unavailable" && <p role="alert" className="mt-4 rounded-card bg-tint px-5 py-4 text-danger">Checkout is unavailable right now. Please try again later.</p>}
      <p className={`${error ? "mt-4" : "mt-2"} text-ink-soft`}>
        <span className="font-display text-2xl text-ink-deep">{course.priceDisplay}</span> one payment, nothing renews
      </p>
      <p className="mt-2 text-ink">
        {lessons.length ? `All ${lessonCount(lessons)} lessons` : "Every lesson"}, with captions and a written version.
        {courseSlug === "toddlerhood" && ` The class also raises Ask the research, the AI question tool, from ${FREE_AI_QUESTIONS_PER_DAY} free questions a day to ${CLASS_AI_FAIR_USE_PER_DAY}.`}
      </p>
      {salesOpen ? (
        <form action={checkout} className="mt-5">
          <SubmitButton pendingLabel="Opening checkout…" className="max-sm:w-full">Enroll, {course.priceDisplay}</SubmitButton>
        </form>
      ) : (
        !error && <p className="mt-4 text-sm text-ink-muted">Enrollment is not open yet.</p>
      )}
      <p className="mt-3 text-[0.9375rem] leading-snug text-ink-soft">{CLASS_REFUND_POLICY}</p>
      <PurchaseTerms narration className="mt-2" />
      <a href={sitePath(course.detailsPath)} className="mt-3 inline-flex min-h-11 items-center underline">View class details</a>
    </Card>
  );
}
