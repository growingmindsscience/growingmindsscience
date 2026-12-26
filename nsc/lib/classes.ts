export const TODDLER_COURSE = {
  slug: "toddlerhood",
  title: "Toddler years: language, autonomy, and big feelings",
  shortTitle: "Toddler years",
  noun: "toddler class",
  scope: "class:toddlerhood",
  product: "class_bundle_toddlerhood",
  priceDisplay: "$49",
  ages: "Ages 1 to 3",
  blurb: "Four modules on the toddler brain, language, autonomy, and big feelings.",
  detailsPath: "/classes/toddlerhood",
  shareImage: "class-toddlerhood.jpg",
  modules: [
    "The Toddler Brain, Briefly",
    "Language, the Everyday Version",
    "Autonomy and No",
    "Big Feelings, Transitions, and Repair",
  ],
} as const;

/**
 * The daily fair-use limit the site states for Growing Minds AI included with
 * the toddler class. Wording only: api/growing-minds-ai.js does not cap class
 * holders today (only free visitors, at FREE_DAILY_LIMIT in api/_ai-chat.js).
 * The static pages repeat this number; change them together.
 */
export const CLASS_AI_FAIR_USE_PER_DAY = 50;

export const INFANT_COURSE = {
  slug: "infant",
  title: "Birth to 12 months: cues, attachment, and the first year",
  shortTitle: "Birth to 12 months",
  noun: "baby class",
  scope: "class:infant",
  product: "class_infant",
  priceDisplay: "$49",
  ages: "Birth to 12 months",
  blurb: "Four modules on the first year of development and everyday connection.",
  detailsPath: "/classes/birth-to-12-months",
  shareImage: "class-birth-to-12-months.jpg",
  modules: [
    "The Newborn Brain",
    "Reading Your Baby’s Cues",
    "Attachment in the First Year",
    "The Explorer: Language, Movement, and Play",
  ],
} as const;

export const PRESCHOOL_COURSE = {
  slug: "preschool",
  title: "Preschool years: thinking, play, and friendships",
  shortTitle: "Preschool years",
  noun: "preschool class",
  scope: "class:preschool",
  product: "class_preschool",
  priceDisplay: "$49",
  ages: "Ages 3 to 5",
  blurb: "Four modules on thinking, play, friendships, and getting ready for school.",
  detailsPath: "/classes/preschool",
  shareImage: "class-preschool.jpg",
  modules: [
    "The Thinking Preschooler",
    "Play as the Work",
    "Friends and Feelings",
    "Ready for School",
  ],
} as const;

export const FAMILY_COURSE = {
  slug: "family",
  title: "The whole family: adults, siblings, and stress",
  shortTitle: "The whole family",
  noun: "family class",
  scope: "class:family",
  product: "class_family",
  priceDisplay: "$49",
  ages: "Any age, any family structure",
  blurb: "Four modules on how the adults, siblings, and stress in a family shape the developing child.",
  detailsPath: "/classes/family-systems",
  shareImage: "class-family-systems.jpg",
  modules: [
    "The Family as a System",
    "The Adults",
    "Siblings",
    "Stress, Work, and Recovery",
  ],
} as const;

export const CLASS_COURSES = {
  toddlerhood: TODDLER_COURSE,
  infant: INFANT_COURSE,
  preschool: PRESCHOOL_COURSE,
  family: FAMILY_COURSE,
} as const;

export type ClassCourseSlug = keyof typeof CLASS_COURSES;

/**
 * A class has two names, the same two as on the public pages: `shortTitle` for a card, a row or a
 * heading ("Toddler years"), and `noun` inside a sentence ("the toddler class"). This is the noun at
 * the start of a line.
 */
export function classNoun(course: { noun: string }): string {
  return course.noun[0].toUpperCase() + course.noun.slice(1);
}

export function courseForProduct(product: string | undefined) {
  return Object.values(CLASS_COURSES).find((course) => course.product === product);
}

/**
 * Two class bundles are sold side by side. Each class inside still grants on
 * its own scope.
 *
 * The three age classes keep the original bundle's slug, product and price
 * variable (CLASS_BUNDLE_PRICE_ID, $119), so its Checkout, past sessions and
 * refunds are unchanged. The product name `class_bundle_all` predates the
 * family class; it means the three age classes.
 */
export const CLASS_BUNDLE = {
  slug: "bundle",
  title: "The three age classes",
  shortTitle: "Three age classes",
  heading: "The three age classes",
  product: "class_bundle_all",
  priceDisplay: "$119",
  separateDisplay: "$147",
  savingsDisplay: "$28",
  courses: ["infant", "toddlerhood", "preschool"] as ClassCourseSlug[],
} as const;

