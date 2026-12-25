import Link from "next/link";
import { type ClassCourseSlug, type ClassLesson, lessonPath } from "@/lib/classes";
import { classJourney, journeyActionLabel, type JourneyProgressRow } from "@/lib/class-journey";
import { LessonMarks } from "@/components/lesson-marks";
import { lessonPart, rowNoun, sameLesson } from "@/lib/class-parts";
import { CLASS_PREVIEW_PATHS } from "@/lib/class-preview";
import { Card, LinkButton } from "@/components/ui";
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
export function ClassResume({ lessons, progress, courseSlug, modules }: {
  lessons: ClassLesson[];
  progress: LessonProgress[];
  courseSlug: ClassCourseSlug;
  modules: readonly string[];
}) {
  const journey = classJourney(lessons, progress);
  const { next, total, complete } = journey;
  if (journey.status === "empty") return null;
  const progressLine = (
    <div className="mt-5 flex flex-wrap items-center gap-x-3 gap-y-1">
      <LessonMarks complete={complete} total={total} label="Class progress" />
      <p className="shrink-0 text-sm text-ink-muted">{complete} of {total} {rowNoun(lessons)} done</p>
    </div>
  );
  if (!next) {
    return (
      <Card>
        <h2 className="text-xl text-ink-deep">You have finished the class</h2>
        <p className="mt-1 text-sm text-ink-soft">Every lesson stays here for you. Come back to any of them whenever you need it.</p>
        <p className="mt-4 text-sm text-ink">
          What changed for you and your child? Matthew reads every note, and it shapes the next version of the class.{" "}
          <a href={sitePath(`/contact/?finished=${courseSlug}`)} className="font-semibold text-teal underline">Tell Matthew</a>
        </p>
        {progressLine}
      </Card>
    );
  }
  const timing = journey.minutesLeft
    ? journey.watchedSeconds > 0 ? `about ${journey.minutesLeft} min left` : `${journey.minutesLeft} min`
    : null;
  return (
    <Card>
      <p className="text-sm font-semibold text-amber-deep max-sm:font-normal max-sm:text-ink-muted">
        {journey.watchedSeconds > 0 ? "Pick up where you left off" : journey.status === "not-started" ? "Start here" : "Up next"}
      </p>
      <h2 className="mt-1 text-xl text-ink-deep">{next.title}</h2>
      <p className="mt-1 text-sm text-ink-soft">
        Module {next.module_number}: {modules[next.module_number - 1]}
        {timing ? ` (${timing})` : ""}
      </p>
      <LinkButton href={lessonPath(next.slug, courseSlug)} className="mt-4 w-full sm:w-auto">
        {journeyActionLabel(journey)}
      </LinkButton>
      {progressLine}
    </Card>
  );
}

/**
 * A short index of the outline's modules, each a plain link to its #module-N
 * heading, so a long syllabus is one tap from any part. Only modules that have
 * lessons are listed, and only when there are at least two of them. For an
 * owner who has started, the module holding the resume lesson is marked, and
 * finished modules say so; nothing is marked before there is real progress.
 */
function ModuleIndex({ modules, lessons, byLesson, journey, className }: {
  modules: readonly string[];
  lessons: ClassLesson[];
  byLesson: Map<string, LessonProgress>;
  journey: ReturnType<typeof classJourney> | null;
  className?: string;
}) {
  const populated = modules
    .map((title, index) => ({ title, number: index + 1, lessons: lessons.filter((lesson) => lesson.module_number === index + 1) }))
    .filter((group) => group.lessons.length > 0);
  if (populated.length < 2) return null;
  const hereModule = journey?.status === "in-progress" ? journey.next?.module_number ?? null : null;
  const hereLabel = journey && journey.watchedSeconds > 0 ? "Resume here" : "Up next";
  return (
    <nav aria-label="Jump to a module" className={className}>
      <ol className="module-index grid grid-cols-[repeat(auto-fit,minmax(min(100%,8rem),1fr))] gap-x-3 gap-y-1">
        {populated.map((group) => {
          const here = group.number === hereModule;
          const done = Boolean(journey) && group.lessons.every((lesson) => byLesson.get(lesson.id)?.completed_at);
          return (
            <li key={group.number} className="flex">
              <a
                href={`#module-${group.number}`}
                className={`flex min-h-11 w-full flex-col justify-center py-1.5 pl-3 pr-2 transition-colors hover:bg-tint/60 sm:border-l-2 ${here ? "border-teal sm:bg-tint/40" : "border-line"}`}
              >
                <span className="module-index__n text-sm leading-snug text-ink-muted">
                  Module {group.number}{here || done ? "," : ""}
                  {here && <span className="font-semibold text-teal"> {hereLabel.toLowerCase()}</span>}
                  {done && <span className="font-semibold text-teal"> <span aria-hidden="true">✓ </span>done</span>}
                </span>
                <span className="module-index__title text-sm font-semibold leading-snug text-ink-deep underline decoration-field-line underline-offset-4 [text-wrap:pretty]">{group.title}</span>
              </a>
            </li>
          );
        })}
      </ol>
    </nav>
  );
}

