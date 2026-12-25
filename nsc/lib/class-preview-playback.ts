import { NextResponse } from "next/server";
import type { ClassCourseSlug } from "@/lib/classes";
import { freePreviewParts } from "@/lib/classes.server";
import { signedPlaybackToken } from "@/lib/mux.server";

/**
 * Playback for one class's free lesson, open to anyone. Each route passes a
 * fixed class and reads nothing from the request: the only videos it can sign
 * are the parts of that class's published free lesson, and a Mux token is
 * bound to one playback id, so no token for another lesson can come out of it.
 * `parts` holds one entry per part, in order; the first is repeated at the top
 * level, where a page opened before the lesson had parts still looks for it.
 */
export async function freePreviewPlayback(courseSlug: ClassCourseSlug) {
  const videos = (await freePreviewParts(courseSlug)).flatMap((part) =>
    part.mux_playback_id ? [{ playbackId: part.mux_playback_id, seconds: part.duration_seconds }] : []);
  if (!videos.length) {
    return NextResponse.json({ error: "Video unavailable" }, { status: 404 });
  }
  try {
    const parts = videos.map(({ playbackId, seconds }) => ({ playbackId, ...signedPlaybackToken(playbackId, seconds) }));
    return NextResponse.json({ ...parts[0], parts }, {
      headers: { "Cache-Control": "private, no-store" },
    });
  } catch {
    return NextResponse.json({ error: "Video is not configured" }, { status: 503 });
  }
}
