import Link from "next/link";
import { notFound } from "next/navigation";
import type { Metadata } from "next";
import { getActivity } from "@/lib/activities.server";
import { hasMembership } from "@/lib/entitlements.server";
import type { ActivityMaterial } from "@/lib/activity-types";
import { Card, LinkButton } from "@/components/ui";
import { PrintButton } from "@/components/print-button";
import { curly } from "@/lib/curly";

export const dynamic = "force-dynamic";

export async function generateMetadata({
  params,
}: {
  params: Promise<{ slug: string }>;
}): Promise<Metadata> {
  const { slug } = await params;
  const a = await getActivity(slug);
  if (!a) return { title: "Activity | From Little Onward" };
  return {
    title: `${curly(a.title)} (${a.months_min}–${a.months_max} months) | From Little Onward`,
    description: curly(a.intention),
  };
}

export default async function ActivityPage({
  params,
}: {
  params: Promise<{ slug: string }>;
}) {
  const { slug } = await params;
  const a = await getActivity(slug);
  if (!a) notFound();

  const unlocked = a.is_free || (await hasMembership());
  const materials = a.materials as unknown as ActivityMaterial[];

  return (
    // A little closer together on paper, so one activity is one sheet.
    <main className="mx-auto flex min-h-screen max-w-2xl flex-col gap-6 px-6 py-10 print:gap-4">
      <header className="print:hidden">
        <Link href="/activities" className="inline-flex min-h-11 items-center text-sm underline">
          ← All activities
        </Link>
      </header>

      <header>
        <h1 className="text-3xl text-ink-deep sm:text-4xl">{curly(a.title)}</h1>
        <p className="mt-2 text-sm text-ink-muted">
          {a.months_min}–{a.months_max} months, {a.duration_min} min. Mess: {a.mess_level} of 3.
        </p>
        <p className="mt-3 text-lg text-ink">{curly(a.intention)}</p>
      </header>

      {unlocked ? (
        <>
          <Card className="print:p-4">
            <h2 className="text-xl text-ink-deep">
              You need
            </h2>
            <ul className="mt-2 flex flex-col gap-1 text-ink">
              {materials.map((m) => (
                <li key={m.item} className="flex gap-2">
                  <span aria-hidden className="text-teal">
                    •
                  </span>
                  <span>
                    {curly(m.item)}
                    {m.note ? (
                      <span className="text-ink-muted"> ({curly(m.note)})</span>
                    ) : null}
                  </span>
                </li>
              ))}
            </ul>
          </Card>

          <Card className="print:p-4">
            <h2 className="text-xl text-ink-deep">
              How it goes
            </h2>
            <ol className="mt-2 flex list-decimal flex-col gap-2 pl-5 text-ink">
              {(a.steps as unknown as string[]).map((s, i) => (
                <li key={i}>{curly(s)}</li>
              ))}
            </ol>
          </Card>

          <div className="grid gap-3 sm:grid-cols-2">
            <Card className="bg-sea-glass/30 print:p-4">
              <h2 className="text-lg text-ink-deep">Make it easier</h2>
              <p className="mt-1 text-sm text-ink">{curly(a.adapt_down)}</p>
            </Card>
            <Card className="bg-sea-glass/30 print:p-4">
              <h2 className="text-lg text-ink-deep">Make it harder</h2>
              <p className="mt-1 text-sm text-ink">{curly(a.adapt_up)}</p>
            </Card>
          </div>

          {a.safety_notes && (
            <p className="rounded-xl bg-rung-glow/60 px-4 py-3 text-sm text-ink-deep">
              <span className="font-semibold">Keep it safe:</span>{" "}
              {curly(a.safety_notes)}
            </p>
          )}

          <p className="text-sm text-ink-muted">{curly(a.evidence_note)}</p>

          <div className="print:hidden">
            <PrintButton />
          </div>
        </>
      ) : (
        <Card className="bg-sea-glass/30 print:hidden">
          <h2 className="text-xl text-ink-deep">
            The full steps are part of membership
          </h2>
          <p className="mt-2 text-sm text-ink">
            Every activity comes with step-by-step wording, easier and harder
            versions, and the science behind it in one plain sentence. Some
            activities are free for everyone; this one is part of the full
            library.
          </p>
          <LinkButton href="/activities?band=&domain=" className="mt-4">
            See the free activities
          </LinkButton>
        </Card>
      )}
    </main>
  );
}
