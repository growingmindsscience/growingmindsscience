import { Fragment } from "react";
import type { Metadata } from "next";
import Link from "next/link";
import { redirect } from "next/navigation";
import { getUser } from "@/lib/auth";
import { classSalesOpen, hasClassAccess } from "@/lib/classes.server";
import { CLASS_COURSES, PARTS_PER_LESSON, lessonPath, transcriptParagraphs, type ClassCourseSlug } from "@/lib/classes";
import { lessonPart } from "@/lib/class-parts";
import { CLASS_PREVIEW_PATHS, previewLessonCode, type FreePreviewLesson } from "@/lib/class-preview";
import { curly } from "@/lib/curly";
import { CLASS_REFUND_POLICY } from "@/lib/refund-policy";
import { whatToDoLink } from "@/lib/class-this-week";
import { shareCard, sitePath } from "@/lib/site";
import { ClassHeader, ClassShell } from "@/components/class-chrome";
import { ClassPlayer } from "@/components/class-player";
import { ClassLessonText, ClassThisWeek, FreeLessonNav } from "@/components/class-this-week";
import { LinkButton, buttonClasses } from "@/components/ui";

/** What differs between the classes' free lesson pages. */
export type ClassPreviewConfig = {
  courseSlug: ClassCourseSlug;
  /** Published rows per module; each lesson is two of them (PARTS_PER_LESSON). */
  moduleLessonCounts: readonly number[];
  /** The /app/classes/<slug>/enroll path; signup sends the parent there after an account is made. */
  enrollPath: string;
  /** Finishes "It walks through ... in four modules: " */
  span: string;
  modulesSentence: string;
  /**
   * One line on what came before, keyed by lesson slug, because a free lesson
   * mid-class can point back to earlier ones. If a different lesson is ever
   * flagged free, it shows no lead-in until it has one. The video, captions
   * and written version stay exactly as recorded.
   */
  leadIns: Record<string, string>;
};

/**
 * The lesson's name and whether all of it is here. With only one of its two
 * parts published, the page keeps that part's own title and never calls it
 * the full lesson.
 */
function previewLesson(parts: readonly FreePreviewLesson[]): { title: string; whole: boolean } {
  const { title, part } = lessonPart(parts[0].title);
  const whole = part === null || parts.length >= PARTS_PER_LESSON;
  return { title: whole ? title : parts[0].title, whole };
}

function minutes(seconds: number | null): number | null {
  return seconds ? Math.max(1, Math.round(seconds / 60)) : null;
}

/** How long the written lesson takes at an unhurried 220 words a minute; null when there is no text yet. */
function readingMinutes(paragraphs: readonly string[]): number | null {
  const words = paragraphs.join(" ").split(/\s+/).filter(Boolean).length;
  return words ? Math.max(1, Math.round(words / 220)) : null;
}

const inMinutes = (count: number) => (count === 1 ? "1 minute" : `${count} minutes`);

/** "about 16 minutes in two parts, or about 11 minutes to read", leaving out a length that isn't known. */
function lessonLengths(totalSeconds: number | null, paragraphs: readonly string[]): string {
  const watch = minutes(totalSeconds);
  const read = readingMinutes(paragraphs);
  return `${watch ? `about ${inMinutes(watch)} ` : ""}in two parts${read ? `, or about ${inMinutes(read)} to read` : ""}`;
}

export function classPreviewMetadata(config: ClassPreviewConfig, parts: readonly FreePreviewLesson[]): Metadata {
  const course = CLASS_COURSES[config.courseSlug];
  if (!parts.length) {
    return {
      title: "Free lesson coming soon | From Little Onward",
      description: `A free lesson from the ${course.noun} is coming soon.`,
      robots: { index: false },
    };
  }
  const { title: stored, whole } = previewLesson(parts);
  const title = curly(stored);
  const description = `Watch ${title}, ${whole ? "a full lesson" : "part of a lesson"} from the ${course.noun}, free. No account needed.`;
  const url = sitePath(`/nsc${CLASS_PREVIEW_PATHS[config.courseSlug]}`);
  return {
    title: `Free lesson: ${title} | From Little Onward`,
    description,
    alternates: { canonical: url },
    ...shareCard({ title: `Free lesson: ${title}`, description, url, image: course.shareImage, alt: `${course.shortTitle}. A painted hill with a family on it.` }),
  };
}

/**
 * One whole lesson of a class, free to watch with no account, so a parent can
 * try the class before paying. Public in the middleware; the lesson's parts and
 * their playback come only from freePreviewPartsWith. While a class's sales
 * are closed, the next step is its class page instead of checkout.
 */
