import type { SupabaseClient } from "@supabase/supabase-js";
import { PARTS_PER_LESSON, type ClassCourseSlug, type ClassLesson } from "@/lib/classes";
import { lessonPart, sameLesson } from "@/lib/class-parts";

/** The public preview page for each class that has a free lesson. */
export const INFANT_PREVIEW_PATH = "/classes/infant/preview";
export const TODDLER_PREVIEW_PATH = "/classes/toddlerhood/preview";
export const PRESCHOOL_PREVIEW_PATH = "/classes/preschool/preview";
export const FAMILY_PREVIEW_PATH = "/classes/family/preview";

export const CLASS_PREVIEW_PATHS: Record<ClassCourseSlug, string> = {
  infant: INFANT_PREVIEW_PATH,
  toddlerhood: TODDLER_PREVIEW_PATH,
  preschool: PRESCHOOL_PREVIEW_PATH,
  family: FAMILY_PREVIEW_PATH,
};

export type FreePreviewLesson = Pick<ClassLesson,
  "id" | "module_number" | "position" | "slug" | "title" | "summary" | "transcript" | "duration_seconds" | "mux_playback_id">;

const LESSON_COLUMNS = "id, module_number, position, slug, title, summary, transcript, duration_seconds, mux_playback_id";

/**
 * A row's lesson number the way the lessons say it out loud and the class itself shows it (lessonCodes in
 * class-parts.ts): "4.1" is the first lesson of Module 4. A lesson is two rows, so rows 1 and 2 of a module are its first.
 */
export function previewLessonCode(row: Pick<ClassLesson, "module_number" | "position">): string {
  return `${row.module_number}.${Math.ceil(row.position / PARTS_PER_LESSON)}`;
}

/**
 * The flagged row of the lesson anyone may watch before buying, or null when
 * the class has none, it is not published, or it has no video. The row is
 * chosen by its flag alone, never by anything a visitor sends. A read error,
 * including the column not existing before migration 0017 is applied, counts
 * as no preview.
 */
async function flaggedPreviewRow(db: SupabaseClient, courseSlug: ClassCourseSlug): Promise<FreePreviewLesson | null> {
  const { data, error } = await db.from("class_lessons")
    .select(LESSON_COLUMNS)
    .eq("course_slug", courseSlug)
    .eq("is_free_preview", true)
    .eq("status", "published")
    .not("mux_playback_id", "is", null)
    .maybeSingle();
  if (error) {
    console.warn(`[class-preview] ${courseSlug} preview unavailable: ${error.code ?? "read failed"}`);
    return null;
  }
  return (data as FreePreviewLesson | null) ?? null;
}

/**
 * The whole free lesson, in order: the flagged row and the other part of the
 * same lesson. Lessons are recorded in two parts and a class flags only one
 * row, so the other part is found beside it: next to it in the same module,
 * under the same title. A neighbour with any other title is a paid lesson and
 * never comes back. Empty when there is no free lesson; just the flagged part
 * when the other is not published yet. lib/classes.server.ts binds this to the
 * service client (class_lessons has no RLS policies).
 */
export async function freePreviewPartsWith(db: SupabaseClient, courseSlug: ClassCourseSlug): Promise<FreePreviewLesson[]> {
  const flagged = await flaggedPreviewRow(db, courseSlug);
  if (!flagged) return [];
  if (lessonPart(flagged.title).part === null) return [flagged];
  const { data, error } = await db.from("class_lessons")
    .select(LESSON_COLUMNS)
    .eq("course_slug", courseSlug)
    .eq("module_number", flagged.module_number)
    .in("position", [flagged.position - 1, flagged.position + 1])
    .eq("status", "published")
    .not("mux_playback_id", "is", null);
  if (error) {
    console.warn(`[class-preview] ${courseSlug} second part unavailable: ${error.code ?? "read failed"}`);
    return [flagged];
  }
  const others = ((data ?? []) as FreePreviewLesson[]).filter((row) => sameLesson(row, flagged));
  return [flagged, ...others].sort((a, b) => a.position - b.position);
}
