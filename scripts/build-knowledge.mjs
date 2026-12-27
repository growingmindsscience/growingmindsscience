#!/usr/bin/env node
//
// build-knowledge.mjs
// -------------------
// Compiles the Growing Minds AI knowledge base from four inputs:
//
//   1. The 42 developmental milestones already in milestones.html
//   2. Curated developmental-science cards in knowledge/curated.mjs
//   3. Your own uploaded material (slide decks, scripts) in knowledge/sources/
//   4. The graded claims in keel/artifacts/claims/claims.v1.json, with their studies
//
// Output: api/_knowledge-data.js — a single bundled module the edge function
// imports at request time. Run this whenever you change curated cards or add
// files to knowledge/sources/:
//
//   node scripts/build-knowledge.mjs
//
import { readFileSync, writeFileSync, readdirSync, existsSync } from "node:fs";
import { fileURLToPath } from "node:url";
import { dirname, join, basename, extname } from "node:path";

const __dirname = dirname(fileURLToPath(import.meta.url));
const ROOT = join(__dirname, "..");

const cards = [];

// ---------------------------------------------------------------------------
// 1. Milestones from milestones.html (the <script id="tracker-data"> JSON)
// ---------------------------------------------------------------------------
function loadMilestones() {
  const htmlPath = join(ROOT, "milestones.html");
  if (!existsSync(htmlPath)) return 0;
  const html = readFileSync(htmlPath, "utf8");
  const m = html.match(/id="tracker-data"[^>]*>([\s\S]*?)<\/script>/);
  if (!m) return 0;

  let data;
  try {
    data = JSON.parse(m[1]);
  } catch {
    console.warn("  ! Could not parse tracker-data JSON — skipping milestones.");
    return 0;
  }

  const sourceMap = data.sources || {};
  let count = 0;
  for (const ms of data.milestones || []) {
    const sourceLabels = (ms.sources || [])
      .map((key) => sourceMap[key]?.label)
      .filter(Boolean);
    const sourceUrl = (ms.sources || [])
      .map((key) => sourceMap[key]?.url)
      .filter(Boolean)[0];

    const parts = [ms.explanation];
    if (ms.watchFor?.length) parts.push("Signs you may notice: " + ms.watchFor.join("; ") + ".");
    if (ms.tryThis?.length) parts.push("Things to try: " + ms.tryThis.join("; ") + ".");

    cards.push({
      id: "milestone-" + ms.id,
      title: `${ms.domain} (${ms.age}): ${ms.title}`,
      tags: [
        ms.domain.toLowerCase(),
        "milestone",
        "development",
        ms.age,
        ...ms.title.toLowerCase().split(/[\s,]+/).filter((w) => w.length > 3),
      ],
      ageBands: [ms.age],
      source: {
        label: sourceLabels.length ? sourceLabels.join(", ") : "From Little Onward milestone tracker",
        ...(sourceUrl ? { url: sourceUrl } : {}),
      },
      text: parts.join(" "),
    });
    count++;
  }
  return count;
}

// ---------------------------------------------------------------------------
// 2. Curated developmental-science cards
// ---------------------------------------------------------------------------
async function loadCurated() {
  const curatedPath = join(ROOT, "knowledge", "curated.mjs");
  if (!existsSync(curatedPath)) return 0;
  const mod = await import("file://" + curatedPath);
  const list = mod.CURATED || [];
  for (const c of list) cards.push(c);
  return list.length;
}

// ---------------------------------------------------------------------------
// 3. User-uploaded sources (slide decks, scripts) in knowledge/sources/
//    Long files are chunked: on Markdown headings if present, else by size.
// ---------------------------------------------------------------------------
const TEXT_EXT = new Set([".md", ".markdown", ".txt"]);
const MAX_CHUNK_CHARS = 1400;

function slugify(s) {
  return s.toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/^-+|-+$/g, "").slice(0, 60);
}

