import { createElement } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it, vi } from "vitest";

// The card page needs only how a code is spelled, which lib/gift knows without a database.
vi.mock("@/lib/gift.server", async () => ({ normalizeGiftCode: (await import("@/lib/gift")).normalizeGiftCode }));

const { default: GiftCardPage } = await import("@/app/gift/card/page");
const { FormError } = await import("@/components/form-error");

const words = (html: string) => html.replace(/<[^>]+>/g, "");
const card = async (code?: string | string[]) =>
  words(renderToStaticMarkup(await GiftCardPage({ searchParams: Promise.resolve({ code }) })));

describe("a page opened from a damaged link", () => {
  it("shows the gift card, with a blank code when it can't tell which one was meant", async () => {
    expect(await card("np 7q4k 2m8p")).toContain("NP-7Q4K-2M8P");
    for (const damaged of [["NP-7Q4K-2M8P", "NP-AAAA-BBBB"], " ", undefined]) {
      expect(await card(damaged)).toContain("NP-XXXX-XXXX");
    }
  });

  it("shows a form's error when the link says it twice", () => {
    const message = ["Wrong password.", "Wrong password."] as unknown as string;
    expect(words(renderToStaticMarkup(createElement(FormError, { message, field: "password" })))).toContain("Wrong password.");
  });
});
