import { sitePath } from "@/lib/site";
import { CurrentYear } from "@/components/current-year";
import { Night } from "@/components/horizon";
import { SiteMenu } from "@/components/site-menu";
import { ThemeToggle } from "@/components/theme-toggle";

/**
 * The header and footer of every page of this app (Tallykin and the classes):
 * the main site's, on the same edges and with the same links, so the two read
 * as one site. Links point at the main site through `sitePath`.
 */

/**
 * The sunrise signature, the same two files as the main site's header and
 * footer: one for light grounds, one for the dark theme (globals.css shows the
 * right one). Plain <img>: Next does not add the basePath to it, so the path
 * carries /nsc.
 */
export function SiteWordmark({ href, label = "From Little Onward, home", className = "w-[clamp(196px,18vw,236px)] max-[420px]:min-w-0 max-[420px]:shrink" }: { href: string; label?: string; className?: string }) {
  return (
    <a href={href} aria-label={label} className={`site-wordmark inline-flex min-h-11 shrink-0 items-center no-underline ${className}`}>
      {/* eslint-disable-next-line @next/next/no-img-element */}
      <img src="/nsc/brand/signature-color.svg" alt="" width={294} height={46} className="site-wordmark__light h-auto w-full" />
      {/* eslint-disable-next-line @next/next/no-img-element */}
      <img src="/nsc/brand/signature-dark.svg" alt="" width={294} height={46} className="site-wordmark__dark h-auto w-full" />
    </a>
  );
}

const RIGHT_NOW: [string, string] = ["It’s hard right now", "/tools/right-now"];
const SITE_LINKS: [string, string][] = [
  ["Classes", "/classes/"],
  ["Tools", "/tools/"],
  ["About", "/about/"],
];

const NAV_LINK =
  "inline-flex min-h-11 items-center gap-1.5 px-3 text-[0.9375rem] font-medium underline decoration-transparent decoration-1 underline-offset-[0.35em] transition-colors hover:text-ink-deep hover:decoration-current";

/** The way back in for someone who owns a class. A plain link: the menu is part of the page frame and would stay open over a client-side move. */
function MyClassesLink({ className }: { className: string }) {
  return (
    <a href="/nsc/class-login" className={className}>
      <svg aria-hidden="true" viewBox="0 0 16 16" width="15" height="15" fill="none" stroke="currentColor" strokeWidth={1.5} strokeLinecap="round">
        <circle cx="8" cy="5.25" r="2.75" />
        <path d="M2.75 14.5c0-2.9 2.35-4.9 5.25-4.9s5.25 2 5.25 4.9" />
      </svg>
      My classes
    </a>
  );
}

/** The site header: the signature, then the main site's sections. Up to 1000px wide they fold into a
 *  menu, with "It's hard right now" first on a sage tile; the bar has room for that link from 1280px.
 *  "My classes" stays out of the wide bar on pages that carry the classes' own (class-chrome.tsx). */
export function SiteHeader() {
  return (
    <header className="site-header border-b border-line bg-ground print:hidden">
      <div className="site-edges flex min-h-16 items-center justify-between gap-6 min-[721px]:min-h-[72px]">
        <SiteWordmark href={sitePath("/")} />
        <nav aria-label="Primary" className="hidden items-center gap-1 min-[1001px]:flex">
          <a href={sitePath(RIGHT_NOW[1])} className={`${NAV_LINK} max-[1279px]:hidden`}>{RIGHT_NOW[0]}</a>
          {SITE_LINKS.map(([label, path]) => (
            <a key={path} href={sitePath(path)} className={NAV_LINK}>{label}</a>
          ))}
          <MyClassesLink className={`site-header__mine ${NAV_LINK} ml-2`} />
          <span className="ml-2 inline-flex"><ThemeToggle /></span>
        </nav>
        <SiteMenu>
          <a href={sitePath(RIGHT_NOW[1])} className="site-menu__now">{RIGHT_NOW[0]}</a>
          {SITE_LINKS.map(([label, path]) => (
            <a key={path} href={sitePath(path)}>{label}</a>
          ))}
          <MyClassesLink className="gap-1.5" />
          <div className="site-menu__theme">Dark theme <ThemeToggle /></div>
        </SiteMenu>
      </div>
    </header>
  );
}

