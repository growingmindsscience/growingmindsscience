import Link from "next/link";
import { notFound } from "next/navigation";
import { requireAuth } from "@/lib/auth";
import { createClient } from "@/lib/supabase/server";
import { hasFullAccess } from "@/lib/entitlements.server";
import { getGamesCatalog } from "@/lib/content.server";
import { Card, EnrichmentFooter } from "@/components/ui";
import { Ladder } from "@/components/ladder";
import { brand } from "@/lib/config/brand";
import { isRungReading, RUNG_LABEL } from "@/lib/labels";
import { ageInMonths } from "@/lib/age";
import { isoWeek } from "@/lib/isoweek";
import { ageReadout, formatAge, NORMS_NOTE } from "@/lib/norms";
import { AgeCard } from "@/components/age-card";
import type { Placement } from "@/lib/titration";
import { nextCheckin, shortDate } from "@/lib/checkin";

/** Ladder height per placement — for climb math across the history. */
const RANK: Record<string, number> = { L0: 0, L1: 1, L2: 2, L3: 3, L4: 4, CP: 5 };

/** The concrete Give-N meaning of a rung — "can hand you exactly this many." */
const GIVES: Record<string, string> = {
  L0: "—",
  L1: "1",
  L2: "2",
  L3: "3",
  L4: "4",
  CP: "any",
};

export const metadata = { title: "Progress | Tallykin" };

