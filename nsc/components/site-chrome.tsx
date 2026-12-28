import { sitePath } from "@/lib/site";
import { CurrentYear } from "@/components/current-year";
import { Night } from "@/components/horizon";
import { SiteMenu, ToolsMenu } from "@/components/site-menu";
import { ThemeToggle } from "@/components/theme-toggle";
import { buttonClasses } from "@/components/ui";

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

// The main site's menu and footer, in its order and its words. tests/site-chrome.test.ts compares the two.
const RIGHT_NOW: Way = ["It’s hard right now", "/tools/right-now"];
const AGES: Way = ["Free help by age", "/explore/"];
const EACH_AGE: Way[] = [
  ["Birth to 1", "/explore/birth-to-1"],
  ["1 to 2", "/explore/1-to-2"],
  ["2 to 3", "/explore/2-to-3"],
  ["3 to 4", "/explore/3-to-4"],
  ["4 to 5", "/explore/4-to-5"],
];
const FREE: [name: string, rows: [...Way, whatItIs: string][]][] = [
  ["Things to read", [
    ["Guides", "/tools/#guides", "What to do and say in one situation, like a meltdown or bedtime."],
    ["Articles", "/articles/", "Longer reads on one subject, with the studies listed."],
    ["Parenting claims", "/claims/", "Things parents hear a lot, checked against the research."],
  ]],
  ["Things to use", [
    ["Ask the research", "/tools/ask-the-research", "Type a question. An AI answers from our research library."],
    ["Activity library", "/tools/activity-library", "Play ideas with things you have at home, birth to three."],
    ["Milestone tracker", "/milestones", "What’s typical at each age, birth to three."],
    ["Reading prompt cards", "/tools/reading-prompt-cards", "Questions to ask while you read, 18 months to 5."],
    ["Communication snapshot", "/tools/communication-snapshot", "Turn what you notice about talking into notes for a checkup."],
    ["Tallykin", "/nsc", "A counting check-in, ages 2 to 5. It needs a free account."],
  ]],
];
const ALL_FREE: Way = ["All free guides and tools", "/tools/"];
const ABOUT: Way = ["About", "/about/"];
const CLASSES: Way = ["Classes, $49 each", "/classes/"];

type Way = [label: string, path: string];

/** This app's own pages keep their address; everything else is on the main site. */
const hrefOf = (path: string) => (path.startsWith("/nsc") ? path : sitePath(path));

const NAV_LINK =
  "inline-flex min-h-11 items-center gap-1.5 px-3 text-[0.9375rem] font-medium underline decoration-transparent decoration-1 underline-offset-[0.35em] transition-colors hover:text-ink-deep hover:decoration-current max-[1080px]:px-[0.4rem]";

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

/** The bar says "Free tools" until it has room for the whole name; the menu always has. */
function FreeLabel() {
  return (
    <>
      <span>Free <span className="site-tools__roomy">guides and </span>tools</span>
      <svg aria-hidden="true" viewBox="0 0 12 12" width="12" height="12" fill="none" stroke="currentColor" strokeWidth={1.6} strokeLinecap="round" strokeLinejoin="round" className="site-tools__chevron">
        <path d="M2.5 4.5 6 8l3.5-3.5" />
      </svg>
    </>
  );
}

function FreeRows() {
  return (
    <div className="site-tools__list">
      {FREE.map(([name, rows]) => (
        <div key={name}>
          <p>{name}</p>
          <ul aria-label={name}>
            {rows.map(([label, path, whatItIs]) => (
              <li key={path}>
                <a href={hrefOf(path)}>
                  <span>{label}</span>
                  <span>{whatItIs}</span>
                </a>
              </li>
            ))}
          </ul>
        </div>
      ))}
      <a href={hrefOf(ALL_FREE[1])} className="site-tools__all">{ALL_FREE[0]} <span aria-hidden="true">→</span></a>
    </div>
  );
}

/** The site header: the signature, then the main site's menu. Up to 1000px wide it folds into a sheet, with
 *  "It's hard right now" first on a sage tile and the five ages one tap away; the bar has room for that link
 *  from 1280px. "My classes" and the classes' price stay out of the wide bar on pages that carry the classes'
 *  own (class-chrome.tsx). */
export function SiteHeader() {
  return (
    <header className="site-header border-b border-line bg-ground print:hidden">
      <div className="site-edges flex min-h-16 items-center justify-between gap-6 min-[721px]:min-h-[72px]">
        <SiteWordmark href={sitePath("/")} />
        <nav aria-label="Primary" className="relative hidden items-center gap-1 min-[1001px]:flex">
          <a href={hrefOf(RIGHT_NOW[1])} className={`${NAV_LINK} max-[1279px]:hidden`}>{RIGHT_NOW[0]}</a>
          <a href={hrefOf(AGES[1])} className={NAV_LINK}>{AGES[0]}</a>
          <ToolsMenu button={<FreeLabel />}><FreeRows /></ToolsMenu>
          <a href={hrefOf(ABOUT[1])} className={NAV_LINK}>{ABOUT[0]}</a>
          <MyClassesLink className={`site-header__mine ${NAV_LINK} ml-2`} />
          <a href={hrefOf(CLASSES[1])} className={buttonClasses("peer", "sm", "site-header__classes ml-1 whitespace-nowrap")}>{CLASSES[0]}</a>
          <span className="ml-2 inline-flex"><ThemeToggle /></span>
        </nav>
        <SiteMenu>
          <a href={hrefOf(RIGHT_NOW[1])} className="site-menu__now">{RIGHT_NOW[0]}</a>
          <a href={hrefOf(AGES[1])}>{AGES[0]}</a>
          <ul className="site-menu__ages">
            {EACH_AGE.map(([label, path]) => <li key={path}><a href={hrefOf(path)}>{label}</a></li>)}
          </ul>
          <details className="site-tools">
            <summary><FreeLabel /></summary>
            <FreeRows />
          </details>
          <a href={hrefOf(ABOUT[1])}>{ABOUT[0]}</a>
          <MyClassesLink className="gap-1.5" />
          <a href={hrefOf(CLASSES[1])} className={buttonClasses("peer", "md", "mt-4")}>{CLASSES[0]}</a>
          <div className="site-menu__theme">Dark theme <ThemeToggle /></div>
        </SiteMenu>
      </div>
    </header>
  );
}

const FOOTER_COLS: [string, Way[]][] = [
  ["Guides and tools", [["Free help by age", "/explore/"], ["It’s hard right now", "/tools/right-now"], ["Ask the research", "/tools/ask-the-research"], ["Articles", "/articles/"], ["All free guides and tools", "/tools/"]]],
  ["Classes", [["Online classes", "/classes/"], ["Pricing", "/pricing"], ["My classes", "/nsc/class-login"], ["For libraries and programs", "/programs/"]]],
  ["About", [["About Matthew", "/about/"], ["Common questions", "/faq/"], ["Contact", "/contact/"], ["Instagram", "https://www.instagram.com/fromlittleonward/"]]],
];

const LEGAL_LINKS: Way[] = [
  ["Privacy", "/privacy/"],
  ["Terms of use", "/terms/"],
  ["Terms of sale", "/terms-of-sale/"],
];

function FooterLink({ label, path }: { label: string; path: string }) {
  return path.startsWith("https:")
    ? <a href={path} target="_blank" rel="noopener noreferrer">{label}</a>
    : <a href={hrefOf(path)}>{label}</a>;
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
