import { createElement } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { beforeEach, describe, expect, it, vi } from "vitest";
import type { FreePreviewLesson } from "@/lib/class-preview";
import type { ClassCourseSlug } from "@/lib/classes";
import { FREE_LESSONS, storedParagraphs } from "./lesson-transcripts";

// The page reads who is signed in and what is on sale; the player has its own logic.
const state = vi.hoisted(() => ({ owner: false, salesOpen: true, players: [] as Record<string, unknown>[] }));
vi.mock("@/lib/auth", () => ({ getUser: async () => (state.owner ? { id: "u1", email: "parent@example.com" } : null) }));
vi.mock("@/lib/classes.server", () => ({
  classSalesOpen: async () => state.salesOpen,
  hasClassAccess: async () => state.owner,
}));
vi.mock("next/navigation", () => ({ redirect: (to: string) => { throw new Error(`redirect:${to}`); } }));
vi.mock("@/components/class-player", () => ({
  ClassPlayer: (props: Record<string, unknown>) => {
    state.players.push(props);
    return createElement("div", { "data-player": props.lessonId });
  },
}));
vi.mock("@/components/class-chrome", () => ({
  ClassHeader: () => null,
  ClassShell: ({ children }: { children: unknown }) => createElement("div", null, children as never),
}));

const { ClassPreviewPage, classPreviewMetadata } = await import("@/components/class-preview-page");
const { CLASS_PREVIEW_CONFIGS } = await import("@/lib/class-preview-configs");

