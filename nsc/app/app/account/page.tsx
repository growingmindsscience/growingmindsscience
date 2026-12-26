import Link from "next/link";
import { requireAuth } from "@/lib/auth";
import { createClient } from "@/lib/supabase/server";
import { getEntitlementSummary } from "@/lib/entitlements.server";
import { brand } from "@/lib/config/brand";
import { CLASS_COURSES, classNoun } from "@/lib/classes";
import { sitePath } from "@/lib/site";
import { Card, Field, Input, LinkButton, buttonClasses } from "@/components/ui";
import { FormError } from "@/components/form-error";
import { SubmitButton } from "@/components/submit-button";
import { signout } from "@/app/auth/actions";
import { openBillingPortal, redeemAccessCode } from "./actions";

export const metadata = { title: "Your account | Tallykin" };

/** Human labels for the raw entitlement scopes. */
const SCOPE_LABELS: Record<string, string> = {
  membership: "Membership, everything including Tallykin",
  numberpath_full: "Tallykin, full access",
  "ai:unlimited": "Ask the research, included with your class",
  ...Object.fromEntries(Object.values(CLASS_COURSES).map((course) => [course.scope, `${classNoun(course)}, lifetime access`])),
};

function scopeLabel(scope: string): string {
  return SCOPE_LABELS[scope] ?? (scope.startsWith("class:") ? `Class: ${scope.slice(6)}` : scope);
}

/** Said beside the access-code box. */
const CODE_ERRORS: Record<string, string> = {
  invalid: "That code didn’t work. Check it and try again.",
  empty: "Enter your access code first.",
  error: "Something went wrong linking your code. Please try again.",
  locked: "You’ve reached today’s limit for trying access codes. Please try again tomorrow.",
  unavailable: "We couldn’t check access codes just now. Please try again later.",
};

function Notice({ kind }: { kind: string | undefined }) {
  const messages: Record<string, { tone: "ok" | "err"; text: string }> = {
    "code=ok": { tone: "ok", text: "Access code accepted. Ask the research is linked to your account." },
    "billing=none": { tone: "ok", text: "There is no subscription to manage on this account." },
    "billing=error": { tone: "err", text: "The billing portal could not be opened. Please try again." },
  };
  const m = kind ? messages[kind] : undefined;
  if (!m) return null;
  return (
    <p
      role="status"
      className={
        m.tone === "ok"
          ? "rounded-card bg-tint px-5 py-4 text-ink"
          : "rounded-card bg-tint px-5 py-4 text-danger"
      }
    >
      {m.text}
    </p>
  );
}

