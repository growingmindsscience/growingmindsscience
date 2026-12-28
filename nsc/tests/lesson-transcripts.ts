import { readFileSync } from "node:fs";
import { join } from "node:path";
import { transcriptParagraphs, type ClassCourseSlug } from "../lib/classes";

/** The migration that holds each class's written lessons. */
const FILES: Record<ClassCourseSlug, string> = {
  infant: "0018_infant_transcript_corrections.sql",
  toddlerhood: "0022_toddler_class_lessons.sql",
  preschool: "0019_preschool_transcripts_from_scripts.sql",
  family: "0025_family_class_lessons.sql",
};

/** One lesson's written text as the migrations store it, both parts together. */
export function storedParagraphs(course: ClassCourseSlug, slug: string): string[] {
  const sql = readFileSync(join(__dirname, "../supabase/migrations", FILES[course]), "utf8");
  const row = sql.match(new RegExp(`'${slug}', '[^']*', '[^']*', \\$t\\$([\\s\\S]*?)\\$t\\$`));
  if (!row) throw new Error(`transcript for ${slug} not found`);
  return transcriptParagraphs(row[1]);
}

/** Each class's free lesson. */
export const FREE_LESSONS = {
  infant: "serve-and-return",
  toddlerhood: "inside-a-tantrum",
  preschool: "sharing-fairness-and-helping",
  family: "when-parents-argue",
} as const satisfies Record<ClassCourseSlug, string>;
