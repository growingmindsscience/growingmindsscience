#!/usr/bin/env node
// Builds the Explore hub from assets/data/explore.json. Age is the first
// gate: /explore/ picks a period, and each period's page gathers the pages
// written for that age, by moment and by topic.
//   explore/index.html          the gate; its head and chrome are the
//                               template (stamp-assets maintains them), and
//                               this script rewrites what sits between
//                               <!-- explore:start --> and <!-- explore:end -->
//   explore/<stage slug>.html   one page per period, generated whole from
//                               that template
// Graded claims take their wording from the claims artifact, so a claim is
// never paraphrased here. Deterministic, so CI can verify with --check.
//   node scripts/build-explore.mjs          # write the pages
//   node scripts/build-explore.mjs --check  # exit 1 if a page drifts from the data

import { readFileSync, writeFileSync, existsSync } from "node:fs";
import { fileURLToPath } from "node:url";
import { dirname, join } from "node:path";
import { hill, SITE_ORIGIN, esc, txt } from "./site.mjs";

const ROOT = join(dirname(fileURLToPath(import.meta.url)), "..");
const CHECK = process.argv.includes("--check");
const ORIGIN = SITE_ORIGIN;

const d = JSON.parse(readFileSync(join(ROOT, "assets", "data", "explore.json"), "utf8"));
const claimsArtifact = JSON.parse(readFileSync(join(ROOT, "keel", "artifacts", "claims", "claims.v1.json"), "utf8"));
const claims = claimsArtifact.claims;

// esc() escapes; txt() escapes and sets typographic quotes for visible text (site.mjs, shared
// with build-claims.mjs). The claim's words are unchanged; only the glyphs are.
const claimOf = (it) => {
  const c = claims.find((x) => `/claims/${x.slug}` === it.href);
  if (!c) throw new Error(`no claim for ${it.href}`);
  return c;
};
const title = (it) => (it.type !== "claim" ? txt(it.title) : `“${txt(claimOf(it).claim_text.replace(/\.$/, ""))}”`);
// The strength label's tone: ink for a firm answer either way (evidence that holds, or evidence
// against), muted for thin evidence. The grade is never colored by whether the news is good or
// bad (DESIGN, The grade), so contradicted is ink too. Ink, not forest: forest is the action color.
const gradeClass = (s) => (s === "contradicted" ? "ex-grade--contra" : s === "strong" || s === "moderate" ? "ex-grade--solid" : "ex-grade--thin");
const ORDER = ["lens", "tool", "guide", "article", "claim", "class"];
const sorted = (items) => [...items].sort((a, b) => ORDER.indexOf(a.type) - ORDER.indexOf(b.type));
// A noindex page is not launched (today the milestone navigator, held for attorney review,
// keel/DECISIONS.md D3), so Explore leaves it off; it returns by itself when its noindex is removed.
function launched(href) {
  if (!href.startsWith("/") || href.includes("#")) return true;
  const p = href.replace(/^\//, "").replace(/\/$/, "/index");
  const file = join(ROOT, p.endsWith(".html") ? p : `${p}.html`);
  if (!existsSync(file)) return true;
  return !/<meta\s+name="robots"\s+content="[^"]*noindex/i.test(readFileSync(file, "utf8"));
}
const forAge = (id) => d.items.filter((it) => it.ages.includes(id) && it.type !== "class" && launched(it.href));
const allAges = d.items.filter((it) => d.stages.every((s) => it.ages.includes(s.id)) && it.type !== "class" && launched(it.href));
const I = (n) => " ".repeat(n);
const href = (s) => `/explore/${s.slug}`;
const RIGHT_NOW = "/tools/right-now";

// A graded claim carries its grade and verdict under the claim, both in the claims artifact's own
// words, so the row teaches before it is opened. The label sits with the grade, as in the topic index.
function verdict(it) {
  if (it.type !== "claim") return "";
  const c = claimOf(it);
  const label = claimsArtifact.strength_labels[c.grade_strength];
  return `<p class="ex-verdict">${txt(d.types[it.type])}: <span class="ex-grade ${gradeClass(c.grade_strength)}">${txt(label.charAt(0).toLowerCase() + label.slice(1))}.</span> ${txt(c.verdict_label)}</p>`;
}
// The compact form, for the topic index: the grade stays beside the type, the verdict sentence
// waits on the claim's own page.
function links(items, pad) {
  const grade = (it) => {
    if (it.type !== "claim") return "";
    const c = claimOf(it);
    const label = claimsArtifact.strength_labels[c.grade_strength];
    return `: <span class="ex-grade ${gradeClass(c.grade_strength)}">${txt(label.charAt(0).toLowerCase() + label.slice(1))}</span>`;
  };
  return `${I(pad)}<ul class="ex-links">\n` + sorted(items).map((it) =>
    `${I(pad + 2)}<li><a href="${esc(it.href)}">${title(it)}</a><span class="ex-type">${txt(d.types[it.type])}${grade(it)}</span></li>`
  ).join("\n") + `\n${I(pad)}</ul>`;
}
function list(items, pad) {
  return `${I(pad)}<ul class="ex-list">\n` + sorted(items).map((it) =>
    `${I(pad + 2)}<li><a href="${esc(it.href)}">${title(it)}</a>${verdict(it) || `<span class="ex-type">${txt(d.types[it.type])}</span>`}</li>`
  ).join("\n") + `\n${I(pad)}</ul>`;
}

