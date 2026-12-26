"use client";

import { useEffect, useRef, useState, type ReactNode } from "react";
import { holdTyped } from "@/components/form-error";

// What a browser calls a request that never got an answer, or lost it part way: Chrome's two ways, then Safari's five, then Firefox.
const DROPPED = /failed to fetch|load failed|connection was lost|appears to be offline|not connect to the server|hostname could not be found|network ?error/i;

/** What an error screen says. A dropped connection isn't our side, so it gets its own words. */
export function ErrorWords({ error, children }: { error: Error & { digest?: string }; children: ReactNode }) {
  const [dropped] = useState(() => !error.digest && DROPPED.test(error.message));
  const [kept] = useState(() => dropped && holdTyped());
  // It takes the place of a page that may be scrolled far down, or of a form the cursor was in.
  const heading = useRef<HTMLHeadingElement>(null);
  useEffect(() => {
    window.scrollTo({ top: 0, behavior: "instant" });
    heading.current?.focus({ preventScroll: true });
  }, []);
  return (
    <>
      <h1 ref={heading} tabIndex={-1} className="text-2xl text-ink-deep outline-none sm:text-3xl">
        {dropped ? "The connection dropped" : <>This page didn&rsquo;t load</>}
      </h1>
      <p className="mt-3 text-ink">
        {dropped ? <>Check your internet, then try again.{kept && <> {kept === "email" ? "Your email" : "What you typed"} is still here.</>}</> : children}
      </p>
    </>
  );
}
