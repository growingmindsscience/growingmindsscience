import type { CSSProperties } from "react";

/**
 * The hill in the signature, as a place: the main site opens its pages on it at
 * sunrise and closes them on it at night (assets/css/hill.css; painted by
 * scripts/paint/). Decoration only. The files in public/world are copies of the
 * site's own, kept equal by tests/world.test.ts.
 */
const PEOPLE = {
  /** A parent and child walking. */
  walk: { width: 346, height: 420, tall: 200 },
  /** A parent crouched with a child, both waving. */
  wave: { width: 336, height: 290, tall: 145 },
  /** A parent and child with blocks. */
  blocks: { width: 363, height: 290, tall: 145 },
} as const;

/** The hill in the morning (evening in the dark theme), with one family on it: at the house, or at the mailbox. */
export function Horizon({ who, at = "house", className = "" }: { who: keyof typeof PEOPLE; at?: "house" | "mailbox"; className?: string }) {
  const { width, height, tall } = PEOPLE[who];
  return (
    <div aria-hidden="true" className={`horizon ${at === "mailbox" ? "horizon--mailbox " : ""}${className}`}>
      <span className="horizon__who" style={{ "--tall": `${tall}px` } as CSSProperties}>
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img src={`/nsc/world/${who}.webp`} alt="" width={width} height={height} decoding="async" />
      </span>
    </div>
  );
}

/** The same hill after dark, at the foot of every page, with one window still lit. */
export function Night() {
  return <div aria-hidden="true" className="night"><i className="night__window" /></div>;
}
