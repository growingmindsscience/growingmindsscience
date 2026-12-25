/**
 * The class refund policy, in one place so every purchase surface says the
 * same thing as the marketing site (/pricing, the class pages, /faq).
 * Refunds themselves are issued by hand in Stripe; the webhook then revokes
 * the class grant (see revokeRefundedClassPurchase).
 *
 * "4 lessons" means four whole lessons (Matthew, 2026-12-24). Each lesson is
 * two parts, so it says the parts too: the app lists and plays them one by one.
 */
export const CLASS_REFUND_POLICY = "Full refund within 14 days if you’ve watched 4 lessons (8 parts) or fewer.";

/** Tallykin and its gift codes, in the words of the terms of sale (terms-of-sale/index.html). */
export const TALLYKIN_REFUND_POLICY = "Full refund within 14 days of buying.";
export const GIFT_REFUND_POLICY = "Refund within 14 days of buying, if the code hasn’t been redeemed.";
