"use client";

/**
 * Last-resort fallback when the root layout itself fails. It replaces the
 * whole document, so it carries its own <html>/<body> and inline styles
 * (the app stylesheet may be what failed).
 */
export default function GlobalError({
  error,
  reset,
}: {
  error: Error & { digest?: string };
  reset: () => void;
}) {
  return (
    <html lang="en">
      <title>This page didn’t load | From Little Onward</title>
      <body
        style={{
          margin: 0,
          minHeight: "100vh",
          background: "#FFFFFF",
          color: "#123F3B",
          fontFamily: "Georgia, 'Times New Roman', serif",
          lineHeight: 1.6,
        }}
      >
        <main style={{ maxWidth: 440, margin: "0 auto", padding: "18vh 24px 0", textAlign: "center" }}>
          <h1 style={{ fontSize: 30, fontWeight: 400, lineHeight: 1.15, margin: "0 0 12px" }}>
            This page didn&rsquo;t load
          </h1>
          <p style={{ margin: "0 0 24px" }}>
            That&rsquo;s on our side, not yours. Anything you saved is still here.
          </p>
          <button
            type="button"
            onClick={() => reset()}
            style={{
              minHeight: 48,
              padding: "12px 28px",
              border: 0,
              borderRadius: 999,
              background: "#154E48",
              color: "#fff",
              font: "600 16px Helvetica, Arial, sans-serif",
              cursor: "pointer",
            }}
          >
            Try again
          </button>
          {error.digest && (
            <p style={{ marginTop: 20, fontSize: 14, color: "#4F665F" }}>Reference: {error.digest}</p>
          )}
        </main>
      </body>
    </html>
  );
}
