import Link from "next/link";
import type { Metadata } from "next";
import { NAVIGATOR_DOMAINS } from "@/lib/navigator-types";
import { visibleDomains } from "@/lib/navigator.server";
import { sitePath } from "@/lib/site";
import { Card } from "@/components/ui";

export function generateMetadata(): Metadata {
  return {
    title: "Should I Be Worried? | From Little Onward",
    description:
      "A calm, citation-backed guide for the 2am worry: what's typical at your child's age, exactly what to say to your pediatrician, and how free early intervention works.",
    // Out of search results until a topic is published.
    ...(visibleDomains().size ? {} : { robots: { index: false } }),
  };
}

/** What already answers part of the question, for as long as no topic is published. */
const MEANWHILE: [title: string, path: string, note: string][] = [
  ["Milestone tracker", "/milestones", "Development from birth to 36 months, stage by stage, and when not to wait."],
  ["What to do with milestone worry", "/articles/milestone-worry", "What the ranges mean, and when a missed milestone is worth a conversation."],
  ["Communication Snapshot", "/tools/communication-snapshot", "A few questions about words, gestures and understanding, with notes to print."],
  ["Before your child’s checkup", "/tools/checkup-prep", "Write down what you have noticed and want to ask, then print one page for the visit."],
];

export default async function WorriedIndexPage() {
  const visible = visibleDomains();
  if (!visible.size) {
    return (
      <main className="tallykin-public mx-auto flex max-w-2xl flex-col gap-8 px-6 py-10">
        <header>
          <h1 className="text-3xl font-semibold text-ink-deep">Should I be worried?</h1>
          <p className="mt-3 max-w-xl text-ink">
            These guides are still being written and reviewed, so none is open yet. The pages below
            can help today. If something about your child worries you, you can call your pediatrician
            now; there is no need to wait for the next checkup.
          </p>
        </header>
        <ul className="flex flex-col gap-3">
          {MEANWHILE.map(([title, path, note]) => (
            <li key={path}>
              <a href={sitePath(path)} className="block rounded-card border border-line bg-surface p-5 transition-colors hover:border-teal">
                <span className="font-semibold text-ink-deep underline underline-offset-4">{title}</span>
                <span className="mt-1 block text-sm text-ink-soft">{note}</span>
              </a>
            </li>
          ))}
        </ul>
      </main>
    );
  }

  return (
    <main className="mx-auto flex min-h-screen max-w-2xl flex-col gap-8 px-6 py-10">
      <header>
        <h1 className="text-3xl font-semibold text-ink-deep">
          Should I be worried?
        </h1>
        <p className="mt-3 max-w-xl text-ink">
          A few concrete questions about what you actually see your child do.
          Then a clear next step: what&rsquo;s typical at this age, the exact
          sentences to say to your pediatrician, and how free early
          intervention works. No account needed, and we never ask for your
          child&rsquo;s name.
        </p>
      </header>

      <section className="grid gap-3 sm:grid-cols-2">
        {NAVIGATOR_DOMAINS.map((d) => {
          const live = visible.has(d.slug);
          return live ? (
            <Link key={d.slug} href={`/worried/${d.slug}`}>
              <Card className="h-full transition-colors hover:bg-sea-glass/20">
                <h2 className="font-semibold text-ink-deep">{d.label}</h2>
                <p className="mt-1 text-sm text-teal">Start here →</p>
              </Card>
            </Link>
          ) : (
            <Card key={d.slug} className="h-full bg-sea-glass/20">
              <h2 className="font-semibold text-ink-deep/70">{d.label}</h2>
              <p className="mt-1 text-sm text-ink-muted">On the way</p>
            </Card>
          );
        })}
      </section>

      <p className="text-sm text-ink-muted">
        Each guide is built from cited sources (CDC milestone checklists and
        peer-reviewed work) and reviewed by a developmental researcher before
        it goes live. It describes and routes; it never diagnoses.
      </p>
    </main>
  );
}
