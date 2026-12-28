import type { Consensus, Strength } from "@/lib/content-types";

/**
 * The two evidence ratings (strength and consensus, spec §6.1) as one plain line.
 * They used to be two boxes, which parents tried to press.
 */
const STRENGTH_LABEL: Record<Strength, string> = {
  "correlational-strong": "strong correlation",
  rct: "randomized trial",
  "rct-replicated": "replicated trial",
  "theory-derived": "theory-based",
};

const CONSENSUS_LABEL: Record<Consensus, string> = {
  high: "high consensus",
  moderate: "moderate consensus",
  emerging: "emerging",
};

export function EvidenceChips({
  strength,
  consensus,
}: {
  strength: Strength;
  consensus: Consensus;
}) {
  return (
    <p className="text-sm text-ink-muted">
      <span className="font-semibold">The research behind it:</span> {STRENGTH_LABEL[strength]}, {CONSENSUS_LABEL[consensus]}
    </p>
  );
}