// The age line: on the gate it is the door (each period with its summary) over a 0 to 5 year
// scale; on a period's page it is the way between periods, the current one marked.
function ageLine(current) {
  const stages = d.stages.map((s) => {
    const cur = s.id === current;
    return `          <a class="ex-line__stage${cur ? " is-current" : ""}" href="${href(s)}"${cur ? ' aria-current="page"' : ""}>
            <span class="ex-line__years">${txt(s.years)}</span>
            <strong>${txt(s.name)}</strong>${current ? "" : `\n            <span class="ex-line__sum">${txt(s.summary)}</span>`}
          </a>`;
  }).join("\n");
  // Each period is 12 months wide, so the scale's marks fall on the rules between the periods.
  const ticks = ["birth", ...d.stages.slice(1).map((s) => String(s.from / 12)), `${d.stages[d.stages.length - 1].to / 12} years`];
  return `      <div class="ex-line${current ? " ex-line--nav" : ""} wash wash--ground">
        <div class="hb-container">
          <nav class="ex-line__stages" aria-label="Ages">
${stages}
          </nav>${current ? "" : `\n          <div class="ex-line__track" aria-hidden="true">${ticks.map((t) => `<span>${t}</span>`).join("")}</div>`}
        </div>
      </div>`;
}

// The ink close band (hubs.css .hub-close): one statement, one line, the actions together.
function close(heading, line, actions) {
  return `    <section class="hub-sec hub-close" aria-labelledby="close-heading">
      <div class="hb-container">
        <div data-rise>
          <h2 class="hb-display" id="close-heading">${heading}</h2>
          <p>${line}</p>
        </div>
        <div class="hub-close__act">${actions}</div>
      </div>
    </section>`;
}

// ---------- the gate: /explore/ ----------
function gate() {
  return `    <section class="ex-title ex-title--gate on-hill">
      <div class="hb-container">
        <div class="ex-title__head" data-rise>
          <h1 class="hb-display">How old is your child?</h1>
          <p class="hb-lead">A lot of what helps depends on age. Pick one to see the moments and topics that go with it.</p>
        </div>
      </div>
${hill("walk", { on: true, at: "swing" })}    </section>
${ageLine(null)}
    <section class="hub-sec ex-sec" id="any-age" aria-labelledby="any-heading">
      <div class="hb-container ex-row">
        <div class="ex-row__head" data-rise>
          <h2 class="hb-display" id="any-heading">For any age</h2>
          <p>These work at every age, from birth to five.</p>
        </div>
${list(allAges, 8)}
      </div>
    </section>
${close("If you want to go deeper",
  "The classes spend more time on why children do what they do at each age. There&rsquo;s one for babies, one for toddlers, one for preschoolers and one for the whole family. Each is $49, with lifetime access.",
  `<a class="hb-btn hb-btn--paper" href="/classes/">Browse the classes</a><a class="hb-btn hb-btn--quiet" href="${RIGHT_NOW}">It&rsquo;s hard right now</a>`)}`;
}

