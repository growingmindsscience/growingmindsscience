import type { Metadata, Viewport } from "next";
import Script from "next/script";
import { DM_Sans, Lora } from "next/font/google";
import "./globals.css";
import { brand } from "@/lib/config/brand";
import { PrintFolds } from "@/components/print-folds";
import { TimeZoneSync } from "@/components/timezone-sync";
import { SiteFooter, SiteHeader } from "@/components/site-chrome";
import { COUNTER_SCRIPT } from "@/lib/counter";
import { SITE_CARD, siteOrigin } from "@/lib/site";

// Brand fonts, matching the parent site: Lora for display, DM Sans for
// everything a parent has to read. next/font downloads them at build time and
// serves them from this app, which the CSP (font-src 'self') requires. Both
// are variable fonts, so any weight works.
const lora = Lora({
  subsets: ["latin"],
  style: ["normal", "italic"],
  display: "swap",
  variable: "--font-lora",
});
const dmSans = DM_Sans({
  subsets: ["latin"],
  display: "swap",
  variable: "--font-dm-sans",
});

const THEME_SCRIPT =
  "var t;try{t=localStorage.getItem('gms-theme')}catch(e){}if(t==='dark'||(t!=='light'&&matchMedia('(prefers-color-scheme: dark)').matches))document.documentElement.setAttribute('data-theme','dark');";

export const metadata: Metadata = {
  metadataBase: new URL(siteOrigin()),
  // The picture a shared link shows, unless a page brings its own (lib/site.ts, shareCard).
  ...SITE_CARD,
  title: `${brand.productName} | ${brand.parentSite}`,
  description:
    "A parent-run early-math check-in, with household games and daily number talk to match. From about age 2½, it shows your child’s place on the counting ladder.",
};

export const viewport: Viewport = { colorScheme: "light dark" };

export default function RootLayout({
  children,
}: Readonly<{ children: React.ReactNode }>) {
  return (
    <html lang="en" className={`${lora.variable} ${dmSans.variable}`} suppressHydrationWarning>
      <head>
        {/* The browser's own bar matches the page; the theme switch keeps it right. It stands here and not in
            `viewport` because Next writes that one again, in white, on every move between pages. */}
        <meta name="theme-color" content="#ffffff" suppressHydrationWarning />
        {/* Apply the saved or system theme before paint using the main site's key. */}
        <script dangerouslySetInnerHTML={{ __html: THEME_SCRIPT }} />
        <script dangerouslySetInnerHTML={{ __html: COUNTER_SCRIPT }} />
      </head>
      <body className="flex min-h-screen flex-col antialiased">
        {/* Skip link, matching the parent static site (every page there has one).
            Pages render their own <main> landmark, so this targets a focusable
            wrapper rather than adding a second <main>. */}
        <a href="#main-content" className="skip-link">
          Skip to content
        </a>
        {/* The Field Guide header and footer, as on the parent site. */}
        <SiteHeader />
        <div id="main-content" tabIndex={-1} className="flex flex-1 flex-col *:w-full">
          {children}
        </div>
        <SiteFooter />
        <TimeZoneSync />
        <PrintFolds />
        {/* Vercel Web Analytics, served by the parent site at its origin root
            (this app is proxied under /nsc there), so page views and funnel
            events from the classes area land beside the marketing pages'. On
            a bare deployment host the request 404s quietly. */}
        <Script src="/_vercel/insights/script.js" strategy="afterInteractive" />
      </body>
    </html>
  );
}
