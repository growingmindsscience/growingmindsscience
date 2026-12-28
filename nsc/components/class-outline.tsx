import Link from "next/link";
import { type ClassCourseSlug, type ClassLesson, lessonPath } from "@/lib/classes";
import { classJourney, journeyActionLabel, timeWords, type JourneyProgressRow } from "@/lib/class-journey";
import { LessonMarks } from "@/components/lesson-marks";
import { groupLessons, lessonCodes, lessonPart, rowNoun } from "@/lib/class-parts";
import { CLASS_PREVIEW_PATHS } from "@/lib/class-preview";
import { Card, LinkButton } from "@/components/ui";
import { curly } from "@/lib/curly";
import { sitePath } from "@/lib/site";

export type LessonProgress = JourneyProgressRow;

function minutes(seconds: number | null | undefined): number | null {
  return seconds ? Math.max(1, Math.round(seconds / 60)) : null;
}

/**
 * Top of an owned classroom: the one lesson to open next and a single button
 * to it, then a compact progress line. The lesson is the one the parent was
 * last partway through (even if they jumped ahead), else the next in order;
 * lib/class-journey keeps this in step with My classes.
 */
export function ClassResume({ lessons, progress, courseSlug }: {
  lessons: ClassLesson[];
  progress: LessonProgress[];
  courseSlug: ClassCourseSlug;
}) {
  const journey = classJourney(lessons, progress);
  const { next, total, complete } = journey;
  if (journey.status === "empty") return null;
  const progressLine = (
    <div className="mt-5 flex flex-wrap items-center gap-x-3 gap-y-1">
      <LessonMarks complete={complete} total={total} label="Class progress" />
      <p className="text-sm text-ink-muted">
        {complete} of {total} {rowNoun(lessons)} done{journey.classMinutesLeft ? `, about ${timeWords(journey.classMinutesLeft)} left` : ""}
      </p>
    </div>
  );
  if (!next) {
    return (
      <Card>
        <h2 className="text-2xl text-ink-deep">You have finished the class</h2>
        <p className="mt-1 text-sm text-ink-soft">Every lesson stays here for you. Come back to any of them whenever you need it.</p>
        <p className="mt-4 text-sm text-ink">
          What changed for you and your child? Matthew reads every note, and it shapes the next version of the class.{" "}
          <a href={sitePath(`/contact/?finished=${courseSlug}`)} className="underline">Tell Matthew</a>
        </p>
        {progressLine}
      </Card>
    );
  }
  const thing = lessonPart(next.title).part === null ? "lesson" : "part";
  const timing = journey.minutesLeft
    ? journey.watchedSeconds > 0 ? `, about ${journey.minutesLeft} min left in this ${thing}` : `, ${journey.minutesLeft} min`
    : "";
  return (
    <Card>
      <p className="text-ink-soft">
        {journey.watchedSeconds > 0 ? "Pick up where you left off" : journey.status === "not-started" ? "Start here" : "Up next"}
      </p>
      <h2 className="mt-1 text-2xl text-ink-deep">{curly(next.title)}</h2>
      <p className="mt-1 text-sm text-ink-soft">
        Lesson {lessonCodes(lessons)[lessons.indexOf(next)]}{timing}
      </p>
      <LinkButton href={lessonPath(next.slug, courseSlug)} className="mt-4 w-full sm:w-auto">
        {journeyActionLabel(journey)}
      </LinkButton>
      {progressLine}
    </Card>
  );
}

/** One entry per whole lesson, for someone deciding on a class: a lesson's two parts are one line with one length. */
function wholeLessons(rows: readonly ClassLesson[]) {
  const codes = lessonCodes(rows);
  return groupLessons(rows).map((parts) => ({
    id: parts[0].id,
    code: codes[rows.indexOf(parts[0])],
    title: wholeTitle(parts),
    summary: parts[0].summary,
    seconds: parts.every((part) => part.duration_seconds) ? parts.reduce((sum, part) => sum + (part.duration_seconds ?? 0), 0) : null,
    free: parts.some((part) => part.is_free_preview),
  }));
}

/** A lesson's own name. A lone part keeps its "Part 1": half a lesson is never listed as a whole one. */
function wholeTitle(parts: readonly ClassLesson[]): string {
  return parts.length > 1 ? lessonPart(parts[0].title).title : parts[0].title;
}

/** A lesson's number, in a column of its own so a long title lines up under itself. */
function LessonCode({ children }: { children: string }) {
  return <span className="w-9 shrink-0 font-normal tabular-nums text-ink-muted">{children}{" "}</span>;
}

/**
 * One lesson in an owned class: its name once, with its parts under it, each a link that says where the
 * parent is in it. A tap anywhere else on the row opens the part to watch next.
 */
