import "server-only";
import { createClient, createServiceClient } from "@/lib/supabase/server";
import {
  CLASS_COURSES, INFANT_COURSE, INFANT_MODULE_LESSON_COUNTS, PRESCHOOL_COURSE, FAMILY_MODULE_LESSON_COUNTS, familySalesGate, PRESCHOOL_MODULE_LESSON_COUNTS,
  TODDLER_COURSE, TODDLER_MODULE_LESSON_COUNTS, infantSalesGate, ownsToddlerClass, preschoolSalesGate, toddlerSalesGate,
  type ClassCourseSlug, type ClassLesson,
} from "@/lib/classes";
import { freePreviewPartsWith, type FreePreviewLesson } from "@/lib/class-preview";
import { classJourney, type JourneyProgressRow } from "@/lib/class-journey";

export async function hasClassAccess(userId: string, courseSlug: ClassCourseSlug = TODDLER_COURSE.slug): Promise<boolean> {
  const supabase = await createClient();
  const { data, error } = await supabase
    .from("entitlements")
    .select("expires_at, source, source_ref")
    .eq("user_id", userId)
    .eq("product_scope", CLASS_COURSES[courseSlug].scope);
  if (error) throw new Error(`Could not check class ownership: ${error.message}`);
  return ownsToddlerClass(data ?? [], new Date());
}

/** Every class this account owns, in one read. */
export async function ownedClassSlugs(userId: string): Promise<ClassCourseSlug[]> {
  const supabase = await createClient();
  const { data, error } = await supabase
    .from("entitlements")
    .select("product_scope, expires_at, source, source_ref")
    .eq("user_id", userId)
    .in("product_scope", Object.values(CLASS_COURSES).map((course) => course.scope));
  if (error) throw new Error(`Could not check class ownership: ${error.message}`);
  const now = new Date();
  return (Object.keys(CLASS_COURSES) as ClassCourseSlug[]).filter((slug) =>
    ownsToddlerClass((data ?? []).filter((row) => row.product_scope === CLASS_COURSES[slug].scope), now));
}

export async function publishedLessons(courseSlug: ClassCourseSlug = TODDLER_COURSE.slug): Promise<ClassLesson[]> {
  const { data, error } = await createServiceClient()
    .from("class_lessons")
    .select("*")
    .eq("course_slug", courseSlug)
    .eq("status", "published")
    .order("module_number")
    .order("position");
  if (error) throw new Error(`Could not load lessons: ${error.message}`);
  return (data ?? []) as ClassLesson[];
}

/** The class's free sample lesson, every part of it in order; empty when none is published with a video. */
export function freePreviewParts(courseSlug: ClassCourseSlug): Promise<FreePreviewLesson[]> {
  return freePreviewPartsWith(createServiceClient(), courseSlug);
}

/** A published lesson's title, for the browser tab; null when there is none. */
export async function publishedLessonTitle(courseSlug: ClassCourseSlug, slug: string): Promise<string | null> {
  const { data } = await createServiceClient()
    .from("class_lessons")
    .select("title")
    .eq("course_slug", courseSlug)
    .eq("slug", slug)
    .eq("status", "published")
    .maybeSingle();
  return (data?.title as string | undefined) ?? null;
}

/** Open sales only after every promised lesson is published. */
export async function classSalesOpen(courseSlug: ClassCourseSlug = TODDLER_COURSE.slug, userId?: string): Promise<boolean> {
  const course = {
    infant: { required: INFANT_MODULE_LESSON_COUNTS, gate: infantSalesGate, prefix: "INFANT" },
    preschool: { required: PRESCHOOL_MODULE_LESSON_COUNTS, gate: preschoolSalesGate, prefix: "PRESCHOOL" },
    toddlerhood: { required: TODDLER_MODULE_LESSON_COUNTS, gate: toddlerSalesGate, prefix: "TODDLER" },
    family: { required: FAMILY_MODULE_LESSON_COUNTS, gate: familySalesGate, prefix: "FAMILY" },
  }[courseSlug];
  const lessons = await publishedLessons(courseSlug);
  const gate = course.gate({
    salesFlag: process.env[`${course.prefix}_CLASS_SALES_ENABLED`],
    vercelEnv: process.env.VERCEL_ENV,
    previewUserId: process.env[`${course.prefix}_CLASS_PREVIEW_USER_ID`],
    testUserId: process.env[`${course.prefix}_CLASS_TEST_USER_ID`],
    userId,
    moduleCounts: course.required.map((_, index) =>
      lessons.filter((lesson) => lesson.module_number === index + 1).length),
  });
  // The reason names the failing condition only; it never holds a value.
  if (!gate.open) console.warn(`[class-sales] ${courseSlug} enrollment closed: ${gate.reason}`);
  return gate.open;
}

/**
 * Every progress row this account can read (RLS: its own). Callers scope rows
 * to one class through that class's published lessons (lib/class-journey).
 * updated_at (migration 0008) tells which lesson the parent touched last.
 */
export async function progressForUser(userId: string): Promise<JourneyProgressRow[]> {
  const supabase = await createClient();
  const { data, error } = await supabase.from("class_progress")
    .select("lesson_id, position_seconds, completed_at, updated_at")
    .eq("user_id", userId);
  if (error) throw new Error(`Could not load class progress: ${error.message}`);
  return (data ?? []) as JourneyProgressRow[];
}

/** Where a parent landing on a class's welcome page goes: its first lesson, or the one they're up to if they've begun. */
export async function welcomeLesson(userId: string, courseSlug: ClassCourseSlug): Promise<{ firstLessonSlug?: string; started: boolean }> {
  const [lessons, progress] = await Promise.all([publishedLessons(courseSlug), progressForUser(userId).catch(() => [])]);
  const journey = classJourney(lessons, progress);
  const started = journey.status === "in-progress";
  return { firstLessonSlug: (started ? journey.next : lessons[0])?.slug, started };
}
