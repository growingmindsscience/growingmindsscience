"use client";

import { useEffect } from "react";
import { useFormStatus } from "react-dom";
import { curly } from "@/lib/curly";

// What was typed in the form that is being sent, by field name. It lives in this page's memory and is never stored.
let typed: Record<string, string> = {};
// Back can return to an old error after the form went through. Nothing typed since belongs in it.
if (typeof window !== "undefined") window.addEventListener("popstate", () => { typed = {}; }, true);

/**
 * A form's error line. When a form comes back with one, the cursor goes to the
 * field to correct. The page is built again on the way back, with empty fields,
 * so what was in `keep` is put back first: the email beside a wrong password,
 * or every field of a short form, by name with spaces between.
 */
export function FormError({ message, field, keep = field }: { message?: string | null; field: string; keep?: string }) {
  const { pending, data } = useFormStatus();
  useEffect(() => {
    if (pending) {
      typed = Object.fromEntries(keep.split(" ").map((name) => [name, String(data?.get(name) ?? "")]));
      return;
    }
    if (!message) return;
    for (const name of keep.split(" ")) {
      const box = document.querySelector<HTMLInputElement | HTMLSelectElement>(`form [name="${name}"]`);
      if (typed[name] && box && !box.value) box.value = typed[name];
    }
    typed = {};
    document.getElementById(field)?.focus();
  }, [pending, data, message, field, keep]);
  return message ? <p className="text-sm text-danger" role="alert">{curly(message)}</p> : null;
}
