import { readFileSync } from "node:fs";
import { join } from "node:path";
import { describe, expect, it } from "vitest";
import { GIFT_REFUND_POLICY, TALLYKIN_REFUND_POLICY } from "@/lib/refund-policy";

const words = (path: string) =>
  readFileSync(join(__dirname, "../..", path), "utf8")
    .replace(/<[^>]+>/g, " ").replace(/&rsquo;|&#39;/g, "’").replace(/\s+/g, " ");

describe("Tallykin's refund lines say what the terms of sale say", () => {
  const terms = words("terms-of-sale/index.html");

  it("Tallykin: a full refund within 14 days of buying", () => {
    expect(terms).toContain("Full refund on Tallykin within 14 days of buying");
    expect(TALLYKIN_REFUND_POLICY).toBe("Full refund within 14 days of buying.");
  });

  it("gift codes: a refund within 14 days of buying, unless the code has been redeemed", () => {
    expect(terms).toContain("a refund on a gift code within 14 days if it has not been redeemed");
    expect(GIFT_REFUND_POLICY).toBe("Refund within 14 days of buying, if the code hasn’t been redeemed.");
    // The terms never call this one a full refund, so neither does the buy button.
    expect(GIFT_REFUND_POLICY).not.toMatch(/full/i);
  });
});
