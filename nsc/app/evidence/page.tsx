import Link from "next/link";
import { getCitations } from "@/lib/content.server";
import { Card, EnrichmentFooter } from "@/components/ui";
import { brand } from "@/lib/config/brand";
import type { Citation } from "@/lib/content-types";
import { NORMS_SOURCES } from "@/lib/norms";
import { DEFAULT_SITE_ORIGIN } from "@/lib/site";
import { curly } from "@/lib/curly";

export const metadata = {
  title: "The evidence | Tallykin",
  description:
    "The studies behind Tallykin: the counting-ladder research, the evidence behind each game, and what we deliberately left out.",
  alternates: { canonical: `${DEFAULT_SITE_ORIGIN}/nsc/evidence` },
};

/** Display order + headings for citation groups, keyed by tag_id prefix. */
const GROUPS: { prefix: string[]; title: string; blurb: string }[] = [
  {
    prefix: ["ev.given.", "ev.knower."],
    title: "The ladder and the check-in",
    blurb:
      "The counting ladder is the knower-level framework, and Feed-the-Bear is a home adaptation of the titrated Give-N task these labs built and refined.",
  },
  {
    prefix: ["ev.numbertalk."],
    title: "Number talk",
    blurb:
      "Why a daily ten-second prompt is on the plan: how much parents talk about number, and which numbers, tracks and causally shifts what children learn.",
  },
  {
    prefix: ["ev.boardgame.", "ev.spatial."],
    title: "The games",
    blurb:
      "The linear board game is the most-studied home activity in this literature: real but modest effects, strongest in one-on-one play, and one preregistered school trial found none. Level-matched book counting carries the core randomized evidence.",
  },
  {
    prefix: ["ev.protocol."],
    title: "Running it at home",
    blurb:
      "Evidence that parent-run and remote assessment holds up, and the protocol adaptations for the youngest children.",
  },
  {
    prefix: ["ev.mathanx."],
    title: "For math-anxious parents",
    blurb:
      "Why every line is scripted: unstructured help from a math-anxious parent can pass the anxiety on, while structured, low-pressure formats buffer it.",
  },
  {
    prefix: ["ev.exclusion."],
    title: "What we deliberately left out",
    blurb:
      "The claims we examined and chose not to build on.",
  },
];

/** A plainer heading than the certified record's own working title. */
const HEADING: Record<string, string> = {
  "ev.exclusion.ans": "The idea we left out: number-sense training",
};

function groupOf(c: Citation): number {
  return GROUPS.findIndex((g) => g.prefix.some((p) => c.tag_id.startsWith(p)));
}

/** A reference with its web address, where it carries one, as a link to the study. */
function Cite({ text }: { text: string }) {
  return text.split(/(https:\/\/doi\.org\/\S*[^\s.,;)])/).map((part, i) =>
    part.startsWith("https://doi.org/") ? (
      <a key={i} href={part} className="text-research underline [overflow-wrap:anywhere]" target="_blank" rel="noopener">
        {part.replace("https://", "")}
      </a>
    ) : part,
  );
}

