"use client";

import { useEffect, useState } from "react";
import { Button } from "@/components/ui";

/** The player keeps the parent's place, so it does the saving; these are the two notes the end of the page trades with it. */
export const FINISH_LESSON = "flo:finish-lesson";
export const LESSON_FINISH_STATE = "flo:lesson-finish-state";
export type LessonFinishState = "saving" | "done" | "failed";

/** "Mark Part 1 complete" again at the end of a long written lesson, for a parent who read it and never pressed Play. */
export function LessonFinished({ thing, completed }: { thing: string; completed: boolean }) {
  const [state, setState] = useState<LessonFinishState | "open">(completed ? "done" : "open");

  useEffect(() => {
    const hear = (event: Event) => setState((event as CustomEvent<LessonFinishState>).detail);
    window.addEventListener(LESSON_FINISH_STATE, hear);
    return () => window.removeEventListener(LESSON_FINISH_STATE, hear);
  }, []);

  return (
    <div role="status" className="text-ink">
      {state === "done" ? (
        <p className="text-ink-soft"><span aria-hidden="true" className="mr-1.5">✓</span>{thing[0].toUpperCase() + thing.slice(1)} complete</p>
      ) : (
        <>
          <Button
            variant="peer" className="w-full aria-disabled:opacity-50 sm:w-auto" aria-disabled={state === "saving"}
            onClick={() => { if (state !== "saving") window.dispatchEvent(new Event(FINISH_LESSON)); }}
          >
            {state === "saving" ? "Saving…" : `Mark ${thing} complete`}
          </Button>
          {state === "failed" && <p className="mt-2 text-sm text-danger">We could not save that. Check your connection and try again.</p>}
        </>
      )}
    </div>
  );
}
