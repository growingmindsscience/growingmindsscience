import { readFileSync } from "node:fs";
import { join } from "node:path";
import { describe, expect, it } from "vitest";
import { COUNTER_SCRIPT } from "@/lib/counter";

/**
 * The visit counter (/_vercel/insights/script.js) reports `location.href`, so
 * whatever stands after the ? or the # would go with it: a child's age in the
 * activity library, the answer a parent opened, a Stripe checkout id. Three
 * scripts queue the same rule before the counter loads.
 */
type Report = { type: string; url: string; payload?: unknown };
type Rule = (report: Report) => Report | null;

const site = (name: string) => readFileSync(join(__dirname, "../../assets/js", name), "utf8");
/** Runs a snippet with its own window and hands back what it queued as `beforeSend`. */
function queuedRule(source: string): Rule {
  const window: { va?: unknown; vaq?: ArrayLike<unknown>[] } = {};
  new Function("window", source)(window);
  const [name, rule] = Array.from(window.vaq?.[0] ?? []);
  expect(name).toBe("beforeSend");
  return rule as Rule;
}
/** The queue and the rule as they stand in one of the static site's scripts. */
function ruleIn(name: string): Rule {
  const found = /window\.va = window\.va \|\|[^\n]+\n[\s\S]*?window\.va\("beforeSend"[\s\S]*?\n {2}\}\);/.exec(site(name));
  if (!found) throw new Error(`${name} has no counter rule`);
  return queuedRule(found[0]);
}

const rules: [string, Rule][] = [
  ["the class app", queuedRule(COUNTER_SCRIPT)],
  ["the site (chrome.js)", ruleIn("chrome.js")],
  ["the right-now page (rightnow.js)", ruleIn("rightnow.js")],
];
const at = "https://www.fromlittleonward.com";

describe.each(rules)("what the visit counter is told by %s", (_, rule) => {
  it.each([
    ["/tools/activity-library#age=12-18&area=language", "/tools/activity-library"],
    ["/tools/activity-library?age=12-18", "/tools/activity-library"],
    ["/tools/right-now#meltdown", "/tools/right-now"],
    ["/nsc/app/classes/infant/success?session_id=cs_test_123", "/nsc/app/classes/infant/success"],
    ["/articles/serve-and-return?utm_source=instagram&utm_medium=social&age=2#top", "/articles/serve-and-return?utm_source=instagram&utm_medium=social"],
    ["/", "/"],
  ])("%s is reported as %s", (address, told) => {
    expect(rule({ type: "pageview", url: at + address })).toEqual({ type: "pageview", url: at + told });
  });

  it("keeps an action's own details, and reports nothing it cannot read", () => {
    const payload = { name: "Enroll Click", data: { from: "/pricing", class: "infant" } };
    expect(rule({ type: "event", url: `${at}/pricing#all-four`, payload })).toEqual({ type: "event", url: `${at}/pricing`, payload });
    expect(rule({ type: "pageview", url: "not an address" })).toBeNull();
  });
});

it("the class app's rule leaves out the code of a child or a check-in", () => {
  const rule = rules[0][1];
  const code = "3f2b8c1d-9a4e-4f6b-8c2d-1e5a7b9c0d2f";
  const told = (address: string) => rule({ type: "pageview", url: at + address })?.url;
  expect(told(`/nsc/app/child/${code}`)).toBe(`${at}/nsc/app/child/id`);
  expect(told(`/nsc/app/child/${code.toUpperCase()}/plan?welcome=1`)).toBe(`${at}/nsc/app/child/id/plan`);
  expect(told(`/nsc/app/assess/${code}?utm_source=kit`)).toBe(`${at}/nsc/app/assess/id?utm_source=kit`);
  // A name is not a code: lessons and activities are still counted one by one.
  expect(told("/nsc/app/classes/infant/lessons/serve-and-return-part-1")).toBe(`${at}/nsc/app/classes/infant/lessons/serve-and-return-part-1`);
});

it("a request from our pages names the site it came from, never the page's whole address", () => {
  const { headers } = JSON.parse(readFileSync(join(__dirname, "../../vercel.json"), "utf8")) as {
    headers: { source: string; headers: { key: string; value: string }[] }[];
  };
  const policies = headers.flatMap((rule) =>
    rule.headers.filter((h) => h.key === "Referrer-Policy").map((h) => [rule.source, h.value]),
  );
  // strict-origin-when-cross-origin sends the whole address with the counter's own request, ?age= and all.
  expect(policies).toEqual([["/((?!nsc).*)", "strict-origin"], ["/nsc(.*)", "strict-origin"]]);
});

it("the right-now page moves to an answer by its whole address, so the counter does not count a visit", () => {
  expect(site("rightnow.js")).toContain("'', location.pathname + location.search + '#' + id");
});
