import { createElement } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it } from "vitest";
import { ClassOutline, ClassResume } from "@/components/class-outline";
import type { ClassLesson } from "@/lib/classes";

const text = (html: string) => html.replace(/<[^>]+>/g, " ").replace(/&#x27;/g, "'").replace(/\s+/g, " ");
const modules = ["First module", "Second module", "Third module"] as const;

function lesson(slug: string, module_number: number): ClassLesson {
  return {
    id: slug, course_slug: "infant", module_number, position: 1, slug, title: `Title ${slug}`, summary: "",
    transcript: "", mux_upload_id: null, mux_asset_id: null, mux_playback_id: null, duration_seconds: 300,
    captions_ready: true, status: "published",
  };
}

const lessons = [lesson("a", 1), lesson("b", 1), lesson("c", 2), lesson("d", 3)];

/** One row of the outline, by the lesson's name. */
function row(html: string, title: string): string {
  const at = html.indexOf(`>${title}<`);
  return html.slice(html.lastIndexOf("<li", at), html.indexOf("</li>", at));
}

describe("ClassOutline modules", () => {
  const outline = (props: object = {}) => renderToStaticMarkup(createElement(ClassOutline, { modules, lessons, courseSlug: "infant", ...props }));

  it("names each module once, over its lessons, where a lesson page's link back lands", () => {
    const html = outline();
    for (const [index, name] of modules.entries()) {
      expect(html).toContain(`id="module-${index + 1}"`);
      expect(html.split(name)).toHaveLength(2);
    }
  });

  it("says when a module's lessons are still being prepared", () => {
    expect(outline()).not.toContain("Lessons are being prepared.");
    expect(outline({ lessons: lessons.slice(0, 3) })).toContain("Lessons are being prepared.");
  });

  it("marks nothing for a locked outline, even with progress, and links to no lesson", () => {
    const locked = outline({ locked: true, progress: [{ lesson_id: "a", position_seconds: 300, completed_at: "2026-11-01T00:00:00Z" }] });
    expect(text(locked)).not.toMatch(/up next|resume here|done/i);
    expect(locked).not.toContain("/app/classes/infant/lessons/");
  });

  it("marks finished lessons and the one to resume from real progress", () => {
    const html = outline({
      progress: [
        { lesson_id: "a", position_seconds: 300, completed_at: "2026-11-01T00:00:00Z", updated_at: "2026-11-01T00:00:00Z" },
        { lesson_id: "b", position_seconds: 300, completed_at: "2026-11-02T00:00:00Z", updated_at: "2026-11-02T00:00:00Z" },
        { lesson_id: "c", position_seconds: 90, completed_at: null, updated_at: "2026-11-03T00:00:00Z" },
      ],
    });
    expect(text(row(html, "Title a"))).toMatch(/✓ done/);
    expect(text(row(html, "Title c"))).toMatch(/resume here/);
    expect(row(html, "Title c")).toContain('aria-current="step"');
    expect(text(row(html, "Title d"))).toMatch(/5 min/);
    expect(html.match(/aria-current="step"/g)).toHaveLength(1);
    // Every lesson is linked from the outline.
    for (const slug of ["a", "b", "c", "d"]) expect(html).toContain(`href="/app/classes/infant/lessons/${slug}"`);
  });
});

describe("the outline before you enroll", () => {
  const part = (slug: string, module_number: number, title: string, extra: Partial<ClassLesson> = {}): ClassLesson => ({ ...lesson(slug, module_number), title, ...extra });
  const parted = [
    part("serve-1", 1, "Serve and Return, Part 1", { duration_seconds: 480, is_free_preview: true }), part("serve-2", 1, "Serve and Return, Part 2", { duration_seconds: 480 }),
    part("sleep-1", 1, "Sleep, Part 1"), part("sleep-2", 1, "Sleep, Part 2"),
    part("alone-1", 2, "On Its Own, Part 1"),
  ];

  it("lists whole lessons, the way the class is sold, with one length each", () => {
    const html = renderToStaticMarkup(createElement(ClassOutline, { modules, lessons: parted, courseSlug: "infant", locked: true }));
    const t = text(html);
    expect(t).toMatch(/Serve and Return Free to watch 16 min/);
    expect(t).toMatch(/Sleep 10 min/);
    // A lone part keeps its own name: half a lesson is never listed as a whole one.
    expect(t).toContain("On Its Own, Part 1");
    expect(t).not.toMatch(/Serve and Return, Part|Sleep, Part/);
  });

  it("links the free lesson to its public page and nothing else to a lesson", () => {
    const html = renderToStaticMarkup(createElement(ClassOutline, { modules, lessons: parted, courseSlug: "infant", locked: true }));
    const links = [...html.matchAll(/href="([^"]+)"/g)].map((match) => match[1]).filter((href) => !href.startsWith("#"));
    expect(links).toEqual(["/classes/infant/preview"]);
  });

  it("still lists every part for an owner, who opens and finishes them one by one", () => {
    const html = renderToStaticMarkup(createElement(ClassOutline, { modules, lessons: parted, courseSlug: "infant" }));
    for (const { slug } of parted) expect(html).toContain(`href="/app/classes/infant/lessons/${slug}"`);
    expect(text(html)).not.toContain("Free to watch");
  });

  it("gives an owner one row per lesson: the name once, then each part and where they are in it", () => {
    const at = (minute: number) => `2026-11-01T00:0${minute}:00Z`;
    const html = renderToStaticMarkup(createElement(ClassOutline, {
      modules, lessons: parted, courseSlug: "infant",
      progress: [
        { lesson_id: "serve-1", position_seconds: 480, completed_at: at(1), updated_at: at(1) },
        { lesson_id: "serve-2", position_seconds: 480, completed_at: at(2), updated_at: at(2) },
        { lesson_id: "sleep-1", position_seconds: 300, completed_at: at(3), updated_at: at(3) },
        { lesson_id: "sleep-2", position_seconds: 40, completed_at: null, updated_at: at(4) },
      ],
    }));
    expect(text(html).match(/Serve and Return/g)).toHaveLength(1);
    expect(text(row(html, "Serve and Return"))).toMatch(/✓ Part 1 , done ✓ Part 2 , done/);
    const sleep = row(html, "Sleep");
    expect(text(sleep)).toMatch(/✓ Part 1 , done Part 2 , resume here/);
    // A tap on the row opens the part to watch next.
    expect(sleep.slice(0, sleep.indexOf(">Sleep<"))).toContain('href="/app/classes/infant/lessons/sleep-2"');
    // The number the lessons use for each other stands before the name.
    expect(text(sleep)).toContain("1.2 Sleep");
    // A lone part keeps its own name and is one link.
    expect(row(html, "On Its Own, Part 1").match(/href=/g)).toHaveLength(1);
  });
});

describe("ClassResume", () => {
  const progress = [{ lesson_id: "a", position_seconds: 300, completed_at: "2026-11-01T00:00:00Z", updated_at: "2026-11-01T00:00:00Z" }];
  const line = (list: ClassLesson[], extra: object = {}) => text(renderToStaticMarkup(createElement(ClassResume, { lessons: list, progress, courseSlug: "infant", ...extra })));

  it("counts parts when lessons come in parts, so the line matches the rows below it", () => {
    expect(line(lessons)).toContain("1 of 4 lessons done");
    const halves = lessons.map((row, index) => ({ ...row, title: `Lesson ${Math.ceil((index + 1) / 2)}, Part ${(index % 2) + 1}` }));
    expect(line(halves)).toContain("1 of 4 parts done");
  });

  it("says how much is left of this part and of the whole class", () => {
    const halves = lessons.map((row, index) => ({ ...row, title: `Lesson ${Math.ceil((index + 1) / 2)}, Part ${(index % 2) + 1}` }));
    expect(line(halves)).toContain("Lesson 1.1, 5 min");
    expect(line(halves)).toContain("1 of 4 parts done, about 15 minutes left");
    const partway = [...progress, { lesson_id: "b", position_seconds: 180, completed_at: null, updated_at: "2026-11-02T00:00:00Z" }];
    expect(line(halves, { progress: partway })).toContain("Lesson 1.1, about 2 min left in this part");
    expect(line(halves, { progress: partway })).toContain("about 12 minutes left");
    // One unknown length and the total would be wrong, so it isn't given.
    expect(line(halves.map((row, index) => (index === 3 ? { ...row, duration_seconds: null } : row)))).toMatch(/1 of 4 parts done /);
  });
});
