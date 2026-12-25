#!/usr/bin/env node
// Generates a distinct, on-brand 1200x630 social/OG card per article and wires
// og:image / twitter:image to it. Cards are rendered with headless Chrome (no
// npm deps); the committed PNGs are what ship, so other machines/CI need nothing.
//
//   node scripts/build-og-cards.mjs
//
// Design intent: the homepage's sharing card without the picture. Cream ground,
// the sunrise signature, a Lora title, and the sun coming up in the corner.
// Fonts and marks are the site's own files in assets/flo, so nothing is fetched.

import { readFileSync, writeFileSync, readdirSync, mkdirSync, existsSync } from "node:fs";
import { execFileSync } from "node:child_process";
import { fileURLToPath, pathToFileURL } from "node:url";
import { dirname, join } from "node:path";
import { tmpdir } from "node:os";
import { SITE_ORIGIN } from "./site.mjs";

const ROOT = join(dirname(fileURLToPath(import.meta.url)), "..");
const OUT_DIR = join(ROOT, "assets", "img", "og");
const AUTHOR = "Matthew McArthur · Child Development Specialist";

const CHROME_CANDIDATES = [
  process.env.CHROME_BIN,
  "/Applications/Google Chrome.app/Contents/MacOS/Google Chrome",
  "/Applications/Chromium.app/Contents/MacOS/Chromium",
  "/usr/bin/google-chrome",
  "/usr/bin/chromium",
  "/usr/bin/chromium-browser",
].filter(Boolean);
const chrome = CHROME_CANDIDATES.find((p) => existsSync(p));
if (!chrome) {
  console.error("No Chrome/Chromium found. Set CHROME_BIN to a Chrome binary.");
  process.exit(1);
}

