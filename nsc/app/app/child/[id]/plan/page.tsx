import Link from "next/link";
import { requireAuth } from "@/lib/auth";
import { getPlanContext } from "@/lib/plan.server";
import { hasFullAccess } from "@/lib/entitlements.server";
import { dayIndex } from "@/lib/isoweek";
import { getTimeZone } from "@/lib/tz.server";
import { curly } from "@/lib/curly";
import { FREE_GAMES_PER_WEEK, teaserGame } from "@/lib/routing";
import { Card, EnrichmentFooter, LinkButton } from "@/components/ui";
import { Ladder } from "@/components/ladder";
import { GameCard } from "@/components/game-card";
import { brand } from "@/lib/config/brand";
import { PRICE_DISPLAY } from "@/lib/stripe";
import { RUNG_LABEL, rungMeaning } from "@/lib/labels";
import { ageInMonths } from "@/lib/age";
import { hasNormsForAge } from "@/lib/norms";
import { nextCheckin, shortDate } from "@/lib/checkin";
import { getAudioManifest } from "@/lib/audio.server";
import { gameAudioIds } from "@/lib/audio";

const NAV_LINK = "inline-flex min-h-11 items-center underline";

export const metadata = { title: "This week | Tallykin" };

export default async function PlanPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = await params;
  await requireAuth();
  const now = new Date();
  const tz = await getTimeZone();
  const ctx = await getPlanContext(id, now, tz);
  if (!ctx) {
    // No completed assessment yet — send them to start one.
    return (
      <main className="mx-auto flex min-h-screen max-w-lg flex-col justify-center gap-4 px-6 text-center">
        <h1 className="text-3xl text-ink-deep sm:text-4xl">No check-in yet</h1>
        <p className="text-ink">
          Play the check-in first, and this week&rsquo;s games will be waiting
          here.
        </p>
        <LinkButton href={`/app/child/${id}/prescreen`} className="w-full self-center sm:w-auto">Start the check-in</LinkButton>
      </main>
    );
  }

  const full = await hasFullAccess();
  const playedThisWeek = new Map(
    ctx.recentPlays.map((p) => [p.game_id, p.reaction]),
  );
  const today = dayIndex(now, tz);
  const todayPrompt = ctx.plan.prompts[today] ?? ctx.plan.prompts[0];
  // Point and Seek is a soft signal: it routes the games but never names a
  // rung (amendment A5).
  const pointAndSeek = ctx.instrument === "point_and_seek";
  // What the progress page can compare with age: a clear bear-game read inside
  // the ages the published ranges cover. The offer below promises it only then.
  const agePlace =
    !pointAndSeek &&
    ctx.confidence !== "low" &&
    hasNormsForAge(ageInMonths(String(ctx.child.birth_month).slice(0, 7), new Date(ctx.assessedAt ?? now)));
  const rung = RUNG_LABEL(ctx.placement, ctx.nearCP);
  const checkin = nextCheckin(ctx.assessedAt, now, ctx.confidence);
  const { games: gameClips } = await getAudioManifest();

  return (
    <main className="mx-auto flex min-h-screen max-w-2xl flex-col gap-8 px-6 py-10">
      {/* On wide screens the ladder stands beside the title and today's prompt. */}
      <div className="flex flex-col gap-8 sm:grid sm:grid-cols-[minmax(0,1fr)_11rem] sm:grid-rows-[auto_1fr] sm:gap-x-10">
        <header>
          <Link href="/app" className={`${NAV_LINK} text-sm`}>
            ← All children
          </Link>
          <h1 className="mt-1 text-3xl text-ink-deep sm:text-4xl">
            {ctx.child.nickname}&rsquo;s week
          </h1>
          <p className="mt-1 text-ink-soft">
            {pointAndSeek
              ? "Starting gently, from Point and Seek"
              : `On the ladder: ${rung}`}
          </p>
          {!pointAndSeek && ctx.confidence !== "low" && rungMeaning(ctx.placement, ctx.child.nickname) && (
            <p className="mt-1 text-sm text-ink-soft">{rungMeaning(ctx.placement, ctx.child.nickname)}</p>
          )}
        </header>
        <Ladder
          current={pointAndSeek ? undefined : ctx.placement}
          nearCP={!pointAndSeek && ctx.nearCP}
          className="hidden sm:col-start-2 sm:row-span-2 sm:row-start-1 sm:block"
        />

      <section>
        <h2 className="mb-3 text-2xl text-ink-deep">
          Today&rsquo;s number talk
        </h2>
        <Card className="bg-tint">
          <p className="text-lg text-ink-deep">{curly(todayPrompt)}</p>
          {!full && (
            <p className="mt-2 text-xs text-ink-muted">
              There&rsquo;s a new one every day. The full plan shows the whole week at once.
            </p>
          )}
        </Card>
        {full && (
          <details className="mt-3 rounded-2xl border border-line bg-surface px-5 py-4">
            <summary className="flex min-h-11 cursor-pointer items-center justify-between gap-4 text-sm text-ink-deep">
              See the whole week<span aria-hidden="true" className="fold-mark" />
            </summary>
            <p className="mt-1 text-xs text-ink-muted">
              Read ahead and pick whichever fits your day. There&rsquo;s
              nothing to check off.
            </p>
            <ol className="mt-3 flex flex-col gap-2">
              {ctx.plan.prompts.map((p, i) => (
                <li
                  key={i}
                  className={
                    i === today
                      ? "font-semibold text-ink-deep"
                      : "text-ink"
                  }
                >
                  <span className="mr-2 text-xs font-normal text-ink-muted">
                    {i === today ? "Today" : `Day ${i + 1}`}
                  </span>
                  {curly(p)}
                </li>
              ))}
            </ol>
          </details>
        )}
      </section>
      </div>

      <section className="flex flex-col gap-4">
        <div>
          <h2 className="text-2xl text-ink-deep">
            This week&rsquo;s games
          </h2>
          <p className="mt-1 text-sm text-ink-muted">
            {full ? "Three to choose from" : "The first one is open this week"},{" "}
            {pointAndSeek ? (
              <>picked for where {ctx.child.nickname} is right now.</>
            ) : (
              <>matched to {ctx.child.nickname}&rsquo;s rung.</>
            )}{" "}
            {full
              ? "Even one, played a couple of times, is a real week. No need to do them all."
              : "Played a couple of times, one is a real week. The full plan opens the other two."}
          </p>
        </div>
        {ctx.plan.games.map((game, i) => {
          const locked = !full && i >= FREE_GAMES_PER_WEEK;
          return (
            <GameCard
              key={game.id}
              // Locked cards get only what they show; the script, materials
              // and adaptations never leave the server.
              game={locked ? teaserGame(game) : game}
              childId={id}
              childName={ctx.child.nickname}
              playedReaction={playedThisWeek.get(game.id)}
              locked={locked}
              audioIds={locked ? [] : gameAudioIds(game, gameClips)}
            />
          );
        })}
      </section>

      {!full && (
        <Card className="ink-band bg-ink-800 text-center text-on-dark">
          <h2 className="text-2xl text-on-dark">The full plan, {PRICE_DISPLAY}</h2>
          <p className="mx-auto mt-2 max-w-[32rem] text-sm text-balance text-on-dark-soft">
            All three games each week, the whole week of prompts to read ahead,{" "}
            {agePlace && (
              <>
                {ctx.child.nickname}&rsquo;s place in the typical range for
                their age on the progress page,{" "}
              </>
            )}
            and the printable pack. One payment, yours for good.
          </p>
          <LinkButton href="/app/upgrade" variant="amber" className="mt-4">
            See the full plan
          </LinkButton>
        </Card>
      )}

      <Card className="bg-tint">
        {checkin.ready ? (
          <div className="flex flex-wrap items-center justify-between gap-4">
            <div>
              <h2 className="text-xl text-ink-deep">Check-in time</h2>
              <p className="mt-1 text-sm text-ink">
                See where {ctx.child.nickname} stands. Rungs take months.
                A climb and a rung settling in are both the ladder working.
              </p>
            </div>
            <LinkButton href={`/app/child/${id}/prescreen`} className="w-full sm:w-auto">
              Re-run the check-in
            </LinkButton>
          </div>
        ) : (
          <div className="flex flex-wrap items-center justify-between gap-4">
            <div>
              <h2 className="text-xl text-ink-deep">
                Next check-in around {shortDate(checkin.due)}
              </h2>
              <p className="mt-1 text-sm text-ink">
                {ctx.confidence === "low"
                  ? "A sooner look, because today’s read was a playful estimate."
                  : "The six-week rhythm. Rungs take months to move, and the check-in is how you watch the climb without rushing it."}
              </p>
            </div>
            <a
              href={`/nsc/app/child/${id}/checkin.ics`}
              className={`${NAV_LINK} text-sm`}
            >
              Add to calendar
            </a>
          </div>
        )}
      </Card>

      <div className="flex flex-wrap gap-x-6 gap-y-1 text-sm print:hidden">
        <Link href={`/app/child/${id}/progress`} className={NAV_LINK}>
          Progress and where they stand
        </Link>
        {full && (
          <Link href={`/app/child/${id}/printables`} className={NAV_LINK}>
            Printable pack
          </Link>
        )}
        <Link href={`/app/child/${id}/prescreen`} className={NAV_LINK}>
          Play the check-in again
        </Link>
        <Link href={`/evidence?child=${id}`} className={NAV_LINK}>
          The evidence
        </Link>
      </div>

      <EnrichmentFooter text={brand.enrichmentFooter} />
    </main>
  );
}
