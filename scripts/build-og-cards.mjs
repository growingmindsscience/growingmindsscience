#!/usr/bin/env node
// Paints the picture a shared link shows (1200x630): the page's own title over the page's own spot on the
// hill, with the family standing there. The site card is for pages without one of their own.
//
//   node scripts/build-og-cards.mjs               every card
//   node scripts/build-og-cards.mjs toddler-no    just these
//
// Hand-written pages get their og:image and twitter:image pointed at their card; build-claims.mjs and
// build-explore.mjs name theirs themselves, so run those first. Rendered with headless Chrome from the site's
// own files, so nothing is fetched; the committed JPEGs are what ship.

import { readFileSync, writeFileSync, readdirSync, existsSync, mkdtempSync, rmSync } from "node:fs";
import { execFile } from "node:child_process";
import { promisify } from "node:util";
import { fileURLToPath, pathToFileURL } from "node:url";
import { dirname, join } from "node:path";
import { tmpdir } from "node:os";
import { SITE_ORIGIN, esc } from "./site.mjs";

const ROOT = join(dirname(fileURLToPath(import.meta.url)), "..");
const BY = "Matthew McArthur, child development specialist";
const run = promisify(execFile);

const chrome = [
  process.env.CHROME_BIN,
  "/Applications/Google Chrome.app/Contents/MacOS/Google Chrome",
  "/Applications/Chromium.app/Contents/MacOS/Chromium",
  "/usr/bin/google-chrome",
  "/usr/bin/chromium",
  "/usr/bin/chromium-browser",
].filter(Boolean).find((p) => existsSync(p));
if (!chrome) {
  console.error("No Chrome/Chromium found. Set CHROME_BIN to a Chrome binary.");
  process.exit(1);
}

const pages = (dir) => readdirSync(join(ROOT, dir)).filter((f) => f.endsWith(".html") && f !== "index.html").map((f) => `${dir}/${f}`);

// A card is its page's title, family and place. `who` and `at` are only for pages whose hill has neither.
const CARDS = [
  { slug: "site-brand", title: "Every parent deserves to understand child development.", who: "point", at: "house" },
  { slug: "articles", page: "articles/index.html", title: "Articles on child development" },
  { slug: "tools", page: "tools/index.html", title: "Free guides and tools" },
  { slug: "milestones", page: "milestones.html" },
  { slug: "lens-leaving-the-playground", page: "lens/leaving-the-playground.html" },
  { slug: "classes", page: "classes/index.html", title: "Online parenting classes" },
  { slug: "class-birth-to-12-months", page: "classes/birth-to-12-months.html", who: "wave", at: "house" },
  { slug: "class-toddlerhood", page: "classes/toddlerhood.html", who: "point", at: "house" },
  { slug: "class-preschool", page: "classes/preschool.html", who: "story", at: "house" },
  { slug: "class-family-systems", page: "classes/family-systems.html", who: "walk", at: "house" },
  { slug: "explore", page: "explore/index.html", who: "walk" },
  { slug: "explore-birth-to-1", page: "explore/birth-to-1.html", who: "reach", at: "swing", generated: true },
  { slug: "explore-1-to-2", page: "explore/1-to-2.html", who: "point", at: "swing", generated: true },
  { slug: "explore-2-to-3", page: "explore/2-to-3.html", who: "wait", at: "swing", generated: true },
  { slug: "explore-3-to-4", page: "explore/3-to-4.html", who: "story", at: "swing", generated: true },
  { slug: "explore-4-to-5", page: "explore/4-to-5.html", who: "listen", at: "swing", generated: true },
  { slug: "claims-library", page: "claims/index.html", generated: true },
  { slug: "right-now", page: "tools/right-now.html", who: "comfort", at: "house", night: true },
  ...pages("claims").map((page) => ({ slug: `claim-${page.slice(7, -5)}`, page, generated: true })),
  ...pages("articles").map((page) => ({ slug: page.slice(9, -5), page })),
  ...pages("tools").filter((page) => !/right-now|ask-the-research/.test(page)).map((page) => ({ slug: page.slice(6, -5), page })),
];

