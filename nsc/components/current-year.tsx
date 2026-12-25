"use client";

import { useSyncExternalStore } from "react";

const neverChanges = () => () => {};

/**
 * This year, for the footer. A page built ahead of time carries the year it was
 * built in, so the browser reads its own calendar once the page arrives, and
 * the footer turns over on January 1 with no new release.
 */
export function CurrentYear({ rendered }: { rendered: number }) {
  return useSyncExternalStore(neverChanges, () => new Date().getFullYear(), () => rendered);
}