export async function ClassPreviewPage({ config, parts }: { config: ClassPreviewConfig; parts: readonly FreePreviewLesson[] }) {
  const course = CLASS_COURSES[config.courseSlug];
  const lesson = parts.length ? parts[0] : null;
  const user = await getUser();
  // An owner watches it in the class itself, where their place is saved.
  if (lesson && user && await hasClassAccess(user.id, course.slug).catch(() => false)) {
    redirect(lessonPath(lesson.slug, course.slug));
  }
  // The signed-in parent's id lets the gate open for the preview-env test account.
  const salesOpen = lesson ? await classSalesOpen(course.slug, user?.id).catch(() => false) : false;
  const lessonCount = config.moduleLessonCounts.reduce((sum, count) => sum + count, 0) / PARTS_PER_LESSON;
  // The parts read as one lesson, so a link can point into either of them.
  const written = parts.map((part) => transcriptParagraphs(part.transcript));
  const paragraphs = written.flat();
  const partStarts = parts.length > 1 ? written.map((_, index) => written.slice(0, index).flat().length) : [];
  const totalSeconds = parts.every((part) => part.duration_seconds) ? parts.reduce((sum, part) => sum + (part.duration_seconds ?? 0), 0) : null;
  const leadIn = lesson ? config.leadIns[lesson.slug] : undefined;
  const nextHref = salesOpen
    ? `/class-signup?next=${encodeURIComponent(config.enrollPath)}`
    : sitePath(course.detailsPath);
  const nextLabel = salesOpen ? `Enroll, ${course.priceDisplay}` : "See class details";
  const topLinks = (
    <div className="flex flex-wrap items-center justify-between gap-x-6 text-sm">
      <a href={sitePath(course.detailsPath)} className="inline-flex min-h-11 items-center underline">← Class details</a>
      {!user && (
        <p className="text-ink-soft">
          Already enrolled?{" "}
          <Link href="/class-login" className="inline-flex min-h-11 items-center underline">Sign in</Link>
        </p>
      )}
    </div>
  );
  const whatToDo = lesson ? whatToDoLink(course.slug, lesson.slug, paragraphs) : null;

  return (
    <ClassShell header={user && <ClassHeader showNumberPath={false} />}>
      {!lesson ? (
        <main className="mx-auto flex max-w-4xl flex-col gap-7 px-6 py-10">
          <header>
            {topLinks}
            <h1 className="mt-2 text-3xl text-ink-deep sm:text-4xl">The free lesson is coming soon</h1>
            <p className="mt-3 max-w-[60ch] text-ink-soft">We are getting the free lesson from the {course.noun} ready to share. The class page has the full outline in the meantime.</p>
          </header>
          <a href={sitePath(course.detailsPath)} className={buttonClasses("primary", "md", "self-start")}>See the class details</a>
        </main>
      ) : (
        <main className="mx-auto flex max-w-4xl flex-col gap-8 px-6 pb-14 pt-6 sm:gap-10 sm:pt-8">
          <header className="flex flex-col gap-2">
            {topLinks}
            <h1 className="text-3xl text-ink-deep sm:text-5xl">{curly(previewLesson(parts).title)}</h1>
            {lesson.summary && <p className="max-w-[60ch] text-ink-soft [text-wrap:pretty] sm:text-lg">{curly(lesson.summary)}</p>}
            <p className="text-sm text-ink-muted [text-wrap:pretty]">
              {parts.length > 1
                ? `A full lesson from the ${course.noun}: narrated slides, ${lessonLengths(totalSeconds, paragraphs)}.`
                : `From the ${course.noun}.`}{" "}
              <strong className="font-semibold text-ink-deep sm:whitespace-nowrap">Free, no account needed.</strong>
            </p>
          </header>
          {/* Video first; the row of links sits right above it so the rest of the
              page is one tap away on a phone. Plain hash links. */}
          <div className="-mt-3 flex flex-col gap-2 sm:-mt-5">
            <FreeLessonNav courseSlug={course.slug} lessonSlug={lesson.slug} paragraphs={paragraphs} />
            <div id="watch" className="flex scroll-mt-6 flex-col gap-4">
              {parts.map((part, index) => (
                <Fragment key={part.id}>
                  <ClassPlayer
                    lessonId={part.id}
                    title={part.title}
                    startTime={0}
                    courseSlug={course.slug}
                    preview
                    previewPart={index + 1}
                    revealOnEnd={index === parts.length - 1 ? OFFER_ACTION_ID : undefined}
                    posterLabel={`Lesson ${previewLessonCode(lesson)}, free to watch`}
                    posterMinutes={minutes(part.duration_seconds)}
                  />
                  {/* Beside the first play button, where a parent first hears the voice. */}
                  {index === 0 && <p className="-mt-2 text-sm text-ink-muted [text-wrap:balance]">Written by Matthew, narrated with an AI model of his voice.</p>}
                </Fragment>
              ))}
            </div>
          </div>
          <PreviewOffer
            config={config} salesOpen={salesOpen} lessonCount={lessonCount}
            nextHref={nextHref} nextLabel={nextLabel}
          />
          {/* After the video, so the player arrives on the first screen; the lesson itself still stands on its own. */}
          {leadIn && (
            <div className="-mt-3 rounded-card bg-tint px-5 py-4 sm:px-6">
              <p className="max-w-[40rem] text-[0.9375rem] text-ink [text-wrap:pretty]">
                <span className="font-semibold text-ink-deep">Where this fits. </span>
                {curly(leadIn)}
              </p>
            </div>
          )}
          <ClassThisWeek courseSlug={course.slug} lessonSlug={lesson.slug} paragraphs={paragraphs} />
          <ClassLessonText courseSlug={course.slug} lessonSlug={lesson.slug} paragraphs={paragraphs} partStarts={partStarts} />
          {/* The written lesson runs long: a short way back up, not a second sales block. The way on to the
              class is the one button at the end. */}
          <nav aria-label="After this lesson" className="-mt-2 flex flex-wrap items-center gap-x-5 border-t border-line pt-4 text-sm">
            <a href="#watch" className={JUMP_LINK}>Back to the video</a>
            {whatToDo && <a href={whatToDo.href} className={JUMP_LINK}>{whatToDo.label}</a>}
            <Link href={salesOpen ? nextHref : "#class-offer"} className={`${JUMP_LINK} closing-button`}>
              {salesOpen ? nextLabel : "About the full class"}
            </Link>
          </nav>
        </main>
      )}
    </ClassShell>
  );
}

