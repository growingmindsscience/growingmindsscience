import { readFileSync } from "node:fs";
import { join } from "node:path";
import { describe, expect, it } from "vitest";
import { lessonCount, lessonNumbers, lessonPart, rowNoun, sameLesson } from "@/lib/class-parts";
import { CLASS_PREVIEW_CONFIGS } from "@/lib/class-preview-configs";
import { CLASS_COURSES, PARTS_PER_LESSON, type ClassCourseSlug } from "@/lib/classes";
import { CLASS_REFUND_POLICY } from "@/lib/refund-policy";

const row = (title: string, module_number = 1) => ({ title, module_number });

describe("lessonPart", () => {
  it("splits the part off a title, commas in the name included", () => {
    expect(lessonPart("Serve and Return, Part 1")).toEqual({ title: "Serve and Return", part: 1 });
    expect(lessonPart("Sharing, Fairness, and Helping, Part 2")).toEqual({ title: "Sharing, Fairness, and Helping", part: 2 });
    expect(lessonPart(" Temperament : part 2 ")).toEqual({ title: "Temperament", part: 2 });
    expect(lessonPart("Temperament (Part 1)")).toEqual({ title: "Temperament", part: 1 });
  });

  it("leaves a title without a part alone", () => {
    for (const title of ["Temperament", "The Hard Part 2", "What Readiness Really Means, and the Year Ahead", "Part 1"]) {
      expect(lessonPart(title)).toEqual({ title, part: null });
    }
  });
});

describe("whole lessons", () => {
  const rows = [
    row("Born Ready, Part 1"), row("Born Ready, Part 2"), row("Temperament"),
    row("Sleep, Part 1", 2), row("Sleep, Part 2", 2), row("Sleep, Part 1", 3), row("Many Hands, Part 1", 3),
  ];

  it("gives both parts of a lesson one number and counts lessons, not rows", () => {
    expect(lessonNumbers(rows)).toEqual([1, 1, 2, 3, 3, 4, 5]);
    expect(lessonCount(rows)).toBe(5);
    expect(lessonCount([])).toBe(0);
  });

  it("only joins parts with the same title in the same module", () => {
    expect(sameLesson(rows[0], rows[1])).toBe(true);
    expect(sameLesson(rows[4], rows[5])).toBe(false);
    expect(sameLesson(rows[5], rows[6])).toBe(false);
    expect(sameLesson(row("Temperament"), row("Temperament"))).toBe(false);
  });

  it("names the rows for a progress line", () => {
    expect(rowNoun(rows)).toBe("parts");
    expect(rowNoun([row("Temperament")])).toBe("lessons");
  });
});

// In November 2026 the lessons were split in two and only the app was updated:
// the sales page said 16 lessons and the free lesson said 32. These read the
// static class pages, so the two cannot drift apart again unnoticed.
describe("the app and the class pages count lessons the same way", () => {
  const page = (slug: ClassCourseSlug) => readFileSync(join(__dirname, "../..", `${CLASS_COURSES[slug].detailsPath}.html`), "utf8");
  const slugs = Object.keys(CLASS_COURSES) as ClassCourseSlug[];

  it.each(slugs)("%s: as many lessons in the class, and in each module, as the page lists", (slug) => {
    const counts = CLASS_PREVIEW_CONFIGS[slug].moduleLessonCounts;
    const total = counts.reduce((sum, count) => sum + count, 0) / PARTS_PER_LESSON;
    expect(page(slug)).toContain(`${total} lessons`);
    const listed = [...page(slug).matchAll(/See the (\d+) lessons/g)].map((match) => Number(match[1]));
    expect(listed).toEqual(counts.map((count) => count / PARTS_PER_LESSON));
  });

  it.each(slugs)("%s: the free lesson's introduction gives the number the page marks free", (slug) => {
    const lists = page(slug).split(/See the \d+ lessons/).slice(1).map((list) => list.slice(0, list.indexOf("</ol>")).split("<li").slice(1));
    const free = lists.flat().findIndex((item) => /Free to watch/i.test(item)) + 1;
    expect(free).toBeGreaterThan(0);
    for (const leadIn of Object.values(CLASS_PREVIEW_CONFIGS[slug].leadIns)) {
      expect(leadIn).toMatch(new RegExp(`^You are joining at lesson ${free}\\b`));
    }
  });

  it("the refund policy counts whole lessons", () => {
    expect(CLASS_REFUND_POLICY).toContain(`4 lessons (${4 * PARTS_PER_LESSON} parts) or fewer`);
  });
});
