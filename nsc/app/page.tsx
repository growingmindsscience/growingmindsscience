import Link from "next/link";
import { getUser } from "@/lib/auth";
import { getCitations } from "@/lib/content.server";
import { Card, EnrichmentFooter, LinkButton } from "@/components/ui";
import { Horizon } from "@/components/horizon";
import { Ladder, LadderGloss } from "@/components/ladder";
import { brand } from "@/lib/config/brand";
import { DEFAULT_SITE_ORIGIN } from "@/lib/site";

export const metadata = {
  alternates: { canonical: `${DEFAULT_SITE_ORIGIN}/nsc` },
};

const PRICE = process.env.NEXT_PUBLIC_NSC_PRICE_DISPLAY ?? "$34";

const STEPS = [
  {
    title: "Play the check-in",
    body: "Ten minutes at the kitchen table with a bowl, ten blocks, and any stuffed animal. You read short scripted lines (“Can you feed the bear three?”) and tap what happened. The app adjusts each question to the last answer, so it never drags.",
  },
  {
    title: "See the ladder",
    body: "Your child lands on a rung of the counting ladder: the order most children climb between reciting number words and knowing what they mean. You'll see the rung in plain words, and what usually comes next.",
  },
  {
    title: "Play the week",
    body: "Household games matched to that exact rung, plus a daily ten-second number-talk prompt. One matched game each week is free, and the unlock opens all three. A fresh set arrives each week, and every six weeks you re-run the check-in to see where things stand. Rungs take months, so it's normal to see the same one again at the next check-in.",
  },
];

const FAQ = [
  {
    q: "What ages is this for?",
    a: "Roughly 2 to 5, from first number words to counting any pile. Under about 30 months the check-in automatically switches to Point and Seek, a two-minute watching game with no asking at all.",
  },
  {
    q: "What if the game falls apart halfway?",
    a: "That's toddlers. Pause any time and pick up where you left off within two days. Off days get a gentler read, never a scary one. And a fresh bear usually fixes everything.",
  },
  {
    q: "Do I need to be good at math?",
    a: "No. Every line you say is written out for you, word for word. Research on parent-child math, listed on the evidence page, suggests structured, low-pressure moments like these help families who feel shaky about math build a number habit.",
  },
  {
    q: "What do I get free?",
    a: `The whole check-in (and every re-check-in), your child's place on the ladder, one matched game each week, and a daily number-talk prompt, all free. One payment of ${PRICE} unlocks every game, the whole week of prompts to read ahead, the for-their-age view, and the printable pack. Yours for good, no subscription.`,
  },
];

export default async function Home() {
  const user = await getUser();
  const citations = await getCitations();
  const exclusion = citations.citations.find((c) => c.tag_id === "ev.exclusion.ans");
  const start = user ? "/app" : "/signup";

  return (
    <main className="tallykin-public mx-auto flex min-h-screen max-w-3xl flex-col gap-14 px-6 py-10 sm:gap-20 sm:py-16">
      {/* Hero */}
      <section className="flex flex-col gap-4 sm:items-center sm:gap-6 sm:text-center">
        <h1 className="text-4xl text-ink-deep sm:text-5xl">
          {brand.productName}
        </h1>
        <p className="max-w-md text-lg text-ink">
          {brand.tagline} A ten-minute check-in places your child on the
          counting ladder, then gives you a week of counting games to play with
          things around the house.
        </p>
        <p className="text-sm text-ink-muted sm:-mt-3">A From Little Onward tool</p>
        <p className="text-sm text-ink-muted">You need a bowl, ten blocks and any stuffed animal.</p>
        <LinkButton href={start} className="max-sm:w-full">Start the game</LinkButton>
        <p className="text-sm text-ink-muted">
          The check-in is free.{" "}
          {!user && (
            <>
              Already have an account?{" "}
              <Link href="/login" className="font-semibold text-teal underline">
                Sign in
              </Link>
            </>
          )}
        </p>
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
          Somewhere between two and five, most children climb the same
          ladder, in the same order. First the number words are a song. Then
          &ldquo;one&rdquo; snaps onto meaning: ask a one-knower for one block
          and they&rsquo;re right every time, ask for three and you get a
          fistful. Then &ldquo;two&rdquo; clicks. Then &ldquo;three,&rdquo;
          then &ldquo;four,&rdquo; and then the bigger idea comes together,
          sometimes over weeks, sometimes over months: counting itself tells
          you how many. Developmental scientists have mapped this staircase for over
          thirty years using a simple game called Give-N:
          &ldquo;can you give me three?&rdquo;
        </p>
        <div className="my-2 grid w-full items-start gap-6 sm:my-4 sm:grid-cols-2">
          <Ladder className="w-full" meaningsOnPhones />
          <LadderGloss className="max-sm:sr-only" />
        </div>
        <p className="text-ink">
          The Feed-the-Bear check-in is that same game, scripted for your
          kitchen. The question engine behind it adjusts to each answer and was
          tested against tens of thousands of simulated children before it was
          allowed near a real one. It is tuned so that when a noisy day pushes
          it off the true rung, it lands <em>low</em> far more often than
          high. A rung too low means a bored week. A rung too high means a frustrated two-year-old. We chose
          bored.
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
          counting apps send every family the same drills. Tallykin
          routes every game and every prompt to the rung your child is on, and
          re-routes as they climb.
        </p>
        <Card className="bg-sea-glass/30">
          <p className="text-ink sm:text-sm">
            <span className="font-semibold text-ink-deep">
              Nervous about math yourself?
            </span>{" "}
            You&rsquo;re the parent we wrote every script for. Each game is
            spelled out word for word: what to grab, what to say, when to
            stop. Structured moments like that are how research suggests
            math-anxious parents share numbers warmly, without passing the
            nerves along.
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
              ? "The evidence that it transfers to real math is contested, so we won't charge you for it."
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
            of the check-in, game and prompt content. The readout tells you which
            rung your child is on and what makes a good next week.
          </p>
        </Card>
        <p className="text-sm text-ink-muted">
          Every claim above has a citation behind it.{" "}
          <Link href="/evidence" className="font-semibold text-teal underline">
            Read the evidence table →
          </Link>
        </p>
      </section>

      {/* Price */}
      <section className="flex flex-col gap-4">
        <h2 className="text-2xl text-ink-deep sm:text-center">
          One price, no subscription
        </h2>
        <Card className="sm:text-center">
          <p className="text-[0.9375rem] font-semibold text-amber-deep">
            Free
          </p>
          <p className="mt-1 text-ink">
            The full Feed-the-Bear check-in, your child&rsquo;s place on the
            ladder, one matched game, and a number-talk prompt.
          </p>
          <div className="my-5 h-px bg-line sm:mx-auto sm:w-24" />
          <p className="text-[0.9375rem] font-semibold text-amber-deep">
            The whole thing, {PRICE} once
          </p>
          <p className="mt-1 text-ink">
            Every game matched to the exact rung, the whole week of prompts
            to read ahead, where they sit for their age, and the printable
            pack. Yours for good.
          </p>
          <LinkButton href={start} className="mt-6 max-sm:w-full">
            Start the free check-in
          </LinkButton>
          <p className="mt-4 text-sm text-ink-muted">
            Or{" "}
            <Link href="/gift" className="font-semibold text-teal underline">
              give it as a gift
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
                <span aria-hidden="true" className="shrink-0 text-xl text-teal group-open:rotate-45">+</span>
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
