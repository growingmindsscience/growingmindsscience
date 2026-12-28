import { Suspense } from "react";
import { EvidenceBack, EvidenceBackPlain } from "@/components/evidence-back";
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
      "Children learn what number words mean one at a time: first one, then two, then three. Researchers call these steps knower levels. Our check-in, Feed-the-Bear, is a home version of the task these labs built to find a child’s step: asking for a number of things and seeing how many you get.",
  },
  {
    prefix: ["ev.numbertalk."],
    title: "Number talk",
    blurb:
      "Why the plan has a ten-second prompt each day. How much parents talk about numbers, and which numbers they use, goes along with what children learn, and in trials it changed what they learned.",
  },
  {
    prefix: ["ev.boardgame.", "ev.spatial."],
    title: "The games",
    blurb:
      "Board games with the numbers in a row are the most-studied home activity here. The effects are real but modest, and strongest when one adult plays with one child. One school trial, with its plan published ahead of time, found none. The trial evidence for counting in books at the child’s own level is under Number talk.",
  },
  {
    prefix: ["ev.protocol."],
    title: "Running it at home",
    blurb:
      "Studies of how well a check like this holds up when it’s repeated or done from a distance, why the way it’s given and scored matters, and a pointing version for the youngest children.",
  },
  {
    prefix: ["ev.mathanx."],
    title: "For math-anxious parents",
    blurb:
      "Why every line is written out for you. When a parent who feels anxious about math often helps with homework, a first or second grader can learn less and pick up the anxiety too. In a trial with first graders, a math-story app to use together helped those families most.",
  },
  {
    prefix: ["ev.exclusion."],
    title: "What we deliberately left out",
    blurb: "What we looked at and chose not to build on.",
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
        <Suspense fallback={<EvidenceBackPlain name={brand.productName} />}><EvidenceBack name={brand.productName} /></Suspense>
        <h1 className="text-3xl text-ink-deep sm:text-4xl">
          The evidence
        </h1>
        <p className="max-w-xl text-lg text-ink">
          These are the studies behind the check-in and the games: what each
          one found, and the one popular idea we looked at and left out. We
          checked each entry against the publisher&rsquo;s record and abstract
          before it went up. Where we read only the abstract, we quote no more
          than the abstract says.
        </p>
      </header>

      <section className="flex flex-col gap-3">
        <h2 className="text-2xl text-ink-deep">What to expect</h2>
        <p className="text-ink">
          The effects are real and modest. Nothing here turns a two-year-old
          into a prodigy, and anyone promising that is selling something else.
          What the research supports is steady, level-matched number talk and
          play adding up over months, and Tallykin is set up that way: a few
          relaxed minutes a day, and rungs that take months.
        </p>
      </section>

      {/* The key to the notes stands with the first group, not on its own. */}
      <p className="-mb-6 text-sm text-ink-muted">
        A few short forms come up in these notes. RCT means a randomized
        controlled trial: children or families were put in groups by chance, so
        the groups can be compared fairly. CP is the cardinal principle: knowing
        that the last number you count is how many there are. 2AFC is a task
        where the child picks one of two.
      </p>

      {/* Citation groups */}
      {GROUPS.map((g, gi) => {
        const rows = citations
          .filter((c) => groupOf(c) === gi)
          .sort((a, b) => a.anchor.localeCompare(b.anchor));
        if (rows.length === 0) return null;
        return (
          <section key={g.title} className="flex flex-col gap-3">
            <h2 className="text-2xl text-ink-deep">{g.title}</h2>
            <p className="text-ink">{g.blurb}</p>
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
        <p className="text-ink">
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

      {/* How to read the labels on a game card */}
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
      </section>

      {/* The numbers come from tests/titration.property.test.ts. */}
      <section className="flex flex-col gap-3">
        <h2 className="text-2xl text-ink-deep">How the check-in is tested</h2>
        <Card>
          <p className="text-ink">
            The check-in picks each next question by fixed rules. Every update
            has to pass an automatic test before the app will load it. The test
            runs the check-in 31,500 times with the computer playing the child,
            covering every rung and three levels of toddler-style mistakes, and
            thousands more times to push it to its limits. It has to finish
            within 18 questions, plus at most one easy one so the game ends on a
            win. The average is seven to nine. When mistakes do push it off the
            true rung, it has to land low more often than high. A toddler placed
            too high gets frustrating games for a week; one placed too low gets
            slightly easy ones. We tuned for the second, and the test enforces
            it.
          </p>
        </Card>
      </section>

      <EnrichmentFooter text={brand.enrichmentFooter} />
    </main>
  );
}