/** All four classes, the three age classes plus the family class (CLASS_BUNDLE_FOUR_PRICE_ID, $159). */
export const CLASS_BUNDLE_FOUR = {
  slug: "all-four",
  title: "All four classes",
  shortTitle: "All four classes",
  heading: "All four classes",
  product: "class_bundle_four",
  priceDisplay: "$159",
  separateDisplay: "$196",
  savingsDisplay: "$37",
  courses: ["infant", "toddlerhood", "preschool", "family"] as ClassCourseSlug[],
} as const;

/** Catalog order: the larger bundle first. */
export const CLASS_BUNDLES = [CLASS_BUNDLE_FOUR, CLASS_BUNDLE] as const;
export type ClassBundle = (typeof CLASS_BUNDLES)[number];
export type ClassBundleSlug = ClassBundle["slug"];

export function bundleForSlug(slug: string): ClassBundle | undefined {
  return CLASS_BUNDLES.find((bundle) => bundle.slug === slug);
}

/** A class or a bundle: anything one class checkout can sell. */
export function classOfferForProduct(product: string | undefined):
  { slug: ClassCourseSlug | ClassBundleSlug; product: string } | undefined {
  return CLASS_BUNDLES.find((bundle) => bundle.product === product) ?? courseForProduct(product);
}

export function isClassCourseSlug(value: string): value is ClassCourseSlug {
  return Object.prototype.hasOwnProperty.call(CLASS_COURSES, value);
}

export interface ClassLesson {
  id: string;
  course_slug: string;
  module_number: number;
  position: number;
  slug: string;
  title: string;
  summary: string;
  transcript: string;
  mux_upload_id: string | null;
  mux_asset_id: string | null;
  mux_playback_id: string | null;
  duration_seconds: number | null;
  captions_ready: boolean;
  /** Marks the one lesson of its class anyone may watch free (migration 0017). Its other part is free with it; see lib/class-preview.ts. */
  is_free_preview?: boolean;
  status: "draft" | "published";
}

export function isCourseSlug(slug: string): slug is typeof TODDLER_COURSE.slug {
  return slug === TODDLER_COURSE.slug;
}

export function lessonPath(slug: string, courseSlug: ClassCourseSlug = TODDLER_COURSE.slug): string {
  return `/app/classes/${courseSlug}/lessons/${slug}`;
}

/** Every lesson is published as two short videos, so the counts below, which count published rows, are twice the lessons sold. */
export const PARTS_PER_LESSON = 2;

/** Published lessons each infant module must have before sales open (2026-11-25: the 16 lessons are each two parts, so 32). */
export const INFANT_MODULE_LESSON_COUNTS = [10, 8, 6, 8] as const;
/** Published lessons each preschool module must have before sales open (2026-11-23: every lesson is two parts, so 30). */
export const PRESCHOOL_MODULE_LESSON_COUNTS = [8, 8, 6, 8] as const;
/** Published lessons each toddler module must have before sales open (2026-11-23: the 13 lessons are each two parts, so 26). */
export const TODDLER_MODULE_LESSON_COUNTS = [6, 6, 6, 8] as const;
/** Published lessons each family systems module must have before sales open (2026-11-25: the 13 lessons are each two parts, so 26). */
export const FAMILY_MODULE_LESSON_COUNTS = [6, 6, 6, 8] as const;

export type SalesGate = { open: true } | { open: false; reason: string };

export interface SalesGateInput {
  salesFlag: string | undefined;
  vercelEnv: string | undefined;
  previewUserId: string | undefined;
  /** One account allowed to buy before sales open, for a live test purchase. */
  testUserId?: string | undefined;
  userId: string | undefined;
  /** Published lesson count per module, module 1 first. */
  moduleCounts: number[];
}

/**
 * Whether infant enrollment is open, and if not, which condition failed.
 * Pure so it can be tested; `reason` is written to server logs, so it
 * describes each value (set or not, length) and never includes the value.
 */
export function infantSalesGate(input: SalesGateInput): SalesGate {
  return salesGate("INFANT", INFANT_MODULE_LESSON_COUNTS, input);
}

/** The same gate for the preschool class, read from the PRESCHOOL_CLASS_* variables. */
export function preschoolSalesGate(input: SalesGateInput): SalesGate {
  return salesGate("PRESCHOOL", PRESCHOOL_MODULE_LESSON_COUNTS, input);
}

/** The same gate for the family systems class, read from the FAMILY_CLASS_* variables. */
export function familySalesGate(input: SalesGateInput): SalesGate {
  return salesGate("FAMILY", FAMILY_MODULE_LESSON_COUNTS, input);
}

/** The same gate for the toddler class, read from the TODDLER_CLASS_* variables. */
export function toddlerSalesGate(input: SalesGateInput): SalesGate {
  return salesGate("TODDLER", TODDLER_MODULE_LESSON_COUNTS, input);
}