const JUMP_LINK = "inline-flex min-h-11 items-center rounded-sm underline";

/** The top of the offer, which the last video brings on screen when it ends. */
const OFFER_ACTION_ID = "class-offer-action";

/**
 * The page's one offer, straight under the video. Where the lesson sits in the
 * class, the price, and one primary action (signup-then-enroll, or the class
 * page while sales are closed) come first, so they are what a parent sees as
 * the lesson ends; what the class covers and the terms follow.
 */
function PreviewOffer({ config, salesOpen, lessonCount, nextHref, nextLabel }: {
  config: ClassPreviewConfig;
  salesOpen: boolean;
  lessonCount: number;
  nextHref: string;
  nextLabel: string;
}) {
  const course = CLASS_COURSES[config.courseSlug];
  return (
    <section id="class-offer" aria-labelledby="class-heading" className="-mt-4 scroll-mt-6 rounded-card border border-line bg-surface p-5 sm:-mt-6 sm:p-6">
      <div id={OFFER_ACTION_ID} className="flex scroll-mb-5 flex-col gap-4 sm:flex-row sm:items-center sm:justify-between sm:gap-8">
        <div>
          <h2 id="class-heading" className="text-xl text-ink-deep sm:text-2xl">
            This is one of {lessonCount} lessons
          </h2>
          <p className="mt-1.5 max-w-[60ch] text-ink [text-wrap:pretty]">
            {salesOpen
              ? <>The full class is <strong className="font-semibold text-ink-deep">{course.priceDisplay} once</strong>, with lifetime access to all {lessonCount} lessons.</>
              : "The class page has the full outline and the latest on enrollment."}
          </p>
        </div>
        <LinkButton href={nextHref} className="w-full shrink-0 sm:w-auto">{nextLabel}</LinkButton>
      </div>
      <div className="mt-5 flex flex-col gap-2 border-t border-line-soft pt-4 text-sm text-ink-soft [text-wrap:pretty] *:max-w-[40rem]">
        {salesOpen && <p className="text-[0.9375rem] text-ink">{CLASS_REFUND_POLICY}</p>}
        <p>It walks through {config.span} in four modules: {config.modulesSentence} Every lesson has captions and a written version.</p>
        <p><a href={sitePath(`${course.detailsPath}#syllabus`)} className={JUMP_LINK}>See all {lessonCount} lessons</a></p>
      </div>
    </section>
  );
}
