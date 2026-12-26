/**
 * The public origin every absolute link is built from (Stripe return URLs,
 * auth email links, gift and unsubscribe links in emails). One helper so a
 * misconfigured NEXT_PUBLIC_SITE_URL (missing scheme, stray whitespace, a
 * trailing slash) is repaired the same way everywhere.
 */

export const DEFAULT_SITE_ORIGIN = "https://www.fromlittleonward.com";

/** Coerce a configured origin into `https://host` form; "" when blank. */
export function normalizeOrigin(raw: string | null | undefined): string {
  let origin = (raw ?? "").trim();
  if (!origin) return "";
  if (!/^https?:\/\//i.test(origin)) origin = `https://${origin}`;
  return origin.replace(/\/+$/, "");
}

/**
 * NEXT_PUBLIC_SITE_URL, normalized; otherwise `fallback` (normalized);
 * otherwise the production origin.
 */
export function siteOrigin(fallback: string = DEFAULT_SITE_ORIGIN): string {
  return (
    normalizeOrigin(process.env.NEXT_PUBLIC_SITE_URL) ||
    normalizeOrigin(fallback) ||
    DEFAULT_SITE_ORIGIN
  );
}

/**
 * Absolute link to a page on the static site (the class catalog, the AI
 * tool). Built from the configured origin so preview deployments are not
 * sent to production by a hard-coded host. Not for in-app routes: those
 * are relative and Next adds the /nsc base path.
 */
export function sitePath(path: string): string {
  return `${siteOrigin()}${path.startsWith("/") ? path : `/${path}`}`;
}

/** A share picture from the main site (assets/img/og/ there, 1200 by 630). */
const cardPicture = (image: string, alt: string) => [{ url: sitePath(`/assets/img/og/${image}`), width: 1200, height: 630, alt }];

/** The app-wide default card, for a page without its own; Next adds that page's title and description. */
export const SITE_CARD = {
  openGraph: {
    type: "website" as const,
    siteName: "From Little Onward",
    images: cardPicture("site-brand.jpg", "Every parent deserves to understand child development. A toddler points at a cat while a parent looks on."),
  },
  twitter: { card: "summary_large_image" as const },
};

/**
 * What a message or a post shows when someone shares the page: the same kind of picture card as the
 * main site's pages.
 */
export function shareCard({ title, description, url, image, alt }: {
  title: string;
  description: string;
  /** The page's own address. */
  url?: string;
  image: string;
  alt: string;
}) {
  const images = cardPicture(image, alt);
  return {
    openGraph: { type: "website" as const, siteName: "From Little Onward", title, description, url, images },
    twitter: { card: "summary_large_image" as const, title, description, images },
  };
}
