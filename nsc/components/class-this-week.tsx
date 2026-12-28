import { Fragment } from "react";
import Link from "next/link";
import type { ClassCourseSlug } from "@/lib/classes";
import { curly } from "@/lib/curly";
import { helpLineParts } from "@/lib/help-lines";
import { freeLessonLinks, lessonJumpPoints, lessonParagraphId, thisWeekPlan } from "@/lib/class-this-week";

const focusLink = "inline-flex min-h-11 items-center rounded-sm underline";

/**
 * A small Watch / Try this week / Read row that jumps within the page. Plain hash
 * links, so it works without JavaScript. Renders only for a lesson with a
 * companion, so it is safe to mount on every lesson page.
 */
export function ClassLessonNav({ courseSlug, lessonSlug, always = false }: { courseSlug: ClassCourseSlug; lessonSlug: string; always?: boolean }) {
  const hasPractice = Boolean(thisWeekPlan(courseSlug, lessonSlug));
  // `always` is for lessons with no Practice section, which still have a video and a written version.
  if (!hasPractice && !always) return null;
  return (
    <nav aria-label="On this page" className="-mt-1 flex flex-wrap gap-x-5 text-sm">
      <a href="#watch" className={focusLink}>Watch</a>
      {hasPractice && <a href="#try-heading" className={focusLink}>Try this week</a>}
      <a href="#read" className={focusLink}>Read</a>
    </nav>
  );
}

/**
 * The same row over a free lesson, in a first-time visitor's words: "Try this week" or "What to do", and in the lesson on parents arguing the way to its hotline.
 */
export function FreeLessonNav({ courseSlug, lessonSlug, paragraphs }: { courseSlug: ClassCourseSlug; lessonSlug: string; paragraphs: readonly string[] }) {
  return (
    <nav aria-label="On this page" className="-mt-1 flex flex-wrap gap-x-5 text-sm">
      {freeLessonLinks(courseSlug, lessonSlug, paragraphs).map((link) => (
        <a key={link.href} href={link.href} className={focusLink}>{link.label}</a>
      ))}
    </nav>
  );
}

/** One margin-labelled part of the companion: a Lora note on the left, the content on the right. */
function Part({ id, title, children }: { id: string; title: string; children: React.ReactNode }) {
  return (
    <div className="grid gap-x-8 gap-y-3 border-t border-line-soft py-6 first:border-t-0 first:pt-0 sm:grid-cols-[8.5rem_minmax(0,1fr)]">
      <h3 id={id} className="scroll-mt-6 text-xl leading-snug text-ink-deep">{title}</h3>
      <div className="max-w-[38rem] text-ink">{children}</div>
    </div>
  );
}

/**
 * The learning companion under a lesson's video: a scenario to think through, one
 * if-then to try this week, and jump points into the written lesson. Matched by
 * course and lesson slug, so the free preview and the class show the same thing.
 * Everything is native HTML (details for the reveals), with no storage.
 */
