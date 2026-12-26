"use client";

import { useEffect } from "react";
import { useFormStatus } from "react-dom";
import { curly } from "@/lib/curly";

// What was typed in the form that is being sent. It lives in this page's memory and is never stored.
let typed = "";

/**
 * A form's error line. When a form comes back with one, the cursor goes to the
 * field to correct. The page is built again on the way back, with empty fields,
 * so the text of `keep` (the email beside a wrong password) is put back first.
 */
export function FormError({ message, field, keep = field }: { message?: string | null; field: string; keep?: string }) {
  const { pending, data } = useFormStatus();
  useEffect(() => {
    if (pending) {
      typed = String(data?.get(keep) ?? "");
      return;
    }
    if (!message) return;
    const box = document.getElementById(keep) as HTMLInputElement | null;
    if (typed && box && !box.value) box.value = typed;
    typed = "";
    document.getElementById(field)?.focus();
  }, [pending, data, message, field, keep]);
  return message ? <p className="text-sm text-danger" role="alert">{curly(message)}</p> : null;
}
