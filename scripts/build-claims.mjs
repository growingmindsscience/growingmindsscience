#!/usr/bin/env node
// Generates the Evidence-Graded Claims Library's static pages from the
// certified artifact (keel/artifacts/claims/claims.v1.json):
//   claims/index.html         the hub
//   claims/<slug>.html        one page per claim
// Deterministic: same artifact -> byte-identical pages, so CI can verify the
// committed pages match the artifact with --check.
//   node scripts/build-claims.mjs          # write pages
//   node scripts/build-claims.mjs --check  # exit 1 if committed pages drift

import { readFileSync, writeFileSync, mkdirSync, existsSync } from "node:fs";
import { fileURLToPath } from "node:url";
import { dirname, join } from "node:path";
import { hill, SITE_ORIGIN, INSTAGRAM_URL, esc, txt } from "./site.mjs";

const ROOT = join(dirname(fileURLToPath(import.meta.url)), "..");
const ORIGIN = SITE_ORIGIN;
const OUT = join(ROOT, "claims");
const CHECK = process.argv.includes("--check");

const a = JSON.parse(readFileSync(join(ROOT, "keel", "artifacts", "claims", "claims.v1.json"), "utf8"));
// Explore's map of the site: which ages and topics each claim belongs to, the five periods, and
// the class for each period. Read-only here; it gives each claim page its next steps.
const explore = JSON.parse(readFileSync(join(ROOT, "assets", "data", "explore.json"), "utf8"));

// esc() and txt() (escape, then typographic quotes for visible text) come from site.mjs, shared
// with build-explore.mjs.

// A source in full, with its title as the link. One that doesn't split into authors, title and
// journal (a law, for one) is a link from end to end.
const cite = (s) => {
  if (!s.url) return txt(s.citation);
  const link = (t) => `<a href="${esc(s.url)}" target="_blank" rel="noopener noreferrer">${txt(t)}</a>`;
  const m = s.citation.match(/^(\D+?\. )(.{12,}?[.?])(?= )(.*)$/);
  return m ? txt(m[1]) + link(m[2]) + txt(m[3]) : link(s.citation);
};

const MONTHS = ["January", "February", "March", "April", "May", "June", "July", "August", "September", "October", "November", "December"];
const longDate = (iso) => {
  const m = /^(\d{4})-(\d{2})-(\d{2})$/.exec(iso);
  return m ? `${MONTHS[Number(m[2]) - 1]} ${Number(m[3])}, ${m[1]}` : iso;
};

