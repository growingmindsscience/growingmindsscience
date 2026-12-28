"use client";

import { useEffect, useRef, useState, type FocusEvent, type KeyboardEvent, type MouseEvent, type ReactNode } from "react";

/**
 * The header's two menus: the whole menu below 1001px (`sheet`) and "Free guides and
 * tools" in the wide bar. Each is a native <details>, so it opens without JavaScript.
 * As on the main site, Escape closes it and puts focus back on its button; a tap
 * elsewhere, tabbing past its last link, opening one of its links, or a window
 * that crosses 1001px closes it too, and the page holds still under the sheet.
 * Both are styled in globals.css (.site-menu, .site-tools).
 */
function HeaderMenu({ className, button, sheet = false, children }: { className: string; button: ReactNode; sheet?: boolean; children: ReactNode }) {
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
    if (sheet) page.style.overflow = "hidden";
    document.addEventListener("pointerdown", onPointerDown);
    wide.addEventListener("change", close);
    return () => {
      if (sheet) page.style.overflow = "";
      document.removeEventListener("pointerdown", onPointerDown);
      wide.removeEventListener("change", close);
    };
  }, [open, sheet]);
  return (
    <details
      ref={menu}
      onToggle={(event) => setOpen(event.currentTarget.open)}
      onKeyDown={onKeyDown}
      onBlur={onBlur}
      onClick={onClick}
      className={className}
    >
      <summary>{button}</summary>
      {children}
    </details>
  );
}

/** The menu below 1001px: a full sheet over the page. */
export function SiteMenu({ children }: { children: ReactNode }) {
  return (
    <HeaderMenu
      sheet
      className="site-menu"
      button={
        <>
          <svg aria-hidden="true" viewBox="0 0 24 24" width="24" height="24" fill="none" stroke="currentColor" strokeWidth={1.8} strokeLinecap="round">
            <path className="site-menu__bars" d="M4 7h16M4 12h16M4 17h16" />
            <path className="site-menu__close" d="M6 6l12 12M18 6 6 18" />
          </svg>
          <span className="sr-only">Menu</span>
        </>
      }
    >
      <nav aria-label="Primary" className="site-menu__sheet">{children}</nav>
    </HeaderMenu>
  );
}

/** "Free guides and tools" in the wide bar. */
export function ToolsMenu({ button, children }: { button: ReactNode; children: ReactNode }) {
  return <HeaderMenu className="site-tools" button={button}>{children}</HeaderMenu>;
}
