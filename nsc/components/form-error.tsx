"use client";

import { useEffect, useState } from "react";
import { useFormStatus } from "react-dom";
import { curly } from "@/lib/curly";

// What was typed in the form that is being sent, by field name. It lives in this page's memory and is never stored.
let typed: Record<string, string> = {};
// The page it was typed on, while an answer is still on its way.
let sentFrom = "";
// The answer never came, and the form is on its way back.
let dropped = false;
const forget = () => { typed = {}; sentFrom = ""; dropped = false; };
// Back can return to an old error after the form went through. Nothing typed since belongs in it.
if (typeof window !== "undefined") window.addEventListener("popstate", forget, true);

/** Said by an error screen that stands in for a form whose answer never came. What there is to put back: all of it, only the email (a password beside it is never kept), or nothing. */
export function holdTyped(): "all" | "email" | "" {
  dropped = typeof window !== "undefined" && sentFrom === window.location.pathname && Object.values(typed).some(Boolean);
  if (!dropped) return "";
  return Object.keys(typed).join() === "email" ? "email" : "all";
}

function putBack(name: string) {
  const value = typed[name];
  if (!value) return;
  for (const box of document.querySelectorAll<HTMLInputElement | HTMLSelectElement>(`form [name="${name}"]`)) {
    if (box instanceof HTMLInputElement && box.type === "radio") box.checked = box.value === value;
    else if (!box.value) box.value = value;
  }
}

/**
 * A form's error line. When a form comes back with one, the cursor goes to the
 * field to correct. The page is built again on the way back, with empty fields,
 * so what was in `keep` is put back first: the email beside a wrong password,
 * or every field of a short form, by name with spaces between. A form that
 * comes back because the connection dropped gets the same, and says so.
 */
export function FormError({ message, field, keep = field }: { message?: string | null; field: string; keep?: string }) {
  const { pending, data } = useFormStatus();
  const [lost, setLost] = useState(false);
  useEffect(() => {
    if (pending) {
      typed = Object.fromEntries(keep.split(" ").map((name) => [name, String(data?.get(name) ?? "")]));
      sentFrom = window.location.pathname;
      setLost(false);
      return;
    }
    const back = dropped && sentFrom === window.location.pathname;
    if (message || back) {
      keep.split(" ").forEach(putBack);
      setLost(back);
      const box = document.getElementById(field) ?? document.querySelector<HTMLElement>(`form [name="${field}"]:checked`);
      box?.closest("details")?.setAttribute("open", "");
      box?.focus();
    }
    forget();   // put back, or it went through
  }, [pending, data, message, field, keep]);
  const words = lost ? "The connection dropped before we got an answer. Check your internet, then try again." : message;
  // A damaged link can carry the error twice, which arrives as a list.
  return words ? <p className="text-sm text-danger" role="alert">{curly(String(words))}</p> : null;
}
