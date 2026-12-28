import Link from "next/link";
import { requireAuth } from "@/lib/auth";
import { createClient } from "@/lib/supabase/server";
import { signout } from "@/app/auth/actions";
import { ownedClassSlugs } from "@/lib/classes.server";
import { Card, LinkButton } from "@/components/ui";
import { brand } from "@/lib/config/brand";
import { curly } from "@/lib/curly";
import { rungLabelFor } from "@/lib/labels";
import { nextCheckin, shortDate } from "@/lib/checkin";
import { ageInMonths, RESUME_WINDOW_MS } from "@/lib/age";
import { formatAge } from "@/lib/norms";

export const metadata = { title: "Your children | Tallykin" };

export default async function AppHome({
  searchParams,
}: {
  searchParams: Promise<{ redeemed?: string; error?: string }>;
}) {
  const user = await requireAuth();
  // Classes are a separate product; link across when this account owns one.
  const ownsClass = (await ownedClassSlugs(user.id).catch(() => [])).length > 0;
  const { redeemed, error } = await searchParams;
  const supabase = await createClient();

  const { data: children } = await supabase
    .from("nsc_children")
    .select("id, nickname, birth_month")
    .order("created_at", { ascending: true });

  const { data: assessments } = await supabase
    .from("nsc_assessments")
    .select("id, child_id, status, placement, near_cp, started_at, completed_at, confidence, instrument")
    .order("started_at", { ascending: false });

  const latestByChild = new Map<
    string,
    {
      id: string;
      status: string;
      placement: string | null;
      near_cp: boolean;
      started_at: string;
      instrument: string | null;
    }
  >();
  const latestCompleteByChild = new Map<
    string,
    { completed_at: string; confidence: string | null }
  >();
  for (const a of assessments ?? []) {
    if (!latestByChild.has(a.child_id)) latestByChild.set(a.child_id, a);
    if (
      a.status === "complete" &&
      a.completed_at &&
      !latestCompleteByChild.has(a.child_id)
    ) {
      latestCompleteByChild.set(a.child_id, {
        completed_at: a.completed_at,
        confidence: a.confidence ?? null,
      });
    }
  }
  const now = new Date();

  return (
    <main className="mx-auto flex min-h-screen max-w-2xl flex-col gap-8 px-6 py-10">
      <header className="flex flex-wrap items-start justify-between gap-x-6 gap-y-1">
        <div>
          <h1 className="text-3xl text-ink-deep sm:text-4xl">Your children</h1>
          <p className="mt-1 text-ink-soft">{brand.productName}</p>
        </div>
        <div className="flex items-center gap-5">
          {ownsClass && (
            <Link href="/app/classes" className="inline-flex min-h-11 items-center text-sm underline">
              My classes
            </Link>
          )}
          <form action={signout}>
            <button type="submit" className="inline-flex min-h-11 items-center text-sm underline">
              Sign out
            </button>
          </form>
        </div>
      </header>

      {redeemed && (
        <p role="status" className="rounded-xl bg-sea-glass/40 px-4 py-3 text-sm text-ink">
          The gift is unlocked. All three games each week, the whole week of prompts and the printable pack are yours for good.
        </p>
      )}
      {error && (
        <p role="alert" className="rounded-xl bg-rung-glow px-4 py-3 text-sm text-ink-deep">
          {curly(error)}
        </p>
      )}

      {!children?.length && (
        <Card>
          <p className="text-ink">Start by adding your child: a nickname and a birth month.</p>
          <p className="mt-3 text-ink">
            Then you play the <span className="whitespace-nowrap">check-in</span> together. From about 2½ it takes ten minutes, with ten blocks, a bowl and
            a stuffed animal. Before that it&rsquo;s a two-minute pointing game on your screen.
          </p>
          <p className="mt-3 text-ink">It&rsquo;s free, and so is one matched game a week.</p>
          <LinkButton href="/app/child/new" className="mt-5 w-full sm:w-auto">Add a child</LinkButton>
        </Card>
      )}
      <div className="flex flex-col gap-4 empty:hidden">
        {(children ?? []).map((c, index) => {
          const latest = latestByChild.get(c.id);
          // Point and Seek routes content but never names a rung (A5).
          const rung = latest ? rungLabelFor(latest) : null;
          const pointAndSeek = latest?.instrument === "point_and_seek";
          const lastComplete = latestCompleteByChild.get(c.id);
          const checkin = lastComplete
            ? nextCheckin(lastComplete.completed_at, now, lastComplete.confidence)
            : null;
          const inFlight =
            latest?.status === "in_progress" || latest?.status === "paused";
          // Inside the 48h window "Continue" drops straight back into the
          // game; after it, the prescreen starts a fresh session.
          const resumable =
            inFlight &&
            now.getTime() - new Date(latest.started_at).getTime() <
              RESUME_WINDOW_MS;
          // The first child's button is the next step; the others are the same thing again.
          const button = { variant: index ? "peer" : "primary", className: "w-full shrink-0 whitespace-nowrap sm:w-auto" } as const;
          return (
            <Card key={c.id}>
              <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
                <div>
                  <div className="flex items-baseline gap-2">
                    <h2 className="text-lg text-ink-deep">{c.nickname}</h2>
                    <span className="text-xs text-ink-muted">
                      {formatAge(ageInMonths(String(c.birth_month).slice(0, 7), now))}
                    </span>
                  </div>
                  {latest?.status === "complete" && (rung || pointAndSeek) ? (
                    <>
                      <p className="text-sm text-ink-muted">
                        {rung ? `On the ladder: ${rung}` : "Point and Seek played"}.{" "}
                        <Link
                          href={`/app/child/${c.id}/progress`}
                          className="underline"
                        >
                          See progress
                        </Link>
                      </p>
                      {checkin?.ready ? (
                        <p className="mt-1 text-sm text-ink">
                          Time for the next check-in. See where things stand.{" "}
                          <Link
                            href={`/app/child/${c.id}/plan`}
                            className="underline"
                          >
                            This week&rsquo;s plan →
                          </Link>
                        </p>
                      ) : checkin ? (
                        <p className="mt-1 text-sm text-ink-muted">
                          Next check-in around {shortDate(checkin.due)}
                        </p>
                      ) : null}
                    </>
                  ) : inFlight ? (
                    <p className="text-sm text-ink-muted">
                      Check-in in progress: the bear is napping
                    </p>
                  ) : (
                    <p className="text-sm text-ink-muted">No check-in yet</p>
                  )}
                </div>
                {latest?.status === "complete" ? (
                  checkin?.ready ? (
                    <LinkButton href={`/app/child/${c.id}/prescreen`} {...button}>
                      Re-run the check-in
                    </LinkButton>
                  ) : (
                    <LinkButton href={`/app/child/${c.id}/plan`} {...button}>This week</LinkButton>
                  )
                ) : inFlight ? (
                  <LinkButton
                    href={
                      resumable
                        ? `/app/assess/${latest.id}`
                        : `/app/child/${c.id}/prescreen`
                    }
                    {...button}
                  >
                    Continue
                  </LinkButton>
                ) : (
                  <LinkButton href={`/app/child/${c.id}/prescreen`} {...button}>
                    Start the check-in
                  </LinkButton>
                )}
              </div>
            </Card>
          );
        })}
      </div>

      {!!children?.length && (
        <Link
          href="/app/child/new"
          className="rounded-2xl border border-dashed border-field-line px-6 py-5 text-center text-ink-deep hover:bg-tint"
        >
          + Add a child
        </Link>
      )}
    </main>
  );
}
