import { readdirSync, readFileSync } from "node:fs";
import { join } from "node:path";
import { describe, expect, it } from "vitest";

const here = join(__dirname, "../public/world");
const site = [join(__dirname, "../../assets/flo/world"), join(__dirname, "../../assets/flo/hill")];

describe("the hill, shared with the main site", () => {
  it("keeps every picture the same as the site's own", () => {
    const names = readdirSync(here);
    expect(names.length).toBeGreaterThan(8);
    for (const name of names) {
      const own = site.flatMap((dir) => (readdirSync(dir).includes(name) ? [readFileSync(join(dir, name))] : []));
      expect(own.length, `${name} comes from assets/flo`).toBe(1);
      expect(readFileSync(join(here, name)).equals(own[0]), `${name}: copy it again from assets/flo`).toBe(true);
    }
  });

  it("names only pictures that are there", () => {
    const names = readdirSync(here);
    const css = readFileSync(join(__dirname, "../app/globals.css"), "utf8");
    const used = [...css.matchAll(/\/nsc\/world\/([\w.-]+)/g)].map((match) => match[1]);
    expect(used.length).toBeGreaterThan(6);
    expect(used.filter((name) => !names.includes(name))).toEqual([]);
  });
});