function chunkText(raw) {
  const text = raw.replace(/\r\n/g, "\n").trim();
  if (!text) return [];

  // Prefer splitting on Markdown headings so each section is its own chunk.
  const headingSplit = text.split(/\n(?=#{1,6}\s)/);
  const sections = headingSplit.length > 1 ? headingSplit : [text];

  const chunks = [];
  for (const section of sections) {
    const trimmed = section.trim();
    if (!trimmed) continue;
    if (trimmed.length <= MAX_CHUNK_CHARS) {
      chunks.push(trimmed);
      continue;
    }
    // Section still too long: split on paragraphs, packing up to the limit.
    let buf = "";
    for (const para of trimmed.split(/\n\s*\n/)) {
      if ((buf + "\n\n" + para).length > MAX_CHUNK_CHARS && buf) {
        chunks.push(buf.trim());
        buf = para;
      } else {
        buf = buf ? buf + "\n\n" + para : para;
      }
    }
    if (buf.trim()) chunks.push(buf.trim());
  }
  return chunks;
}

function firstHeadingOrLine(chunk) {
  const headingMatch = chunk.match(/^#{1,6}\s+(.+)$/m);
  if (headingMatch) return headingMatch[1].trim();
  const firstLine = chunk.split("\n").find((l) => l.trim());
  return (firstLine || "").replace(/^#+\s*/, "").trim().slice(0, 90);
}

function loadSources() {
  const dir = join(ROOT, "knowledge", "sources");
  if (!existsSync(dir)) return 0;
  let count = 0;
  for (const file of readdirSync(dir)) {
    const ext = extname(file).toLowerCase();
    if (!TEXT_EXT.has(ext)) continue;
    if (file.toLowerCase() === "readme.md") continue;

    const rawFile = readFileSync(join(dir, file), "utf8");
    const baseName = basename(file, ext);
    const niceName = baseName.replace(/[-_]+/g, " ").replace(/\b\w/g, (c) => c.toUpperCase());

    // Optional "source-label:" directive in a leading HTML comment lets a file
    // declare how it should be cited (e.g. a published paper vs. class notes).
    const labelMatch = rawFile.match(/<!--[\s\S]*?source-label:\s*(.+?)\s*(?:-->|\n)/i);
    const sourceLabel = labelMatch
      ? labelMatch[1].trim()
      : `From Little Onward class material, ${niceName}`;

    // Optional "age-bands:" directive (comma-separated, using the retrieval
    // bands, e.g. "0-3 months, 4-6 months") gives every chunk from this file
    // ageBands, so questions that mention an age get the same boost milestone
    // and curated cards get. Files without it keep ageBands: [] as before.
    const bandsMatch = rawFile.match(/<!--[\s\S]*?age-bands:\s*(.+?)\s*(?:-->|\n)/i);
    const fileAgeBands = bandsMatch
      ? bandsMatch[1].split(",").map((b) => b.trim()).filter(Boolean)
      : [];

    // Optional "tags:" directive (comma-separated) adds file-level search terms
    // to every chunk, for words parents use that the text may not (e.g.
    // "clingy" for a lesson on attachment).
    const tagsMatch = rawFile.match(/<!--[\s\S]*?\btags:\s*(.+?)\s*(?:-->|\n)/i);
    const fileTags = tagsMatch
      ? tagsMatch[1].split(",").map((t) => t.trim().toLowerCase()).filter(Boolean)
      : [];

    // Strip HTML comments so directives/notes aren't ingested as content. The
    // class scripts stay as recorded, and one lesson was recorded under the old
    // names of Tallykin and this site: the notes use today's names, so an answer
    // never sends a parent to a name that is gone. Two notes also say it finds
    // every child's rung, which it does from about age 2½.
    const raw = rawFile.replace(/<!--[\s\S]*?-->/g, "").trim()
      .replace(/\bNumber Path\b/g, "Tallykin")
      .replace(/\bthe Growing Minds Science site\b/g, "the From Little Onward site")
      .replace("a short check-in that finds your child's rung and suggests games to match", "a short check-in that suggests games to match and, from about age 2½, finds your child's rung")
      .replace("that places a child on the counting ladder with a guided give-a-number game and suggests matched household games", "that suggests matched household games and, from about age 2½, places a child on the counting ladder with a guided give-a-number game");
    const chunks = chunkText(raw);

    chunks.forEach((chunk, i) => {
      // Strip a leading Markdown heading from the body (kept in the title).
      const body = chunk.replace(/^#{1,6}\s+.+\n?/, "").trim() || chunk;
      const heading = firstHeadingOrLine(chunk);
      cards.push({
        id: `source-${slugify(baseName)}-${i + 1}`,
        title: heading ? `${niceName}: ${heading}` : niceName,
        tags: [
          "growing minds material",
          ...niceName.toLowerCase().split(/\s+/),
          ...heading.toLowerCase().split(/[\s,]+/).filter((w) => w.length > 3),
          ...fileTags,
        ],
        ageBands: fileAgeBands,
        source: { label: sourceLabel },
        text: body,
      });
      count++;
    });
  }
  return count;
}

// ---------------------------------------------------------------------------
// 4. Graded claims from the claims library (keel/artifacts/claims/claims.v1.json)
//    A parent who asks about a claim has often just read its page, so the card
//    carries the studies behind the review, each with its own link, and never
//    the claim page itself: the answer goes one level deeper, not back.
// ---------------------------------------------------------------------------

// "Burr S, Harding S, ... Title. Journal. 2021;..." → "Burr et al. (2021): Title".
// Organisations and statutes keep their name as the lead.
export function studyLabel(citation) {
  const parts = citation.split(/(?<=[.?])\s+/);
  const authors = (parts[0] || "").replace(/\.$/, "");
  const title = (parts[1] || "").replace(/\.$/, "");
  const year = (citation.match(/\b(?:19|20)\d{2}\b/) || [])[0];
  const people = authors.split(/[,;]\s*/).filter((a) => /^[\p{L}'\- ]+\s[A-Z]{1,3}$/u.test(a.trim()));
  if (!title || /^\d/.test(title)) return clip(citation.replace(/\.$/, ""));
  if (!people.length) return clip(`${authors}${year ? ` (${year})` : ""}: ${title}`);
  const surname = people[0].trim().replace(/\s[A-Z]{1,3}$/, "");
  const lead = people.length > 2 || /et al/.test(authors) ? `${surname} et al.`
    : people.length === 2 ? `${surname} and ${people[1].trim().replace(/\s[A-Z]{1,3}$/, "")}`
    : surname;
  return clip(`${lead}${year ? ` (${year})` : ""}: ${title}`);
}

// The chat page shows at most 160 characters of a label; end on a whole word.
function clip(label, max = 150) {
  if (label.length <= max) return label;
  return label.slice(0, label.lastIndexOf(" ", max - 1)).replace(/[\s,:;]+$/, "") + "…";
}

function loadClaims() {
  const path = join(ROOT, "keel", "artifacts", "claims", "claims.v1.json");
  if (!existsSync(path)) return 0;
  const artifact = JSON.parse(readFileSync(path, "utf8"));
  const strength = artifact.strength_labels || {};
  const consensus = artifact.consensus_labels || {};
  let count = 0;
  for (const c of artifact.claims || []) {
    const claimWords = c.claim_text.toLowerCase().replace(/[^a-z\s-]/g, " ").split(/\s+/).filter((w) => w.length > 3);
    cards.push({
      id: "claim-" + c.slug,
      title: `Claim review: "${c.claim_text}"`,
      tags: ["claim", "myth", "evidence review", "research", c.domain, ...claimWords],
      ageBands: [],
      source: { label: "From Little Onward evidence review of the studies listed" },
      studies: (c.sources || []).map((s) => ({
        label: studyLabel(s.citation),
        citation: s.citation,
        role: s.role,
        ...(s.url ? { url: s.url } : {}),
      })),
      text:
        `Verdict: ${c.verdict_label} ` +
        `Evidence strength: ${strength[c.grade_strength] || c.grade_strength}. ` +
        `Where the field sits: ${consensus[c.grade_consensus] || c.grade_consensus}.\n\n` +
        c.summary_public,
    });
    count++;
  }
  return count;
}

// ---------------------------------------------------------------------------
// Write the bundle
// ---------------------------------------------------------------------------
const nMilestones = loadMilestones();
const nCurated = await loadCurated();
const nSources = loadSources();
const nClaims = loadClaims();

const header = `// AUTO-GENERATED by scripts/build-knowledge.mjs — do not edit by hand.
// Sources: ${nMilestones} milestones, ${nCurated} curated cards, ${nSources} chunks from knowledge/sources/, ${nClaims} graded claims.
// Rebuild after changing curated cards or adding files to knowledge/sources/:
//   node scripts/build-knowledge.mjs
//
// Generated: ${new Date().toISOString()}

export const KNOWLEDGE = ${JSON.stringify(cards, null, 2)};
`;

const outPath = join(ROOT, "api", "_knowledge-data.js");
writeFileSync(outPath, header, "utf8");

console.log("Knowledge base built:");
console.log(`  • ${nMilestones} milestone cards`);
console.log(`  • ${nCurated} curated science cards`);
console.log(`  • ${nSources} chunks from your uploaded sources`);
console.log(`  • ${nClaims} graded claims from the claims library`);
console.log(`  → ${cards.length} cards total written to api/_knowledge-data.js`);
