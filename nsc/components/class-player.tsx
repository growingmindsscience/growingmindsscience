"use client";

import { track } from "@/components/track";
import { useEffect, useLayoutEffect, useRef, useState, type ComponentRef, type MouseEvent } from "react";
import MuxPlayer from "@mux/mux-player-react";
import type { ClassCourseSlug } from "@/lib/classes";
import { lessonPart } from "@/lib/class-parts";
import { curly } from "@/lib/curly";
import { sitePath } from "@/lib/site";
import { Button, LinkButton, buttonClasses } from "@/components/ui";
import { FINISH_LESSON, LESSON_FINISH_STATE, type LessonFinishState } from "@/components/lesson-finished";

interface PlaybackInfo { playbackId: string; token: string; expiresAt: number }
/** The preview route answers with every part of the free lesson, in order. */
type PlaybackResponse = PlaybackInfo & { parts?: PlaybackInfo[] };

/** Why the first playback request failed; decides what the parent can do next. */
type LoadError = "signed-out" | "unavailable";

/** Why a progress save failed: the session ended, or a passing network/server error. */
type SaveProblem = "signed-out" | "no-access" | "retrying";

export interface NextLesson { href: string; title: string; minutes?: number | null }

/**
 * The still shown before a lesson plays: an ink panel with the lesson's own
 * title and one real Play button. The video's first frame is a title slide
 * with its own subtitle, and a play button centered on the video covered
 * that subtitle, so the first frame is never shown.
 */
function LessonPoster({ label, title, unit, note, minutes, resume, loading, onPlay }: {
  label?: string;
  title: string;
  /** What the button plays: "lesson", or "Part 1" when the lesson comes in parts. */
  unit: string;
  /** Line beside the button on wider screens. */
  note?: string;
  minutes?: number | null;
  resume: boolean;
  loading: boolean;
  onPlay: (event: MouseEvent<HTMLButtonElement>) => void;
}) {
  return (
    <div className="ink-band ink-grid absolute inset-0 flex flex-col justify-between gap-3 bg-ink-800 p-4 text-on-dark max-sm:items-center max-sm:justify-center sm:p-8">
      {/* On a phone the page's own title is right above, so the still is only the Play button. */}
      <div className="min-w-0 max-sm:hidden">
        <p className="-mb-[0.18em] line-clamp-3 max-w-[26ch] pb-[0.18em] font-display text-[clamp(1.375rem,0.9rem+2.6vw,2.75rem)] font-medium leading-[1.1] tracking-[-0.005em] text-on-dark [text-wrap:balance]">
          {curly(title)}
        </p>
        {label && <p className="mt-1.5 text-[0.9375rem] font-semibold leading-snug text-amber sm:mt-3">{label}</p>}
      </div>
      <div className="flex flex-wrap items-end justify-between gap-x-6 gap-y-2">
        <button
          type="button"
          onClick={onPlay}
          disabled={loading}
          aria-busy={loading || undefined}
          className={buttonClasses("amber")}
        >
          {loading ? (
            "Loading your video…"
          ) : (
            <>
              <svg aria-hidden="true" viewBox="0 0 16 16" width="16" height="16" className="mr-2.5 shrink-0" fill="currentColor">
                <path d="M3.5 1.8v12.4a.8.8 0 0 0 1.2.7l10-6.2a.8.8 0 0 0 0-1.4l-10-6.2a.8.8 0 0 0-1.2.7Z" />
              </svg>
              {resume ? "Resume" : "Play"} {unit}
              {minutes ? <span className="ml-2 font-normal opacity-80">({resume ? "about " : ""}{minutes} min{resume ? " left" : ""})</span> : null}
            </>
          )}
        </button>
        {note && <p className="hidden max-w-[30ch] text-right text-sm text-on-dark-muted sm:block">{note}</p>}
      </div>
    </div>
  );
}

function tell(state: LessonFinishState) {
  window.dispatchEvent(new CustomEvent(LESSON_FINISH_STATE, { detail: state }));
}

/**
 * Brings what comes after the free lesson on screen as its last video ends: on
 * a phone the video often sits at the bottom edge, with the next step just out
 * of sight. Moves the page only as far as that takes, and not at all for a
 * parent who has scrolled on to read. In full screen it waits for the way out.
 */
function showNextStep(video: HTMLElement | null, id: string) {
  const show = () => {
    const step = document.getElementById(id);
    const box = video?.getBoundingClientRect();
    if (!step || !box || box.bottom <= 0 || box.top >= window.innerHeight) return;
    const still = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    step.scrollIntoView({ block: "nearest", behavior: still ? "auto" : "smooth" });
  };
  if (document.fullscreenElement) document.addEventListener("fullscreenchange", () => requestAnimationFrame(show), { once: true });
  else show();
}