// ---------- a period's page ----------
// Start here: the period's curated Read / Try / Learn (explore.json stages[].home), in the Lens
// page's notation: a clay Inter label beside a Newsreader name, under quiet rules.
const START = [["read", "Read"], ["try", "Try"], ["learn", "Learn"]];
// Three-beat watercolor strip, standing on the hill, with a pencil note under each beat (a phone shows one
// beat and no notes). 4-to-5 has none, so one pair stands there instead.
const STRIPS = {
  "birth-to-1": { alt: "Three moments between a parent and a baby sitting face to face: the baby waves, the parent answers with an open hand, and they reach toward each other.", notes: ["a wave", "you answer", "and again"], w: 1600, h: 460, bw: 572, bh: 486 },
  "1-to-2": { alt: "Three moments: a toddler notices a cat, points at it while looking up at his mother, and she holds out a hand toward the cat as they both look.", notes: ["sees it", "shows you", "you look too"], w: 1600, h: 469, bw: 512, bh: 577 },
  "2-to-3": { alt: "Three moments at a slide: a parent crouches and talks with a toddler, holds out a hand while the toddler hesitates, then they walk away hand in hand.", notes: ["time to go", "not yet", "there we go"], w: 1600, h: 468, beat: "park-2", bw: 578, bh: 391 },
  "3-to-4": { alt: "Three moments with a picture book: a child points at a rabbit on the page, the parent points and talks, and the child tells the story back.", notes: ["“a rabbit!”", "“where’s he going?”", "“home, for tea”"], w: 1600, h: 471, bw: 628, bh: 550 },
};
function stageStrip(s) {
  const t = STRIPS[s.slug];
  if (!t) return "";
  const base = `/assets/flo/people/strip-${s.slug}`;
  return `      <div class="hb-container ex-strip" data-rise style="--i:2">
        <picture>
          <source media="(max-width: 640px)" srcset="${t.beat ? `/assets/flo/people/${t.beat}` : `${base}-beat`}.webp" width="${t.bw}" height="${t.bh}" />
          <img src="${base}-800.webp" srcset="${base}-800.webp 800w, ${base}-1600.webp 1600w" sizes="(min-width: 1400px) 1320px, 92vw" width="${t.w}" height="${t.h}" alt="${esc(t.alt)}" loading="eager" decoding="async" />
        </picture>
        <p class="ex-beats">${t.notes.map((n) => `<span>${n}</span>`).join(" ")}</p>
      </div>
`;
}

function startHere(s) {
  if (!s.home) return "";
  const rows = START.filter(([k]) => s.home[k]).map(([k, label]) =>
    `            <li><span class="ex-start__k">${label}</span><a class="ex-start__link" href="${esc(s.home[k].href)}">${txt(s.home[k].label)}</a></li>`).join("\n");
  return `        <div class="ex-start" data-rise style="--i:1">
          <h2 class="ex-start__title" id="start-heading">Start here</h2>
          <ul class="ex-start__list" aria-labelledby="start-heading">
${rows}
          </ul>
        </div>`;
}

// The Lens as a door, on the ages it is written for. Its words, picture and alt text are the
// Lens page's own (lens/leaving-the-playground.html): the meta line, the lead, the four steps and
// their questions, and one of its Observe labels on the plate. Keep them in step with that page.
const LENS = {
  meta: "For 18 months to 4 years",
  // The part in the span shows only where the four steps under it don't (phones).
  lead: `Go through one hard moment step by step<span class="ex-lens__also">: what you see, what may be developing, what you could do, and what to notice next time</span>.`,
  steps: [
    ["Observe", "What are we actually seeing?"],
    ["Understand", "What might be developing beneath the surface?"],
    ["Respond", "What can this understanding change?"],
    ["Reflect", "What might you notice next time?"],
  ],
  img: `<img src="/assets/flo/hill/playground-park-560.webp" srcset="/assets/flo/hill/playground-park-560.webp 560w, /assets/flo/hill/playground-park.webp 1000w" sizes="(min-width: 861px) 34vw, 92vw" width="1000" height="1250" alt="A toddler stands with one hand on the slide and a wobbly face; a parent crouches facing them with one hand held out low." loading="lazy" decoding="async" />`,
  label: "<b>A hand on the slide</b>the run back",
};
function lensDoor(lens) {
  const steps = LENS.steps.map(([name, q], i) =>
    `              <li><span class="ex-lens__step">${name}</span><span class="ex-lens__q">${q}</span></li>`).join("\n");
  return `    <section class="ex-lens-sec" aria-labelledby="lens-heading">
      <div class="hb-container">
        <div class="ex-lens patch" data-rise>
          <figure class="ex-lens__plate">
            ${LENS.img}
            <figcaption class="ex-lens__label">${LENS.label}</figcaption>
          </figure>
          <div class="ex-lens__body">
            <h2 class="hb-display ex-lens__title" id="lens-heading">${txt(lens.title)}</h2>
            <p class="ex-lens__meta">${LENS.meta}</p>
            <p class="ex-lens__lead">${LENS.lead}</p>
            <ol class="ex-lens__steps">
${steps}
            </ol>
            <div class="hb-actions"><a class="hb-btn" href="${esc(lens.href)}">Walk through this moment</a></div>
          </div>
        </div>
      </div>
    </section>`;
}

