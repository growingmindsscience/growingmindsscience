#!/usr/bin/env node
// Renders the site-wide social/OG card (1200x630): the sunrise signature, the
// homepage's headline and its first picture. Pages without a card of their own
// point og:image / twitter:image at assets/flo/site-brand.png. The same picture is
// written to assets/img/og/site-brand.png, the address older shared links use.
// Rendered with headless Chrome from the site's own files; the committed PNG is
// what ships.
//
//   node scripts/build-site-og-card.mjs

import { writeFileSync, existsSync, mkdtempSync, copyFileSync } from "node:fs";
import { execFileSync } from "node:child_process";
import { fileURLToPath, pathToFileURL } from "node:url";
import { dirname, join } from "node:path";
import { tmpdir } from "node:os";

const ROOT = join(dirname(fileURLToPath(import.meta.url)), "..");
const OUT = join(ROOT, "assets", "flo", "site-brand.png");
const OLD = join(ROOT, "assets", "img", "og", "site-brand.png");
const flo = (f) => pathToFileURL(join(ROOT, "assets", "flo", f)).href;

const chrome = [
  process.env.CHROME_BIN,
  "/Applications/Google Chrome.app/Contents/MacOS/Google Chrome",
  "/Applications/Chromium.app/Contents/MacOS/Chromium",
  "/usr/bin/google-chrome",
  "/usr/bin/chromium",
].filter(Boolean).find((p) => existsSync(p));
if (!chrome) {
  console.error("No Chrome/Chromium found. Set CHROME_BIN to a Chrome binary.");
  process.exit(1);
}

const html = `<!doctype html><html><head><meta charset="utf-8"><style>
  @font-face { font-family: Lora; src: url(${flo("Lora_400Regular.woff2")}) format("woff2"); }
  @font-face { font-family: DM; src: url(${flo("DMSans_400Regular.woff2")}) format("woff2"); }
  * { margin: 0; padding: 0; box-sizing: border-box; }
  html, body { width: 1200px; height: 630px; }
  body { position: relative; overflow: hidden; padding: 60px 68px; background: #fffbf3; color: #123f3b;
    display: flex; flex-direction: column; justify-content: space-between; font-family: DM, sans-serif; }
  .sign { display: block; width: 344px; height: auto; }
  h1 { margin-bottom: 18px; font: 400 64px/1.16 Lora, Georgia, serif; letter-spacing: -0.018em; white-space: nowrap; }
  p { font-size: 26px; color: #405951; }
  .art { position: absolute; right: 44px; bottom: 62px; height: 444px; width: auto; }
</style></head><body>
  <img class="sign" src="${flo("signature-color.svg")}" alt="">
  <h1>Every parent deserves<br>to understand<br>child development.</h1>
  <p>Birth to five, from a child development specialist</p>
  <img class="art" src="${flo("cat-2.webp")}" alt="">
</body></html>`;

const dir = mkdtempSync(join(tmpdir(), "site-og-"));
const page = join(dir, "card.html");
writeFileSync(page, html);
execFileSync(chrome, [
  "--headless=new", "--disable-gpu", "--hide-scrollbars", "--allow-file-access-from-files",
  "--force-device-scale-factor=1", "--window-size=1200,630",
  "--virtual-time-budget=3000", `--screenshot=${OUT}`, pathToFileURL(page).href,
], { stdio: "ignore" });
copyFileSync(OUT, OLD);
console.log(`wrote ${OUT} and ${OLD}`);
