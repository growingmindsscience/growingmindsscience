import { NextResponse } from "next/server";
import { createServiceClient } from "@/lib/supabase/server";
import { sitePath } from "@/lib/site";

/**
 * Unsubscribe. The token is an unguessable per-account uuid from
 * nsc_email_prefs; no auth session required (parents click this from a mail
 * client, often on a different device).
 *
 * GET only shows a confirm button: mail scanners and link previews follow
 * GET links but don't submit forms, so opening the link never unsubscribes
 * anyone by itself. POST performs it: the confirm button, or a mail client's
 * RFC 8058 one-click request (List-Unsubscribe-Post header on every email).
 */

const TOKEN_SHAPE = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

/**
 * One small page of its own, dressed like the site. The logo and fonts are the
 * site's files, so they need the public address; without them the page still
 * reads, in Georgia and Arial.
 */
function page(title: string, body: string, status: number): NextResponse {
  return new NextResponse(
    `<!doctype html><html lang="en"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1"><meta name="robots" content="noindex"><title>${title} | Tallykin</title>
<link rel="icon" href="/assets/flo/favicon.svg" type="image/svg+xml">
<style>
@font-face{font-family:Lora;src:url(/assets/flo/Lora_400Regular.woff2) format("woff2");font-display:swap}
@font-face{font-family:DM;src:url(/assets/flo/DMSans_400Regular.woff2) format("woff2");font-display:swap}
@font-face{font-family:DM;src:url(/assets/flo/DMSans_700Bold.woff2) format("woff2");font-weight:700;font-display:swap}
body{margin:0;background:#fff;color:#405951;font:1.0625rem/1.6 DM,Arial,sans-serif}
main{max-width:30rem;margin:0 auto;padding:1.5rem 1.5rem 4rem}
.logo{display:inline-block;padding:.5rem 0;color:#123f3b}
.logo img{display:block;width:220px;height:auto}
h1{margin:clamp(2.5rem,12vh,6rem) 0 .75rem;color:#123f3b;font:400 2.25rem/1.15 Lora,Georgia,serif;letter-spacing:-.02em;text-wrap:balance}
p{margin:0;text-wrap:pretty}
form,.on{margin-top:1.75rem}
button{min-height:48px;padding:.75rem 1.75rem;border:0;border-radius:999px;background:#154e48;color:#fff;font:700 1rem/1.4 DM,Arial,sans-serif;cursor:pointer}
button:hover{background:#316e59}
a{color:#123f3b;text-underline-offset:.2em}
.on a{display:inline-block;padding:.5rem 0}
:focus-visible{outline:3px solid #154e48;outline-offset:3px}
@media(prefers-color-scheme:dark){:root{color-scheme:dark}body{background:#142522;color:#d4e0d7}h1,a{color:#fffbf3}button{background:#a6d5bc;color:#123f3b}button:hover{background:#b1d7bb}:focus-visible{outline-color:#a6d5bc}}
</style></head>
<body><main><a class="logo" href="${sitePath("/")}"><picture><source media="(prefers-color-scheme:dark)" srcset="/assets/flo/signature-dark.svg"><img src="/assets/flo/signature-color.svg" alt="From Little Onward" width="294" height="46"></picture></a>
<h1>${title}</h1>
${body}
</main></body></html>`,
    {
      status,
      headers: { "content-type": "text/html; charset=utf-8", "cache-control": "no-store" },
    },
  );
}

const BACK = `<p class="on"><a href="/nsc/app">Go to Tallykin</a></p>`;

/** A fresh Response per request (a body can only be read once). */
const badLink = () =>
  page(
    "This link didn’t work",
    `<p>It may be incomplete. Try copying the whole link from the email.</p>`,
    400,
  );

function tokenFrom(req: Request): string {
  return new URL(req.url).searchParams.get("token") ?? "";
}

export async function GET(req: Request) {
  const token = tokenFrom(req);
  if (!TOKEN_SHAPE.test(token)) return badLink();
  // No action attribute: the form posts back to this exact URL, token included.
  return page(
    "Stop Tallykin emails?",
    `<p>You’ll stop getting the Monday plan note and the check-in reminders. Your plan keeps refreshing in the app either way.</p>
<form method="post"><button type="submit">Stop the emails</button></form>
${BACK}`,
    200,
  );
}

export async function POST(req: Request) {
  const token = tokenFrom(req);
  if (!TOKEN_SHAPE.test(token)) return badLink();

  const supabase = createServiceClient();
  const { data, error } = await supabase
    .from("nsc_email_prefs")
    .update({
      weekly_plan_emails: false,
      checkin_emails: false,
      updated_at: new Date().toISOString(),
    })
    .eq("unsub_token", token)
    .select("owner_id");

  if (error) {
    return page(
      "That didn’t go through",
      `<p>Something went wrong on our side. Please try the link again in a moment.</p>`,
      500,
    );
  }
  if (!data || data.length === 0) return badLink();
  return page(
    "No more Tallykin emails",
    `<p>The Monday plan note and the check-in reminders are off. Your plan keeps refreshing in the app either way.</p>
${BACK}`,
    200,
  );
}
