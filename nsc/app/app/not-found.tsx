import Link from "next/link";
import { Card, LinkButton } from "@/components/ui";

export const metadata = { title: "Page not found | Tallykin" };

/** Not-found page for Tallykin's signed-in pages, such as a link to a child's plan that is gone. */
export default function TallykinNotFound() {
  return (
    <main className="mx-auto flex min-h-[70vh] max-w-md flex-col justify-center gap-6 px-6 py-12 text-center">
      <Card>
        <h1 className="text-2xl text-ink-deep sm:text-3xl">We couldn&rsquo;t find that page</h1>
        <p className="mt-3 text-ink">
          The link may be old, or the page may have moved.
        </p>
        <div className="mt-6 flex flex-col items-center gap-2">
          <LinkButton href="/app" className="w-full sm:w-auto">Back to your children</LinkButton>
          <Link href="/" className="inline-flex min-h-11 items-center text-sm underline">
            Tallykin home
          </Link>
        </div>
      </Card>
    </main>
  );
}