const FOOTER_COLS: [string, [string, string][]][] = [
  ["Classes", [["Birth to 12 months", "/classes/birth-to-12-months"], ["Toddler years", "/classes/toddlerhood"], ["Preschool years", "/classes/preschool"], ["The whole family", "/classes/family-systems"], ["Pricing", "/pricing"]]],
  ["Tools", [["It’s hard right now", "/tools/right-now"], ["Ask the research", "/tools/ask-the-research"], ["Milestone tracker", "/milestones"], ["Claims library", "/claims/"], ["Communication snapshot", "/tools/communication-snapshot"], ["Tallykin, for counting", "/nsc"], ["All tools and guides", "/tools/"]]],
  ["About", [["Our approach", "/about/"], ["Articles", "/articles/"], ["FAQ", "/faq/"], ["For programs", "/programs/"], ["Contact", "/contact/"]]],
  ["Elsewhere", [["Instagram", "https://www.instagram.com/fromlittleonward/"], ["Arcade games", "/arcade/"]]],
];

const LEGAL_LINKS: [string, string][] = [
  ["Privacy", "/privacy/"],
  ["Terms of use", "/terms/"],
  ["Terms of sale", "/terms-of-sale/"],
];

function FooterLink({ label, path }: { label: string; path: string }) {
  return path.startsWith("https:")
    ? <a href={path} target="_blank" rel="noopener noreferrer">{label}</a>
    : <a href={sitePath(path)}>{label}</a>;
}

/** The site footer: the hill after dark, as on the main site. The signature and the site's sections are
 *  on the sky; the small print is on the grass. Its layout and colors are in globals.css. */
export function SiteFooter() {
  return (
    <footer className="site-footer relative isolate mt-14 pt-5 text-ink-soft print:hidden">
      <div className="site-footer__inner site-edges relative z-10">
        <div>
          <SiteWordmark href={sitePath("/")} className="w-[232px] max-w-full" />
          <p className="mt-[1.1rem] max-w-[30ch] font-display text-[1.1875rem] leading-[1.35] text-ink-deep">
            Every grown-up starts little.
          </p>
          <p className="mt-[0.35rem] max-w-[30ch] text-base [text-wrap:balance]">
            Child development classes and free tools for anyone raising a child from birth to five.
          </p>
          <p className="mt-[1.15rem] max-w-[34ch] text-[0.9375rem] leading-[1.55]">
            Up with a baby at 3 a.m.?{" "}
            <a href={sitePath("/tools/right-now")} className="site-footer__lamp font-semibold underline underline-offset-[3px]">Start here</a>.
          </p>
        </div>
        <nav aria-label="Footer" className="site-footer__nav">
          {FOOTER_COLS.map(([heading, links]) => (
            <div key={heading}>
              <h2 className="mb-4 font-body text-base font-medium leading-[1.3] tracking-normal text-ink-deep">{heading}</h2>
              <ul>
                {links.map(([label, path]) => <li key={path}><FooterLink label={label} path={path} /></li>)}
              </ul>
            </div>
          ))}
        </nav>
      </div>
      <Night />
      <div className="site-footer__grass">
        {/* The company's legal name is still to be confirmed: keel/ATTORNEY-REVIEW.md. */}
        <div className="site-edges flex flex-wrap justify-between gap-x-8 gap-y-2 pb-[22px] text-xs">
          <p>&copy; <CurrentYear rendered={new Date().getFullYear()} /> From Little Onward</p>
          <p className="site-footer__legal">
            {LEGAL_LINKS.map(([label, path]) => <FooterLink key={path} label={label} path={path} />)}
          </p>
          <p>Educational content only. Not medical or psychological advice.</p>
        </div>
      </div>
    </footer>
  );
}
