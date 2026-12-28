import { describe, expect, it } from "vitest";
import { freeLessonLinks, lessonJumpPoints, lessonParagraphId, resolveJumpPoints, thisWeekPlan, whatToDoLink } from "../lib/class-this-week";
import { FREE_LESSONS, storedParagraphs } from "./lesson-transcripts";

const MODULE_4 = [
  "inside-a-tantrum",
  "heading-it-off-routines-and-transitions",
  "in-the-moment-your-calm-is-their-calm",
  "after-the-storm-repair",
] as const;

describe("toddler module 4 learning companion", () => {
  it.each(MODULE_4)("%s has a plan whose jump points all anchor in its own stored transcript", (slug) => {
    const plan = thisWeekPlan("toddlerhood", slug);
    expect(plan).not.toBeNull();
    const jumps = lessonJumpPoints("toddlerhood", slug, storedParagraphs("toddlerhood", slug));
    expect(jumps).toHaveLength(plan!.jumps.length);
    expect(jumps.length).toBeGreaterThanOrEqual(3);
    expect(jumps.length).toBeLessThanOrEqual(5);
  });

  it("does not match one lesson's anchors in another lesson's text", () => {
    for (const slug of MODULE_4) {
      const plan = thisWeekPlan("toddlerhood", slug)!;
      for (const other of MODULE_4.filter((s) => s !== slug)) {
        expect(resolveJumpPoints(plan.jumps, storedParagraphs("toddlerhood", other))).toHaveLength(0);
      }
    }
  });

  it("omits anchors that are missing and ignores case, spacing and curly quotes", () => {
    const text = ["Intro.", "It’s   a  Toddler’s PREVIEW.", "Closing."];
    const found = resolveJumpPoints(
      [{ label: "Preview", anchor: "toddler's preview" }, { label: "Gone", anchor: "not in the lesson" }],
      text,
    );
    expect(found).toEqual([{ label: "Preview", index: 1 }]);
  });

  it("shows nothing for lessons outside the pilot", () => {
    expect(thisWeekPlan("toddlerhood", "choices-and-warm-limits")).toBeNull();
    expect(lessonJumpPoints("toddlerhood", "choices-and-warm-limits", ["anything"])).toEqual([]);
  });
});

/** Every heading, in reading order, and the first words of the passage it stands over. */
const HEADINGS = {
  infant: [
    ["What counts as a serve", "A serve is any bid for you."],
    ["When the return doesn’t come", "Now, what happens when the return doesn't come?"],
    ["Most babies recover", "When the parent comes back after the still face, most babies recover."],
    ["Turns matter more than words", "What predicts language best is not how many words a baby hears."],
    ["The voice you use with a baby", "Almost everywhere in the world, adults talking to babies"],
    ["When you’re on your phone", "You may have already noticed that the still-face experiment"],
    ["What to do: four moves", "So here is what to do, and what not to worry about."],
    ["What not to worry about", "Now what not to worry about."],
  ],
  preschool: [
    ["Why children love to help", "In a well-known set of studies, an adult dropped a clothespin"],
    ["When rewards get in the way", "So what happens if you pay a toddler to help?"],
    ["Why sharing is harder", "Sharing is a different story."],
    ["What feels fair", "What about fairness?"],
    ["Taking turns", "Forced sharing means handing a toy over now"],
    ["What to do at home", "Here's how the pieces fit together at home."],
  ],
  family: [
    ["Babies notice too", "It is easy to think a baby is too young to notice."],
    ["What a child is listening for", "So what is a child listening for?"],
    ["Silence counts too", "Many parents try to keep the peace by going silent."],
    ["Making up helps", "Here is the most hopeful finding."],
    ["Keeping children out of the middle", "One part of conflict is especially hard on children"],
    ["What to say afterward", "With a baby or toddler, words matter less than tone."],
    ["If there is fear, threats or harm", "There is a line worth saying plainly, once."],
    ["What to do this week", "So what can you do this week?"],
  ],
} as const;
const straight = (text: string) => text.replace(/[‘’]/g, "'").replace(/[“”]/g, '"');

describe("headings in the free lessons that have no plan", () => {
  it.each(["infant", "preschool", "family"] as const)("the %s lesson has every heading, in order, right over the words it names", (course) => {
    const paragraphs = storedParagraphs(course, FREE_LESSONS[course]);
    const points = lessonJumpPoints(course, FREE_LESSONS[course], paragraphs);
    expect(points.map((point) => point.label)).toEqual(HEADINGS[course].map(([heading]) => heading));
    for (const [n, [, opening]] of HEADINGS[course].entries()) {
      expect(straight(paragraphs[points[n].index]).startsWith(opening)).toBe(true);
      expect(paragraphs.filter((paragraph) => straight(paragraph).includes(opening))).toHaveLength(1);
    }
  });

  it("follows the lesson into its second half, which is its own page in the class", () => {
    const paragraphs = storedParagraphs("infant", "serve-and-return");
    const second = paragraphs.slice(paragraphs.findIndex((paragraph) => paragraph.startsWith("What predicts language best")));
    expect(lessonJumpPoints("infant", "serve-and-return-part-2", second).map((point) => point.label))
      .toEqual(HEADINGS.infant.slice(3).map(([heading]) => heading));
  });
});

describe("the links over a free lesson's video", () => {
  const links = (course: keyof typeof FREE_LESSONS) => {
    const paragraphs = storedParagraphs(course, FREE_LESSONS[course]);
    return { paragraphs, row: freeLessonLinks(course, FREE_LESSONS[course], paragraphs) };
  };

  it("leads the toddler lesson's visitor to Try this week", () => {
    expect(links("toddlerhood").row).toEqual([
      { href: "#watch", label: "Watch" }, { href: "#try-heading", label: "Try this week" }, { href: "#read", label: "Read" },
    ]);
  });

  it("leads to the heading that starts What to do in the other three, and only the family lesson adds the way to its hotline", () => {
    for (const course of ["infant", "preschool", "family"] as const) {
      const { paragraphs, row } = links(course);
      expect(row.map((link) => link.label)).toEqual(["Watch", "Read", "What to do", ...(course === "family" ? ["If you don’t feel safe"] : [])]);
      const heading = lessonJumpPoints(course, FREE_LESSONS[course], paragraphs).find((point) => `#${lessonParagraphId(point.index)}` === row[2].href);
      expect(heading?.label).toMatch(/^What to do/);
      expect(whatToDoLink(course, FREE_LESSONS[course], paragraphs)).toEqual(row[2]);
    }
  });

  it("leaves out a link whose passage is not on the page", () => {
    expect(freeLessonLinks("family", "when-parents-argue", []).map((link) => link.label)).toEqual(["Watch", "Read"]);
    expect(whatToDoLink("infant", "a-lesson-without-headings", ["anything"])).toBeNull();
  });
});
