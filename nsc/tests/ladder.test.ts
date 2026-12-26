import { createElement } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it } from "vitest";
import { Ladder, LadderGloss } from "@/components/ladder";

const rungs = (props: Parameters<typeof Ladder>[0] = {}) => renderToStaticMarkup(createElement(Ladder, props));

describe("the counting ladder", () => {
  it("prints each rung's meaning inside it on a phone and beside it on wider screens, in the words of the list for screen readers", () => {
    const html = rungs({ meanings: true });
    const gloss = renderToStaticMarkup(createElement(LadderGloss, {}));
    const meanings = [...gloss.matchAll(/<dd[^>]*>([^<]+)<\/dd>/g)].map((m) => m[1]);
    expect(meanings).toHaveLength(6);
    for (const meaning of meanings) {
      expect(html).toContain(` sm:hidden">${meaning}</span>`);
      expect(html).toContain(`max-sm:hidden">${meaning}</span>`);
    }
  });

  it("stays a plain ladder inside the app, where the rung your child is on is the point", () => {
    const html = rungs({ current: "L2" });
    expect(html).toContain("current rung: Two-knower");
    expect(html).not.toContain("sm:hidden");
  });
});