function salesGate(prefix: "INFANT" | "PRESCHOOL" | "TODDLER" | "FAMILY", required: readonly number[], input: SalesGateInput): SalesGate {
  // Env values pasted into a dashboard or piped from a shell often carry a
  // trailing newline or space; compare the trimmed value.
  const flag = input.salesFlag?.trim().toLowerCase();
  const viewerId = input.userId?.trim().toLowerCase();
  const tester = input.testUserId?.trim().toLowerCase();
  const isTester = Boolean(tester) && viewerId === tester;
  if (flag !== "1" && flag !== "true" && !isTester) {
    return {
      open: false,
      reason: (input.salesFlag === undefined
        ? `${prefix}_CLASS_SALES_ENABLED is not set for this deployment`
        : `${prefix}_CLASS_SALES_ENABLED is set but is not "1" (length ${input.salesFlag.length})`) +
        (tester ? `; the signed-in user is not ${prefix}_CLASS_TEST_USER_ID` : `; ${prefix}_CLASS_TEST_USER_ID is not set`),
    };
  }
  if (input.vercelEnv === "preview") {
    const allowed = input.previewUserId?.trim().toLowerCase();
    if (!allowed) {
      return { open: false, reason: `preview deployment and ${prefix}_CLASS_PREVIEW_USER_ID is not set` };
    }
    const viewer = viewerId;
    if (!viewer) {
      return { open: false, reason: "preview deployment and no signed-in user id was passed" };
    }
    if (viewer !== allowed) {
      return {
        open: false,
        reason: `preview deployment and the signed-in user is not ${prefix}_CLASS_PREVIEW_USER_ID ` +
          `(configured length ${allowed.length}, a user id is ${viewer.length} characters)`,
      };
    }
  }
  const short = required
    .map((need, index) => ({ module: index + 1, need, have: input.moduleCounts[index] ?? 0 }))
    .filter((row) => row.have !== row.need);
  if (short.length) {
    return {
      open: false,
      reason: "published lesson counts do not match: " +
        short.map((row) => `module ${row.module} has ${row.have}, needs ${row.need}`).join("; "),
    };
  }
  return { open: true };
}

export interface ClassGrantRow {
  expires_at: string | null;
  source: string;
  source_ref: string;
}

export function ownsToddlerClass(grants: ClassGrantRow[], now: Date): boolean {
  return grants.some((grant) =>
    // A shared code is not evidence that this account bought the class.
    !(grant.source === "comp" && grant.source_ref === "class-access-code") &&
    (grant.expires_at === null || Date.parse(grant.expires_at) > now.getTime())
  );
}

/** Defense in depth before turning a Stripe Checkout Session into access. */
export function validClassPayment(input: {
  mode: string | null;
  paymentStatus: string;
  amountTotal: number | null;
  product: string | undefined;
  ownerId: string | null;
  metadataOwnerId: string | undefined;
  lineItems: { priceId: string | undefined; quantity: number | null }[];
  expectedPriceId: string;
  expectedProduct: string;
}): boolean {
  return input.mode === "payment" &&
    (input.paymentStatus === "paid" ||
      (input.paymentStatus === "no_payment_required" && input.amountTotal === 0)) &&
    input.product === input.expectedProduct &&
    Boolean(input.ownerId) && input.ownerId === input.metadataOwnerId &&
    Boolean(input.expectedPriceId) &&
    input.lineItems.length === 1 &&
    input.lineItems[0].priceId === input.expectedPriceId &&
    input.lineItems[0].quantity === 1;
}

/**
 * A lesson transcript as readable paragraphs. Transcripts come from caption
 * files, so they arrive as short lines broken mid-sentence with no paragraph
 * breaks. Blank lines, when an author has added them, are kept as the
 * paragraph breaks; otherwise the text is reflowed and grouped a few
 * sentences at a time.
 */
export function transcriptParagraphs(transcript: string | null | undefined): string[] {
  const text = (transcript ?? "").replace(/\r\n?/g, "\n").trim();
  if (!text) return [];
  const unwrap = (block: string) => block.replace(/\s*\n\s*/g, " ").replace(/[ \t]{2,}/g, " ").trim();
  if (/\n[ \t]*\n/.test(text)) {
    return text.split(/\n[ \t]*\n+/).map(unwrap).filter(Boolean);
  }
  const sentences = unwrap(text).split(/(?<=[.?!]["\u201d\u2019)]?)\s+(?=["\u201c\u2018(]?[A-Z])/);
  const paragraphs: string[] = [];
  let current: string[] = [];
  let length = 0;
  for (const sentence of sentences) {
    current.push(sentence);
    length += sentence.length;
    if (current.length >= 4 || length >= 420) {
      paragraphs.push(current.join(" "));
      current = [];
      length = 0;
    }
  }
  if (current.length) paragraphs.push(current.join(" "));
  return paragraphs;
}
