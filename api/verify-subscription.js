export const config = { runtime: "edge" };

import {
  jsonResponse,
  parseJsonBody,
  normalizeEmail,
  isValidEmail,
  sameOriginJsonGuard,
} from "./_security.js";
import { getSession } from "./_auth.js";
import { checkRateLimit, rateLimitResponse } from "./_ratelimit.js";

import {
  checkSubscriberEntitlement,
  checkSubscription,
  findActiveSubscriptionByEmail,
  isMissing,
  isSubscriptionId,
  mintSubscriberToken,
  readValidToken,
  stripeGet,
} from "./_stripe-subscriptions.js";

const NOT_REACHABLE = "Could not reach payment provider. Please try again.";

export default async function handler(request) {
  if (request.method !== "POST") return jsonResponse(405, { error: "Use POST." });

  // Only the chat page posts here, as JSON (see sameOriginJsonGuard).
  const blocked = sameOriginJsonGuard(request);
  if (blocked) return blocked;

  // Throttle per client to blunt guessing and enumeration.
  const rl = checkRateLimit(request, { key: "verify-sub", limit: 5, windowMs: 10 * 60 * 1000 });
  if (rl.limited) return rateLimitResponse(rl.retryAfter);

  const stripeKey = process.env.STRIPE_SECRET_KEY;
  const sessionSecret = String(process.env.GMS_SESSION_SECRET || "").trim();
  if (!stripeKey || !sessionSecret) return jsonResponse(500, { error: "Not configured." });

  let body;
  try {
    body = await parseJsonBody(request, 1024);
  } catch (err) {
    return jsonResponse(err.status || 400, { error: err.message });
  }

  // ── Path 1: Stripe Checkout session id (post-checkout redirect). Possession
  // of the id proves the purchase, so no site session is needed; checkout
  // itself never creates one. The token is bound to the subscription this
  // checkout created, and only that subscription is checked.
  const sessionId = String(body.sessionId || "").trim();
  if (sessionId) {
    if (!/^cs_[a-zA-Z0-9_]{10,250}$/.test(sessionId)) {
      return jsonResponse(400, { error: "Invalid checkout session." });
    }

    const checkout = await stripeGet(`/checkout/sessions/${encodeURIComponent(sessionId)}`, stripeKey);
    if (!checkout.ok) {
      return isMissing(checkout)
        ? jsonResponse(404, { error: "No completed subscription found for this checkout." })
        : jsonResponse(502, { error: NOT_REACHABLE });
    }

    const session = checkout.body;
    const email = normalizeEmail(session?.customer_details?.email);
    const subscriptionId = typeof session?.subscription === "string" ? session.subscription : session?.subscription?.id;
    if (session?.mode !== "subscription" || session?.status !== "complete"
        || !isValidEmail(email) || !isSubscriptionId(subscriptionId)) {
      return jsonResponse(404, { error: "No completed subscription found for this checkout." });
    }

    // Guard against replaying an old checkout link after canceling: the
    // subscription this checkout created must still be active.
    const check = await checkSubscription(subscriptionId, stripeKey);
    if (check.error) return jsonResponse(502, { error: NOT_REACHABLE });
    if (!check.active) {
      return jsonResponse(404, {
        error: "No active subscription found. If you just subscribed, please wait a moment and try again.",
      });
    }

    return jsonResponse(200, { token: await mintSubscriberToken(email, subscriptionId, sessionSecret) });
  }

  // ── Path 2: refresh with a still-valid subscriber token. The token itself
  // is the credential; we re-check that its subscription is still active.
  const presentedToken = String(body.token || "").trim();
  if (presentedToken) {
    const claims = await readValidToken(presentedToken, sessionSecret);
    if (!claims || !isValidEmail(claims.email)) {
      return jsonResponse(401, { error: "Your saved access has expired. Please unlock again." });
    }

    // Tokens issued before subscription binding carry no `sub`: check them by
    // email one last time and bind the new token to the subscription found.
    const check = await checkSubscriberEntitlement(claims, stripeKey);
    if (check.error) return jsonResponse(502, { error: NOT_REACHABLE });
    if (!check.active) {
      return jsonResponse(404, { error: "No active subscription found for that email." });
    }

    return jsonResponse(200, { token: await mintSubscriberToken(claims.email, check.subscriptionId, sessionSecret) });
  }

  // ── Path 3: bare email. Requires a signed-in site session with the same
  // email, so this endpoint can't be used to mint tokens for someone else's
  // subscription.
  const email = normalizeEmail(body.email);
  if (!isValidEmail(email)) {
    return jsonResponse(400, { error: "Please enter a valid email address." });
  }

  const session = await getSession(request);
  if (!session) {
    return jsonResponse(401, { error: "Please sign in with the subscriber email before unlocking AI Pro." });
  }
  if (normalizeEmail(session.email) !== email) {
    return jsonResponse(403, { error: "Sign in with the same email you used for your subscription." });
  }

  const check = await findActiveSubscriptionByEmail(email, stripeKey);
  if (check.error) return jsonResponse(502, { error: NOT_REACHABLE });
  if (!check.active) {
    return jsonResponse(404, {
      error: "No active subscription found for that email. If you just subscribed, please wait a moment and try again.",
    });
  }

  return jsonResponse(200, { token: await mintSubscriberToken(email, check.subscriptionId, sessionSecret) });
}