/** One entry per whole lesson, for someone deciding on a class: a lesson's two parts are one line with one length. */
function wholeLessons(rows: readonly ClassLesson[]) {
  const whole: { id: string; title: string; summary: string; seconds: number | null; free: boolean }[] = [];
  rows.forEach((row, index) => {
    const last = whole.at(-1);
    if (last && sameLesson(rows[index - 1], row)) {
      last.title = lessonPart(row.title).title;
      last.seconds = last.seconds && row.duration_seconds ? last.seconds + row.duration_seconds : null;
      last.free ||= Boolean(row.is_free_preview);
    } else {
      whole.push({ id: row.id, title: row.title, summary: row.summary, seconds: row.duration_seconds, free: Boolean(row.is_free_preview) });
    }
  });
  return whole;
}

/**
 * The class outline, module by module. Owners get a link per lesson with
 * its length and their progress, and the resume lesson is marked. `locked`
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
  const journey = locked ? null : classJourney(lessons, progress);
  const upNext = journey?.next?.id ?? null;
  // Ruled rows, not cards (DESIGN.md): a hairline above each lesson and one
  // below the last. Linked rows wash to the tint on hover; locked rows stay flat.
  // Narrow or zoomed-in screens put the status under the title instead of
  // squeezing it (a rem breakpoint, so it follows the reader's font size).
  const row = "flex flex-col gap-1 border-t border-line px-3 py-3 text-ink min-[26rem]:flex-row min-[26rem]:items-start min-[26rem]:justify-between min-[26rem]:gap-4";
  return (
    <>
      {/* Before enrolling, the outline is whole lessons only: short enough on a phone to scroll without an index. */}
      <ModuleIndex modules={modules} lessons={lessons} byLesson={byLesson} journey={journey} className={locked ? "max-sm:hidden" : undefined} />
      {modules.map((title, index) => {
        const moduleLessons = lessons.filter((lesson) => lesson.module_number === index + 1);
        return (
          <section key={title} aria-labelledby={`module-${index + 1}`}>
            <p aria-hidden="true" className="font-display text-[0.9375rem] font-medium italic text-amber-deep">Module {index + 1}</p>
            {/* The margin leaves the "Module N" line above in view when a jump lands here. */}
            <h2 id={`module-${index + 1}`} className="mb-2 scroll-mt-10 text-xl text-ink-deep">
              <span className="sr-only">Module {index + 1}: </span>{title}
            </h2>
            {moduleLessons.length && locked ? (
              <ol className="flex flex-col border-b border-line">
                {wholeLessons(moduleLessons).map((lesson) => {
                  const length = minutes(lesson.seconds);
                  const body = (
                    <>
                      <span className="min-w-0">
                        <span className={`block leading-snug ${lesson.free ? "font-semibold" : ""}`}>{lesson.title}</span>
                        {lesson.summary && <span className="mt-0.5 block text-sm leading-snug text-ink-soft">{lesson.summary}</span>}
                      </span>
                      <span className="flex shrink-0 flex-wrap gap-x-3 text-sm leading-snug text-ink-muted min-[26rem]:block min-[26rem]:text-right">
                        {lesson.free && <span className="block whitespace-nowrap font-semibold text-teal underline underline-offset-4">Free to watch</span>}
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
                {moduleLessons.map((lesson) => {
                  const place = byLesson.get(lesson.id);
                  const length = minutes(lesson.duration_seconds);
                  const current = lesson.id === upNext;
                  const partly = (place?.position_seconds ?? 0) > 0;
                  const body = (
                    <>
                      <span className="min-w-0">
                        <span className={`block leading-snug ${current ? "font-semibold" : place?.completed_at ? "text-ink-soft" : ""}`}>{lesson.title}</span>
                        {lesson.summary && <span className="mt-0.5 block text-sm leading-snug text-ink-soft">{lesson.summary}</span>}
                      </span>
                      <span className="flex shrink-0 flex-wrap gap-x-3 text-sm leading-snug text-ink-muted min-[26rem]:block min-[26rem]:text-right">
                        {place?.completed_at
                          ? <span className="block whitespace-nowrap text-teal"><span aria-hidden="true" className="mr-1">✓</span>Done</span>
                          : current
                            ? <span className="block whitespace-nowrap font-semibold text-teal">{partly ? "Resume here" : "Up next"}</span>
                            : partly && <span className="block whitespace-nowrap text-teal">In progress</span>}
                        {length && <span className="block whitespace-nowrap">{length} min</span>}
                      </span>
                    </>
                  );
                  return (
                    <li key={lesson.id}>
                      <Link
                        href={lessonPath(lesson.slug, courseSlug)}
                        aria-current={current ? "step" : undefined}
                        className={`${row} transition-colors hover:bg-tint/60 ${current ? "bg-tint" : ""}`}
                      >
                        {body}
                      </Link>
                    </li>
                  );
                })}
              </ol>
            ) : <p className="text-sm text-ink-muted">Lessons are being prepared.</p>}
          </section>
        );
      })}
    </>
  );
}
