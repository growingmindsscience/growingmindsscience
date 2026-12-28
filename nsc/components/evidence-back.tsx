"use client";

import Link from "next/link";
import { useSearchParams } from "next/navigation";

const CHILD_ID = /^[0-9a-f-]{36}$/i;

/** The evidence page's way back: to the child's week for a parent who came from there, else to Tallykin's front page. */
export function EvidenceBack({ name }: { name: string }) {
  const child = useSearchParams().get("child");
  return child && CHILD_ID.test(child) ? <Link href={`/app/child/${child}/plan`} className={EVIDENCE_BACK}>← This week</Link> : <EvidenceBackPlain name={name} />;
}

export const EVIDENCE_BACK = "-mb-2 inline-flex min-h-11 items-center self-start text-sm underline";

export function EvidenceBackPlain({ name }: { name: string }) {
  return <Link href="/" className={EVIDENCE_BACK}>← {name}</Link>;
}