export function ClassPlayer({ lessonId, title, startTime, completed = false, courseSlug = "toddlerhood", next, preview = false, previewPart = 1, revealOnEnd, posterLabel, posterMinutes }: {
  lessonId: string;
  title: string;
  startTime: number;
  completed?: boolean;
  courseSlug?: ClassCourseSlug;
  /** The lesson after this one; omitted on the last lesson of the class. */
  next?: NextLesson;
  /**
   * The free lesson, for visitors who have not bought the class: playback
   * comes from the preview route, and nothing is saved, so there is no
   * progress note or completion control.
   */
  preview?: boolean;
  /** Which part of the free lesson this player shows, counting from 1. */
  previewPart?: number;
  /** In a preview, the id of what to bring on screen when this video ends. */
  revealOnEnd?: string;
  /** Line under the title on the poster, e.g. "Lesson 1.3". */
  posterLabel?: string;
  /** Length shown on the Play button. */
  posterMinutes?: number | null;
}) {
  const player = useRef<ComponentRef<typeof MuxPlayer>>(null);
  const playerRegion = useRef<HTMLDivElement>(null);
  const completeCard = useRef<HTMLDivElement>(null);
  const focusCompleteCard = useRef(false);
  const moveFocusOnStart = useRef(false);
  const [started, setStarted] = useState(false);
  const [playback, setPlayback] = useState<PlaybackInfo | null>(null);
  const [loadError, setLoadError] = useState<LoadError | null>(null);
  const [attempt, setAttempt] = useState(0);
  const [done, setDone] = useState(completed);
  const [saving, setSaving] = useState(false);
  const [saveFailed, setSaveFailed] = useState(false);
  // Why the last position save did not land; shown beside the video without
  // stopping it. `saveSeq` numbers requests, `appliedSeq` the newest one reported.
  const [saveProblem, setSaveProblem] = useState<SaveProblem | null>(null);
  const saveSeq = useRef(0);
  const appliedSeq = useRef(0);
  // Where the player starts when it (re)loads its source. A token refresh
  // reloads the source, so it must resume from where the parent is now.
  const [resumeAt, setResumeAt] = useState(startTime);
  const previewTracked = useRef(false);
  const lastSaved = useRef(0);
  const position = useRef(startTime);
  const { title: lessonTitle, part } = lessonPart(title);
  const laterPart = previewPart > 1;
  const upcoming = next ? lessonPart(next.title) : null;
  // The other half of this lesson, rather than a new lesson.
  const nextPart = part !== null && upcoming?.part && upcoming.title === lessonTitle ? upcoming.part : null;
  const endpoint = `/nsc/api/classes/${courseSlug}/lessons/${lessonId}`;
  const playbackUrl = preview ? `/nsc/api/classes/${courseSlug}/preview/playback` : `${endpoint}/playback`;

  useLayoutEffect(() => {
    if (!started || !moveFocusOnStart.current) return;
    moveFocusOnStart.current = false;
    playerRegion.current?.focus({ preventScroll: true });
  }, [started]);

  // The "complete" button gives way to the card that says so; focus goes with it.
  useEffect(() => {
    if (!done || !focusCompleteCard.current) return;
    focusCompleteCard.current = false;
    completeCard.current?.focus();
  }, [done]);

  useEffect(() => {
    let live = true;
    let loaded = false;
    let timer: ReturnType<typeof setTimeout>;
    async function load() {
      try {
        const response = await fetch(playbackUrl, { credentials: "same-origin", cache: "no-store" });
        const answer = response.ok ? await response.json() as PlaybackResponse : null;
        if (!live) return;
        const result = preview && previewPart > 1 ? answer?.parts?.[previewPart - 1] : answer;
        if (!result) {
          // A token refresh that fails must not take a playing video away:
          // keep the player mounted and try again shortly.
          if (loaded && response.status !== 401) { timer = setTimeout(load, 30_000); return; }
          setLoadError(response.status === 401 ? "signed-out" : "unavailable");
          return;
        }
        if (loaded) setResumeAt(position.current);
        loaded = true;
        setPlayback(result);
        const untilRefresh = Math.max(60_000, result.expiresAt * 1000 - Date.now() - 300_000);
        timer = setTimeout(load, untilRefresh);
      } catch {
        if (!live) return;
        if (loaded) timer = setTimeout(load, 30_000);
        else setLoadError("unavailable");
      }
    }
    void load();
    return () => { live = false; clearTimeout(timer); };
  }, [playbackUrl, preview, previewPart, attempt]);

  async function save(positionSeconds: number, complete = false): Promise<boolean> {
    if (preview || !Number.isFinite(positionSeconds)) return false;
    const seq = ++saveSeq.current;
    // Only the newest finished save may change the note, so a slow earlier
    // success never clears (or a stale failure never raises) the warning.
    const report = (state: SaveProblem | null) => {
      if (seq < appliedSeq.current) return;
      appliedSeq.current = seq;
      setSaveProblem(state);
    };
    try {
      const response = await fetch(`${endpoint}/progress`, {
        method: "POST",
        credentials: "same-origin",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ positionSeconds, complete }),
      });
      if (response.ok && complete) setDone(true);
      if (response.ok) report(null);
      else if (response.status === 401) report("signed-out");
      else if (response.status === 403) report("no-access");
      else report("retrying");
      return response.ok;
    } catch {
      // A position save is retried on the next progress event.
      report("retrying");
      return false;
    }
  }

  // The click is the user gesture the browser needs to start playback with sound.
  function startPlaying(event: MouseEvent<HTMLButtonElement>) {
    moveFocusOnStart.current = document.activeElement === event.currentTarget;
    setStarted(true);
    void Promise.resolve(player.current?.play()).catch(() => { /* the player's own Play control is still there */ });
  }

  async function markComplete(pressed = false) {
    if (saving) return;
    setSaving(true);
    tell("saving");
    setSaveFailed(false);
    focusCompleteCard.current = pressed;
    const saved = await save(position.current, true);
    if (!saved) focusCompleteCard.current = false;
    tell(saved ? "done" : "failed");
    setSaving(false);
    setSaveFailed(!saved);
  }

  // The same button again at the end of the written lesson (components/lesson-finished.tsx).
  const finish = useRef(markComplete);
  useEffect(() => { finish.current = markComplete; });
  useEffect(() => {
    if (preview) return;
    const hear = () => void finish.current();
    window.addEventListener(FINISH_LESSON, hear);
    return () => window.removeEventListener(FINISH_LESSON, hear);
  }, [preview]);

  // The player has given up on the video. (It also reports trouble it then recovers from, marked as not fatal.)
  // Its own black box offers nothing to press, so the page's message takes its place. "Try again" begins with a
  // fresh address and the Play button, from where the parent was.
  function videoFailed(fatal: boolean | undefined) {
    if (!fatal) return;
    setResumeAt(position.current);
    setStarted(false);
    setPlayback(null);
    setLoadError("unavailable");
  }

  let media;
  if (loadError === "signed-out") {
    media = (
      <div role="alert" className="rounded-card border border-line bg-tint p-5 text-ink">
        <p className="font-semibold text-ink-deep">Your sign-in has expired.</p>
        <p className="mt-1 text-sm">Sign in again and this lesson will pick up where you left off.</p>
        <Button size="sm" className="mt-4" onClick={() => window.location.reload()}>Sign in again</Button>
      </div>
    );
  } else if (loadError) {
    media = (
      <div role="alert" className="rounded-card border border-line bg-tint p-5 text-ink">
        <p className="font-semibold text-ink-deep">We could not load this video.</p>
        <p className="mt-1 text-sm">
          The written lesson is below. If the video still will not load,{" "}
          <a href={sitePath("/contact/")} className="underline">contact us</a> and we will sort it out.
        </p>
        <div className="mt-4 flex flex-wrap items-center gap-x-5 gap-y-1">
          <Button size="sm" onClick={() => { setLoadError(null); setAttempt((count) => count + 1); }}>Try again</Button>
          <a href="#read" className="inline-flex min-h-11 items-center rounded-sm text-sm underline">Read it instead</a>
        </div>
      </div>
    );
  } else {
    // One 16:9 box for the poster and the player, so the page does not jump
    // when the video arrives or starts. The player is inert until Play, so a
    // keyboard cannot land on controls hidden behind the poster. On wider
    // screens a later part waits as a short strip under the first, and opens
    // to full size when it is played.
    media = (
      <div className={`relative aspect-video w-full overflow-hidden rounded-card bg-ink-800 print:hidden${laterPart && !started ? " sm:aspect-auto sm:h-64" : ""}`}>
        {playback && (
          <div ref={playerRegion} role="group" aria-label={`Video: ${title}`} tabIndex={-1} inert={!started} className="size-full focus-visible:-outline-offset-4 focus-visible:outline-on-dark">
            <MuxPlayer
              ref={player}
              className="block aspect-video w-full overflow-hidden rounded-card"
              playbackId={playback.playbackId}
              tokens={{ playback: playback.token }}
              poster=""
              startTime={resumeAt}
              // A later part waits for its own Play, so a visitor only downloads what they watch.
              preload={laterPart ? "none" : undefined}
              videoTitle={title}
              // The control bar always sits over the video, so the accent is
              // verdigris in its on-dark form (the dark theme's teal), not amber.
              accentColor="#A6D5BC"
              onPlay={(event) => {
                setStarted(true);
                // Both parts of a free lesson share a page; starting one stops the other.
                for (const other of document.querySelectorAll<HTMLMediaElement>("mux-player")) {
                  if (other !== event.target && !other.paused) other.pause();
                }
                if (preview && !previewTracked.current) {
                  previewTracked.current = true;
                  // Part 2 has its own name, so "Preview Started" still counts one start per lesson.
                  track(laterPart ? `Preview Part ${previewPart} Started` : "Preview Started", { class: courseSlug });
                }
              }}
              onTimeUpdate={(event) => {
                const seconds = (event.target as HTMLMediaElement).currentTime;
                position.current = seconds;
                // Absolute, so scrubbing backward is saved too.
                if (Math.abs(seconds - lastSaved.current) >= 15) {
                  lastSaved.current = seconds;
                  void save(seconds);
                }
              }}
              onError={(event) => videoFailed((event as CustomEvent<{ fatal?: boolean } | null>).detail?.fatal)}
              onPause={(event) => {
                const video = event.target as HTMLMediaElement;
                // A video also pauses as it ends; that save belongs to onEnded.
                if (!video.ended) void save(video.currentTime);
              }}
              onEnded={(event) => {
                position.current = (event.target as HTMLMediaElement).currentTime;
                if (!preview) void markComplete();
                else if (revealOnEnd) showNextStep(playerRegion.current, revealOnEnd);
              }}
            />
          </div>
        )}
        {!started && (
          <LessonPoster
            label={posterLabel}
            title={title}
            unit={part ? `Part ${part}` : "lesson"}
            note={laterPart ? undefined : "The written lesson is below the video."}
            minutes={posterMinutes && resumeAt >= 5 ? Math.max(1, Math.round(posterMinutes - resumeAt / 60)) : posterMinutes}
            resume={resumeAt >= 5}
            loading={!playback}
            onPlay={startPlaying}
          />
        )}
      </div>
    );
  }

  if (preview) return <div>{media}</div>;

  // The completion control sits outside the player on purpose: a parent who
  // reads the lesson, or whose video will not load, can still finish it.
  return (
    <div>
      {media}
      {done ? (
        <div ref={completeCard} tabIndex={-1} role="status" className="mt-4 flex flex-wrap items-center justify-between gap-x-6 gap-y-4 rounded-card border border-line bg-surface p-5 focus:outline-none">
          <div className="min-w-0">
            <p className="text-sm text-ink-soft"><span aria-hidden="true" className="mr-1.5">✓</span>{part ? `Part ${part}` : "Lesson"} complete</p>
            {next ? (
              <p className="mt-1 text-ink-deep">
                Next: <strong className="font-semibold">{curly(next.title)}</strong>
                {next.minutes ? <span className="text-ink-soft"> ({next.minutes} min)</span> : null}
              </p>
            ) : (
              <p className="mt-1 text-ink-deep">That was the last lesson. You have finished the class.</p>
            )}
          </div>
          {next
            ? <LinkButton href={next.href}>{nextPart ? `Go to Part ${nextPart}` : "Next lesson"}</LinkButton>
            : <LinkButton href="/app/classes">Back to My classes</LinkButton>}
        </div>
      ) : (
        <>
          {playback && !loadError && !saveProblem && <p className="mt-2 text-sm text-ink-muted">Your place is saved as you watch.</p>}
          {/* Always mounted so a screen reader hears each change once, not each failed save. */}
          <div role="status" aria-live="polite">
            {saveProblem === "signed-out" && (saveFailed ? (
              <p className="mt-2 text-sm text-ink">
                Your sign-in has ended, so this isn’t marked complete yet.{" "}
                <button type="button" onClick={() => window.location.reload()} className="underline">Sign in again</button>, then
                mark it complete once more.
              </p>
            ) : (
              <p className="mt-2 text-sm text-ink">
                Your sign-in has ended, so your place may not be saved. Keep watching, then{" "}
                <button type="button" onClick={() => window.location.reload()} className="underline">sign in again</button>{" "}
                to resume saving your progress.
              </p>
            ))}
            {saveProblem === "no-access" && (
              <p className="mt-2 text-sm text-ink">Your place could not be saved. <a href="/nsc/app/classes" className="underline">Check your class access</a>.</p>
            )}
            {saveProblem === "retrying" && !saveFailed && (
              <p className="mt-2 text-sm text-ink-muted">Having trouble saving your place. We will keep trying as you watch.</p>
            )}
          </div>
          <Button variant="peer" size="sm" className="mt-3 aria-disabled:opacity-50" aria-disabled={saving} onClick={() => void markComplete(true)}>
            {saving ? "Saving…" : `Mark ${part ? `Part ${part}` : "lesson"} complete`}
          </Button>
          {saveFailed && saveProblem === "retrying" && (
            <p role="alert" className="mt-2 text-sm text-danger">
              We could not save that. Check your connection and try again.
            </p>
          )}
        </>
      )}
    </div>
  );
}
