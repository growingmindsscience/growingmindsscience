import { readFileSync } from "node:fs";
import { join } from "node:path";
import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it, vi } from "vitest";
import { enrollingCourse } from "@/lib/class-paths";
import { CLASS_BUNDLES, CLASS_COURSES } from "@/lib/classes";

const state = vi.hoisted(() => ({ code: null as string | null }));
vi.mock("server-only", () => ({}));
vi.mock("@/lib/gift.server", () => ({ giftCodeForSession: async () => state.code }));
const { enrollBack } = await import("@/components/class-chrome");
const { default: GiftSuccessPage } = await import("@/app/gift/success/page");
const { ClassLessonText } = await import("@/components/class-this-week");

describe("the way back out of buying", () => {
  const pricing = readFileSync(join(__dirname, "../../pricing.html"), "utf8");

  it("goes to the bundle's own row on pricing", () => {
    const rows = CLASS_BUNDLES.map((bundle) => {
      const course = enrollingCourse(`/app/classes/${bundle.slug}/enroll`);
      expect(course).toBe(bundle);
      return new URL(enrollBack(bundle).href, "https://example.com").hash.slice(1);
    });
    expect(rows).toEqual(["all-four", "all-three"]);
    for (const [i, id] of rows.entries()) {
      const row = pricing.slice(pricing.indexOf(`id="${id}"`)).split('class="pl-row"')[0];
      expect(row).toContain(CLASS_BUNDLES[i].priceDisplay);
    }
  });

  it("goes to a class's own page", () => {
    for (const course of Object.values(CLASS_COURSES)) expect(enrollBack(course).href).toContain(course.detailsPath);
  });
});

describe("a lesson recorded before the check-in was renamed", () => {
  const read = (...paragraphs: string[]) =>
    renderToStaticMarkup(ClassLessonText({ courseSlug: "preschool", lessonSlug: "early-math-the-counting-ladder", paragraphs }));

  it("says what the check-in is called now, only where the old name is", () => {
    const old = read("If you'd like help, Number Path on the Growing Minds Science site is a short check-in.", "Games help too.");
    expect(old.match(/now called/g)).toHaveLength(1);
    expect(old).toMatch(/That check-in is now called <a[^>]*>Tallykin<\/a>/);
    expect(read("If you'd like help, Tallykin is a short check-in.")).not.toContain("now called");
  });
});

describe("the page after buying a gift", () => {
  const heading = async (code: string | null) => {
    state.code = code;
    const html = renderToStaticMarkup(await GiftSuccessPage({ searchParams: Promise.resolve({ session_id: "cs_test_1" }) }));
    return /<h1[^>]*>([^<]*)<\/h1>/.exec(html)?.[1];
  };

  it("says the gift is ready only once its code is", async () => {
    expect(await heading("NP-ABCD-EFGH")).toBe("Thank you. The gift is ready.");
    expect(await heading(null)).toBe("Thank you. Your gift code is on its way.");
  });
});
