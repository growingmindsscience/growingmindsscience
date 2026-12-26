"use client";

import { Button } from "@/components/ui";

/** Print / Save-as-PDF trigger. Hidden in the printed output itself. */
export function PrintButton({ label = "Print or save as PDF" }: { label?: string }) {
  return (
    <Button size="sm" onClick={() => window.print()} type="button" className="print:hidden">
      {label}
    </Button>
  );
}
