import type { Metadata } from "next";
import Link from "next/link";
import { ClassShell } from "@/components/class-chrome";
import { Card, buttonClasses } from "@/components/ui";
import { sitePath } from "@/lib/site";

export const metadata: Metadata = {
  title: "Page not found | From Little Onward",
  description: "The link may be old, or the address may have a typo.",
};

const QUIET_LINK = "inline-flex min-h-11 items-center text-sm text-ink-soft underline underline-offset-4";

/**
 * Not-found page for any address the app does not have, signed in or not, and
 * what a non-admin sees for /admin. The class pages and Tallykin share it, so
 * it offers both. Each has its own for a missing lesson or child
 * (app/app/classes/not-found.tsx, app/app/not-found.tsx). The class shell
 * gives it the dark theme.
 */
export default function NotFound() {
  return (
    <ClassShell>
      <main className="mx-auto flex min-h-[70vh] max-w-md flex-col justify-center gap-6 px-6 py-12 text-center">
        <Card>
          <h1 className="text-2xl text-ink-deep sm:text-3xl">We couldn&rsquo;t find that page</h1>
          <p className="mt-3 text-ink">The link may be old, or the address may have a typo.</p>
          <a href={sitePath("/classes/")} className={buttonClasses("primary", "md", "mt-6")}>See the classes</a>
          <div className="mt-3 flex flex-wrap items-center justify-center gap-x-5">
            <Link href="/app/classes" className={QUIET_LINK}>My classes</Link>
            <Link href="/" className={QUIET_LINK}>Tallykin</Link>
            <a href={sitePath("/")} className={QUIET_LINK}>Home</a>
          </div>
        </Card>
      </main>
    </ClassShell>
  );
}