function stagePage(s) {
  const items = forAge(s.id);
  const lens = items.find((it) => it.type === "lens");
  // Each page is listed once. "It's hard right now" covers every hard moment and is named in the
  // moments' lede; the Lens has its own door. Topics then list only what the moments have not.
  const seen = new Set([RIGHT_NOW, ...(lens ? [lens.href] : [])]);
  const take = (its) => { const out = its.filter((it) => !seen.has(it.href)); out.forEach((it) => seen.add(it.href)); return out; };
  const topic = (id, name, its) => `          <div class="ex-topic" id="${id}">
            <h3>${txt(name)}</h3>
${links(its, 12)}
          </div>`;
  const row = (id, name, hint, its) => `        <article class="ex-row ex-row--tight" id="${id}">
          <div class="ex-row__head">
            <h3>${txt(name)}</h3>${hint ? `\n            <p>${txt(hint)}</p>` : ""}
          </div>
${list(its, 10)}
        </article>`;
  const momentRows = d.moments
    .map((m) => ({ m, its: take(items.filter((it) => it.moments.includes(m.id))) }))
    .filter((x) => x.its.length)
    .map(({ m, its }) => row(`m-${m.id}`, m.label, m.hint, its)).join("\n");
  const topicRows = d.topics
    .map((t) => ({ t, its: take(items.filter((it) => it.topics.includes(t.id))) }))
    .filter((x) => x.its.length)
    .map(({ t, its }) => topic(`t-${t.id}`, t.name, its));
  const rest = take(items);
  if (rest.length) topicRows.push(topic("also", "Also for this age", rest));
  const cls = d.items.find((it) => it.type === "class" && it.href === s.class);
  if (!cls) throw new Error(`explore.json: no class item for ${s.class}`);
  return `    <section class="ex-title ex-title--stage on-hill">
${ageLine(s.id)}
      <div class="hb-container ex-stage-head">
        <div data-rise>
          <h1 class="hb-display">${txt(s.name)}</h1>
          <p class="ex-stage-head__years">${txt(s.years)}</p>
          <p class="hb-lead">${txt(s.summary)}</p>
        </div>
${startHere(s)}
      </div>
${stageStrip(s)}${STRIPS[s.slug] ? hill(null, { at: "bare", on: !lens }) : hill("listen", { on: !lens, at: "swing" })}    </section>
${lens ? lensDoor(lens) + "\n" : ""}    <section class="hub-sec hub-sec--white ex-sec wash${lens ? "" : " wash--ground"}" id="moments" aria-labelledby="moments-heading">
      <div class="hb-container">
        <div class="ex-sec__head" data-rise>
          <h2 class="hb-display ex-sec__title" id="moments-heading">Moments at this age</h2>
          <p class="ex-sec__lede">Situations you&rsquo;ll probably recognize, and pages that help with them. If you&rsquo;re in the middle of one now, <a href="${RIGHT_NOW}">It&rsquo;s hard right now</a> gives you a next step in two minutes.</p>
        </div>
${momentRows}
      </div>
    </section>${topicRows.length ? `
    <section class="hub-sec ex-sec" id="topics" aria-labelledby="topics-heading">
      <div class="hb-container">
        <div class="ex-sec__head" data-rise>
          <h2 class="hb-display ex-sec__title" id="topics-heading">More by topic</h2>
          <p class="ex-sec__lede">Everything else for this age.</p>
        </div>
        <div class="ex-topics">
${topicRows.join("\n")}
        </div>
      </div>
    </section>` : ""}
${close("If you want to go deeper",
  `The class for this age, ${txt(cls.title.replace(/,.*$/, ""))}, explains why children do what they do, in short, self-paced lessons based on the research. It&rsquo;s $49 once, with lifetime access.`,
  `<a class="hb-btn hb-btn--paper" href="${esc(s.class)}">See the class</a><a class="hb-btn hb-btn--quiet" href="${RIGHT_NOW}">It&rsquo;s hard right now</a>`)}`;
}

// ---------- write ----------
const indexPath = join(ROOT, "explore", "index.html");
const template = readFileSync(indexPath, "utf8");
const MARK = /(<!-- explore:start -->\n)[\s\S]*?<!-- explore:end -->/;
if (!MARK.test(template)) throw new Error("explore/index.html: no explore markers");
const fill = (html, main) => html.replace(MARK, (_, a) => a + main + "\n<!-- explore:end -->");

