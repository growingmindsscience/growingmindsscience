"use client";

/**
 * Last-resort fallback when the root layout itself fails. It replaces the
 * whole document, so it carries its own <html>/<body> and styles (the app
 * stylesheet may be what failed). It follows the device's light or dark.
 */
const STYLE = `
:root{color-scheme:light dark}
body{margin:0;min-height:100vh;background:#fff;color:#123f3b;font-family:Georgia,"Times New Roman",serif;line-height:1.6}
button{min-height:48px;padding:12px 28px;border:0;border-radius:999px;background:#154e48;color:#fff;font:600 16px Helvetica,Arial,sans-serif;cursor:pointer}
small{display:block;margin-top:20px;font-size:14px;color:#4f665f}
@media(prefers-color-scheme:dark){body{background:#142522;color:#fffbf3}button{background:#a6d5bc;color:#123f3b}small{color:#a9beb3}}
`;

export default function GlobalError({
  error,
  reset,
}: {
  error: Error & { digest?: string };
  reset: () => void;
}) {
  return (
    <html lang="en">
      <head>
        <title>This page didn’t load | From Little Onward</title>
        <style>{STYLE}</style>
      </head>
      <body>
        <main style={{ maxWidth: 440, margin: "0 auto", padding: "18vh 24px 0", textAlign: "center" }}>
          <h1 style={{ fontSize: 30, fontWeight: 400, lineHeight: 1.15, margin: "0 0 12px" }}>
            This page didn&rsquo;t load
          </h1>
          <p style={{ margin: "0 0 24px" }}>
            That&rsquo;s on our side, not yours. Anything you saved is still here.
          </p>
          <button type="button" onClick={() => reset()}>Try again</button>
          {error.digest && <small>Reference: {error.digest}</small>}
        </main>
      </body>
    </html>
  );
}