function OwnedLesson({ parts, code, courseSlug, byLesson, upNext }: {
  parts: readonly ClassLesson[];
  /** "4.3", the way the lessons name each other. */
  code: string;
  courseSlug: ClassCourseSlug;
  byLesson: Map<string, LessonProgress>;
  upNext: string | null;
}) {
  const done = (part: ClassLesson) => Boolean(byLesson.get(part.id)?.completed_at);
  const current = parts.some((part) => part.id === upNext);
  const open = parts.find((part) => part.id === upNext) ?? parts.find((part) => !done(part)) ?? parts[0];
  const summary = parts[0].summary;
  return (
    <li className={`relative flex flex-col gap-x-6 border-t border-line px-3 pb-1 pt-3 transition-colors hover:bg-tint/60 sm:flex-row sm:items-start sm:justify-between sm:pb-3 ${current ? "bg-tint" : ""}`}>
      <span className="min-w-0">
        <Link
          href={lessonPath(open.slug, courseSlug)}
          aria-current={current ? "step" : undefined}
          className={`flex min-h-6 leading-snug after:absolute after:inset-0 ${current ? "font-semibold" : parts.every(done) ? "text-ink-soft" : "text-ink"}`}
        >
          <LessonCode>{code}</LessonCode>
          <span className="min-w-0">{curly(wholeTitle(parts))}</span>
        </Link>
        {summary && <span className="ml-9 mt-0.5 block text-sm leading-snug text-ink-soft">{curly(summary)}</span>}
      </span>
      <span className="ml-9 flex shrink-0 flex-wrap gap-x-6 text-sm leading-snug sm:-my-2.5 sm:ml-0">
        {parts.map((part, index) => {
          const here = part.id === upNext;
          const partly = (byLesson.get(part.id)?.position_seconds ?? 0) > 0;
          const length = minutes(part.duration_seconds);
          const place = done(part) ? "done" : here ? (partly ? "resume here" : "up next") : partly ? "in progress" : length ? `${length} min` : null;
          const look = `relative inline-flex min-h-11 items-center whitespace-nowrap max-[18rem]:flex-wrap max-[18rem]:whitespace-normal ${here ? "font-semibold text-ink-deep" : "text-ink-muted"}`;
          const check = done(part) && <span aria-hidden="true" className="mr-1 text-ink-deep">✓</span>;
          // A lesson that is one video is its own link already.
          if (parts.length === 1) return place && <span key={part.id} className={look}>{check}<span className="first-letter:uppercase">{place}</span></span>;
          return (
            <Link key={part.id} href={lessonPath(part.slug, courseSlug)} className={look}>
              {check}
              <span className="text-ink-deep underline decoration-field-line underline-offset-4">Part {lessonPart(part.title).part ?? index + 1}</span>
              {place && <span className={done(part) ? "sr-only" : undefined}>, {place}</span>}
            </Link>
          );
        })}
      </span>
    </li>
  );
}

/**
 * The class outline, module by module. Owners get a row per lesson with a link
 * to each of its parts and their progress, and the resume part is marked. `locked`
 * is the outline for a visitor who has not enrolled: whole lessons, without
 * links except to the one that is free to watch.
 */
export function ClassOutline({ modules, lessons, progress = [], courseSlug, locked = false }: {
  modules: readonly string[];
  lessons: ClassLesson[];
  progress?: LessonProgress[];
  courseSlug: ClassCourseSlug;
  locked?: boolean;
}) {
  const byLesson = new Map(progress.map((row) => [row.lesson_id, row]));
  const upNext = locked ? null : classJourney(lessons, progress).next?.id ?? null;
  // Ruled rows, not cards (DESIGN.md): a hairline above each lesson and one
  // below the last. Linked rows wash to the tint on hover; locked rows stay flat.
  // Narrow or zoomed-in screens put the status under the title instead of
  // squeezing it (a rem breakpoint, so it follows the reader's font size).
  const Heading = locked ? "h3" : "h2";
  const row = "flex flex-col gap-1 border-t border-line px-3 py-3 text-ink min-[26rem]:flex-row min-[26rem]:items-start min-[26rem]:justify-between min-[26rem]:gap-4";
  return (
    <>
      {modules.map((title, index) => {
        const moduleLessons = lessons.filter((lesson) => lesson.module_number === index + 1);
        return (
          <section key={title} aria-labelledby={`module-${index + 1}`}>
            {/* Before enrolling the modules sit under "What's inside", one level down. */}
            <Heading id={`module-${index + 1}`} className="mb-3 scroll-mt-6 text-xl text-ink-deep">
              Module {index + 1}: {title}
            </Heading>
            {moduleLessons.length && locked ? (
              <ol className="flex flex-col border-b border-line">
                {wholeLessons(moduleLessons).map((lesson) => {
                  const length = minutes(lesson.seconds);
                  const body = (
                    <>
                      <span className="min-w-0">
                        <span className="flex leading-snug">
                          <LessonCode>{lesson.code}</LessonCode>
                          <span className="min-w-0">{curly(lesson.title)}</span>
                        </span>
                        {lesson.summary && <span className="ml-9 mt-0.5 block text-sm leading-snug text-ink-soft">{curly(lesson.summary)}</span>}
                      </span>
                      <span className="flex shrink-0 flex-wrap gap-x-3 text-sm leading-snug text-ink-muted max-[26rem]:ml-9 min-[26rem]:block min-[26rem]:text-right">
                        {lesson.free && <span className="block whitespace-nowrap text-ink-deep underline decoration-field-line underline-offset-4">Free to watch</span>}
                        {length && <span className="block whitespace-nowrap">{length} min</span>}
                      </span>
                    </>
                  );
                  return (
                    <li key={lesson.id}>
                      {lesson.free
                        ? <Link href={CLASS_PREVIEW_PATHS[courseSlug]} className={`${row} transition-colors hover:bg-tint/60`}>{body}</Link>
                        : <div className={row}>{body}</div>}
                    </li>
                  );
                })}
              </ol>
            ) : moduleLessons.length ? (
              <ol className="flex flex-col border-b border-line">
                {groupLessons(moduleLessons).map((parts, at) => (
                  <OwnedLesson key={parts[0].id} parts={parts} code={`${index + 1}.${at + 1}`} courseSlug={courseSlug} byLesson={byLesson} upNext={upNext} />
                ))}
              </ol>
            ) : <p className="text-sm text-ink-muted">Lessons are being prepared.</p>}
          </section>
        );
      })}
    </>
  );
}
