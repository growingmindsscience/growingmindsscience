"use client";

import { useEffect, useLayoutEffect, useSyncExternalStore } from "react";
import { usePathname } from "next/navigation";

// Same key and values as the main site's toggle (assets/js/chrome.js), so
// one choice covers the sales pages and the classroom.
const THEME_KEY = "gms-theme";

function subscribe(changed: () => void) {
  const observer = new MutationObserver(changed);
  observer.observe(document.documentElement, { attributes: true, attributeFilter: ["data-theme"] });
  return () => observer.disconnect();
}
const isDark = () => document.documentElement.getAttribute("data-theme") === "dark";

/**
 * The main site's light and dark switch: a moon, or a sun in the dark theme.
 * Which one shows is decided in globals.css from the page's theme, so it is
 * right on the first paint. The header holds two, one in the bar and one in
 * the menu, and both follow the page.
 */
export function ThemeToggle() {
  const dark = useSyncExternalStore(subscribe, isDark, () => false);
  const pathname = usePathname();
  // Next draws a missing lesson or child in the browser, without the line in the head that sets the theme.
  useLayoutEffect(() => {
    let saved: string | null = null;
    try { saved = localStorage.getItem(THEME_KEY); } catch { /* private mode: follow the device */ }
    if (saved === "dark" || (saved !== "light" && matchMedia("(prefers-color-scheme: dark)").matches)) {
      document.documentElement.setAttribute("data-theme", "dark");
    }
  }, []);
  // The browser's own bar takes the page's color, as on the main site. A page that stays white in the dark
  // theme (.light-only) has its own, so this looks again on each page. It reads the named color, because the
  // painted one is still the old theme's for a moment when motion is reduced.
  useEffect(() => {
    const ground = getComputedStyle(document.body).getPropertyValue("--color-ground").trim();
    if (ground) document.querySelector('meta[name="theme-color"]')?.setAttribute("content", ground);
  }, [dark, pathname]);
  function toggle() {
    if (dark) document.documentElement.removeAttribute("data-theme");
    else document.documentElement.setAttribute("data-theme", "dark");
    try { localStorage.setItem(THEME_KEY, dark ? "light" : "dark"); } catch { /* private mode: the choice lasts for this page */ }
  }
  return (
    <button type="button" onClick={toggle} className="theme-toggle" aria-label="Dark theme" aria-pressed={dark} data-theme-toggle>
      <svg className="theme-toggle__moon" width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={1.8} strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
        <path d="M21 12.79A9 9 0 1 1 11.21 3 7 7 0 0 0 21 12.79z" />
      </svg>
      <svg className="theme-toggle__sun" width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={1.8} strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
        <circle cx="12" cy="12" r="4.2" />
        <path d="M12 2v2.2M12 19.8V22M4.2 4.2l1.6 1.6M18.2 18.2l1.6 1.6M2 12h2.2M19.8 12H22M4.2 19.8l1.6-1.6M18.2 5.8l1.6-1.6" />
      </svg>
    </button>
  );
}