const decode = (s) => s.replace(/&(amp|quot|#39|rsquo|lsquo|ldquo|rdquo|nbsp);/g, (m, e) => ({ amp: "&", quot: '"', "#39": "'", rsquo: "’", lsquo: "‘", ldquo: "“", rdquo: "”", nbsp: " " })[e]);
// Page titles carry straight quotes; on a card they are set as type.
const curl = (t) => t.replace(/(^|[\s(\[])'/g, "$1‘").replace(/'/g, "’").replace(/(^|[\s(\[])"/g, "$1“").replace(/"/g, "”");
const flo = (f) => pathToFileURL(join(ROOT, "assets", "flo", f)).href;

function card({ page, title, who, at, night }) {
  const html = page ? readFileSync(join(ROOT, page), "utf8") : "";
  title ??= decode(html.match(/property="og:title" content="([^"]*)"/)[1]).replace(/ \| From Little Onward$/, "");
  who ??= html.match(/\/flo\/hill\/(\w+)\.webp/)[1];
  at ??= (html.match(/class="horizon[^"]*horizon--(swing|mailbox)/) || [, "house"])[1];
  // "The cliff at three: what happens when…" and "Foundations, birth to 1" are a title and a line under it.
  const [, head, sub] = title.match(/^(.+?)(?:: |, (?=(?:birth|\d) to \d$))(.+)$/) || [, title, ""];
  // At the mailbox the family stands nearer the middle, so the small house at the end of the path is in the picture.
  const place = { house: [0, 214], swing: [64, 214], mailbox: [222, 486] }[at];
  return `<!doctype html><meta charset="utf-8"><style>
  @font-face{font-family:Lora;src:url(${flo("Lora_400Regular.woff2")})}
  @font-face{font-family:DM;src:url(${flo("DMSans_400Regular.woff2")})}
  *{margin:0;box-sizing:border-box}
  body{position:relative;width:1200px;height:630px;overflow:hidden;padding:46px 60px;font:25px/1.3 DM;${night ? "background:#142522;color:#fffaf0" : "background:#fff;color:#123f3b"}}
  .hill{position:absolute;inset:auto 0 0;height:379px;background:url(${flo(`world/${at}${night ? "-dark" : ""}.webp`)}) calc(50% - ${place[0]}px) 0/3082px 379px}
  .who{position:absolute;bottom:42px;left:${place[1]}px;height:${who === "walk" ? 284 : 262}px;transform:translateX(-50%)}
  .top{position:relative;display:flex;justify-content:space-between;align-items:center}
  .top img{width:330px}
  h1{position:relative;margin-top:26px;max-width:1060px;font:400 92px/1.1 Lora;letter-spacing:-.02em;text-wrap:balance}
  p{position:relative;margin-top:10px;font:32px/1.25 DM}
  </style><div class="hill"></div><img class="who" src="${flo(`hill/${who}.webp`)}">
  <div class="top"><img src="${flo(night ? "signature-dark.svg" : "signature-color.svg")}"><span>${BY}</span></div>
  <h1>${esc(curl(head))}</h1>${sub ? `<p>${esc(curl(sub[0].toUpperCase() + sub.slice(1)))}</p>` : ""}
  <script>document.fonts.ready.then(() => { // as large as fits on one line, else two smaller lines, clear of the family's heads
    const h = document.querySelector("h1");
    for (const [size, lines] of [[92, 1], [84, 1], [76, 1], [74, 2], [64, 2]]) {
      h.style.fontSize = size + "px";
      if (h.offsetHeight < size * 1.1 * (lines + .5)) break;
    }
  })</script>`;
}

function wire(html, slug, alt) {
  const url = `${SITE_ORIGIN}/assets/img/og/${slug}.jpg`;
  return html
    .replace(/\s*<meta property="og:image:(?:width|height|alt)"[^>]*>/g, "")
    .replace(/<meta property="og:image" content="[^"]*" ?\/>/, `<meta property="og:image" content="${url}" />
  <meta property="og:image:width" content="1200" />
  <meta property="og:image:height" content="630" />
  <meta property="og:image:alt" content="${esc(alt)}" />`)
    .replace(/(<meta name="twitter:image" content=")[^"]*"/, `$1${url}"`);
}

const asked = process.argv.slice(2);
const queue = CARDS.filter((c) => !asked.length || asked.includes(c.slug));
const dir = mkdtempSync(join(tmpdir(), "og-"));
async function worker(n) {
  for (let c; (c = queue.shift()); ) {
    const html = card(c), source = join(dir, `${n}.html`);
    writeFileSync(source, html);
    await run(chrome, [
      "--headless=new", "--no-sandbox", "--disable-gpu", "--hide-scrollbars", "--allow-file-access-from-files", `--user-data-dir=${join(dir, `chrome-${n}`)}`,
      "--force-device-scale-factor=1", "--window-size=1200,630", "--virtual-time-budget=2500",
      `--screenshot=${join(ROOT, "assets/img/og", `${c.slug}.jpg`)}`, pathToFileURL(source).href,
    ]);
    const title = decode(html.match(/<h1>(.*?)<\/h1>/)[1]);
    if (c.page && !c.generated) {
      const file = join(ROOT, c.page), was = readFileSync(file, "utf8"), now = wire(was, c.slug, `${title.replace(/([”"]?)$/, ".$1")} A painted hill with a family on it.`);
      if (now !== was) writeFileSync(file, now);
    }
    console.log(`  ${c.slug}: ${title}`);
  }
}
await Promise.all([1, 2, 3].map(worker));
rmSync(dir, { recursive: true, force: true });