export default async function ProgressPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = await params;
  await requireAuth();
  const supabase = await createClient();
  const now = new Date();

  const { data: child } = await supabase
    .from("nsc_children")
    .select("nickname, birth_month")
    .eq("id", id)
    .single();
  if (!child) notFound();

  const [{ data: history }, { data: plays }, full] = await Promise.all([
    supabase
      .from("nsc_assessments")
      .select("placement, near_cp, confidence, completed_at, instrument")
      .eq("child_id", id)
      .eq("status", "complete")
      .order("completed_at", { ascending: true }),
    supabase
      .from("nsc_game_plays")
      .select("game_id, played_at, reaction")
      .eq("child_id", id),
    hasFullAccess(),
  ]);

  const latest = history?.[history.length - 1];
  const months = ageInMonths(String(child.birth_month).slice(0, 7), now);

  // Rungs, climbs and "for their age" use Give-N reads only: a Point and Seek
  // result is a soft routing signal, not a measured rung, and by design it is
  // never named as a knower level or compared (amendment A5).
  const giveNHistory = (history ?? []).filter(isRungReading);
  const latestGiveN = giveNHistory[giveNHistory.length - 1];
  // Compare the reading with the child's age WHEN IT WAS TAKEN: ranges rise
  // with age, so judging an old reading against today's age would slide it
  // toward "before the range" just because time passed.
  const readAt = latestGiveN?.completed_at ? new Date(latestGiveN.completed_at) : now;
  const monthsAtRead = ageInMonths(String(child.birth_month).slice(0, 7), readAt);
  const staleRead = now.getTime() - readAt.getTime() > 56 * 86400000;
  const summary = latestGiveN
    ? ageReadout({
        months: monthsAtRead,
        placement: latestGiveN.placement as Placement,
        name: child.nickname,
        confidence: latestGiveN.confidence,
      })
    : null;

  // Practice rhythm: distinct weeks with at least one logged game, last six.
  // A 42-day window can graze 7 partial ISO weeks, so cap at 6.
  const sixWeeksAgo = now.getTime() - 42 * 86400000;
  const weeksPlayed = Math.min(
    6,
    new Set(
      (plays ?? [])
        .filter((p) => new Date(p.played_at).getTime() >= sixWeeksAgo)
        .map((p) => {
          const { year, week } = isoWeek(new Date(p.played_at));
          return `${year}-W${week}`;
        }),
    ).size,
  );

  // Most-loved game — the reaction log doubles as a "what works" signal.
  const lovedCounts = new Map<string, number>();
  for (const p of plays ?? []) {
    if (p.reaction === "loved")
      lovedCounts.set(p.game_id, (lovedCounts.get(p.game_id) ?? 0) + 1);
  }
  let favorite: { title: string; count: number } | null = null;
  if (full && lovedCounts.size > 0) {
    const catalog = await getGamesCatalog();
    const titles = new Map(catalog.games.map((g) => [g.id, g.title]));
    const [gameId, count] = [...lovedCounts.entries()].sort(
      (a, b) => b[1] - a[1],
    )[0];
    const title = titles.get(gameId);
    if (title) favorite = { title, count };
  }

  // Climb summary across the Give-N history.
  const first = giveNHistory[0];
  const rungsClimbed =
    first?.placement && latestGiveN?.placement
      ? (RANK[latestGiveN.placement] ?? 0) - (RANK[first.placement] ?? 0)
      : 0;
  // Each Give-N read compares with the previous Give-N read, never with a
  // Point and Seek entry in between.
  const prevGiveN = new Map<(typeof giveNHistory)[number], (typeof giveNHistory)[number]>();
  giveNHistory.forEach((h, i) => {
    if (i > 0) prevGiveN.set(h, giveNHistory[i - 1]);
  });

  return (
    <main className="mx-auto flex min-h-screen max-w-2xl flex-col gap-8 px-6 py-10">
      <header>
        <Link
          href={`/app/child/${id}/plan`}
          className="inline-flex min-h-11 items-center text-sm underline"
        >
          ← This week
        </Link>
        <h1 className="mt-1 text-3xl text-ink-deep sm:text-4xl">
          {child.nickname}&rsquo;s climb
        </h1>
        <p className="mt-1 text-ink-soft">{formatAge(months)}</p>
      </header>

      {latestGiveN?.placement && (
        <Ladder
          current={latestGiveN.placement as Placement}
          nearCP={latestGiveN.near_cp ?? false}
          className="w-full"
        />
      )}

      {summary &&
        // The checkup line is never behind the paywall: a reading that
        // carries one shows the full card on the free tier too. So does a
        // "no comparison" card (unclear session, age past the data): there
        // is no range to sell.
        (full || summary.followUp || summary.kind !== "compare" ? (
          <AgeCard
            readout={summary}
            title={
              staleRead && latestGiveN?.completed_at
                ? `For their age, at the ${shortDate(readAt)} check-in`
                : "For their age"
            }
            className="bg-surface"
            footer={
              <p className="mt-3 text-xs leading-relaxed text-ink-muted">
                {NORMS_NOTE}{" "}
                <Link href="/evidence#for-their-age" className="text-research underline">
                  The evidence
                </Link>
              </p>
            }
          />
        ) : (
          <Card className="bg-tint">
            <h2 className="text-xl text-ink-deep">
              Where does this sit for {child.nickname}&rsquo;s age?
            </h2>
            <p className="mt-1 text-sm text-ink">
              The last screen of each check-in shows where {child.nickname} sits
              in the typical range for their age, drawn from published studies.
              The full plan keeps that here, updated at every check-in.
            </p>
            <Link
              href="/app/upgrade"
              className="mt-2 inline-flex min-h-11 items-center underline"
            >
              Unlock the full plan
            </Link>
          </Card>
        ))}

      <section className="grid grid-cols-2 gap-4 max-[18rem]:grid-cols-1">
        <Card className="text-center">
          <p className="font-display text-3xl text-ink-deep">{history?.length ?? 0}</p>
          <p className="text-sm text-ink-muted">check-ins</p>
        </Card>
        <Card className="text-center">
          <p className="font-display text-3xl text-ink-deep">{plays?.length ?? 0}</p>
          <p className="text-sm text-ink-muted">games played</p>
        </Card>
        <Card className="text-center">
          <p className="font-display text-3xl text-ink-deep">
            {latestGiveN?.placement ? GIVES[latestGiveN.placement] ?? "—" : "—"}
          </p>
          <p className="text-sm text-ink-muted">
            can hand you exactly this many
          </p>
        </Card>
        <Card className="text-center">
          {/* "0 of 6" would read as a failing score to a brand-new family —
              the rhythm stat only appears once there's a rhythm to show. */}
          <p className="font-display text-3xl text-ink-deep">
            {(plays?.length ?? 0) > 0 ? `${weeksPlayed} of 6` : "—"}
          </p>
          <p className="text-sm text-ink-muted">recent weeks with play</p>
        </Card>
      </section>

      {favorite && (
        <Card className="bg-tint">
          <h2 className="text-xl text-ink-deep">
            {favorite.title}
          </h2>
          <p className="mt-1 text-sm text-ink-muted">
            Your most loved game, marked &ldquo;loved it&rdquo; {favorite.count}{" "}
            {favorite.count === 1 ? "time" : "times"}. A game they love is
            worth three they tolerate.
          </p>
        </Card>
      )}

      <section className="flex flex-col gap-2">
        <h2 className="text-2xl text-ink-deep">
          Check-in history
        </h2>
        {giveNHistory.length > 1 && first?.completed_at && (
          <p className="text-sm text-ink-muted">
            {rungsClimbed > 0
              ? `${rungsClimbed} ${rungsClimbed === 1 ? "rung" : "rungs"} climbed since ${shortDate(new Date(first.completed_at))}.`
              : `Holding steady since ${shortDate(new Date(first.completed_at))}. Rungs move on the scale of months.`}
          </p>
        )}
        {(history ?? []).map((h, i) => {
          const rungRead = isRungReading(h);
          const prev = rungRead ? prevGiveN.get(h) : undefined;
          const delta =
            prev?.placement && h.placement
              ? (RANK[h.placement] ?? 0) - (RANK[prev.placement] ?? 0)
              : null;
          return (
            <Card key={i}>
              <div className="flex items-center justify-between gap-3 max-[18rem]:flex-wrap">
                <span className="min-w-0 font-medium text-ink">
                  {rungRead
                    ? RUNG_LABEL(h.placement as string, h.near_cp ?? false)
                    : "Point and Seek played"}
                  {delta != null && delta > 0 && (
                    <span className="ml-2 inline-block rounded-sm bg-rung-glow px-2 py-0.5 text-xs text-ink-deep">
                      ↑ climbed
                    </span>
                  )}
                  {delta === 0 && (
                    <span className="ml-2 inline-block rounded-sm bg-tint px-2 py-0.5 text-xs text-ink-soft">
                      steady: rungs take months
                    </span>
                  )}
                  {delta != null && delta < 0 && (
                    <span className="ml-2 inline-block rounded-sm bg-tint px-2 py-0.5 text-xs text-ink-soft">
                      a wiggly read (it happens)
                    </span>
                  )}
                </span>
                <span className="shrink-0 text-sm text-ink-muted">
                  {h.completed_at
                    ? shortDate(new Date(h.completed_at))
                    : ""}
                </span>
              </div>
            </Card>
          );
        })}
        {(history?.length ?? 0) === 0 && (
          <p className="text-sm text-ink-muted">No check-ins recorded yet.</p>
        )}
      </section>

      {latest?.completed_at && (
        <Card className="bg-tint">
          {(() => {
            const checkin = nextCheckin(
              latest.completed_at,
              new Date(),
              latest.confidence,
            );
            return checkin.ready ? (
              <div className="flex flex-wrap items-center justify-between gap-4">
                <p className="text-ink">
                  <span className="font-semibold text-ink-deep">
                    Check-in time.
                  </span>{" "}
                  Re-run it and see where things stand. Climbs and settled
                  rungs are both the ladder working.
                </p>
                <Link
                  href={`/app/child/${id}/prescreen`}
                  className="inline-flex min-h-11 items-center underline"
                >
                  Re-run the check-in
                </Link>
              </div>
            ) : (
              <div className="flex flex-wrap items-center justify-between gap-4">
                <p className="text-ink">
                  Next check-in around{" "}
                  <span className="font-semibold text-ink-deep">
                    {shortDate(checkin.due)}
                  </span>
                  {latest.confidence === "low"
                    ? ", a sooner look after a playful estimate."
                    : ", the six-week rhythm."}
                </p>
                <a
                  // A plain <a> gets no basePath from Next, so it's explicit.
                  href={`/nsc/app/child/${id}/checkin.ics`}
                  className="inline-flex min-h-11 items-center text-sm underline"
                >
                  Add to calendar
                </a>
              </div>
            );
          })()}
        </Card>
      )}

      <p className="text-center text-sm text-ink-muted">
        Every child climbs at their own pace. Typical ranges are wide: a map
        of the ladder, never a race up it.
      </p>

      <EnrichmentFooter text={brand.enrichmentFooter} />
    </main>
  );
}