export function ClassThisWeek({
  courseSlug,
  lessonSlug,
  paragraphs,
}: {
  courseSlug: ClassCourseSlug;
  lessonSlug: string;
  /** The lesson's written paragraphs, used to find the jump points. */
  paragraphs: readonly string[];
}) {
  const plan = thisWeekPlan(courseSlug, lessonSlug);
  if (!plan) return null;
  const jumps = lessonJumpPoints(courseSlug, lessonSlug, paragraphs);
  return (
    <section id="practice" aria-labelledby="practice-heading" className="scroll-mt-6 border-y border-line py-7">
      <h2 id="practice-heading" className="mb-6 text-2xl text-ink-deep">Practice</h2>

      <Part id="scenario-heading" title="Check your instinct">
        <p className="text-ink-soft">{curly(plan.scenario.setup)}</p>
        <p className="mt-3 font-semibold text-ink-deep">{curly(plan.scenario.question)}</p>
        <div role="group" aria-labelledby="scenario-heading" className="mt-3 flex flex-col gap-2">
          {plan.scenario.choices.map((choice) => (
            <details name="lesson-scenario" key={choice.text} className="group rounded-card border border-line bg-surface">
              <summary className="flex min-h-11 cursor-pointer list-none items-start gap-3 rounded-card px-4 py-3 [&::-webkit-details-marker]:hidden">
                <span className="min-w-0 flex-1">{curly(choice.text)}</span>
                <span aria-hidden="true" className="fold-mark mt-[0.35em]" />
              </summary>
              <p className="border-t border-line-soft px-4 py-3 text-ink">
                <span className="font-semibold text-ink-deep">{curly(choice.verdict)} </span>
                {curly(choice.feedback)}
              </p>
            </details>
          ))}
        </div>
      </Part>

      <Part id="try-heading" title="Try this week">
        <p className="text-lg leading-snug text-ink-deep">
          <span className="font-semibold">If</span> {curly(plan.when)}, <span className="font-semibold">then</span> {curly(plan.then)}
        </p>
        {plan.steps && (
          <ul className="mt-2 flex list-disc flex-col gap-1 pl-5">
            {plan.steps.map((step) => <li key={step}>{curly(step)}</li>)}
          </ul>
        )}
        <p className="try-this mt-4 font-display text-lg italic text-ink-deep">
          <span className="font-body text-base not-italic text-ink-muted">Say </span>
          &ldquo;{curly(plan.say)}&rdquo;
        </p>
        <p className="mt-3 text-ink-soft">{curly(plan.reflection)}</p>
      </Part>

      {jumps.length >= 2 && (
        <Part id="jump-heading" title="Find it in the written lesson">
          <ul aria-labelledby="jump-heading" className="flex flex-col">
            {jumps.map((jump) => (
              <li key={jump.index}>
                <a href={`#${lessonParagraphId(jump.index)}`} className={focusLink}>{curly(jump.label)}</a>
              </li>
            ))}
          </ul>
        </Part>
      )}
    </section>
  );
}

/**
 * The written lesson. Each jump point's name is printed as a small heading over the passage it leads to, so a
 * long read on a phone has places to look. The lesson's own words are always shown whole, matched or not.
 */
export function ClassLessonText({
  courseSlug,
  lessonSlug,
  paragraphs,
  partStarts = [],
}: {
  courseSlug: ClassCourseSlug;
  lessonSlug: string;
  paragraphs: readonly string[];
  /** Where each part begins in `paragraphs`, when both parts of a lesson are read together. */
  partStarts?: readonly number[];
}) {
  const names = new Map(lessonJumpPoints(courseSlug, lessonSlug, paragraphs).map((jump) => [jump.index, jump.label]));
  const Name = partStarts.length ? "h4" : "h3";
  return (
    <section id="read" aria-labelledby="read-heading" className="scroll-mt-6 border-t border-line pt-8">
      <h2 id="read-heading" className="text-2xl text-ink-deep">Read this lesson</h2>
      <div className="mt-5 flex max-w-[40rem] flex-col gap-4 text-base leading-relaxed text-ink [text-wrap:pretty]">
        {paragraphs.map((paragraph, i) => (
          <Fragment key={i}>
            {partStarts.includes(i) && (
              <h3 className="text-xl text-ink-deep [&:not(:first-child)]:mt-4">Part {partStarts.indexOf(i) + 1}</h3>
            )}
            {names.has(i) && (
              <Name id={lessonParagraphId(i)} tabIndex={-1} className="-mb-2 mt-5 scroll-mt-6 font-display text-lg leading-snug text-ink-deep focus:outline-none">{curly(names.get(i) ?? "")}</Name>
            )}
            <p>
              {helpLineParts(curly(paragraph)).map((part, n) => (
                typeof part === "string" ? part : <a key={n} href={part.href} className="whitespace-nowrap py-2.5 underline">{part.shown}</a>
              ))}
            </p>
            {/* Recorded before the check-in and the site took these names. */}
            {paragraph.includes("Number Path") && (
              <p className="-mt-2 text-sm text-ink-soft">
                That check-in is now called <Link href="/" className="underline">Tallykin</Link>. It&rsquo;s free, here on From Little Onward.
              </p>
            )}
          </Fragment>
        ))}
      </div>
    </section>
  );
}
