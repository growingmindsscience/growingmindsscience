import { existsSync, readFileSync } from "node:fs";
import { join } from "node:path";
import { afterEach, describe, expect, it, vi } from "vitest";
import type { SupabaseClient } from "@supabase/supabase-js";
import { CLASS_PREVIEW_PATHS, INFANT_PREVIEW_PATH, classLessonNumber, freePreviewPartsWith } from "../lib/class-preview";
import { INFANT_MODULE_LESSON_COUNTS } from "../lib/classes";
import { isPublicPath } from "../lib/supabase/middleware";
import { FakeDb, type Row } from "./fake-supabase";

const asDb = (db: FakeDb) => db as unknown as SupabaseClient;
const root = join(__dirname, "..");

function lesson(overrides: Row): Row {
  return {
    course_slug: "infant", module_number: 1, title: String(overrides.slug), summary: "", transcript: "Words.", duration_seconds: 600,
    mux_playback_id: `playback-${overrides.slug}`, status: "published", is_free_preview: false, ...overrides,
  };
}

describe("free preview lesson", () => {
  afterEach(() => vi.restoreAllMocks());

  it("returns only the flagged, published lesson of the class asked for", async () => {
    const db = new FakeDb().seed("class_lessons", [
      lesson({ id: "a", slug: "born-ready-to-connect", position: 1 }),
      lesson({ id: "b", slug: "serve-and-return", position: 3, is_free_preview: true }),
      lesson({ id: "c", slug: "a-brain-built-by-experience", position: 2 }),
      lesson({ id: "t", slug: "toddler-sample", course_slug: "toddlerhood", is_free_preview: true }),
    ]);
    const found = await freePreviewPartsWith(asDb(db), "infant");
    expect(found.map((row) => row.id)).toEqual(["b"]);
    expect(found[0].position).toBe(3);
    expect(found[0].mux_playback_id).toBe("playback-serve-and-return");
    expect(await freePreviewPartsWith(asDb(db), "preschool")).toEqual([]);
  });

  it("has no preview while the flagged lesson is a draft or has no video", async () => {
    const draft = new FakeDb().seed("class_lessons", [
      lesson({ id: "b", slug: "serve-and-return", is_free_preview: true, status: "draft" }),
    ]);
    expect(await freePreviewPartsWith(asDb(draft), "infant")).toEqual([]);
    const noVideo = new FakeDb().seed("class_lessons", [
      lesson({ id: "b", slug: "serve-and-return", is_free_preview: true, mux_playback_id: null }),
    ]);
    expect(await freePreviewPartsWith(asDb(noVideo), "infant")).toEqual([]);
  });

  it("treats a failed read, such as the column before its migration, as no preview", async () => {
    const warn = vi.spyOn(console, "warn").mockImplementation(() => {});
    const db = new FakeDb().fail("class_lessons", "select", { code: "42703", message: "column class_lessons.is_free_preview does not exist" });
    expect(await freePreviewPartsWith(asDb(db), "infant")).toEqual([]);
    expect(warn).toHaveBeenCalledWith("[class-preview] infant preview unavailable: 42703");
  });

  it("numbers a lesson across the whole class, two parts to a lesson", () => {
    expect(classLessonNumber(INFANT_MODULE_LESSON_COUNTS, 1, 5)).toBe(3);
    expect(classLessonNumber(INFANT_MODULE_LESSON_COUNTS, 1, 6)).toBe(3);
    expect(classLessonNumber(INFANT_MODULE_LESSON_COUNTS, 2, 1)).toBe(6);
    expect(classLessonNumber(INFANT_MODULE_LESSON_COUNTS, 4, 8)).toBe(16);
  });
});