// The summary as paragraphs, losslessly: split at sentence ends, open with the first sentence as
// the lead, group the rest into paragraphs of about 75 words, start a new paragraph at the pivots
// the summaries share ("What the evidence does not support...", "The practical read..."), and fold
// a short tail into the paragraph before it. If re-joining the sentences does not give back the
// original byte for byte, the summary renders as one paragraph, as before.
const PIVOT = /^(What the|The practical|The pragmatic|The evidence-based rule)/;
function paragraphs(summary) {
  const sentences = summary.split(/(?<=[.!?])\s+(?=[A-Z'‘“(])/);
  if (sentences.join(" ") !== summary || sentences.length < 3) return [summary];
  const words = (s) => s.split(/\s+/).length;
  const [lead, ...rest] = sentences;
  const out = [];
  let cur = [];
  for (const s of rest) {
    const n = cur.reduce((t, x) => t + words(x), 0);
    if (cur.length && (n + words(s) > 75 || (PIVOT.test(s) && n >= 25))) { out.push(cur); cur = []; }
    cur.push(s);
  }
  if (cur.length) out.push(cur);
  // A short paragraph that is not a pivot joins the one before it, unless that makes a long one.
  const len = (p) => p.reduce((t, x) => t + words(x), 0);
  for (let i = out.length - 1; i > 0; i--) {
    if (len(out[i]) < 30 && !PIVOT.test(out[i][0]) && len(out[i - 1]) + len(out[i]) <= 95) out[i - 1].push(...out.splice(i, 1)[0]);
  }
  const paras = [lead, ...out.map((p) => p.join(" "))];
  if (paras.join(" ") !== summary) return [summary];
  return paras;
}

// Related pages by their own titles; anything unlisted falls back to its slug.
const TOOL_NAME = {
  "/milestones": "Milestone tracker",
  "/tools/whats-typical-by-stage": "Sleep in the first year: what\u2019s typical, by stage",
  "/tools/routines-transitions-night-waking": "Routines, transitions, and night waking",
  "/tools/communication-snapshot": "Communication snapshot",
  "/tools/milestone-navigator": "Milestone navigator",
  "/tools/screens-language-attention": "Screens, language, and attention",
  "/tools/beyond-less-is-better": "Beyond \u201cless is better\u201d",
  "/tools/right-now": "It\u2019s hard right now",
  "/tools/reading-prompt-cards": "Reading prompt cards",
  "/articles/serve-and-return": "What \u201cserve and return\u201d means",
};

// One line for each related page, reused from the tools hub, the articles hub and the header menu
// (no new copy). A page without a line still renders, with its name and type.
const TOOL_LINE = {
  "/milestones": "What’s typical at each age, birth to three.",
  "/tools/communication-snapshot": "A few questions about words, gestures and understanding, with notes you can print if it’s worth talking to your pediatrician.",
  "/tools/screens-language-attention": "What different kinds of screen use have to do with language and attention.",
  "/tools/beyond-less-is-better": "What your child is watching, and who’s watching with them. Background TV and a show you watch together aren’t the same thing.",
  "/tools/reading-prompt-cards": "Questions to ask while you read, so the book turns into a conversation. You can print the cards as a deck.",
  "/tools/right-now": "A next step in two minutes.",
  "/tools/whats-typical-by-stage": "What’s typical in the first year and how much it varies from baby to baby.",
  "/tools/routines-transitions-night-waking": "Why toddler sleep changes, which routines help, and what to make of night waking.",
  "/articles/serve-and-return": "Your child reaches out, and you answer what they reached for. You don’t have to narrate the whole day to do it.",
};

// Related pages the certified artifact lists but this generator leaves off, at render time only
// (claims.v1.json is untouched; the owner revises related_tools in the next artifact version):
// - any page that is noindex, i.e. not launched (today the milestone navigator, which waits on
//   attorney review, keel/DECISIONS.md D3); it returns by itself when its noindex is removed;
// - "It's hard right now" on the fever and feeding claims: its situations are meltdowns, limits,
//   sleep, patience and repair, so it is not a next step for either.
const OFF_TOPIC = { "teething-fever": ["/tools/right-now"], "baby-led-weaning": ["/tools/right-now"] };
function pageFile(href) {
  const p = href.replace(/^\//, "").replace(/\/$/, "/index");
  return join(ROOT, p.endsWith(".html") ? p : `${p}.html`);
}
function launched(href) {
  const file = pageFile(href);
  if (!existsSync(file)) return false;
  return !/<meta\s+name="robots"\s+content="[^"]*noindex/i.test(readFileSync(file, "utf8"));
}
const relatedTools = (c) => (c.related_tools || []).filter((t) => !(OFF_TOPIC[c.slug] || []).includes(t) && launched(t));

// A label set inside a sentence starts in lower case.
const lower = (s) => s.charAt(0).toLowerCase() + s.slice(1);
// A hyphenated word in a page title stays on one line ("spoon-feeding", never "spoon-" over "feeding").
const whole = (s) => s.replace(/\p{L}+(?:-\p{L}+)+/gu, '<span class="nb">$&</span>');

// Explore's records, by href.
const EXPLORE_ITEM = Object.fromEntries(explore.items.map((i) => [i.href, i]));
const STAGE = Object.fromEntries(explore.stages.map((s) => [s.id, s]));
const claimItem = (c) => EXPLORE_ITEM[`/claims/${c.slug}`] || { ages: [], topics: [] };

// The ink close band on a claim page offers the class for the claim's first age. Statements and
// lines are the site's own, from the close bands of the guides that point at the same class.
const CLASS_CLOSE = {
  "/classes/birth-to-12-months": {
    h: "There’s a class on the first year",
    p: "It covers what changes across the first year and why, with a full lesson on sleep.",
    btn: "See the baby class",
  },
  "/classes/toddlerhood": {
    h: "There’s a class on the toddler years",
    p: "It covers language, attention, big feelings, and what changes between one and three.",
    btn: "See the toddler class",
  },
  "/classes/preschool": {
    h: "There’s a class on the preschool years",
    p: "It covers self-regulation, play, friendship, and what kindergarten readiness means.",
    btn: "See the preschool class",
  },
};

// Graded claims that belong with this one: a shared Explore topic first, then the same domain,
// then a shared age; ties keep the artifact's order.
function relatedClaims(c, n) {
  const me = claimItem(c);
  const score = (o) => {
    const it = claimItem(o);
    const topics = it.topics.filter((t) => me.topics.includes(t)).length;
    const ages = it.ages.filter((x) => me.ages.includes(x)).length;
    return topics * 100 + (o.domain === c.domain ? 10 : 0) + (ages ? 1 : 0);
  };
  return a.claims
    .filter((o) => o.slug !== c.slug)
    .map((o, i) => ({ o, s: score(o), i }))
    .filter((x) => x.s > 0)
    .sort((x, y) => y.s - x.s || x.i - y.i)
    .slice(0, n)
    .map((x) => x.o);
}

// The grade as a figure: two scales in the age-line / range-bar vocabulary (8px track, 4px
// corners, the claim's step filled in ink like the current period on the age line). Strength
// reads from evidence against, set apart by a gap, to strong evidence; consensus from a fringe
// position to scientific consensus. Every word is the artifact's own label.
const STRENGTH_SCALE = ["contradicted", "insufficient", "limited", "moderate", "strong"];
const CONSENSUS_SCALE = ["fringe", "divided", "majority", "consensus"];
// The two scales answer different questions, so each carries its own name and one plain line
// saying how to read it. On the strength scale the low end is the research pointing against the
// claim, not weak research, so a low step there is a clear answer, never "low confidence".
const AXIS_STRENGTH = "What the research says";
const AXIS_CONSENSUS = "How settled it is";
const AXIS_NOTE = {
  [AXIS_STRENGTH]: "Far left: the research points against the claim. Far right: it supports it.",
  [AXIS_CONSENSUS]: "How closely researchers agree with each other, whichever way the evidence points.",
};
function scale(axis, steps, labels, current) {
  const at = steps.indexOf(current);
  const first = labels[steps[0]], last = labels[steps[steps.length - 1]];
  const segs = steps.map((s) => `<span class="cl-scale__seg${s === current ? " is-on" : ""}"></span>`).join("");
  return `            <div class="cl-scale cl-scale--${steps.length}">
              <p class="cl-scale__head"><span class="cl-scale__axis">${axis}</span> <b class="cl-scale__val">${esc(labels[current])}</b></p>
              <div class="cl-scale__bar" role="img" aria-label="${axis}: ${esc(labels[current])}. Step ${at + 1} of ${steps.length}, on a scale from ${esc(first)} to ${esc(last)}. ${AXIS_NOTE[axis]}">${segs}</div>
              <p class="cl-scale__ends" aria-hidden="true"><span>${esc(first)}</span><span>${esc(last)}</span></p>
              <p class="cl-scale__note">${AXIS_NOTE[axis]}</p>
            </div>`;
}

// The hub's key to both scales: every step named, none filled.
function key(axis, steps, labels) {
  return `            <div class="cl-key__axis cl-key__axis--${steps.length}">
              <p class="cl-key__name">${axis}</p>
              <ol class="cl-key__steps">
${steps.map((s) => `                <li><span class="cl-key__seg" aria-hidden="true"></span><span class="cl-key__label">${esc(labels[s])}</span></li>`).join("\n")}
              </ol>
            </div>`;
}

const typeLabel = (href) => explore.types[(EXPLORE_ITEM[href] || {}).type] || (href.startsWith("/articles/") ? "Article" : "Tool");
const nextRow = (href, name, line, meta) => `          <li class="hb-next__row">
            <a class="hb-next__name" href="${esc(href)}">${name}</a>
${line ? `            <p class="hb-next__line">${line}</p>\n` : ""}            <p class="hb-next__meta">${meta}</p>
          </li>`;

// Who stands on the hill under each claim's title.
const ON_THE_HILL = {
  "baby-led-weaning": "reach", "baby-walkers": "blocks", "bilingual-confusion": "listen", "pacifiers-speech": "turn", "screen-time-language": "tea",
  "shared-reading": "story", "talking-to-baby": "wave", "teething-fever": "infant", "tummy-time": "infant",
};

// The verdicts are typed with straight marks; what Google and a shared link show gets the curly ones.
const curly = (s) => String(s).replace(/(^|[\s(\[])"/g, "$1“").replace(/"/g, "”").replace(/(^|[\s(\[“])'/g, "$1‘").replace(/'/g, "’");

function shell({ title, description: plain, canonicalPath, body, extraHead = "" }) {
  const description = curly(plain);
  const card = canonicalPath === "/claims/" ? "claims-library" : canonicalPath.slice(1).replace("claims/", "claim-"); // build-og-cards.mjs
  return `<!doctype html>
<html lang="en">
<head>
  <meta charset="utf-8" />
  <meta name="viewport" content="width=device-width, initial-scale=1" />
  <script>/* Enable motion only when it is welcome; otherwise content stays visible (no-JS & reduced-motion safe). */try{if(!matchMedia('(prefers-reduced-motion: reduce)').matches)document.documentElement.classList.add('anim');}catch(e){}
  /* Apply saved/system theme before paint (same key as chrome.js so the choice follows the visitor). */var t;try{t=localStorage.getItem('gms-theme')}catch(e){}if(t==='dark'||(t!=='light'&&matchMedia('(prefers-color-scheme: dark)').matches))document.documentElement.setAttribute('data-theme','dark');
  /* The hill under the title comes first, and art further down waits until the visitor moves or the page has settled (hill.css, .far). */(function(d,h){function near(){h.classList.remove('far')}h.classList.add('far');['scroll','pointerdown','keydown'].forEach(function(e){addEventListener(e,near,{once:true,passive:true})});addEventListener('load',function(){setTimeout(near,1200)});var l=d.createElement('link');l.rel='preload';l.as='image';l.fetchPriority='high';l.href='/assets/flo/world/mailbox'+(h.hasAttribute('data-theme')?'-dark':'')+(matchMedia('(max-width:800px)').matches?'-phone':'')+'.webp';d.head.appendChild(l)})(document,document.documentElement)</script>
  <title>${esc(title)} | From Little Onward</title>
  <meta name="description" content="${esc(description)}" />
  <meta name="theme-color" content="#FFFFFF" />
  <meta name="color-scheme" content="light dark" />

  <link rel="icon" href="/assets/flo/favicon.svg" type="image/svg+xml" />
  <link rel="icon" href="/assets/flo/favicon-32.png" type="image/png" sizes="32x32" />
  <link rel="apple-touch-icon" href="/assets/flo/apple-touch-icon-180.png" />
  <link rel="canonical" href="${ORIGIN}${canonicalPath}" />

  <meta property="og:type" content="article" />
  <meta property="og:site_name" content="From Little Onward" />
  <meta property="og:url" content="${ORIGIN}${canonicalPath}" />
  <meta property="og:title" content="${esc(title)} | From Little Onward" />
  <meta property="og:description" content="${esc(description)}" />
  <meta property="og:image" content="${ORIGIN}/assets/img/og/${card}.jpg" />
  <meta property="og:image:width" content="1200" />
  <meta property="og:image:height" content="630" />
  <meta property="og:image:alt" content="${esc(title)}${/[.?!][”"]?$/.test(title) ? '' : '.'} A painted hill with a family on it." />
  <meta name="twitter:card" content="summary_large_image" />
  <meta name="twitter:image" content="${ORIGIN}/assets/img/og/${card}.jpg" />
${extraHead}
  <link rel="preload" href="/assets/flo/Lora_400Regular.woff2" as="font" type="font/woff2" crossorigin />
  <link rel="preload" href="/assets/flo/DMSans_400Regular.woff2" as="font" type="font/woff2" crossorigin />
  <link rel="stylesheet" href="/assets/css/fonts.css?v=a9295d8c01" />
  <link rel="stylesheet" href="/assets/css/tokens-field-guide.css?v=9e2aef4b3b" />
  <link rel="stylesheet" href="/assets/css/field-guide.css?v=2937c4316e" />
  <link rel="stylesheet" href="/assets/css/fg-base.css?v=3deabe9da9" />
  <link rel="stylesheet" href="/assets/css/hubs.css?v=0852df0444" />
  <link rel="stylesheet" href="/assets/css/claims.css?v=da050685d3" />
  <link rel="stylesheet" href="/assets/css/chrome.css?v=c515a40ad1" />
  <link rel="stylesheet" href="/assets/css/brand-sunrise.css?v=02f8997dd2" />
  <link rel="stylesheet" href="/assets/css/hill.css?v=55232614ab" />
</head>
<body class="fg fg--page hub claims">
  <!-- header:start -->
<a class="skip-link" href="#main">Skip to content</a>

  <header class="site-header" role="banner">
    <div class="container site-header__inner">
      <a class="brand" href="/" aria-label="From Little Onward, home"><img class="sunrise" src="/assets/flo/signature-color.svg" alt="" width="294" height="46"><img class="sunrise-inverse" src="/assets/flo/signature-dark.svg" alt="" width="294" height="46"></a>

      <nav class="nav" aria-label="Primary">
        <button class="nav-toggle" type="button" aria-controls="primary-nav-list" aria-expanded="false" aria-label="Open menu">
          <span class="nav-toggle__bars"><span></span></span>
        </button>

        <ul class="nav__list" id="primary-nav-list">
          <li class="nav__now"><a class="nav__link" href="/tools/right-now">It&rsquo;s hard right now</a></li>
          <li><a class="nav__link" href="/classes/">Classes</a></li>
          <li class="nav__item">
            <details class="nav__details">
              <summary class="nav__link nav__summary is-current">Tools <svg class="nav__chev" viewBox="0 0 12 12" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M2.5 4.5 6 8l3.5-3.5"/></svg></summary>
              <div class="nav__menu">
                <ul class="nav__submenu">
                  <li><a class="nav__submenu-link" href="/tools/ask-the-research"><span class="nav__submenu-title">Ask the research</span><span class="nav__submenu-desc">Answers to parenting questions, from a research library.</span></a></li>
                  <li><a class="nav__submenu-link" href="/milestones"><span class="nav__submenu-title">Milestone tracker</span><span class="nav__submenu-desc">What&rsquo;s typical at each age, birth to three.</span></a></li>
                  <li><a class="nav__submenu-link" href="/claims/" aria-current="${canonicalPath === "/claims/" ? "page" : "true"}"><span class="nav__submenu-title">Claims library</span><span class="nav__submenu-desc">Parenting claims, graded for evidence.</span></a></li>
                  <li><a class="nav__submenu-link" href="/tools/communication-snapshot"><span class="nav__submenu-title">Communication snapshot</span><span class="nav__submenu-desc">Turn what you notice about talking into notes for a checkup.</span></a></li>
                  <li><a class="nav__submenu-link" href="/nsc"><span class="nav__submenu-title">Tallykin</span><span class="nav__submenu-desc">A free ten-minute counting check-in.</span></a></li>
                  <li><a class="nav__submenu-link" href="/explore/"><span class="nav__submenu-title">Explore by age</span><span class="nav__submenu-desc">Guides, tools and articles for each age, birth to five.</span></a></li>
                  <li><a class="nav__submenu-link" href="/articles/"><span class="nav__submenu-title">Articles</span><span class="nav__submenu-desc">Developmental science in plain language.</span></a></li>
                </ul>
                <a class="nav__menu-all" href="/tools/">All free tools and guides <span aria-hidden="true">&rarr;</span></a>
              </div>
            </details>
          </li>
          <li><a class="nav__link" href="/about/">About</a></li>
          <li class="nav__item nav__auth"><a class="nav__link" href="/nsc/class-login">My classes</a></li>
          <li class="nav__cta"><a class="btn btn--primary" href="/classes/">Enroll, from $49</a></li>
        </ul>

        <button class="theme-toggle" type="button" aria-label="Toggle color theme" title="Toggle theme">
          <svg class="theme-toggle__moon" width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M21 12.79A9 9 0 1 1 11.21 3 7 7 0 0 0 21 12.79z"/></svg>
          <svg class="theme-toggle__sun" width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><circle cx="12" cy="12" r="4.2"/><path d="M12 2v2.2M12 19.8V22M4.2 4.2l1.6 1.6M18.2 18.2l1.6 1.6M2 12h2.2M19.8 12H22M4.2 19.8l1.6-1.6M18.2 5.8l1.6-1.6"/></svg>
        </button>
      </nav>
    </div>
  </header>

  <main id="main" tabindex="-1">
${body}
  </main>

  <!-- footer:start -->
  <footer class="site-footer" role="contentinfo">
    <div class="container site-footer__inner">
      <div class="site-footer__brand">
        <a class="brand" href="/" aria-label="From Little Onward, home"><img class="sunrise" src="/assets/flo/signature-color.svg" alt="" width="294" height="46"><img class="sunrise-inverse" src="/assets/flo/signature-dark.svg" alt="" width="294" height="46"></a>
        <p class="site-footer__line">Every grown-up starts little.</p>
        <p class="site-footer__tag">Child development classes and free tools for anyone raising a child from birth to five.</p>
        <p class="site-footer__note">Up with a baby at 3 a.m.? <a href="/tools/right-now">Start here</a>.</p>
        <p class="site-footer__note site-footer__cat" hidden>There&rsquo;s a cat hiding on this page. See who spots it first, you or your child.</p>
      </div>
      <nav class="site-footer__nav" aria-label="Footer">
        <div>
          <h2 class="site-footer__heading">Classes</h2>
          <ul class="footer-list">
            <li><a href="/classes/birth-to-12-months">Birth to 12 months</a></li>
            <li><a href="/classes/toddlerhood">Toddler years</a></li>
            <li><a href="/classes/preschool">Preschool years</a></li>
            <li><a href="/classes/family-systems">The whole family</a></li>
            <li><a href="/pricing">Pricing</a></li>
          </ul>
        </div>
        <div>
          <h2 class="site-footer__heading">Tools</h2>
          <ul class="footer-list">
            <li><a href="/tools/right-now">It&rsquo;s hard right now</a></li>
            <li><a href="/tools/ask-the-research">Ask the research</a></li>
            <li><a href="/milestones">Milestone tracker</a></li>
            <li><a href="/claims/">Claims library</a></li>
            <li><a href="/tools/communication-snapshot">Communication snapshot</a></li>
            <li><a href="/nsc">Tallykin, for counting</a></li>
            <li><a href="/tools/">All tools and guides</a></li>
          </ul>
        </div>
        <div>
          <h2 class="site-footer__heading">About</h2>
          <ul class="footer-list">
            <li><a href="/about/">Our approach</a></li>
            <li><a href="/articles/">Articles</a></li>
            <li><a href="/faq/">FAQ</a></li>
            <li><a href="/programs/">For programs</a></li>
            <li><a href="/contact/">Contact</a></li>
          </ul>
        </div>
        <div>
          <h2 class="site-footer__heading">Elsewhere</h2>
          <ul class="footer-list">
            <li><a href="${INSTAGRAM_URL}" target="_blank" rel="noopener noreferrer">Instagram</a></li>
            <li><a href="/arcade/">Arcade games</a></li>
          </ul>
        </div>
      </nav>
    </div>
    <div class="night" aria-hidden="true"><i class="night__window"></i></div>
    <div class="container site-footer__close">
      <div class="footer-bottom">
        <p>&copy; <span data-year>2026</span> From Little Onward</p>
        <p class="footer-legal"><a href="/privacy/">Privacy</a> <a href="/terms/">Terms of use</a> <a href="/terms-of-sale/">Terms of sale</a></p>
        <p>Educational content only. Not medical or psychological advice.</p>
      </div>
    </div>
  </footer>
<!-- footer:end -->

  <script src="/assets/js/chrome.js?v=5f3c40687c"></script>

  <script src="/assets/js/main.js?v=eb1605be76" defer></script>
  <script src="/assets/js/home.js?v=a6b13d1096" defer></script>
  <script defer src="/_vercel/insights/script.js"></script>
</body>
</html>
`;
}

// The method, said once. The hub sets it open beside the key to both scales; a claim page folds
// it into a closed question, since the scales in its grade panel already carry the legend.
const METHOD_P = [
  `Every claim is graded on two independent axes. <strong>What the research says</strong> (evidence strength) asks: how good is the research behind the claim as parents state it, and does it point for or against? Randomized trials and meta-analyses outrank single observational studies, which outrank expert opinion. <strong>How settled it is</strong> (consensus) asks a different question: how much do researchers agree? A claim can rest on limited evidence while researchers still broadly agree, and both facts belong on the label.`,
  `Every empirical statement in a summary is tied to the sources listed on its page, and an automated check enforces the honesty rules: claims below strong evidence cannot use proof-language, and claims with limited or insufficient evidence must say so in plain words. The check runs on every update to this site, and a summary that overclaims doesn’t get published.`,
  `The grades are educational summaries of published research, not medical advice, and they can change; each page shows when it was last reviewed.`,
];
const METHOD_TITLE = "How claims get graded";

// One obvious next step on the three health and safety claims, set above Sources. The sentence is
// each page's own, quoted from its summary; the link is a trusted resource the site already links
// elsewhere (tools/whats-typical-by-stage, tools/activity-library). Nothing here is new guidance.
const HC = "https://www.healthychildren.org/English/";
const NEXT_STEP = {
  "teething-fever": {
    h: "If your baby has a fever",
    p: "The American Academy of Pediatrics explains when to call your child’s doctor about a fever.",
    href: `${HC}health-issues/conditions/fever/pages/When-to-Call-the-Pediatrician.aspx`,
    link: "HealthyChildren.org: Fever, when to call the pediatrician",
  },
  "baby-led-weaning": {
    h: "Whichever way you feed",
    p: "Safe preparation matters whichever way you feed.",
    href: `${HC}health-issues/injuries-emergencies/Pages/Choking-Prevention.aspx`,
    link: "HealthyChildren.org: Choking prevention for babies and children",
  },
  "baby-walkers": {
    h: "If a walker is already at home",
    p: "The American Academy of Pediatrics explains the risks of wheeled walkers and lists safer alternatives.",
    href: `${HC}safety-prevention/at-home/Pages/Baby-Walkers-A-Dangerous-Choice.aspx`,
    link: "HealthyChildren.org: Baby walker safety and alternatives",
  },
};

// What each claim page is called in search results and browser tabs: the claim as the question a
// parent types. Google shows about 60 letters of a title, and most claims word for word run past
// that. The claim itself stays the page's heading.
const SEARCH_TITLES = {
  "bilingual-confusion": "Will two languages confuse my baby?",
  "baby-walkers": "Do baby walkers help babies walk sooner?",
  "tummy-time": "Does tummy time really matter?",
  "screen-time-language": "Does screen time harm toddler language?",
  "pacifiers-speech": "Do pacifiers delay speech?",
  "talking-to-baby": "Does talking to my baby build language?",
  "teething-fever": "Does teething cause fevers?",
  "baby-led-weaning": "Is baby-led weaning better than purées?",
  "shared-reading": "Does reading to toddlers build language?",
};

// The search description: the grade, then the verdict. Google shows about 155 letters, so where the
// two together run longer the verdict goes alone, and its last words are not cut off.
const searchDescription = (c) => {
  const graded = `${a.strength_labels[c.grade_strength]}, ${a.consensus_labels[c.grade_consensus].toLowerCase()}: ${c.verdict_label}`;
  return graded.length <= 155 ? graded : c.verdict_label;
};

function claimPage(c) {
  const jsonld = {
    "@context": "https://schema.org",
    "@type": "Article",
    headline: c.claim_text,
    description: c.verdict_label,
    inLanguage: "en",
    isAccessibleForFree: true,
    author: { "@type": "Person", name: "Matthew McArthur", jobTitle: "Child Development Specialist", url: `${ORIGIN}/about` },
    publisher: { "@type": "Organization", name: "From Little Onward", url: ORIGIN },
    mainEntityOfPage: `${ORIGIN}/claims/${c.slug}`,
  };
  const item = claimItem(c);
  const firstAge = STAGE[item.ages[0]];

  // Keep going: the practice tools the artifact names (launched and on topic), then graded claims
  // that belong with this one, then the claim's first period on Explore. Four rows at most.
  const tools = relatedTools(c).slice(0, 2);
  const claims = relatedClaims(c, Math.max(1, 3 - tools.length));
  const rows = [
    ...tools.map((t) => nextRow(t, txt(TOOL_NAME[t] || t.split("/").pop().replace(/-/g, " ")), TOOL_LINE[t] ? txt(TOOL_LINE[t]) : "", esc(typeLabel(t)))),
    ...claims.map((o) => nextRow(`/claims/${o.slug}`, `&ldquo;${txt(o.claim_text)}&rdquo;`, txt(o.verdict_label), `Graded claim: ${esc(lower(a.strength_labels[o.grade_strength]))}`)),
    ...(firstAge ? [nextRow(`/explore/${firstAge.slug}`, `${esc(firstAge.years)}: ${txt(firstAge.name)}`, txt(firstAge.summary), "Explore by age")] : []),
  ];

  const close = CLASS_CLOSE[firstAge && firstAge.class];
  const paras = paragraphs(c.summary_public);
  const ask = `/tools/ask-the-research?q=${encodeURIComponent(c.claim_text)}`;
  const n = c.sources.length;

  const body = `    <section class="cl-title on-hill">
      <div class="hb-container cl-title__grid">
        <div data-rise>
          <h1 class="hb-display">&ldquo;${whole(txt(c.claim_text))}&rdquo;</h1>
          <p class="cl-meta">From the <a href="/claims/">claims library</a>. Reviewed <time datetime="${esc(c.last_reviewed)}">${esc(longDate(c.last_reviewed))}</time>.</p>
        </div>
        <aside class="cl-grade patch" aria-label="The grade" data-rise style="--i:1">
          <p class="cl-verdict-label">The short answer</p>
          <p class="cl-verdict">${txt(c.verdict_label)}</p>
          <div class="cl-scales">
${scale(AXIS_STRENGTH, STRENGTH_SCALE, a.strength_labels, c.grade_strength)}
${scale(AXIS_CONSENSUS, CONSENSUS_SCALE, a.consensus_labels, c.grade_consensus)}
          </div>
          <p class="cl-grade__src"><a href="#sources">${n} source${n === 1 ? "" : "s"}</a></p>
        </aside>
      </div>
${hill(ON_THE_HILL[c.slug], { at: "mailbox" })}    </section>
    <section class="cl-body">
      <div class="hb-container cl-narrow hb-read">
        <nav class="hb-toc cl-toc" data-toc aria-label="On this page">
          <details class="hb-toc__fold">
            <summary>On this page</summary>
            <ol class="hb-toc__list">
              <li><a href="#evidence">The evidence</a></li>
              <li><a href="#sources">Sources</a></li>
              <li><a href="#how-claims-get-graded">${METHOD_TITLE}</a></li>
            </ol>
          </details>
        </nav>
        <div class="hb-read__text">
        <div class="cl-text" id="evidence">
          <h2 class="sr-only" id="evidence-h">The evidence</h2>
${paras.map((p, i) => `          <p class="cl-summary${i === 0 && paras.length > 1 ? " cl-summary--lead" : ""}">${txt(p).replace(/(\d)([CF])\b/g, "$1\u00b0$2")}</p>`).join("\n")}
        </div>
        <div class="hb-actions cl-ask">
          <a class="hb-btn" href="${esc(ask)}">Ask about this</a>
          <a class="hb-btn hb-btn--quiet" href="/claims/">All graded claims</a>
        </div>
${NEXT_STEP[c.slug] ? `        <aside class="cl-step" aria-labelledby="step-h">
          <h2 id="step-h">${NEXT_STEP[c.slug].h}</h2>
          <p>${txt(NEXT_STEP[c.slug].p)}${NEXT_STEP[c.slug].href ? ` <a href="${NEXT_STEP[c.slug].href}" target="_blank" rel="noopener noreferrer">${esc(NEXT_STEP[c.slug].link)}</a>` : ""}</p>
        </aside>
` : ""}        <section class="cl-sources" id="sources" aria-labelledby="sources-h">
          <h2 id="sources-h">Sources</h2>
          <ol>
${c.sources.map((s) => `            <li><p class="cl-src__role">${txt(s.role)}</p><p class="cl-src__cite">${cite(s)}</p></li>`).join("\n")}
          </ol>
        </section>
        <div class="qa cl-method-q">
          <details id="how-claims-get-graded">
            <summary>${METHOD_TITLE}</summary>
${METHOD_P.map((p) => `            <p>${p}</p>`).join("\n")}
          </details>
        </div>
        <p class="cl-note">This page summarizes published research for educational purposes. It is not medical advice, and it is not a recommendation for or against any practice for your specific child; those calls belong with you and your child&rsquo;s clinician.</p>
        </div>
      </div>
    </section>
    <section class="hb-section--tight cl-next" aria-labelledby="next-h">
      <div class="hb-container">
        <div class="hb-next hb-next--split" data-rise>
          <h2 class="hb-next__title" id="next-h">Keep going</h2>
          <ul class="hb-next__list">
${rows.join("\n")}
          </ul>
        </div>
      </div>
    </section>${close ? `
    <section class="hub-sec hub-close" aria-labelledby="close-heading">
      <div class="hb-container">
        <div data-rise>
          <h2 class="hb-display" id="close-heading">${close.h}</h2>
          <p>${close.p}</p>
        </div>
        <div class="hub-close__act" data-rise style="--i:1">
          <a class="hb-btn hb-btn--paper" href="${esc(firstAge.class)}">${close.btn}</a>
        </div>
      </div>
    </section>` : ""}`;
  return shell({
    title: SEARCH_TITLES[c.slug] ?? `${c.claim_text.replace(/\.$/, "")} (graded)`,
    description: searchDescription(c),
    canonicalPath: `/claims/${c.slug}`,
    extraHead: `  <script type="application/ld+json">${JSON.stringify(jsonld)}</script>\n`,
    body,
  });
}

function hubPage() {
  // The claims sorted for the reader: what holds up first, what the evidence contradicts last.
  const order = [...STRENGTH_SCALE].reverse().filter((s) => a.claims.some((c) => c.grade_strength === s));
  const count = (s) => a.claims.filter((c) => c.grade_strength === s).length;
  const plural = (k) => `${k} claim${k === 1 ? "" : "s"}`;
  const groups = order.map((s) => {
    const rows = a.claims.filter((c) => c.grade_strength === s).map((c) => `            <div class="row row--link">
              <div>
                <h3 class="row__name"><a href="/claims/${esc(c.slug)}">&ldquo;${whole(txt(c.claim_text))}&rdquo;</a></h3>
                <p class="row__meta">${esc(a.consensus_labels[c.grade_consensus])}</p>
              </div>
              <p class="row__desc">${txt(c.verdict_label)}</p>
            </div>`).join("\n");
    return `        <section class="cl-group" id="${s}" aria-labelledby="${s}-h">
          <div class="cl-group__head" data-rise>
            <h2 id="${s}-h">${esc(a.strength_labels[s])}</h2>
            <p class="cl-group__meta">${plural(count(s))}</p>
          </div>
          <div class="rows" data-rise style="--i:1">
${rows}
          </div>
        </section>`;
  }).join("\n");
  const glance = order.map((s) => `            <li><a href="#${s}"><span class="cl-glance__name">${esc(a.strength_labels[s])}</span> <span class="cl-glance__n">${count(s)}</span></a></li>`).join("\n");

  const body = `    <section class="hub-title on-hill">
      <div class="hb-container hub-title__grid">
        <div data-rise>
          <h1 class="hb-display">Parenting claims, graded</h1>
          <p class="hb-lead">The internet states every parenting claim with the same confidence. The research doesn&rsquo;t. Here, each claim is worded the way a parent would say it, then graded on two things: how strong the evidence is, and how much researchers agree.</p>
          <p class="hub-title__fine">${a.claims.length} claims so far, all free to read.</p>
        </div>
        <nav class="cl-glance patch" aria-labelledby="glance-h" data-rise style="--i:1">
          <h2 class="cl-glance__title" id="glance-h">By evidence strength</h2>
          <ol class="cl-glance__list">
${glance}
          </ol>
          <p class="cl-glance__more"><a href="#${METHOD_TITLE.toLowerCase().replace(/\s+/g, "-")}">${METHOD_TITLE}</a></p>
        </nav>
      </div>
${hill("point", { at: "mailbox" })}    </section>
    <div class="cl-body cl-body--hub">
      <div class="hb-container">
${groups}
      </div>
    </div>
    <section class="hub-sec hub-sec--mist cl-method-sec wash wash--night" id="${METHOD_TITLE.toLowerCase().replace(/\s+/g, "-")}" aria-labelledby="method-h">
      <div class="hb-container hub-split">
        <div class="hub-split__head" data-rise>
          <h2 id="method-h">${METHOD_TITLE}</h2>
          <p>Every claim gets the same two questions, and the same rules.</p>
        </div>
        <div class="cl-method" data-rise style="--i:1">
          <p>${METHOD_P[0]}</p>
          <figure class="cl-key" aria-labelledby="key-cap">
${key(AXIS_STRENGTH, STRENGTH_SCALE, a.strength_labels)}
${key(AXIS_CONSENSUS, CONSENSUS_SCALE, a.consensus_labels)}
            <figcaption id="key-cap">The two scales, from evidence against to strong evidence and from a fringe position to scientific consensus. Each claim page fills in its own step on both. The lowest step on the first scale means the research points against the claim, not that the research is weak.</figcaption>
          </figure>
${METHOD_P.slice(1).map((p) => `          <p>${p}</p>`).join("\n")}
          <p class="cl-note">Educational summaries of published research, not medical advice. Grades reflect the cited literature at the review date shown on each page.</p>
        </div>
      </div>
    </section>
    <section class="hub-sec hub-close" aria-labelledby="close-heading">
      <div class="hb-container">
        <div data-rise>
          <h2 class="hb-display" id="close-heading">Heard a claim that isn&rsquo;t here yet?</h2>
          <p>Try Ask the research. It answers parenting questions from a research library.</p>
        </div>
        <div class="hub-close__act" data-rise style="--i:1">
          <a class="hb-btn hb-btn--paper" href="/tools/ask-the-research">Ask the research</a>
          <a class="hb-btn hb-btn--quiet" href="/classes/">Browse the classes</a>
        </div>
      </div>
    </section>`;
  return shell({
    title: "Parenting claims, graded",
    description: "Things parents hear all the time, graded on how strong the evidence is and how much researchers agree. Every page lists its sources.",
    canonicalPath: "/claims/",
    body,
  });
}

if (!existsSync(OUT)) mkdirSync(OUT, { recursive: true });

const files = [["index.html", hubPage()], ...a.claims.map((c) => [`${c.slug}.html`, claimPage(c)])];
let drift = 0;
for (const [name, html] of files) {
  const path = join(OUT, name);
  if (CHECK) {
    const current = existsSync(path) ? readFileSync(path, "utf8") : "";
    if (current !== html) { console.error(`✗ drift: claims/${name}`); drift++; }
  } else {
    writeFileSync(path, html);
    console.log(`  ✓ claims/${name}`);
  }
}
if (CHECK) {
  console.log(drift ? `FAILED (${drift} drifted)` : `✓ claims pages match the artifact (${files.length} files)`);
  process.exit(drift ? 1 : 0);
}
console.log(`\nClaims pages: ${files.length} written from artifact v${a.version}.`);