export default async function AccountPage({
  searchParams,
}: {
  searchParams: Promise<Record<string, string | string[] | undefined>>;
}) {
  const user = await requireAuth();
  const summary = await getEntitlementSummary();

  // Does this account have a Stripe subscription to manage?
  const supabase = await createClient();
  const { data: sub } = await supabase
    .from("subscriptions")
    .select("status, current_period_end, cancel_at_period_end, stripe_customer_id")
    .eq("user_id", user.id)
    .not("stripe_customer_id", "is", null)
    .order("updated_at", { ascending: false })
    .limit(1)
    .maybeSingle();
  const hasBilling = Boolean(sub?.stripe_customer_id);

  const sp = await searchParams;
  const notice = [
    typeof sp.code === "string" ? `code=${sp.code}` : null,
    typeof sp.billing === "string" ? `billing=${sp.billing}` : null,
  ].find(Boolean) as string | undefined;
  // With Ask the research already on the account there is no code box for a message to sit beside.
  const codeNotNeeded = summary.unlimitedAi && typeof sp.code === "string" && sp.code !== "ok";

  return (
    <main className="mx-auto flex min-h-screen max-w-2xl flex-col gap-8 px-6 py-10">
      <header className="flex items-start justify-between gap-4 max-[18rem]:flex-wrap">
        <div className="min-w-0">
          <h1 className="text-3xl text-ink-deep sm:text-4xl">Your account</h1>
          <p className="mt-1 text-ink-soft">{brand.productName}</p>
          <p className="mt-1 text-sm text-ink-muted [overflow-wrap:anywhere]">{user.email}</p>
        </div>
        <form action={signout} className="shrink-0">
          <button type="submit" className="inline-flex min-h-11 items-center text-sm underline">
            Sign out
          </button>
        </form>
      </header>

      {codeNotNeeded ? (
        <p role="status" className="rounded-card bg-tint px-5 py-4 text-ink">
          This account already has Ask the research, so you don&rsquo;t need a code.
        </p>
      ) : (
        notice && <Notice kind={notice} />
      )}

      {/* What you have */}
      <Card>
        <h2 className="text-xl text-ink-deep">What you have</h2>
        {summary.scopes.length > 0 ? (
          <ul className="mt-3 flex flex-col gap-2">
            {summary.scopes.map((scope) => (
              <li key={scope} className="flex items-start gap-2 text-ink">
                <span aria-hidden className="text-teal">✓</span>
                <span>{scopeLabel(scope)}</span>
              </li>
            ))}
          </ul>
        ) : (
          <p className="mt-3 text-sm text-ink-muted">
            You&rsquo;re on the free tier. The counting <span className="whitespace-nowrap">check-in</span>, one matched game a week, and five
            questions a day in Ask the research are yours with no purchase.
          </p>
        )}
        {hasBilling && (
          <form action={openBillingPortal} className="mt-4">
            <SubmitButton variant="peer" size="sm">
              Manage billing
            </SubmitButton>
            {sub?.cancel_at_period_end && (
              <p className="mt-2 text-xs text-ink-muted">
                Your plan is set to cancel at the end of the current period.
              </p>
            )}
          </form>
        )}
      </Card>

      {/* Classes are a separate product: linked here only when owned. */}
      {summary.scopes.some((scope) => scope.startsWith("class:")) && (
        <Card>
          <h2 className="text-xl text-ink-deep">My classes</h2>
          <p className="mt-2 text-sm text-ink">Your classes and lesson progress are here.</p>
          <LinkButton href="/app/classes" variant="peer" size="sm" className="mt-4 w-full sm:w-auto">Open My classes</LinkButton>
        </Card>
      )}

      {/* Tallykin */}
      <Card>
        <h2 className="text-xl text-ink-deep">Tallykin</h2>
        <p className="mt-2 text-sm text-ink">
          {summary.numberPath
            ? "Full access. Games, weekly plans, and the number-talk prompts are unlocked."
            : "The check-in, one matched game a week, and a daily number-talk prompt are free. The full plan opens all three games each week and the whole week of prompts."}
        </p>
        <LinkButton href="/app" variant="peer" size="sm" className="mt-4 w-full sm:w-auto">
          Open Tallykin
        </LinkButton>
      </Card>

      {/* Ask the research (the AI tool) */}
      <Card>
        <h2 className="text-xl text-ink-deep">Ask the research</h2>
        <p className="mt-2 text-sm text-ink">Ask about your child&rsquo;s development.</p>
        <a href={sitePath("/tools/ask-the-research")} className={buttonClasses("peer", "sm", "mt-4 w-full sm:w-auto")}>
          Open Ask the research
        </a>

        {!summary.unlimitedAi && (
          <div className="mt-5 border-t border-line pt-5">
            <p className="text-sm text-ink">
              Have an older access code for Ask the research? Enter it here to
              link it to this account. Classes you buy are linked automatically.
            </p>
            <form action={redeemAccessCode} className="mt-3 flex flex-col gap-3 sm:flex-row sm:flex-wrap sm:items-end">
              <div className="empty:hidden sm:basis-full">
                <FormError message={typeof sp.code === "string" && Object.hasOwn(CODE_ERRORS, sp.code) ? CODE_ERRORS[sp.code] : null} field="code" />
              </div>
              <Field label="Access code" htmlFor="code">
                <Input id="code" name="code" autoComplete="off" placeholder="Your access code" />
              </Field>
              <SubmitButton size="sm" variant="peer">Link it</SubmitButton>
            </form>
          </div>
        )}
      </Card>

      <p className="text-center text-sm">
        <Link href="/" className="inline-flex min-h-11 items-center underline">Back to Tallykin home</Link>
      </p>
    </main>
  );
}
