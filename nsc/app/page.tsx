import Link from "next/link";
import { getUser } from "@/lib/auth";
import { getCitations } from "@/lib/content.server";
import { Card, EnrichmentFooter, LinkButton } from "@/components/ui";
import { Horizon } from "@/components/horizon";
import { Ladder, LadderGloss } from "@/components/ladder";
import { brand } from "@/lib/config/brand";
import { DEFAULT_SITE_ORIGIN } from "@/lib/site";

export const metadata = {
  title: `${brand.productName}, a counting check-in for ages 2 to 5 | ${brand.parentSite}`,
  description:
    "You play for about ten minutes with a bowl, ten blocks and any stuffed animal, and it picks counting games to play at home. The check-in is free.",
  alternates: { canonical: `${DEFAULT_SITE_ORIGIN}/nsc` },
};

const PRICE = process.env.NEXT_PUBLIC_NSC_PRICE_DISPLAY ?? "$34";

const STEPS = [
  {
    title: "Play the check-in",
    body: "You read short scripted lines (“Can you feed the bear three?”) and tap what happened. The app picks each next question to fit, so it never drags.",
  },
  {
    title: "See the ladder",
    body: "From about age 2½, your child lands on a rung of the counting ladder: the order most children climb between reciting number words and knowing what they mean. You’ll see the rung in plain words, and what usually comes next.",
  },
  {
    title: "Play the week",
    body: "Household games matched to what the check-in found, plus a daily ten-second number-talk prompt. One matched game each week is free, and the full plan opens all three. A fresh set arrives each week, and every six weeks you re-run the check-in to see where things stand. Rungs take months, so it’s normal to see the same one again at the next check-in.",
  },
];

const FAQ = [
  {
    q: "What ages is this for?",
    a: "Roughly 2 to 5, from first number words to counting any pile. Under about 30 months the check-in automatically switches to Point and Seek, a two-minute game where you read a question (“Which card has two?”) and tap the card your child points to. It picks the games to start with, but it doesn’t name a rung or compare with age.",
  },
  {
    q: "What if the game falls apart halfway?",
    a: "That’s toddlers. Pause any time and pick up where you left off within two days. Off days get a gentler read, never a scary one. And a fresh bear usually fixes everything.",
  },
  {
    q: "Do I need to be good at math?",
    a: "No. Every line you say is written out for you, word for word. There’s nothing to work out ahead of time.",
  },
  {
    q: "What do I get free?",
    a: `The whole check-in (and every re-check-in), one matched game each week, and a daily number-talk prompt, all free. From about age 2½, you also see your child’s place on the ladder, and until about 5, where that sits in the typical range for their age. One payment of ${PRICE} unlocks all three games each week, the whole week of prompts to read ahead, the for-their-age view on the progress page, and the printable pack. Yours for good, no subscription.`,
  },
];

