"use client";

import Link from "next/link";
import { useEffect } from "react";
import { Button, Card } from "@/components/ui";

/** Error fallback for Tallykin's signed-in pages, in its own terms (the classes have theirs). */
export default function TallykinRouteError({
  error,
  reset,
}: {
  error: Error & { digest?: string };
  reset: () => void;
}) {
  useEffect(() => {
    console.error(error);
  }, [error]);

  return (
    <main className="mx-auto flex min-h-screen max-w-md flex-col justify-center gap-6 px-6 py-12 text-center">
      <title>This page didn’t load | From Little Onward</title>
      <Card>
        <h1 className="text-2xl text-ink-deep sm:text-3xl">This page didn&rsquo;t load</h1>
        <p className="mt-3 text-ink">
          That&rsquo;s on our side, not yours. Your children, check-ins and
          plans are saved.
        </p>
        <div className="mt-6 flex flex-col items-center gap-2">
          <Button onClick={() => reset()} className="w-full sm:w-auto">Try again</Button>
          <Link href="/app" className="inline-flex min-h-11 items-center text-sm underline">
            Back to your children
          </Link>
        </div>
        {error.digest && (
          <p className="mt-4 text-xs text-ink-muted">Reference: {error.digest}</p>
        )}
      </Card>
    </main>
  );
}