const outputs = [["explore/index.html", fill(template, gate())]];
for (const s of d.stages) {
  const name = `${s.name}, ${s.years.toLowerCase()}`;
  // The search description. Google shows about 160 letters, so the short line only goes on when it fits.
  const more = `${s.summary} Guides, tools and articles for this age.`;
  const desc = more.length <= 160 ? more : s.summary;
  let html = fill(template, stagePage(s))
    .replace("l.href='/assets/flo/world/swing'", (a) => (STRIPS[s.slug] ? a.replace("swing", "hills") : a))
    .replace(/<title>.*?<\/title>/, `<title>${esc(name)} | Explore | From Little Onward</title>`)
    .replace(/(<meta name="description" content=")[^"]*"/, (_, a) => `${a}${esc(desc)}"`)
    .replace(/(<meta property="og:title" content=")[^"]*"/, (_, a) => `${a}${esc(name)} | From Little Onward"`)
    .replace(/(<meta property="og:description" content=")[^"]*"/, (_, a) => `${a}${esc(desc)}"`)
    .replaceAll("/assets/img/og/explore.jpg", `/assets/img/og/explore-${s.slug}.jpg`)   // build-og-cards.mjs
    .replace(/(<meta property="og:image:alt" content=")Explore the field guide/, (_, a) => a + esc(name))
    .replace(/(<link rel="canonical" href=")[^"]*"/, (_, a) => `${a}${ORIGIN}${href(s)}"`)
    .replace(/(<meta property="og:url" content=")[^"]*"/, (_, a) => `${a}${ORIGIN}${href(s)}"`)
    // The period is the current page; the Explore entry in the header's Tools menu marks the section it sits in.
    .replace(/(<a class="nav__submenu-link" href="\/explore\/") aria-current="page"/, '$1 aria-current="true"');
  outputs.push([`explore/${s.slug}.html`, html]);
}

// ---------- the homepage's class rows list their windows from the same file ----------
// Each class row on the homepage names the windows it covers, over one range bar for the class.
// The names are text, not links: the whole row opens the class, so a tap in it never lands on Explore. Every stage must sit under exactly one class.
const ent = (t) => esc(t).replace(/\u2018/g, "&lsquo;").replace(/\u2019/g, "&rsquo;").replace(/\u201c/g, "&ldquo;").replace(/\u201d/g, "&rdquo;");
const CLASSES = [
  { id: "infant", stages: ["birth-to-1"] },
  { id: "toddler", stages: ["1-to-2", "2-to-3"] },
  { id: "preschool", stages: ["3-to-4", "4-to-5"] },
];
const homePath = join(ROOT, "index.html");
// Another hand may be editing index.html, so its class rows are rewritten from the file as it is at
// write time, and the file is written only if those rows changed.
const homeRows = (home) => {
  let placed = 0;
  for (const c of CLASSES) {
    const stages = c.stages.map((slug) => {
      const s = d.stages.find((x) => x.slug === slug);
      if (!s) throw new Error(`explore.json: no stage ${slug} for the ${c.id} class`);
      return s;
    });
    placed += stages.length;
    const from = (stages[0].from / 60) * 100, to = (stages[stages.length - 1].to / 60) * 100;
    const block = `            <div class="range" aria-hidden="true"><div class="range__track" style="--from:${from}%;--to:${to}%"><i></i></div><small><span>birth</span><span>5 years</span></small></div>`;
    const re = new RegExp(`(<!-- explore:class:${c.id}:start -->)[\\s\\S]*?(<!-- explore:class:${c.id}:end -->)`);
    if (!re.test(home)) throw new Error(`index.html: no explore:class:${c.id} markers`);
    home = home.replace(re, (_, a, b) => `${a}\n${block}\n${b}`);
  }
  if (placed !== d.stages.length) throw new Error(`explore.json: ${d.stages.length - placed} stage(s) sit under no class`);
  return home;
};
homeRows(readFileSync(homePath, "utf8")); // fail early on a missing marker
outputs.push(["index.html", homeRows]);

let drift = 0;
// An output is the page's html, or a function from the file as it stands to what it should be.
// A file is written only when its content changes.
for (const [rel, out] of outputs) {
  const path = join(ROOT, rel);
  const cur = existsSync(path) ? readFileSync(path, "utf8") : "";
  const html = typeof out === "function" ? out(cur) : out;
  if (CHECK) {
    if (cur !== html) { console.error(`✗ drift: ${rel}`); drift++; }
  } else if (cur !== html) {
    writeFileSync(path, html);
    console.log(`  ✓ ${rel} (written)`);
  } else {
    console.log(`  · ${rel} (unchanged)`);
  }
}
if (CHECK) {
  console.log(drift ? `FAILED (${drift} drifted)` : `✓ explore pages match the data (${outputs.length} files)`);
  process.exit(drift ? 1 : 0);
}
