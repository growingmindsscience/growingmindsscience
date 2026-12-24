import type { ClassLesson } from "@/lib/classes";

/**
 * Every class lesson is published as two short videos, each its own
 * class_lessons row: "Serve and Return, Part 1" and "Serve and Return, Part 2".
 * The site sells whole lessons ("16 lessons") and the refund policy counts
 * them, so what a parent reads counts whole lessons too. This file is the one
 * place that turns part rows back into lessons.
 */
type PartRow = Pick<ClassLesson, "module_number" | "title">;

/** "Serve and Return, Part 1" is part 1 of "Serve and Return"; a title without a part is a whole lesson. */
export function lessonPart(title: string): { title: string; part: number | null } {
  const match = /^(.+?)\s*[,:(\u2013\u2014-]\s*Part\s+(\d+)\)?$/i.exec(title.trim());
  return match ? { title: match[1], part: Number(match[2]) } : { title: title.trim(), part: null };
}

/** Whether two rows are parts of one lesson: same module, same title, both with a part number. */
export function sameLesson(a: PartRow, b: PartRow): boolean {
  const one = lessonPart(a.title);
  const two = lessonPart(b.title);
  return a.module_number === b.module_number && one.part !== null && two.part !== null &&
    one.title.toLowerCase() === two.title.toLowerCase();
}

/** Each row's whole-lesson number, for rows in outline order. Both parts of a lesson share one number. */
export function lessonNumbers(rows: readonly PartRow[]): number[] {
  let number = 0;
  return rows.map((row, index) => (index > 0 && sameLesson(rows[index - 1], row) ? number : ++number));
}

/** How many whole lessons these rows make up. */
export function lessonCount(rows: readonly PartRow[]): number {
  return lessonNumbers(rows).at(-1) ?? 0;
}

/** What to call the rows when counting them one by one: "3 of 32 parts done". */
export function rowNoun(rows: readonly PartRow[]): "parts" | "lessons" {
  return rows.some((row) => lessonPart(row.title).part !== null) ? "parts" : "lessons";
}
