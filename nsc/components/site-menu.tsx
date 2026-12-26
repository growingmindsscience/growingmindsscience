"use client";

import { useEffect, useRef, useState, type FocusEvent, type KeyboardEvent, type MouseEvent, type ReactNode } from "react";

/**
 * The menu below 1001px. A native <details>, so it opens without JavaScript.
 * As on the main site, the page holds still under it, and Escape closes it and
 * puts focus back on the button; a tap elsewhere, tabbing past its last link,
 * opening one of its links, or a window made wide enough for the full menu
 * closes it too. The open sheet is styled in globals.css (.site-menu).
 */
export function SiteMenu({ children }: { children: ReactNode }) {
  const menu = useRef<HTMLDetailsElement>(null);
  const [open, setOpen] = useState(false);
  function close() {
    if (menu.current) menu.current.open = false;
  }
  function onKeyDown(event: KeyboardEvent) {
    if (event.key !== "Escape" || !menu.current?.open) return;
    close();
    menu.current.querySelector("summary")?.focus();
  }
  function onBlur(event: FocusEvent) {
    const next = event.relatedTarget as Node | null;
    if (next && !menu.current?.contains(next)) close();
  }
  function onClick(event: MouseEvent) {
    if ((event.target as Element).closest("a")) close();
  }
  useEffect(() => {
    if (!open) return;
    const page = document.documentElement;
    const wide = window.matchMedia("(min-width: 1001px)");
    const onPointerDown = (event: PointerEvent) => {
      if (!menu.current?.contains(event.target as Node)) close();
    };
    page.style.overflow = "hidden";
    document.addEventListener("pointerdown", onPointerDown);
    wide.addEventListener("change", close);
    return () => {
      page.style.overflow = "";
      document.removeEventListener("pointerdown", onPointerDown);
      wide.removeEventListener("change", close);
    };
  }, [open]);
  return (
    <details
      ref={menu}
      onToggle={(event) => setOpen(event.currentTarget.open)}
      onKeyDown={onKeyDown}
      onBlur={onBlur}
      onClick={onClick}
      className="site-menu"
    >
      <summary>
        <svg aria-hidden="true" viewBox="0 0 24 24" width="24" height="24" fill="none" stroke="currentColor" strokeWidth={1.8} strokeLinecap="round">
          <path className="site-menu__bars" d="M4 7h16M4 12h16M4 17h16" />
          <path className="site-menu__close" d="M6 6l12 12M18 6 6 18" />
        </svg>
        <span className="sr-only">Menu</span>
      </summary>
      <nav aria-label="Primary" className="site-menu__sheet">{children}</nav>
    </details>
  );
}
