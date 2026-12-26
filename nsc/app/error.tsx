"use client";

import { useEffect } from "react";
import { ErrorWords } from "@/components/error-words";
import { Button, Card } from "@/components/ui";
import { sitePath } from "@/lib/site";

/**
 * Calm fallback for an unexpected error anywhere under the root layout. A free
 * lesson, a sign-in page and Tallykin share it, so it names none of them; the
 * classes and Tallykin's signed-in pages have their own.
 */
export default function RouteError({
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
        <ErrorWords error={error}>
          That&rsquo;s on our side, not yours. Anything you saved is still here.
        </ErrorWords>
        <div className="mt-6 flex flex-col items-center gap-2">
          <Button onClick={() => reset()} className="w-full sm:w-auto">Try again</Button>
          <a href={sitePath("/")} className="inline-flex min-h-11 items-center text-sm underline">Home</a>
        </div>
        {error.digest && (
          <p className="mt-4 text-xs text-ink-muted">Reference: {error.digest}</p>
        )}
      </Card>
    </main>
  );
}
