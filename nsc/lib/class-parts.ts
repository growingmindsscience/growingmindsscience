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

/** Rows in outline order, one group per whole lesson: both parts of a lesson stand together. */
export function groupLessons<T extends PartRow>(rows: readonly T[]): T[][] {
  const groups: T[][] = [];
  rows.forEach((row, index) => {
    if (index > 0 && sameLesson(rows[index - 1], row)) groups[groups.length - 1].push(row);
    else groups.push([row]);
  });
  return groups;
}

/** Each row's whole-lesson number, for rows in outline order. Both parts of a lesson share one number. */
export function lessonNumbers(rows: readonly PartRow[]): number[] {
  let number = 0;
  return rows.map((row, index) => (index > 0 && sameLesson(rows[index - 1], row) ? number : ++number));
}

/**
 * Each row's lesson number the way the lessons themselves say it: "Lesson 4.3" is the third lesson of
 * Module 4. The videos and the written lessons point to each other with these numbers.
 */
export function lessonCodes(rows: readonly PartRow[]): string[] {
  const inModule = new Map<number, number>();
  let code = "";
  return rows.map((row, index) => {
    if (index > 0 && sameLesson(rows[index - 1], row)) return code;
    const number = (inModule.get(row.module_number) ?? 0) + 1;
    inModule.set(row.module_number, number);
    return (code = `${row.module_number}.${number}`);
  });
}

/** How many whole lessons these rows make up. */
export function lessonCount(rows: readonly PartRow[]): number {
  return lessonNumbers(rows).at(-1) ?? 0;
}

/** What to call the rows when counting them one by one: "3 of 32 parts done". */
export function rowNoun(rows: readonly PartRow[]): "parts" | "lessons" {
  return rows.some((row) => lessonPart(row.title).part !== null) ? "parts" : "lessons";
}
