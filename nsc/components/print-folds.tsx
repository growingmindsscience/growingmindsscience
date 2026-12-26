"use client";

import { useEffect } from "react";

/**
 * Nothing is folded on paper: every fold opens before printing and closes
 * again after, as assets/js/chrome.js does on the main site.
 */
export function PrintFolds() {
  useEffect(() => {
    let folds: { fold: HTMLDetailsElement; name: string | null }[] = [];
    const open = () => {
      folds = [...document.querySelectorAll<HTMLDetailsElement>("main details:not([open])")]
        .map((fold) => ({ fold, name: fold.getAttribute("name") }));
      // Folds that share a name close one another, so the name comes off while they are open.
      for (const { fold } of folds) {
        fold.removeAttribute("name");
        fold.open = true;
      }
    };
    const close = () => {
      for (const { fold, name } of folds) {
        fold.open = false;
        if (name) fold.setAttribute("name", name);
      }
      folds = [];
    };
    window.addEventListener("beforeprint", open);
    window.addEventListener("afterprint", close);
    return () => {
      window.removeEventListener("beforeprint", open);
      window.removeEventListener("afterprint", close);
    };
  }, []);
  return null;
}
