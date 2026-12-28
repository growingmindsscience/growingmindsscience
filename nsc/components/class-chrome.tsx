import Link from "next/link";
import { type ReactNode } from "react";
import { signoutClasses } from "@/app/auth/actions";
import { ClassBarLink } from "@/components/class-bar-link";
import { PurchaseTerms } from "@/components/purchase-terms";
import { classNoun } from "@/lib/classes";
import { sitePath } from "@/lib/site";
import { CLASS_REFUND_POLICY } from "@/lib/refund-policy";

const NAV_BASE =
  "inline-flex min-h-11 items-center rounded-control text-sm underline decoration-transparent decoration-1 underline-offset-[0.35em] transition-colors hover:text-ink-deep hover:decoration-current";
const NAV_LINK = `${NAV_BASE} px-3 font-medium text-ink-soft`;

/**
 * The classes area's own navigation for someone signed in, a quiet bar under
 * the site header and on the same edges. Classes and Tallykin share an account
 * and nothing else, so no Tallykin link appears here unless the account uses
 * Tallykin (`showNumberPath`). `class-bar` tells globals.css that "My classes" is
 * already on the page.
 */
export function ClassHeader({ showNumberPath }: { showNumberPath: boolean }) {
  return (
    <div className="class-bar border-b border-line bg-ground print:hidden">
      <nav aria-label="Classes" className="site-edges flex flex-wrap items-center justify-between gap-x-4 py-1">
        <ClassBarLink href="/app/classes" className={NAV_BASE}>My classes</ClassBarLink>
        <div className="mr-[max(-0.75rem,-16px)] flex flex-wrap items-center">
          <ClassBarLink href="/app/classes/account" className={`${NAV_BASE} px-3`}>Account</ClassBarLink>
          {showNumberPath && <Link href="/app" className={NAV_LINK}>Tallykin</Link>}
          <form action={signoutClasses}>
            <button type="submit" className={NAV_LINK}>Sign out</button>
          </form>
        </div>
      </nav>
    </div>
  );
}

/**
 * Wraps every class page: paints the themed ground (see .class-theme in
 * globals.css) and fills the space between the site header and footer, so
 * the footer stays at the bottom of short pages. The footer and the theme
 * toggle are the site's (components/site-chrome.tsx).
 */
export function ClassShell({ header, children }: { header?: ReactNode; children: ReactNode }) {
  return (
    <div className="class-theme flex flex-1 flex-col">
      {header}
      <div className="flex flex-1 flex-col *:w-full">{children}</div>
    </div>
  );
}

/** Shared frame for the class sign-in and sign-up pages. The site header above it carries the logo. */
export function ClassAuthFrame({ title, lede, children, footer, context, back }: {
  title: string;
  lede?: string;
  children: ReactNode;
  footer: ReactNode;
  /** Shown above the form, e.g. what the parent is on the way to buying. */
  context?: ReactNode;
  /** The quiet way back out: the online classes page unless the parent is enrolling (see enrollBack). */
  back?: { href: string; label: string };
}) {
  const way = back ?? { href: sitePath("/classes/"), label: "Back to online classes" };
  return (
    <ClassShell>
    <main className={`mx-auto flex w-full max-w-md flex-1 flex-col justify-center px-6 ${back ? "gap-5 py-6 sm:gap-7 sm:py-12" : "gap-7 py-12"}`}>
      <div className="text-center">
        <h1 className="text-3xl text-ink-deep sm:text-4xl">{title}</h1>
        {lede && <p className="mt-3 text-base text-ink-soft [text-wrap:pretty]">{lede}</p>}
      </div>
      {context}
      {children}
      <div className="flex flex-col items-center gap-1 text-center text-sm text-ink-soft">
        {footer}
        <a href={way.href} className="inline-flex min-h-11 items-center text-teal underline">
          {way.label}
        </a>
      </div>
    </main>
    </ClassShell>
  );
}

type EnrollCourse = { slug?: string; shortTitle: string; noun?: string; priceDisplay: string; heading?: string; detailsPath?: string };

/**
 * The way back from a sign-in, sign-up or check-your-email page partway
 * through buying: the class's own public page at its clean URL, or the
 * bundle's row on pricing.
 */
export function enrollBack(course: EnrollCourse): { href: string; label: string } {
  return course.detailsPath
    ? { href: sitePath(course.detailsPath), label: "Back to the class details" }
    : { href: sitePath(course.slug === "all-four" ? "/pricing#all-four" : "/pricing#all-three"), label: "Back to the bundle on pricing" };
}

/**
 * Reminder on the sign-in, sign-up and check-your-email pages that the
 * parent is partway through buying a class: the class and its one-time
 * price on one line, the one next step, then the terms, so they stay in
 * view at the moment of commitment. The policy text is shared with every
 * other purchase surface.
 */
export function EnrollContext({ course, step }: {
  course: EnrollCourse;
  step: "sign-in" | "sign-up" | "confirm";
}) {
  return (
    <section aria-label={`Enrolling in ${course.shortTitle}`} className="rounded-card border border-line bg-surface px-5 py-4 shadow-sm">
      <p className="flex flex-wrap items-baseline justify-between gap-x-4">
        <span className="font-display text-lg font-semibold text-ink-deep">{course.heading ?? (course.noun ? classNoun({ noun: course.noun }) : course.shortTitle)}</span>
        <span className="font-semibold tabular-nums text-ink-deep">{course.priceDisplay} once</span>
      </p>
      <p className="mt-1 text-ink [text-wrap:pretty]">
        {step === "confirm"
          ? "Open the link on this device to continue to checkout."
          : step === "sign-up"
            ? "Next, we email you a link. Open it on this device and it takes you to checkout."
            : "After this step, continue to secure payment."}
      </p>
      <p className="mt-3 border-t border-line pt-3 text-sm text-ink-soft [text-wrap:pretty]">
        Lifetime access, no subscription. {CLASS_REFUND_POLICY}
      </p>
      <PurchaseTerms narration className="mt-2" />
    </section>
  );
}
