import { createElement } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it, vi } from "vitest";
import { CLASS_COURSES, type ClassCourseSlug, type ClassLesson } from "@/lib/classes";
import { CLASS_REFUND_POLICY } from "@/lib/refund-policy";

vi.mock("@/components/submit-button", () => ({
  SubmitButton: ({ children }: { children: unknown }) => createElement("button", { type: "submit" }, children as never),
}));
const { ClassOffer } = await import("@/components/class-offer");

const text = (html: string) => html.replace(/<[^>]+>/g, " ").replace(/&#x27;/g, "'").replace(/\s+/g, " ").replace(/ ([.,])/g, "$1");
const row = (n: number, part: number) => ({ id: `${n}-${part}`, module_number: 1, title: `Lesson ${n}, Part ${part}` }) as ClassLesson;
const lessons = [row(1, 1), row(1, 2), row(2, 1), row(2, 2)];
const render = (courseSlug: ClassCourseSlug, extra: { salesOpen?: boolean; error?: string } = {}) =>
  renderToStaticMarkup(createElement(ClassOffer, { courseSlug, lessons, salesOpen: true, checkout: async () => {}, ...extra }));

describe("the way into a class you don't own", () => {
  it.each(Object.keys(CLASS_COURSES) as ClassCourseSlug[])("%s: one button with the price on it, then the terms, then the details", (slug) => {
    const html = render(slug);
    const t = text(html);
    const { priceDisplay, detailsPath } = CLASS_COURSES[slug];
    expect(html.match(/<button/g)).toHaveLength(1);
    const order = [`${priceDisplay} one payment`, "All 2 lessons", `Enroll, ${priceDisplay}`, CLASS_REFUND_POLICY, "AI model of his own voice", "terms of sale", "View class details"].map((mark) => t.indexOf(mark));
    expect(order).not.toContain(-1);
    expect(order).toEqual([...order].sort((a, b) => a - b));
    expect(html).toContain(`${detailsPath}"`);
    // Only the toddler class comes with Ask the research on its own.
    expect(t.includes("Ask the research")).toBe(slug === "toddlerhood");
  });

  it("has no button while sales are closed, and says why when checkout sends someone back", () => {
    expect(render("infant", { salesOpen: false })).not.toContain("<button");
    expect(text(render("infant", { salesOpen: false }))).toContain("Enrollment is not open yet.");
    const back = text(render("infant", { salesOpen: false, error: "not-open" }));
    expect(back).toContain("Enrollment is not open for this account yet.");
    expect(back).not.toContain("Enrollment is not open yet.");
    const failed = text(render("family", { error: "checkout-unavailable" }));
    expect(failed).toContain("Checkout is unavailable right now.");
    // The message is the first thing under the heading, not something to find below the price.
    expect(failed.indexOf("Checkout is unavailable")).toBeLessThan(failed.indexOf("one payment"));
  });
});
