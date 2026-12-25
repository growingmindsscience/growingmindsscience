import { sitePath } from "@/lib/site";
import { CurrentYear } from "@/components/current-year";
import { Night } from "@/components/horizon";
import { ThemeToggle } from "@/components/theme-toggle";

/**
 * The Field Guide chrome for every page of this app (Tallykin and the
 * classes), matching the marketing site's header and footer so the two read
 * as one site. Links point at the main site through `sitePath`.
 */

/**
 * The sunrise signature, the same two files as the main site's header and
 * footer: one for light grounds, one for the dark theme (globals.css shows the
 * right one). Plain <img>: Next does not add the basePath to it, so the path
 * carries /nsc.
 */
export function SiteWordmark({ href, label = "From Little Onward, home" }: { href: string; label?: string }) {
  return (
    <a href={href} aria-label={label} className="site-wordmark inline-flex min-h-11 w-[clamp(196px,18vw,236px)] shrink-0 items-center no-underline">
      {/* eslint-disable-next-line @next/next/no-img-element */}
      <img src="/nsc/brand/signature-color.svg" alt="" width={294} height={46} className="site-wordmark__light h-auto w-full" />
      {/* eslint-disable-next-line @next/next/no-img-element */}
      <img src="/nsc/brand/signature-dark.svg" alt="" width={294} height={46} className="site-wordmark__dark h-auto w-full" />
    </a>
  );
}

const SITE_LINKS: [string, string][] = [
  ["It’s hard right now", "/tools/right-now"],
  ["Classes", "/classes/"],
  ["Tools", "/tools/"],
  ["About", "/about/"],
];

const NAV_LINK =
  "inline-flex min-h-11 items-center px-3 text-[0.9375rem] font-medium text-ink-soft underline decoration-transparent decoration-1 underline-offset-[0.35em] transition-colors hover:text-ink-deep hover:decoration-current";

/** The site header: the wordmark, then the main site's sections. Below 1000px
 *  (the main header's fold) they fold into a menu that opens, as on the main
 *  site, with "It's hard right now" on a sage-mist tile; on a wide screen that
 *  link lives in the Tools menu, so the bar leaves it out. */
export function SiteHeader() {
  return (
    <header className="site-header border-b border-line bg-ground print:hidden">
      <div className="mx-auto flex min-h-16 max-w-5xl items-center justify-between gap-6 px-4 sm:px-6">
        <SiteWordmark href={sitePath("/")} />
        <nav aria-label="Primary" className="hidden items-center min-[1000px]:flex">
          {SITE_LINKS.slice(1).map(([label, path]) => (
            <a key={path} href={sitePath(path)} className={NAV_LINK}>{label}</a>
          ))}
        </nav>
        <details className="site-menu relative min-[1000px]:hidden">
          <summary className="inline-flex min-h-11 min-w-11 cursor-pointer list-none items-center justify-center text-ink-deep [&::-webkit-details-marker]:hidden">
            <svg aria-hidden="true" viewBox="0 0 24 24" width="24" height="24" fill="none" stroke="currentColor" strokeWidth={1.8} strokeLinecap="round">
              <path d="M4 7h16M4 12h16M4 17h16" />
            </svg>
            <span className="sr-only">Menu</span>
          </summary>
          <nav aria-label="Primary" className="absolute right-0 top-full z-20 mt-2 w-64 rounded-card border border-line bg-surface p-2 shadow-lg">
            {SITE_LINKS.map(([label, path], i) => (
              <a key={path} href={sitePath(path)} className={`${NAV_LINK} w-full ${i === 0 ? "mb-1 rounded-control bg-tint font-semibold text-ink-deep" : ""}`}>{label}</a>
            ))}
          </nav>
        </details>
      </div>
    </header>
  );
}

const FOOTER_COLS: [string, [string, string][]][] = [
  ["Classes", [["Birth to 12 months", "/classes/birth-to-12-months"], ["Toddler years", "/classes/toddlerhood"], ["Preschool years", "/classes/preschool"], ["The whole family", "/classes/family-systems"], ["Pricing", "/pricing"]]],
  ["Tools", [["It’s hard right now", "/tools/right-now"], ["Ask the research", "/tools/ask-the-research"], ["Milestone tracker", "/milestones"], ["All tools and guides", "/tools/"]]],
  ["About", [["Our approach", "/about/"], ["Articles", "/articles/"], ["FAQ", "/faq/"], ["For programs", "/programs/"], ["Contact", "/contact/"]]],
];

const LEGAL_LINKS: [string, string][] = [
  ["Privacy", "/privacy/"],
  ["Terms of use", "/terms/"],
  ["Terms of sale", "/terms-of-sale/"],
];

const FOOTER_LINK =
  "inline-flex min-h-11 items-center text-ink-soft underline decoration-transparent decoration-1 underline-offset-[0.35em] transition-colors hover:text-ink-deep hover:decoration-current";

/** The site footer: the hill after dark, as on the main site. The wordmark and the site's
 *  sections are on the sky; the one disclaimer is on the grass. Its colors are in globals.css. */
export function SiteFooter() {
  return (
    <footer className="site-footer relative isolate mt-14 text-ink-soft print:hidden">
      <div className="relative z-10 mx-auto grid max-w-5xl gap-10 px-4 pt-8 pb-4 sm:px-6 md:grid-cols-[minmax(0,4fr)_minmax(0,8fr)] md:pb-12">
        <div className="flex flex-col gap-4">
          <SiteWordmark href={sitePath("/")} />
          <div className="flex flex-col gap-1.5">
            <p className="max-w-[30ch] font-display text-[1.1875rem] leading-snug text-ink-deep">
              Every grown-up starts little.
            </p>
            <p className="max-w-[30ch] text-[0.9375rem] text-ink-soft">
              Child development classes and free tools for anyone raising a child from birth to five.
            </p>
            <p className="mt-3 max-w-[34ch] text-[0.9375rem] text-ink-soft">
              Up with a baby at 3 a.m.?{" "}
              <a href={sitePath("/tools/right-now")} className="site-footer__lamp font-semibold underline underline-offset-[3px]">Start here</a>.
            </p>
          </div>
        </div>
        <nav aria-label="Footer" className="grid grid-cols-2 gap-x-6 gap-y-6 sm:grid-cols-3">
          {FOOTER_COLS.map(([heading, links]) => (
            <div key={heading}>
              <h2 className="font-body text-[0.9375rem] font-semibold tracking-normal text-ink-deep">{heading}</h2>
              <ul className="mt-2">
                {links.map(([label, path]) => (
                  <li key={path}><a href={sitePath(path)} className={FOOTER_LINK}>{label}</a></li>
                ))}
              </ul>
            </div>
          ))}
        </nav>
      </div>
      <Night />
      <div className="site-footer__grass">
      <div className="mx-auto flex max-w-5xl flex-wrap items-center justify-between gap-x-6 gap-y-1 px-4 pb-5 text-xs text-ink-muted sm:px-6">
        {/* TODO legal: confirm entity name and structure with attorney */}
        <p>&copy; <CurrentYear rendered={new Date().getFullYear()} /> From Little Onward. Educational content only. Not medical or psychological advice.</p>
        <p className="flex flex-wrap gap-x-4">
          {LEGAL_LINKS.map(([label, path]) => (
            <a key={path} href={sitePath(path)} className={FOOTER_LINK}>{label}</a>
          ))}
        </p>
        <ThemeToggle className={FOOTER_LINK} />
      </div>
      </div>
    </footer>
  );
}
