import { createElement } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { afterEach, describe, expect, it, vi } from "vitest";
import { SiteFooter } from "@/components/site-chrome";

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
