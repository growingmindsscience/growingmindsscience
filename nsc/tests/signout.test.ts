import { beforeEach, describe, expect, it, vi } from "vitest";

// Two people in one household can be signed in to one account, each on a device of their own.
const signOut = vi.fn(async () => ({ error: null }));
const redirect = vi.fn();
vi.mock("@/lib/supabase/server", () => ({ createClient: async () => ({ auth: { signOut } }) }));
vi.mock("@/lib/backfill.server", () => ({ backfillEntitlementsForUser: vi.fn() }));
vi.mock("next/navigation", () => ({ redirect }));
vi.mock("next/cache", () => ({ revalidatePath: vi.fn() }));
vi.mock("next/headers", () => ({ cookies: vi.fn() }));

const { signout, signoutClasses } = await import("@/app/auth/actions");

beforeEach(() => {
  signOut.mockClear();
  redirect.mockClear();
});

describe("signing out", () => {
  it.each([
    ["Tallykin", signout, "/"],
    ["the classes", signoutClasses, "/class-login"],
  ])("%s: ends the session on this device only", async (_name, action, lands) => {
    await action();
    expect(signOut).toHaveBeenCalledTimes(1);
    expect(signOut).toHaveBeenCalledWith({ scope: "local" });
    expect(redirect).toHaveBeenCalledWith(lands);
  });
});