const ENTITIES = {
  "&quot;": '"', "&#34;": '"', "&apos;": "'", "&#39;": "'", "&amp;": "&",
  "&mdash;": "—", "&ndash;": "–", "&rsquo;": "’", "&lsquo;": "‘",
  "&ldquo;": "“", "&rdquo;": "”", "&hellip;": "…", "&nbsp;": " ",
};
const decode = (s) => (s || "").replace(/&[a-z#0-9]+;/gi, (m) => ENTITIES[m] ?? m).trim();
const esc = (s) =>
  s.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;");
const pick = (html, re) => (html.match(re) || [])[1] || null;

const flo = (f) => pathToFileURL(join(ROOT, "assets", "flo", f)).href;
// Page titles carry straight quotes; on a card they are set as type.
const curl = (t) => t.replace(/(^|[\s(\[])'/g, "$1\u2018").replace(/'/g, "\u2019").replace(/(^|[\s(\[])"/g, "$1\u201c").replace(/"/g, "\u201d");

function cardHtml({ title, kicker }) {
  // Size the title down as it gets longer so long headlines still fit 3-4 lines.
  const len = title.length;
  const titleSize = len > 78 ? 60 : len > 56 ? 66 : len > 34 ? 76 : 88;
  return `<!doctype html><html><head><meta charset="utf-8">
<style>
  @font-face { font-family:Lora; src:url(${flo("Lora_400Regular.woff2")}) format("woff2"); }
  @font-face { font-family:DM; src:url(${flo("DMSans_400Regular.woff2")}) format("woff2"); }
  @font-face { font-family:DM; font-weight:700; src:url(${flo("DMSans_700Bold.woff2")}) format("woff2"); }
  * { margin:0; padding:0; box-sizing:border-box; }
  html,body { width:1200px; height:630px; }
  body { position:relative; overflow:hidden; padding:62px 68px 60px; background:#fffbf3; color:#123f3b;
    display:flex; flex-direction:column; justify-content:space-between; font-family:DM,sans-serif; }
  .sign { display:block; width:344px; height:auto; }
  .kicker { margin-top:52px; font-size:25px; font-weight:700; color:#316e59; }
  .title { margin-top:14px; padding-bottom:.24em; max-width:18.5em; font:400 ${titleSize}px/1.13 Lora,Georgia,serif; letter-spacing:-.018em; text-wrap:balance;
    display:-webkit-box; -webkit-line-clamp:4; -webkit-box-orient:vertical; overflow:hidden; }
  .author { font-size:24px; color:#405951; }
  .sun { position:absolute; right:-26px; bottom:-74px; width:410px; height:auto; }
</style></head>
<body>
  <svg class="sun" viewBox="0 0 56 50" aria-hidden="true"><path fill="#e9ac45" d="M11 35a17 17 0 0 1 34 0Z"/><g stroke="#cc8329" fill="none" stroke-width="2.4" stroke-linecap="round"><path d="M28 12l.6-9M17 14l-3-6m25 6 4-7M9 22l-6-4m44 5 6-4"/></g><path fill="#427464" d="M1 33Q27 30 48 42C29 52 12 46 1 33"/><path fill="#205851" d="M19 46Q37 28 55 32Q43 51 19 46"/></svg>
  <div>
    <img class="sign" src="${flo("signature-color.svg")}" alt="">
    <div class="kicker">${esc(kicker)}</div>
    <div class="title">${esc(curl(title))}</div>
  </div>
  <div class="author">${esc(AUTHOR)}</div>
</body></html>`;
}

function render(html, outPng) {
  const tmp = join(tmpdir(), `og-${Math.abs(hash(outPng))}.html`);
  writeFileSync(tmp, html);
  execFileSync(
    chrome,
    [
      "--headless",
      "--disable-gpu",
      "--hide-scrollbars",
      "--force-device-scale-factor=1",
      "--window-size=1200,630",
      "--virtual-time-budget=2500", // let the fonts load before capture
      `--screenshot=${outPng}`,
      `file://${tmp}`,
    ],
    { stdio: "ignore" },
  );
}
// tiny deterministic hash so temp filenames don't need Math.random
function hash(s) {
  let h = 0;
  for (let i = 0; i < s.length; i++) h = (h * 31 + s.charCodeAt(i)) | 0;
  return h;
}

function wireMeta(html, cardUrl, alt) {
  let out = html;
  const abs = `${SITE_ORIGIN}${cardUrl}`;
  // Drop any dimension/alt tags we previously added so re-runs stay clean.
  out = out.replace(/\s*<meta\s+property="og:image:(?:width|height|alt)"[^>]*>/gi, "");
  const dims =
    `\n  <meta property="og:image:width" content="1200" />` +
    `\n  <meta property="og:image:height" content="630" />` +
    `\n  <meta property="og:image:alt" content="${alt.replace(/"/g, "&quot;")}" />`;
  if (/property="og:image"/.test(out)) {
    out = out.replace(/(<meta\s+property="og:image"\s+content=")[^"]*(")\s*\/?>/i, `$1${abs}$2 />${dims}`);
  } else {
    out = out.replace(/<\/head>/i, `  <meta property="og:image" content="${abs}" />${dims}\n</head>`);
  }
  if (/name="twitter:image"/.test(out)) {
    out = out.replace(/(<meta\s+name="twitter:image"\s+content=")[^"]*(")/i, `$1${abs}$2`);
  } else if (/name="twitter:card"/.test(out)) {
    out = out.replace(
      /(<meta\s+name="twitter:card"[^>]*>)/i,
      `$1\n  <meta name="twitter:image" content="${abs}" />`,
    );
  }
  return out;
}

if (!existsSync(OUT_DIR)) mkdirSync(OUT_DIR, { recursive: true });

// Optional positional slugs limit the run (e.g. `node scripts/build-og-cards.mjs
// communication-snapshot`) so adding one page doesn't re-render every committed PNG.
const requested = process.argv.slice(2).filter((a) => !a.startsWith("-"));
const wants = (slug) => requested.length === 0 || requested.includes(slug);

// A card carries the page's own name, as it is shared; the <title> may be a shorter one for search results.
const shareTitle = (html) =>
  decode(pick(html, /<meta\s+property="og:title"\s+content="([^"]*)"/i) || pick(html, /<title>([^<]*)<\/title>/i) || "");

const dir = join(ROOT, "articles");
const files = readdirSync(dir).filter((f) => f.endsWith(".html") && f !== "index.html");
let made = 0;
for (const file of files) {
  if (!wants(file.replace(/\.html$/, ""))) continue;
  const path = join(dir, file);
  const html = readFileSync(path, "utf8");
  const rawTitle = shareTitle(html);
  const title = rawTitle.replace(/\s*[-–—|]\s*From Little Onward\s*$/i, "").trim();
  const kicker = decode(pick(html, /<p class="article-kicker"[^>]*>([^<]*)<\/p>/i) || "Research, explained");
  const slug = file.replace(/\.html$/, "");
  const outPng = join(OUT_DIR, `${slug}.png`);

  render(cardHtml({ title, kicker }), outPng);
  const cardUrl = `/assets/img/og/${slug}.png`;
  const next = wireMeta(html, cardUrl, `From Little Onward | ${title}`);
  if (next !== html) writeFileSync(path, next);
  made++;
  console.log(`  ✓ ${slug}.png — [${kicker}] ${title}`);
}

// Tool pages carry their own cards too; they use an explicit list because their
// markup has no article-kicker (the kicker here is authored per page).
const TOOL_PAGES = [
  { rel: "tools/communication-snapshot.html", kicker: "Free parent tool · 6–36 months" },
  { rel: "tools/milestone-navigator.html", kicker: "Free parent tool · Birth to 5" },
  { rel: "tools/activity-library.html", kicker: "Free parent tool · Birth to 3" },
  { rel: "tools/reading-prompt-cards.html", kicker: "Free parent tool · Any book" },
  // Claims pages are generated by scripts/build-claims.mjs, which already
  // points them at this card; render only (wireMeta would create drift).
  { rel: "claims/index.html", slug: "claims-library", kicker: "Free · Evidence-graded", renderOnly: true },
];
for (const t of TOOL_PAGES) {
  const slug = t.slug || t.rel.split("/").pop().replace(/\.html$/, "");
  if (!wants(slug)) continue;
  const path = join(ROOT, t.rel);
  if (!existsSync(path)) continue;
  const html = readFileSync(path, "utf8");
  const rawTitle = shareTitle(html);
  const title = rawTitle.replace(/\s*[-–—|]\s*From Little Onward\s*$/i, "").trim();
  const outPng = join(OUT_DIR, `${slug}.png`);
  render(cardHtml({ title, kicker: t.kicker }), outPng);
  if (!t.renderOnly) {
    const cardUrl = `/assets/img/og/${slug}.png`;
    const next = wireMeta(html, cardUrl, `From Little Onward | ${title}`);
    if (next !== html) writeFileSync(path, next);
  }
  made++;
  console.log(`  ✓ ${slug}.png — [${t.kicker}] ${title}`);
}
console.log(`\nOG cards: ${made} rendered → assets/img/og/, meta wired.`);