describe("a free lesson in two parts", () => {
  afterEach(() => vi.restoreAllMocks());

  // Module 1 of the infant class as it is published: two rows to a lesson, one of them flagged.
  const module1 = (changes: Record<string, Row> = {}) => [
    lesson({ id: "2b", slug: "a-brain-built-2", title: "A Brain Built by Experience, Part 2", position: 4 }),
    lesson({ id: "3a", slug: "serve-and-return", title: "Serve and Return, Part 1", position: 5, is_free_preview: true }),
    lesson({ id: "3b", slug: "serve-and-return-2", title: "Serve and Return, Part 2", position: 6 }),
    lesson({ id: "4a", slug: "states-and-crying", title: "States and Crying, Part 1", position: 7 }),
  ].map((row) => ({ ...row, ...changes[String(row.id)] }));
  const ids = async (rows: Row[]) =>
    (await freePreviewPartsWith(asDb(new FakeDb().seed("class_lessons", rows)), "infant")).map((row) => row.id);

  it("opens both parts, in order, and neither neighbouring lesson", async () => {
    expect(await ids(module1())).toEqual(["3a", "3b"]);
    // Flagging Part 2 instead opens the same lesson.
    expect(await ids(module1({ "3a": { is_free_preview: false }, "3b": { is_free_preview: true } }))).toEqual(["3a", "3b"]);
  });

  it("never opens a paid lesson that merely sits next to it", async () => {
    // Part 2 moved away: what now follows Part 1 is a different lesson.
    expect(await ids(module1({ "3b": { position: 9 }, "4a": { position: 6 } }))).toEqual(["3a"]);
    // The same title in another module or another class is another lesson.
    expect(await ids(module1({ "3b": { module_number: 2 } }))).toEqual(["3a"]);
    expect(await ids(module1({ "3b": { course_slug: "preschool" } }))).toEqual(["3a"]);
    // Two rows that share a title but have no part numbers are not one lesson.
    expect(await ids(module1({ "3a": { title: "Serve and Return" }, "3b": { title: "Serve and Return" } }))).toEqual(["3a"]);
  });

  it("keeps Part 1 when Part 2 is a draft, has no video, or cannot be read", async () => {
    expect(await ids(module1({ "3b": { status: "draft" } }))).toEqual(["3a"]);
    expect(await ids(module1({ "3b": { mux_playback_id: null } }))).toEqual(["3a"]);
    const warn = vi.spyOn(console, "warn").mockImplementation(() => {});
    const db = new FakeDb().seed("class_lessons", module1());
    const from = db.from.bind(db);
    let reads = 0;
    vi.spyOn(db, "from").mockImplementation((table) => {
      if (++reads === 2) db.fail("class_lessons", "select", { code: "57014", message: "timeout" }, 1);
      return from(table);
    });
    expect((await freePreviewPartsWith(asDb(db), "infant")).map((row) => row.id)).toEqual(["3a"]);
    expect(warn).toHaveBeenCalledWith("[class-preview] infant second part unavailable: 57014");
  });
});

describe("free preview access", () => {
  it("opens the preview page to signed-out visitors and nothing else in the class", () => {
    expect(isPublicPath(INFANT_PREVIEW_PATH)).toBe(true);
    expect(isPublicPath("/classes")).toBe(false);
    expect(isPublicPath("/classes/infant")).toBe(false);
    expect(isPublicPath(`${INFANT_PREVIEW_PATH}/other`)).toBe(false);
    expect(isPublicPath("/app/classes/infant")).toBe(false);
    expect(isPublicPath("/app/classes/infant/lessons/serve-and-return")).toBe(false);
  });

  it("opens every class's preview page and nothing beneath it", () => {
    for (const path of Object.values(CLASS_PREVIEW_PATHS)) {
      expect(isPublicPath(path)).toBe(true);
      expect(isPublicPath(`${path}/other`)).toBe(false);
    }
    expect(isPublicPath("/app/classes/toddlerhood/lessons/inside-a-tantrum")).toBe(false);
  });

  it.each(Object.entries(CLASS_PREVIEW_PATHS))("signs %s playback for its own class without reading the request", (slug, path) => {
    const src = readFileSync(join(root, `app/api${path}/playback/route.ts`), "utf8")
      .replace(/\/\*[\s\S]*?\*\//g, "").replace(/\/\/.*$/gm, "");
    expect(src).toMatch(/export async function GET\(\)/);
    expect(src).not.toMatch(/params|searchParams|request|cookies|headers\(\)/);
    expect(src).toMatch(/export const dynamic = "force-dynamic"/);
    expect(src).toContain(`freePreviewPlayback("${slug}")`);
    expect(existsSync(join(root, `app${path}/page.tsx`))).toBe(true);
  });

  it("each preview route matches the player's playback URL", () => {
    const player = readFileSync(join(root, "components/class-player.tsx"), "utf8");
    expect(player).toContain("/nsc/api/classes/${courseSlug}/preview/playback");
    for (const [slug, path] of Object.entries(CLASS_PREVIEW_PATHS)) expect(path).toBe(`/classes/${slug}/preview`);
  });

  it("reads the later part's video from the same response", () => {
    const player = readFileSync(join(root, "components/class-player.tsx"), "utf8");
    const route = readFileSync(join(root, "lib/class-preview-playback.ts"), "utf8");
    expect(player).toContain("answer?.parts?.[previewPart - 1]");
    expect(route).toContain("{ ...parts[0], parts }");
  });

  it("flags one lesson and adds no policy that would expose lessons to the API", () => {
    const sql = readFileSync(join(root, "supabase/migrations/0017_free_preview_lesson.sql"), "utf8")
      .replace(/--.*$/gm, "");
    expect(sql).not.toMatch(/create policy|grant /i);
    expect(sql).toMatch(/unique index[\s\S]*\(course_slug\) where is_free_preview/);
    const updates = sql.match(/update[\s\S]*?;/gi) ?? [];
    expect(updates).toHaveLength(1);
    expect(updates[0]).toMatch(/where course_slug = 'infant' and slug = 'serve-and-return'/);
  });
});