export default async function Home() {
  const user = await getUser();
  const citations = await getCitations();
  const exclusion = citations.citations.find((c) => c.tag_id === "ev.exclusion.ans");
  const start = user ? "/app" : "/signup";
  const startWords = user ? `Open ${brand.productName}` : "Start the free check-in";

  return (
    <main className="mx-auto flex min-h-screen max-w-3xl flex-col gap-14 px-6 py-10 sm:gap-20 sm:py-16">
      {/* Hero */}
      <section className="flex flex-col gap-4 sm:items-center sm:gap-6 sm:text-center">
        <h1 className="text-4xl text-ink-deep sm:text-5xl">
          {brand.productName}, a counting check-in
        </h1>
        <p className="max-w-md text-lg text-ink">
          For ages 2 to 5. You play for about ten minutes with a bowl, ten
          blocks and any stuffed animal, and it picks counting games to play at
          home. Under about age 2½, it&rsquo;s a{" "}
          <span className="whitespace-nowrap">two-minute</span> pointing game on
          your screen instead.
        </p>
        <LinkButton href={start} className="max-sm:w-full">{startWords}</LinkButton>
        {!user && (
          <>
            <p className="max-w-md text-sm text-ink-muted sm:[text-wrap:balance]">
              The check-in is free, and so is one matched game a week.
              You&rsquo;ll make a free account first, with an email and a
              password, so your child&rsquo;s results are saved. The full plan,
              with all three games each week, is {PRICE} once.
            </p>
            <p className="-my-2 text-sm text-ink-muted">
              Already have an account?{" "}
              <Link href="/login" className="inline-flex min-h-11 items-center underline">
                Sign in
              </Link>
            </p>
          </>
        )}
        <Horizon who="blocks" className="-mt-4 sm:-mt-8" />
      </section>

      {/* How it works */}
      <section className="flex flex-col gap-4">
        <h2 className="text-2xl text-ink-deep sm:text-center">
          How it works
        </h2>
        <div className="grid sm:mt-2 sm:grid-cols-3 sm:gap-4">
          {STEPS.map((s) => (
            <Card key={s.title} className="row-on-phones">
              <h3 className="mb-1 text-lg text-ink-deep sm:mb-2">
                {s.title}
              </h3>
              <p className="leading-relaxed text-ink sm:text-sm">{s.body}</p>
            </Card>
          ))}
        </div>
      </section>

      {/* The ladder, explained */}
      <section className="flex flex-col gap-4">
        <h2 className="text-2xl text-ink-deep">
          What the counting ladder is
        </h2>
        <p className="text-ink">
          Somewhere between two and five, most children learn what number
          words mean in the same order: &ldquo;one,&rdquo; then
          &ldquo;two,&rdquo; then &ldquo;three,&rdquo; then
          &ldquo;four.&rdquo; Then the bigger idea comes together, sometimes
          over weeks, sometimes over months: counting itself tells you how
          many. Each step is a rung. Most children reach the top one somewhere
          around three or four, and the timing varies widely among children who
          are all doing fine.
        </p>
        <div className="relative my-2 w-full sm:my-4">
          <Ladder className="w-full" meanings />
          <LadderGloss className="sr-only" />
        </div>
        <p className="text-ink">
          Developmental scientists have mapped these steps for over thirty years
          with a simple game: &ldquo;Can you give me three?&rdquo; The
          Feed-the-Bear check-in is that same game, scripted for your kitchen.
          Each answer decides the next question, a little harder or a little
          easier.
        </p>
        <p className="text-ink">
          Before any family used it, we ran it on a computer tens
          of thousands of times, with the computer playing the child, mistakes
          and lucky guesses included, to check that it finds the right rung.
          When it&rsquo;s off, it lands <em>low</em> more often than high. A
          rung too low means a bored week. A rung too high means a frustrated
          two-year-old. We chose bored.
        </p>
      </section>

      {/* Why the rung matters */}
      <section className="flex flex-col gap-4">
        <h2 className="text-2xl text-ink-deep">
          Why the rung matters
        </h2>
        <p className="text-ink">
          A child who&rsquo;s just cracked &ldquo;two&rdquo; needs completely
          different number talk than one who counts every stuffed animal in the
          house. In a randomized trial of parent number talk, which numbers
          helped depended on where the child stood: small numbers for most,
          bigger ones once a child was further along the climb. Generic
          counting apps send every family the same drills. Tallykin matches
          the games and the daily prompts to where your child is, and changes
          both as they climb.
        </p>
        <Card className="bg-sea-glass/30">
          <p className="text-ink sm:text-sm">
            <span className="font-semibold text-ink-deep">
              Nervous about math yourself?
            </span>{" "}
            You&rsquo;re the parent we wrote every script for. Each game is
            spelled out word for word: what to grab, what to say, when to
            stop. In a trial with first graders, a math-story app that families
            used together helped most when a parent felt anxious about math.
          </p>
        </Card>
      </section>

      {/* Honesty */}
      <section className="flex flex-col gap-4">
        <h2 className="text-2xl text-ink-deep">
          What Tallykin will and won&rsquo;t do
        </h2>
        <Card className="row-on-phones bg-sea-glass/30">
          <h3 className="mb-2 text-lg text-ink-deep">
            What we left out
          </h3>
          <p className="text-ink">
            We don&rsquo;t sell brain-training or flash-card drills, and we
            don&rsquo;t train the &ldquo;number sense&rdquo; some apps promise.{" "}
            {exclusion
              ? "The evidence that it transfers to real math is contested, so we won’t charge you for it."
              : ""}{" "}
            Tallykin only does what the research supports: everyday counting,
            together.
          </p>
        </Card>
        <Card className="row-on-phones">
          <h3 className="mb-2 text-lg text-ink-deep">
            No score and no ranking
          </h3>
          <p className="text-ink">
            Tallykin never ranks your child or gives a score. The
            for-their-age view shows only a wide typical range from published
            studies, never a percentile, and it stops at about five, where
            those studies stop. If a reading lands well outside the typical
            range, we say so plainly and suggest who to ask. Words that
            alarm or label are kept out by a mechanical check on every line
            of the check-in, game and prompt content. The readout tells you what
            makes a good next week and, from about age 2½, which rung your
            child is on.
          </p>
        </Card>
        <p className="text-sm text-ink-muted">
          Every claim above has a citation behind it.{" "}
          <Link href="/evidence" className="inline-flex min-h-11 items-center underline">
            Read the evidence table
          </Link>
        </p>
      </section>

      {/* Price */}
      <section className="flex flex-col gap-4">
        <h2 className="text-2xl text-ink-deep sm:text-center">
          One price, no subscription
        </h2>
        <Card className="sm:text-center">
          <h3 className="text-lg text-ink-deep">Free</h3>
          <p className="mt-1 text-ink">
            The full check-in, one matched game each week, a daily number-talk
            prompt and, from about age 2½, your child&rsquo;s place on the
            ladder.
          </p>
          <div className="my-5 h-px bg-line sm:mx-auto sm:w-24" />
          <h3 className="text-lg text-ink-deep">The full plan, {PRICE} once</h3>
          <p className="mt-1 text-ink">
            All three matched games each week, the whole week of prompts
            to read ahead, the for-their-age view on the progress page, and
            the printable pack. Yours for good.
          </p>
          <LinkButton href={start} className="mt-6 max-sm:w-full">
            {startWords}
          </LinkButton>
          {!user && (
            <p className="mt-4 text-sm text-ink-muted sm:[text-wrap:balance]">
              You&rsquo;ll make a free account first, with an email and a
              password, so your child&rsquo;s results are saved. No card.
            </p>
          )}
          <p className="mt-4 text-sm text-ink-muted">
            Or{" "}
            <Link href="/gift" className="py-3 underline">
              give the full plan as a gift
            </Link>
            . It&rsquo;s one payment, with nothing to cancel.
          </p>
        </Card>
      </section>

      {/* FAQ */}
      <section className="flex flex-col gap-4">
        <h2 className="text-2xl text-ink-deep">
          Questions parents ask
        </h2>
        {/* The same folded questions as the class pages, with the first one open: is this for my child? */}
        <div className="border-b border-line">
          {FAQ.map((f, index) => (
            <details key={f.q} open={index === 0} className="group border-t border-line">
              <summary className="flex min-h-14 cursor-pointer list-none items-center justify-between gap-4 py-3 text-lg text-ink-deep [&::-webkit-details-marker]:hidden">
                {f.q}
                <span aria-hidden="true" className="fold-mark" />
              </summary>
              <p className="max-w-[60ch] pb-5 leading-relaxed text-ink">{f.a}</p>
            </details>
          ))}
        </div>
      </section>

      <EnrichmentFooter text={brand.enrichmentFooter} leftOnPhones />
    </main>
  );
}
