import { base64UrlDecode, base64UrlEncode, constantTimeEqual, hmacSha256, normalizeEmail } from "./_security.js";

const TOKEN_TTL_SECONDS = 60 * 60 * 24 * 30; // 30 days
const STRIPE_API = "https://api.stripe.com/v1";
// Same rule as before this change (the old lookup filtered on status=active).
const ENTITLED_STATUSES = new Set(["active"]);

export function isSubscriptionId(value) {
  return typeof value === "string" && /^sub_[A-Za-z0-9]{8,250}$/.test(value);
}

// Tokens are bound to the Stripe subscription they were issued for (`sub`), so a
// refresh checks that exact subscription rather than any subscription that
// happens to share the email. Tokens issued before this carry only an email.
export async function mintSubscriberToken(email, subscriptionId, sessionSecret) {
  const exp = Math.floor(Date.now() / 1000) + TOKEN_TTL_SECONDS;
  const claims = { email, exp, type: "subscriber" };
  if (isSubscriptionId(subscriptionId)) claims.sub = subscriptionId;
  const payload = base64UrlEncode(new TextEncoder().encode(JSON.stringify(claims)));
  const sig = base64UrlEncode(await hmacSha256(sessionSecret, payload));
  return `${payload}.${sig}`;
}

// Read an HMAC-signed, unexpired subscriber credential.
export async function readValidToken(token, sessionSecret) {
  const value = String(token || "").trim();
  if (!value || value.length > 1024) return null;

  const [payload, signature] = value.split(".");
  if (!payload || !signature) return null;

  const expected = base64UrlEncode(await hmacSha256(sessionSecret, payload));
  if (!constantTimeEqual(signature, expected)) return null;

  try {
    const data = JSON.parse(new TextDecoder().decode(base64UrlDecode(payload)));
    if (data?.type !== "subscriber") return null;
    if (!Number.isSafeInteger(data.exp) || data.exp <= Math.floor(Date.now() / 1000)) return null;
    if (data.sub !== undefined && !isSubscriptionId(data.sub)) return null;
    return { email: normalizeEmail(data.email), sub: isSubscriptionId(data.sub) ? data.sub : null };
  } catch {
    return null;
  }
}

// GET from the Stripe API. `ok` only for a 2xx with a JSON body; a network
// error or a non-JSON body comes back as { ok: false, status: 0 }.
export async function stripeGet(path, stripeKey, signal = AbortSignal.timeout(8000)) {
  let res;
  try {
    res = await fetch(`${STRIPE_API}${path}`, {
      headers: { "Authorization": `Bearer ${stripeKey}` },
      cache: "no-store",
      signal,
    });
  } catch {
    return { ok: false, status: 0, body: null };
  }
  let body;
  try {
    body = await res.json();
  } catch {
    return { ok: false, status: 0, body: null };
  }
  return { ok: res.ok, status: res.status, body };
}

// Stripe's clean "this object does not exist" answer.
export function isMissing(result) {
  return result.status === 404 && result.body?.error?.code === "resource_missing";
}

// One exact subscription: { active, subscriptionId } | { active: false } | { error: true }.
export async function checkSubscription(subscriptionId, stripeKey, signal) {
  const result = await stripeGet(`/subscriptions/${encodeURIComponent(subscriptionId)}`, stripeKey, signal);
  if (result.ok) {
    return ENTITLED_STATUSES.has(result.body?.status)
      ? { active: true, subscriptionId }
      : { active: false };
  }
  if (isMissing(result)) return { active: false };
  return { error: true };
}

// Any active subscription for customers with this email. Used only where the
// email is verified (a signed-in session) or a signed legacy token predates
// subscription binding. Any Stripe error (non-2xx, non-JSON, network)
// is an error, never "no subscription".
export async function findActiveSubscriptionByEmail(email, stripeKey, signal) {
  const customers = await stripeGet(`/customers?email=${encodeURIComponent(email)}&limit=10`, stripeKey, signal);
  if (!customers.ok || !Array.isArray(customers.body?.data)) return { error: true };

  for (const customer of customers.body.data) {
    if (typeof customer?.id !== "string") continue;
    const subs = await stripeGet(
      `/subscriptions?customer=${encodeURIComponent(customer.id)}&status=active&limit=5`,
      stripeKey,
      signal,
    );
    if (!subs.ok || !Array.isArray(subs.body?.data)) return { error: true };
    const match = subs.body.data.find((s) => ENTITLED_STATUSES.has(s?.status) && isSubscriptionId(s?.id));
    if (match) return { active: true, subscriptionId: match.id };
  }
  return { active: false };
}

// Bound tokens must use the exact subscription. Legacy tokens predate that
// binding and use the same email reconciliation as the renewal endpoint.
export function checkSubscriberEntitlement(claims, stripeKey, signal) {
  return claims.sub
    ? checkSubscription(claims.sub, stripeKey, signal)
    : findActiveSubscriptionByEmail(claims.email, stripeKey, signal);
}