export default async function EvidencePage() {
  const { citations } = await getCitations();

  return (
    <main className="mx-auto flex min-h-screen max-w-3xl flex-col gap-14 px-6 py-10 sm:py-16">
      <header className="flex flex-col gap-4">
        <Link href="/" className="-mb-2 inline-flex min-h-11 items-center self-start text-sm underline">
          ← {brand.productName}
        </Link>
        <h1 className="text-3xl text-ink-deep sm:text-4xl">
          The evidence
        </h1>
        <p className="max-w-xl text-lg text-ink">
          Tallykin makes narrow claims on purpose. This page is the receipt
          for the check-in and the games: the studies they lean on, what each
          one shows, and the one popular idea we examined and left
          out. Each entry was checked against the publisher&rsquo;s record and
          abstract before it was published here. Where only the abstract was read, we
          quote no more than the abstract reports.
        </p>
      </header>

      {/* How to read the chips */}
      <section className="flex flex-col gap-3">
        <h2 className="text-2xl text-ink-deep">
          How we label evidence in the app
        </h2>
        <p className="text-ink">
          Each game card carries two labels: how strong the evidence is (
          <em>randomized trial</em>, <em>replicated trial</em>,{" "}
          <em>strong correlation</em>, or <em>theory-based</em>) and how much
          the field agrees: <em>high consensus</em>, <em>moderate consensus</em>,
          or <em>emerging</em>. Most early-math products stop at
          &ldquo;research-based.&rdquo; We&rsquo;d rather you see which kind of
          research, per game.
        </p>
        <p className="text-ink">
          A few short forms come up in the notes below. RCT means a randomized
          controlled trial. CP is the cardinal principle: knowing that the last
          number you count is how many there are. 2AFC is a task where the
          child picks one of two.
        </p>
      </section>

      {/* The engine */}
      <section className="flex flex-col gap-3">
        <h2 className="text-2xl text-ink-deep">
          How the question engine is tested
        </h2>
        <Card>
          <p className="text-ink">
            The check-in&rsquo;s question engine is a deterministic state
            machine, and every release must pass an automated certification
            suite before the app will even load its content. In the certified
            acceptance tiers it runs against 31,500 simulated children across
            every rung and three levels of toddler-style noise, and thousands
            more sessions of stress tests on top. It must finish within 18
            questions, plus at most one easy one so the game ends on a win. The
            average is seven to nine. When noise does push it off the true
            rung, its errors are required to land <em>low</em> more often than
            high. An over-placed toddler gets frustrating games for a week; an
            under-placed one gets slightly easy ones. We tuned for the second,
            and the test suite enforces it.
          </p>
        </Card>
      </section>

      {/* Citation groups */}
      {GROUPS.map((g, gi) => {
        const rows = citations
          .filter((c) => groupOf(c) === gi)
          .sort((a, b) => a.anchor.localeCompare(b.anchor));
        if (rows.length === 0) return null;
        return (
          <section key={g.title} className="flex flex-col gap-3">
            <h2 className="text-2xl text-ink-deep">{g.title}</h2>
            <p className="text-sm text-ink-muted">{g.blurb}</p>
            <div className="flex flex-col gap-3">
              {rows.map((c) => (
                <Card key={c.tag_id}>
                  <p className="font-semibold text-ink-deep">{HEADING[c.tag_id] ?? curly(c.anchor)}</p>
                  <p className="mt-1 text-sm leading-relaxed text-ink">
                    {curly(c.claim_scope)}
                  </p>
                  {c.full_cite && (
                    <p className="mt-2 text-xs leading-relaxed text-ink-muted">
                      <Cite text={curly(c.full_cite)} />
                    </p>
                  )}
                </Card>
              ))}
            </div>
          </section>
        );
      })}

      <section className="flex flex-col gap-3" id="for-their-age">
        <h2 className="text-2xl text-ink-deep">
          Where the <span className="whitespace-nowrap max-[18rem]:whitespace-normal">for-their-age</span> ranges come from
        </h2>
        <p className="text-sm text-ink-muted">
          The typical ranges lean on the knower-level studies above (Wynn; Le
          Corre &amp; Carey; Sarnecka &amp; Carey), which find children of the
          same age spread across several rungs, plus a longitudinal sample
          that sets the top of the ranges. The data stop
          at about five, so the app makes no age comparison after that.
        </p>
        <div className="flex flex-col gap-3">
          {NORMS_SOURCES.map((c) => (
            <Card key={c.href}>
              <p className="font-semibold text-ink-deep">{curly(c.anchor)}</p>
              <p className="mt-1 text-sm leading-relaxed text-ink">{curly(c.scope)}</p>
              <p className="mt-2 text-xs leading-relaxed text-ink-muted">
                <Cite text={`${curly(c.cite)} ${c.href}`} />
              </p>
            </Card>
          ))}
        </div>
      </section>

      <section className="flex flex-col gap-3">
        <h2 className="text-2xl text-ink-deep">
          What the effects look like
        </h2>
        <p className="text-ink">
          They&rsquo;re real and modest. Nothing here turns a two-year-old
          into a prodigy, and anyone promising that is selling something else.
          What the research supports is steady, level-matched number talk and
          play adding up over months, and Tallykin is set up that way: a few
          relaxed minutes a day, and rungs that take months.
        </p>
      </section>

      <EnrichmentFooter text={brand.enrichmentFooter} />
    </main>
  );
}