const part = (extra: Partial<FreePreviewLesson>): FreePreviewLesson => ({
  id: "p1", module_number: 4, position: 1, slug: "inside-a-tantrum", title: "Inside a Tantrum, Part 1", summary: "",
  transcript: "How long is a tantrum? Not long.\n\nWhat starts a tantrum is something parents agree on.",
  duration_seconds: 420, mux_playback_id: "v1", ...extra,
});
const parts = [
  part({}),
  part({ id: "p2", position: 2, slug: "inside-a-tantrum-2", title: "Inside a Tantrum, Part 2", duration_seconds: 330, mux_playback_id: "v2",
    transcript: "So here is the short list of when to call.\n\nTantrums are typical and short." }),
];
/** A class's free lesson with its real text, cut in two like the published one. */
const lessonParts = (course: ClassCourseSlug) => {
  const paragraphs = storedParagraphs(course, FREE_LESSONS[course]);
  const half = Math.ceil(paragraphs.length / 2);
  return parts.map((p, index) => ({
    ...p, slug: index ? `${FREE_LESSONS[course]}-part-2` : FREE_LESSONS[course],
    transcript: paragraphs.slice(index * half, (index + 1) * half).join("\n\n"),
  }));
};
const text = (html: string) => html.replace(/<[^>]+>/g, " ").replace(/&#x27;/g, "'").replace(/\s+/g, " ");
const render = async (list: FreePreviewLesson[], config = CLASS_PREVIEW_CONFIGS.toddlerhood) =>
  renderToStaticMarkup(await ClassPreviewPage({ config, parts: list }));

describe("the free lesson page", () => {
  beforeEach(() => { state.owner = false; state.salesOpen = true; state.players.length = 0; });

  it("shows the whole lesson: both videos, under the lesson's own name", async () => {
    const html = await render(parts);
    expect(html).toMatch(/<h1[^>]*>Inside a Tantrum<\/h1>/);
    expect(text(html)).toContain("A full lesson from the toddler class: narrated slides, about 13 minutes in two parts, or about 1 minute to read. Free, no account needed.");
    expect(state.players.map((p) => [p.lessonId, p.title, p.previewPart, p.posterMinutes, p.preview])).toEqual([
      ["p1", "Inside a Tantrum, Part 1", 1, 7, true],
      ["p2", "Inside a Tantrum, Part 2", 2, 6, true],
    ]);
  });

  it("says in every class, right under the first video, whose words and whose voice it is", async () => {
    const line = "Written by Matthew, narrated with an AI model of his voice.";
    const configs = Object.values(CLASS_PREVIEW_CONFIGS);
    expect(configs).toHaveLength(4);
    for (const config of configs) {
      const html = await render(parts, config);
      expect(html.split(line)).toHaveLength(2);
      const at = ['data-player="p1"', line, 'data-player="p2"', 'id="class-offer"'].map((mark) => html.indexOf(mark));
      expect(at).not.toContain(-1);
      expect(at).toEqual([...at].sort((a, b) => a - b));
      expect(await render(parts.slice(0, 1), config)).toContain(line);
    }
    expect(await render([])).not.toContain(line);
  });

  it("counts lessons the way the class page sells them", async () => {
    const t = text(await render(parts));
    expect(t).toContain("This is one of 13 lessons");
    expect(t).toContain("lifetime access to all 13 lessons");
    expect(t).toContain("4 lessons (8 parts) or fewer");
    expect(state.players[0].posterLabel).toBe("Lesson 4.1, free to watch");
    expect(state.players[1].posterLabel).toBe(state.players[0].posterLabel);
  });

  it("puts the offer straight under the videos, its button first, and shows it as the last one ends", async () => {
    const html = await render(parts);
    const order = ['data-player="p1"', 'data-player="p2"', 'id="class-offer"', "Enroll, $49", "4 lessons (8 parts) or fewer", "It walks through", "Where this fits", 'id="practice"', 'id="read"'];
    const at = order.map((mark) => html.indexOf(mark));
    expect(at).not.toContain(-1);
    expect(at).toEqual([...at].sort((a, b) => a - b));
    expect(html).toContain("/class-signup?next=%2Fapp%2Fclasses%2Ftoddlerhood%2Fenroll");
    // Only the last video leads on to the offer, and what it points at is on the page.
    expect(state.players.map((p) => p.revealOnEnd)).toEqual([undefined, "class-offer-action"]);
    const lead = html.slice(html.indexOf('id="class-offer-action"'), html.indexOf("4 lessons (8 parts) or fewer"));
    expect(text(lead)).toContain("This is one of 13 lessons The full class is $49 once");
    expect(lead).toContain("Enroll, $49");
  });

  it("leads to the class page, with no price, while sales are closed", async () => {
    state.salesOpen = false;
    const html = await render(parts);
    const offer = html.slice(html.indexOf('id="class-offer"'), html.indexOf("Where this fits"));
    expect(offer).toMatch(/href="[^"]*\/classes\/toddlerhood(\.html)?"[^>]*>See class details/);
    expect(offer).not.toMatch(/Enroll,|\$49|refund/);
  });

  it("prints both parts under headings, and Practice finds its places in either", async () => {
    const html = await render(parts);
    const read = html.slice(html.indexOf('id="read"'));
    // Each name Practice lists is also the heading over its passage, and the lesson's own words stay whole.
    expect(text(read)).toMatch(/Part 1 How long a tantrum really lasts How long is a tantrum\? Not long\. What usually starts one What starts a tantrum .*Part 2 When to talk with your doctor So here is the short list/);
    for (const label of ["How long a tantrum really lasts", "When to talk with your doctor", "The take-away: typical and short"]) {
      expect(html.slice(0, html.indexOf('id="read"'))).toContain(label);
      expect(read).toMatch(new RegExp(`<h4 id="lesson-text-\\d+"[^>]*>${label}</h4>`));
    }
    for (const id of [...html.matchAll(/href="#(lesson-text-\d+)"/g)].map((match) => match[1])) expect(html).toContain(`id="${id}"`);
  });

  it("says how long each lesson takes to read, worked out from its own text", async () => {
    const said = async (course: ClassCourseSlug) => text(await render(lessonParts(course), CLASS_PREVIEW_CONFIGS[course])).match(/about \d+ minutes? in two parts, or about \d+ minutes? to read/)?.[0];
    expect(await said("infant")).toBe("about 13 minutes in two parts, or about 11 minutes to read");
    expect(await said("toddlerhood")).toBe("about 13 minutes in two parts, or about 9 minutes to read");
    expect(await said("preschool")).toBe("about 13 minutes in two parts, or about 8 minutes to read");
    expect(await said("family")).toBe("about 13 minutes in two parts, or about 7 minutes to read");
    // A length that isn't known is left out.
    const unread = text(await render(parts.map((p) => ({ ...p, transcript: "", duration_seconds: null }))));
    expect(unread).toContain("A full lesson from the toddler class: narrated slides, in two parts. Free, no account needed.");
  });

  it.each(Object.keys(FREE_LESSONS) as ClassCourseSlug[])("links the top and the end of the %s lesson to headings that are on the page", async (course) => {
    const html = await render(lessonParts(course), CLASS_PREVIEW_CONFIGS[course]);
    const nav = (label: string) => html.match(new RegExp(`<nav aria-label="${label}".*?</nav>`))?.[0] ?? "";
    const practical = course === "toddlerhood" ? "Try this week" : "What to do";
    expect(nav("On this page")).toContain(`>${practical}</a>`);
    expect(nav("After this lesson")).toContain(`>${practical}</a>`);
    expect(nav("On this page").includes("If you don’t feel safe")).toBe(course === "family");
    const [, target] = nav("After this lesson").match(new RegExp(`href="#([^"]+)"[^>]*>${practical}</a>`)) ?? [];
    expect(html).toMatch(new RegExp(`<h[34] id="${target}"[^>]*>${practical}`));
    for (const id of [...html.matchAll(/href="#([\w-]+)"/g)].map((match) => match[1])) expect(html).toContain(`id="${id}"`);
    expect(nav("On this page")).not.toContain("Practice");
  });

  it("leads anyone who doesn't feel safe to a hotline they can tap, before the next heading", async () => {
    const html = await render(lessonParts("family"), CLASS_PREVIEW_CONFIGS.family);
    const [, target] = html.match(/href="#(lesson-text-\d+)"[^>]*>If you don’t feel safe<\/a>/) ?? [];
    // Above the first video, so it is seen before anything plays.
    expect(html.indexOf(`href="#${target}"`)).toBeLessThan(html.indexOf('data-player="p1"'));
    const from = html.indexOf(`<h4 id="${target}"`);
    const passage = html.slice(from, html.indexOf("<h4", from + 1));
    expect(text(passage)).toMatch(/^ If there is fear, threats or harm There is a line worth saying plainly, once\./);
    expect(text(passage)).toContain("National Domestic Violence Hotline is 1-800-799-7233");
    expect(passage).toContain('href="tel:+18007997233"');
  });

  it("does not promise a full lesson while only one part is published", async () => {
    const t = text(await render(parts.slice(0, 1)));
    expect(t).toContain("Inside a Tantrum, Part 1 From the toddler class. Free, no account needed.");
    expect(t).not.toMatch(/full lesson|two parts/);
    expect(t).not.toContain("Read this lesson Part 1");
    expect(classPreviewMetadata(CLASS_PREVIEW_CONFIGS.toddlerhood, parts.slice(0, 1)).description).toContain("part of a lesson");
  });

  it("is titled for the lesson, and says it is coming soon when there is none", async () => {
    const meta = classPreviewMetadata(CLASS_PREVIEW_CONFIGS.toddlerhood, parts);
    expect(meta.title).toBe("Free lesson: Inside a Tantrum | From Little Onward");
    expect(meta.description).toContain("Watch Inside a Tantrum, a full lesson from the toddler class, free.");
    expect(classPreviewMetadata(CLASS_PREVIEW_CONFIGS.toddlerhood, []).robots).toEqual({ index: false });
    expect(text(await render([]))).toContain("The free lesson is coming soon");
  });

  it("sends someone who owns the class to the lesson itself", async () => {
    state.owner = true;
    await expect(render(parts)).rejects.toThrow("redirect:/app/classes/toddlerhood/lessons/inside-a-tantrum");
  });
});
