import { beforeEach, describe, expect, it, vi } from "vitest";

const state = vi.hoisted(() => ({ parts: [] as { mux_playback_id: string | null; duration_seconds: number | null }[], configured: true }));
vi.mock("@/lib/classes.server", () => ({ freePreviewParts: async () => state.parts }));
vi.mock("@/lib/mux.server", () => ({
  signedPlaybackToken: (id: string, seconds: number | null) => {
    if (!state.configured) throw new Error("Mux signed playback is not fully configured");
    return { token: `token-${id}`, expiresAt: 1000 + (seconds ?? 0) };
  },
}));

const { freePreviewPlayback } = await import("@/lib/class-preview-playback");

describe("free lesson playback", () => {
  beforeEach(() => {
    state.configured = true;
    state.parts = [{ mux_playback_id: "v1", duration_seconds: 437 }, { mux_playback_id: "v2", duration_seconds: 420 }];
  });

  it("signs each part for its own video, and repeats Part 1 where older pages look", async () => {
    const response = await freePreviewPlayback("infant");
    expect(response.headers.get("Cache-Control")).toBe("private, no-store");
    const one = { playbackId: "v1", token: "token-v1", expiresAt: 1437 };
    expect(await response.json()).toEqual({ ...one, parts: [one, { playbackId: "v2", token: "token-v2", expiresAt: 1420 }] });
  });

  it("answers 404 with no free lesson and 503 when signing is not set up", async () => {
    state.configured = false;
    expect((await freePreviewPlayback("infant")).status).toBe(503);
    state.parts = [];
    expect((await freePreviewPlayback("infant")).status).toBe(404);
    state.parts = [{ mux_playback_id: null, duration_seconds: 437 }];
    expect((await freePreviewPlayback("infant")).status).toBe(404);
  });
});
