import { type Placement } from "@/lib/titration";

/**
 * The Counting Ladder — the product's one signature visual (spec §9).
 * Deep-teal rails, a warm coral glow on the current rung. Everything else
 * in the app stays quiet so this reads as the memorable element.
 */
const RUNGS: { code: Placement | "CPX"; label: string }[] = [
  { code: "L0", label: "Just starting" },
  { code: "L1", label: "One-knower" },
  { code: "L2", label: "Two-knower" },
  { code: "L3", label: "Three-knower" },
  { code: "L4", label: "Four-knower" },
  { code: "CP", label: "Counts any set" },
  { code: "CPX", label: "One more, one fewer" },
];

/**
 * Plain meanings for the rungs, in the words of the landing page's own
 * explanation ("What the counting ladder is"). The last rung has no
 * explanation there yet, so it is deliberately left out rather than invented.
 */
const GLOSSES: { code: Placement; label: string; meaning: string }[] = [
  { code: "CP", label: "Counts any set", meaning: "Counting itself tells them how many." },
  { code: "L4", label: "Four-knower", meaning: "“Four” has clicked too." },
  { code: "L3", label: "Three-knower", meaning: "“Three” has clicked too." },
  { code: "L2", label: "Two-knower", meaning: "“Two” has clicked. Ask for three and you may still get a fistful." },
  { code: "L1", label: "One-knower", meaning: "Right every time for one block. Ask for three and you get a fistful." },
  { code: "L0", label: "Just starting", meaning: "The number words are still a song." },
];

/**
 * The rungs and their meanings as a list, from the top rung down, for screen readers (`sr-only`):
 * the ladder itself is one picture to them.
 */
export function LadderGloss({ className }: { className?: string }) {
  return (
    <dl className={["flex flex-col gap-3 text-sm text-ink", className].filter(Boolean).join(" ")} aria-label="What each rung means">
      {GLOSSES.map((g) => (
        <div key={g.code}>
          <dt className="font-semibold text-ink-deep">{g.label}</dt>
          <dd className="text-ink-soft">{g.meaning}</dd>
        </div>
      ))}
    </dl>
  );
}

export function Ladder({
  current,
  nearCP = false,
  animate = false,
  meanings = false,
  className,
}: {
  current?: Placement | "CPX";
  nearCP?: boolean;
  animate?: boolean;
  /** Say what each rung means: inside it on a phone, beside it on anything wider. */
  meanings?: boolean;
  className?: string;
}) {
  // Bottom rung at the bottom: render high-to-low.
  const ordered = [...RUNGS].reverse();
  return (
    <div
      className={className}
      role="img"
      aria-label={
        current
          ? `Counting ladder, current rung: ${RUNGS.find((r) => r.code === current)?.label}`
          : "Counting ladder"
      }
    >
      <div className={`relative mx-auto flex w-full flex-col gap-2 print:break-inside-avoid ${meanings ? "" : "max-w-xs"}`}>
        {/* rails: with the meanings beside it, the ladder is the first 20rem */}
        <div className="pointer-events-none absolute inset-y-2 left-6 w-1 rounded bg-teal" />
        <div className={`pointer-events-none absolute inset-y-2 right-6 w-1 rounded bg-teal ${meanings ? "sm:left-[18.25rem] sm:right-auto" : ""}`} />
        {ordered.map((rung) => {
          const isCurrent = current === rung.code;
          const isNear = nearCP && rung.code === "CP" && current === "L4";
          const done =
            current &&
            RUNGS.findIndex((r) => r.code === rung.code) <
              RUNGS.findIndex((r) => r.code === current);
          const meaning = meanings && GLOSSES.find((g) => g.code === rung.code)?.meaning;
          const box = (
            <div
              key={rung.code}
              className={[
                "relative z-10 flex flex-col items-center justify-center rounded-xl px-4 py-3 text-center text-sm font-medium transition-all",
                isCurrent
                  ? "bg-rung-glow text-ink-deep ring-2 ring-teal"
                  : isNear
                    ? "bg-[color-mix(in_srgb,var(--color-rung-glow)_50%,var(--color-ground))] text-ink-deep ring-1 ring-teal/50"
                    : done
                      ? "bg-[color-mix(in_srgb,var(--color-rung-glow)_60%,var(--color-ground))] text-ink"
                      : "bg-tint text-ink-muted",
                isCurrent && animate ? "motion-safe:animate-rung-arrive" : "",
              ].join(" ")}
            >
              {meanings ? <span className="text-ink-deep max-sm:text-base">{rung.label}</span> : rung.label}
              {meaning && <span className="mt-0.5 font-normal text-ink-soft sm:hidden">{meaning}</span>}
            </div>
          );
          return meanings ? (
            <div key={rung.code} className="sm:grid sm:grid-cols-[20rem_minmax(0,1fr)] sm:items-center sm:gap-6">
              {box}
              {meaning && <span className="text-sm text-ink-soft max-sm:hidden">{meaning}</span>}
            </div>
          ) : box;
        })}
      </div>
    </div>
  );
}
