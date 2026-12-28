import { readFileSync } from "node:fs";
import { join } from "node:path";
import { createElement } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { afterEach, describe, expect, it, vi } from "vitest";
import { SiteFooter, SiteHeader } from "@/components/site-chrome";

vi.mock("next/navigation", () => ({ usePathname: () => "/" }));

/** Every link in a piece of markup as "words -> address on the main site", in order. */
function ways(markup: string) {
  const words = (html: string) =>
    html
      .replace(/<svg.*?<\/svg>/gs, "")
      .replace(/<[^>]+>/g, " ")
      .replace(/&rsquo;|&#x27;/g, "’")
      .replace(/&rarr;/g, "→")
      .replace(/\s+/g, " ")
      .trim();
  return [...markup.matchAll(/<a\b[^>]*?href="([^"]+)"[^>]*>(.*?)<\/a>/gs)]
    .map(([, href, inner]) => `${words(inner)} -> ${href.replace(/^https:\/\/www\.fromlittleonward\.com/, "")}`)
    .filter((way) => !way.startsWith(" ->")); // the signature
}

const page = readFileSync(join(__dirname, "../../pricing.html"), "utf8");
const from = (start: string, end: string) => page.slice(page.indexOf(start), page.indexOf(end));

describe("the menu and footer, shared with the main site", () => {
  it("has the main site's menu: the same links, words and order, in the wide bar and in the sheet", () => {
    const site = ways(from('<header class="site-header"', "<!-- header:end -->"));
    const app = renderToStaticMarkup(createElement(SiteHeader));
    const sheet = app.indexOf('class="site-menu"');
    expect(site.length).toBeGreaterThan(16);
    expect(ways(app.slice(sheet))).toEqual(site);
    const groups = (markup: string) => [...markup.matchAll(/<p\b[^>]*>(Things [^<]+)<\/p>/g)].map(([, name]) => name);
    expect(groups(from('<header class="site-header"', "<!-- header:end -->"))).toEqual(["Things to read", "Things to use"]);
    expect(groups(app.slice(sheet))).toEqual(["Things to read", "Things to use"]);
    // The five ages are in the sheet only.
    expect(ways(app.slice(0, sheet))).toEqual(site.filter((way) => !/-> \/explore\/\d|-> \/explore\/birth/.test(way)));
  });

  it("scrolls as one sheet on a phone: a list with its own scrolling would hold the finger", () => {
    const rule = (file: string, selector: string) => readFileSync(join(__dirname, file), "utf8").split(`${selector} {`).slice(1).map((part) => part.slice(0, part.indexOf("}")));
    for (const [file, selector] of [["../../assets/css/chrome.css", "  .site-header .nav__menu"], ["../app/globals.css", "  .site-tools__list"]]) {
      const phone = rule(file, selector).filter((body) => body.includes("position: static"));
      expect(phone).toHaveLength(1);
      expect(phone[0]).toMatch(/max-height: none;\s+overflow: visible;/);
    }
  });

  it("has the main site's footer", () => {
    const site = ways(from('<footer class="site-footer"', "<!-- footer:end -->"));
    expect(ways(renderToStaticMarkup(createElement(SiteFooter)))).toEqual(site);
  });
});

describe("SiteFooter", () => {
  afterEach(() => { vi.useRealTimers(); });

  it("carries the current year, not one typed into the page", () => {
    vi.useFakeTimers();
    for (const year of [2026, 2027, 2031]) {
      vi.setSystemTime(new Date(year, 0, 1, 9));
      const footer = renderToStaticMarkup(createElement(SiteFooter)).replace(/<[^>]+>/g, " ");
      expect(footer).toContain(`© ${year} From Little Onward`);
      expect(footer.match(/\b20\d\d\b/g)).toEqual([String(year)]);
    }
  });
});
