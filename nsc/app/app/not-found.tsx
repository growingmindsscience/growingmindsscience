import Link from "next/link";
import { Card } from "@/components/ui";

/** Not-found page for Tallykin's signed-in pages, such as a link to a child's plan that is gone. */
export default function TallykinNotFound() {
  return (
    <main className="mx-auto flex min-h-[70vh] max-w-md flex-col justify-center gap-6 px-6 py-12 text-center">
      <Card>
        <h1 className="text-2xl font-semibold text-ink-deep">We couldn&rsquo;t find that page</h1>
        <p className="mt-3 text-ink">
          The link may be old, or the page may have moved.
        </p>
        <div className="mt-6 flex flex-col items-center gap-2">
          <Link
            href="/app"
            className="inline-flex min-h-12 items-center justify-center rounded-control bg-teal px-6 py-3 text-base font-semibold text-white hover:bg-teal-hover"
          >
            Back to your children
          </Link>
          <Link href="/" className="inline-flex min-h-11 items-center text-sm text-ink-muted underline">
            Tallykin home
          </Link>
        </div>
      </Card>
    </main>
  );
}
