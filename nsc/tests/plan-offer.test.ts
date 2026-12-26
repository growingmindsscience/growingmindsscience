import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it, vi } from "vitest";

const state = vi.hoisted(() => ({ ctx: null as unknown }));
vi.mock("@/lib/auth", () => ({ requireAuth: async () => ({ id: "parent" }) }));
vi.mock("@/lib/tz.server", () => ({ getTimeZone: async () => "America/Los_Angeles" }));
vi.mock("@/lib/entitlements.server", () => ({ hasFullAccess: async () => false }));
vi.mock("@/lib/plan.server", () => ({ getPlanContext: async () => state.ctx }));
vi.mock("@/lib/audio.server", () => ({ getAudioManifest: async () => ({ games: {} }) }));
vi.mock("@/components/game-card", () => ({ GameCard: () => null }));
const { default: PlanPage } = await import("@/app/app/child/[id]/plan/page");

/** What the "Unlock the full plan" box says to the parent of a child this old. */
async function offer(months: number, instrument: "give_n" | "point_and_seek", confidence = "high"): Promise<string | undefined> {
  const now = new Date();
  const born = new Date(Date.UTC(now.getUTCFullYear(), now.getUTCMonth() - months, 1));
  state.ctx = {
    child: { id: "mia", nickname: "Mia", birth_month: born.toISOString().slice(0, 10) },
    placement: "L2",
    nearCP: false,
    confidence,
    instrument,
    assessedAt: now.toISOString(),
    plan: { games: [], prompts: ["Count the stairs."] },
    recentPlays: [],
  };
  const html = renderToStaticMarkup(await PlanPage({ params: Promise.resolve({ id: "mia" }) }));
  return /Unlock the full plan<\/h2><p[^>]*>(.*?)<\/p>/s.exec(html)?.[1].replace(/<[^>]*>/g, "");
}

describe("the full plan's offer on a free plan page", () => {
  const start = "All three games each week, the whole week of prompts to read ahead, ";
  const end = "and the printable pack. One payment, yours for good.";

  it("names the age comparison when the progress page can show it", async () => {
    expect(await offer(40, "give_n")).toBe(`${start}Mia’s place in the typical range for their age on the progress page, ${end}`);
  });

  it("leaves it out for a Point and Seek read, and past the ages the published ranges cover", async () => {
    expect(await offer(26, "point_and_seek")).toBe(start + end);
    expect(await offer(65, "give_n")).toBe(start + end);
  });

  it("leaves it out after a check-in too unclear to compare with age", async () => {
    expect(await offer(40, "give_n", "low")).toBe(start + end);
  });
});
