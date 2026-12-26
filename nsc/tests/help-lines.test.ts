import { readFileSync } from "node:fs";
import { join } from "node:path";
import { createElement } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it } from "vitest";
import { ClassLessonText } from "../components/class-this-week";
import { transcriptParagraphs } from "../lib/classes";
import { helpLineParts } from "../lib/help-lines";

const migration = (name: string) => readFileSync(join(__dirname, "../supabase/migrations", name), "utf8");
const sentence = (sql: string, start: string) => sql.split("\n").find((line) => line.includes(start)) ?? "";
const family = migration("0025_family_class_lessons.sql");

/** The words a reader sees, with every number to dial in brackets. */
const read = (text: string) => helpLineParts(text).map((part) => (typeof part === "string" ? part : `[${part.shown} ${part.href}]`)).join("");

describe("help lines in a written lesson", () => {
  it("shows the numbers the family class says as digits to dial", () => {
    expect(read(sentence(family, "you can call or text nine eight eight"))).toBe(
      "In the United States, you can call or text [988 tel:988] at any time. New parents can also call or text the National Maternal Mental Health Hotline, at [1-833-TLC-MAMA tel:+18338526262]. Both are free and open day and night, and both numbers are on the screen.",
    );
    expect(read(sentence(family, "National Domestic Violence Hotline is"))).toContain("Hotline is [1-800-799-7233 tel:+18007997233]. It is free, confidential,");
    expect(read(sentence(family, "Childhelp National Child Abuse Hotline"))).toContain("day and night: [1-800-422-4453 tel:+18004224453]. In an emergency, call [911 tel:911]. The number");
  });

  it("links the numbers the baby class already writes as digits", () => {
    expect(read(sentence(migration("0018_infant_transcript_corrections.sql"), "at 1-833-TLC-MAMA"))).toMatch(/at \[1-833-TLC-MAMA tel:\+18338526262\]\. .*call or text \[988 tel:988\]\.$/);
  });

  it("leaves no help line spelled out in any lesson", () => {
    for (const name of ["0018_infant_transcript_corrections.sql", "0019_preschool_transcripts_from_scripts.sql", "0022_toddler_class_lessons.sql", "0025_family_class_lessons.sql"]) {
      expect(read(migration(name)), name).not.toMatch(/nine eight eight|nine one one|eight three three|one,? eight hundred,/);
    }
  });

  it("changes nothing else", () => {
    const text = "Among more than eight hundred toddlers, about one in nine cried. Nine of them, at 18 months, didn't.";
    expect(helpLineParts(text)).toEqual([text]);
  });

  it("prints them as links in the written lesson", () => {
    const html = renderToStaticMarkup(createElement(ClassLessonText, {
      courseSlug: "family", lessonSlug: "when-parents-argue", paragraphs: transcriptParagraphs(sentence(family, "National Domestic Violence Hotline is")),
    }));
    expect(html).toContain('href="tel:+18007997233"');
    expect(html).toContain(">1-800-799-7233</a>. It is free, confidential,");
  });
});
