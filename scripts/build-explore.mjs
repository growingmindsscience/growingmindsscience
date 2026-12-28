#!/usr/bin/env node
// Builds the pages by age from assets/data/explore.json.
//   explore/index.html          pick an age; its head and chrome are the
//                               template (stamp-assets maintains them), and
//                               this script rewrites what sits between
//                               <!-- explore:start --> and <!-- explore:end -->
//   explore/<age slug>.html     one page per age, generated whole from that
//                               template: what you might see (a story in three
//                               pictures), what's developing, what to try, what
//                               most children do by the next birthday, a room to
//                               play in, the hard moments, and the questions
//                               parents ask, each leading to one page
// A claim keeps the words of the claims artifact, and an article the length its
// own list gives, so neither can drift here. Deterministic, so CI can verify
// with --check.
//   node scripts/build-explore.mjs          # write the pages
//   node scripts/build-explore.mjs --check  # exit 1 if a page drifts from the data

import { readFileSync, writeFileSync, existsSync } from "node:fs";
import { fileURLToPath } from "node:url";
import { dirname, join } from "node:path";
import { hill, SITE_ORIGIN, CLAIM_QUESTIONS, esc, txt } from "./site.mjs";

const ROOT = join(dirname(fileURLToPath(import.meta.url)), "..");
const CHECK = process.argv.includes("--check");
const read = (...p) => readFileSync(join(ROOT, ...p), "utf8");

const d = JSON.parse(read("assets", "data", "explore.json"));
const claims = JSON.parse(read("keel", "artifacts", "claims", "claims.v1.json")).claims;
const articles = read("articles", "index.html");
const href = (s) => `/explore/${s.slug}`;
const heading = (s) => `${s.years}: ${s.name.charAt(0).toLowerCase()}${s.name.slice(1)}`;
const lower = (t) => t.charAt(0).toLowerCase() + t.slice(1);

// ---------- where a row leads ----------
// Every link to a page reads the same way: the parent's words, then what opens. A claim is its question
// over the claims library's own short answer.
const file = (path) => {
  const p = path.replace(/#.*$/, "").replace(/^\//, "");
  return p.startsWith("nsc") ? null : p.endsWith("/") || !p ? `${p}index.html` : `${p}.html`;
};
function opens(path) {
  const f = file(path);
  if (f && !existsSync(join(ROOT, f))) throw new Error(`explore.json: no page at ${path}`);
  const line = d.pages[path] ?? d.anyAge.find(([, h, l]) => h === path && l)?.[2];
  if (!line) throw new Error(`explore.json: nothing says what opens at ${path}`);
  const mins = /^Article, (\d+) min:/.exec(line);
  if (mins && !new RegExp(`href="${path}"[^>]*>[\\s\\S]{0,600}?${mins[1]} min`).test(articles))
    throw new Error(`explore.json: ${path} is not ${mins[1]} min on /articles/`);
  return line;
}
function question(q) {
  if (q.length > 1) return { q: q[0], href: q[1], line: q[2] ?? opens(q[1]) };
  const slug = q[0].replace("/claims/", "");
  const c = claims.find((x) => x.slug === slug);
  if (!c || !CLAIM_QUESTIONS[slug]) throw new Error(`explore.json: no claim or question for ${q[0]}`);
  return { q: CLAIM_QUESTIONS[slug], href: q[0], line: c.verdict_label };
}
const rows = (list) => `        <ul class="ex-rows">
${list.map((r) => `          <li><a href="${esc(r.href)}"><b>${txt(r.q)}</b><span>${txt(r.line)}</span></a></li>`).join("\n")}
        </ul>`;

// ---------- the way between ages ----------
const ageNav = (s) => `      <div class="ex-line ex-line--nav wash wash--ground">
        <div class="hb-container">
          <nav class="ex-line__stages" aria-label="Ages">
${d.stages.map((x) => `            <a class="ex-line__stage${x === s ? " is-current" : ""}" href="${href(x)}"${x === s ? ' aria-current="page"' : ""}><span class="ex-line__years">${txt(x.years)}</span> <strong>${txt(x.name)}</strong></a>`).join("\n")}
          </nav>
        </div>
      </div>`;

// ---------- the closing band ----------
const close = (line, actions) => `    <section class="hub-sec hub-close" aria-labelledby="close-heading">
      <div class="hb-container">
        <div>
          <h2 class="hb-display" id="close-heading">If you want to go deeper</h2>
          <p>${line}</p>
        </div>
        <div class="hub-close__act">${actions}</div>
      </div>
    </section>`;

// ---------- one age ----------
const people = "/assets/flo/people/";
// The three pictures stand on the hill side by side. A phone puts the first one there, large, and the
// other two beside their words. The words under them say what happens, so the pictures need no more.
function picture(s) {
  const { strip, alt, beats } = s.story;
  const one = beats[0];
  if (!strip) return `      <div class="hb-container ex-strip ex-strip--one">
        <img src="${people}${one.img}.webp" width="${one.w}" height="${one.h}" alt="" decoding="async" />
      </div>
`;
  const base = `${people}strip-${s.slug}`;
  return `      <div class="hb-container ex-strip">
        <picture>
          <source media="(max-width: 640px)" srcset="${people}${one.img}.webp" width="${one.w}" height="${one.h}" />
          <img src="${base}-800.webp" srcset="${base}-800.webp 800w, ${base}-1600.webp 1600w" sizes="(min-width: 1400px) 1100px, 92vw" width="${strip[0]}" height="${strip[1]}" alt="${esc(alt)}" decoding="async" />
        </picture>
      </div>
`;
}

function look(s) {
  const { beats, more, study } = s.story;
  const words = (b) => `<h3>${txt(b.title)}</h3><p>${txt(b.text)}</p>`;
  const told = beats.length === 1 ? `        <div class="ex-beats ex-beats--one"><div>${words(beats[0])}</div></div>` : `        <ol class="ex-beats">
${beats.map((b, i) => `          <li>${i ? `<img src="${people}${b.img}.webp" width="${b.w}" height="${b.h}" alt="" loading="lazy" decoding="async" />` : ""}<div>${words(b)}</div></li>`).join("\n")}
        </ol>`;
  return `    <section class="ex-look wash wash--ground" aria-labelledby="see-heading">
      <div class="hb-container">
        <h2 class="hb-display ex-h2" id="see-heading">What you might see</h2>
${told}${more ? `\n        <p class="ex-more"><a href="${esc(more.href)}">${txt(more.label)}</a></p>` : ""}
        <div class="ex-why">
          <div>
            <h2 class="hb-display ex-h2">What&rsquo;s developing</h2>
            <p>${txt(s.developing)}</p>
            <details class="ex-study"><summary>The research behind this</summary>${study.text.map((t) => `<p>${txt(t)}</p>`).join("")}<p><a href="${esc(study.href)}" target="_blank" rel="noopener">${txt(study.cite)}</a></p></details>
          </div>
          <div>
            <h2 class="hb-display ex-h2">What to try</h2>
            <p class="try-this">${txt(s.try)}</p>
          </div>
        </div>
      </div>
    </section>`;
}

// What most children do by the next birthday, in the CDC's words, and what to do about a "not yet".
// The advice is the milestone tracker's own (milestones.html, "When not to wait"). Under three there are
// also the talking steps on the way, because a list for a second birthday says little about a child of
// thirteen months, and the tracker has the rest. From three on there is the page to bring to a checkup.
const months = (b) => b.replace("-", " to ");
const CDC = "https://www.cdc.gov/act-early/milestones/";
const listUrl = (age) => `${CDC}${age.replace(" ", "-")}.html`;
function way(s) {
  const { way: steps, words, early } = s.usual;
  const notes = [words && "Count words in every language your family speaks, but not your words for mom and dad.",
    early && "Born more than 3 weeks early? Until age 2, work out your child’s age from the due date."].filter(Boolean);
  return !steps ? "" : `          <h3 class="ex-way__head">Talking, on the way there</h3>
          <dl class="ex-way">
${steps.map(([age, ...does]) => `            <div><dt>By ${txt(age)}</dt>${does.map((t) => `<dd>${txt(t)}</dd>`).join("")}</div>`).join("\n")}
          </dl>
          <p>${notes.map(txt).join(" ")}</p>
`;
}
const BIRTHDAY = ["", "first", "second", "third", "fourth", "fifth"];
function usual(s) {
  const u = s.usual;
  const baby = s.to <= 36;
  const age = u.href.slice(CDC.length).replace(".html", "").replace("-", " ");
  const lists = u.way ? [...u.way.map(([t]) => [t, listUrl(t)]), [age, u.href]] : [["The CDC’s whole list", u.href]];
  return `    <section class="ex-sec ex-usual" id="usual" aria-labelledby="usual-heading">
      <div class="hb-container ex-two">
        <div>
          <h2 class="hb-display ex-h2" id="usual-heading">${txt(u.title)}</h2>
          <p>A few lines from the CDC&rsquo;s checklist, which covers what most children (75% or more) can do by each age.</p>
          <ul class="ex-can">
${u.items.map((t) => `            <li>${txt(t)}</li>`).join("\n")}
          </ul>
${way(s)}          <p class="ex-steps">${u.way ? "The CDC&rsquo;s whole lists:" : ""} ${lists.map(([t, h]) => `<a href="${esc(h)}" target="_blank" rel="noopener">${txt(t)}</a>`).join(" ")}</p>${u.bands ? `
          <p class="ex-steps">Smaller steps, in the milestone tracker: ${u.bands.map((b) => `<a href="/milestones#band=${encodeURIComponent(b)}">${months(b)}</a>`).join(" ")}</p>` : ""}
        </div>
        <div class="ex-ask patch">
          <h3>When not to wait</h3>
          <p>If your child has lost a skill they had, even a few words, call their doctor now and ask to be seen soon.</p>
          <p>The list is for the ${BIRTHDAY[s.to / 12]} birthday, so a younger child may still be working on some of it.${u.way ? " The steps for talking give their own ages." : ""} Once your child reaches ${u.way ? "the age a line is for" : "that birthday"}, talk to their doctor about anything they don&rsquo;t do yet, rather than waiting to see.</p>
          <p>If something worries you before then, call now. You don&rsquo;t need to wait for a birthday or a checkup.</p>
          <p>You can also ask for a free evaluation yourself, through your ${baby ? "state&rsquo;s early intervention program" : "local public school district"}. You don&rsquo;t need a referral. <a href="https://www.cdc.gov/act-early/families/concerned.html" target="_blank" rel="noopener">How to ask, on the CDC&rsquo;s site</a></p>${s.to === 36 ? `
          <p>Turning three soon? Ask now. From the third birthday on, your local public school district does these evaluations, and they&rsquo;re free too.</p>` : ""}
          <p>${baby
            ? `If talking is the worry, the <a href="/tools/communication-snapshot">communication snapshot</a> asks a few questions and gives you notes for the visit.`
            : `Before a checkup, you can <a href="/tools/checkup-prep">write down what you&rsquo;ve noticed</a> and print one page to bring.`}</p>
        </div>
      </div>
    </section>`;
}

// The year before school: what "ready" means, with its studies.
function ready(s) {
  const r = s.ready;
  return !r ? "" : `    <section class="ex-sec ex-ready" id="kindergarten" aria-labelledby="ready-heading">
      <div class="hb-container ex-two">
        <div>
          <h2 class="hb-display ex-h2" id="ready-heading">${txt(r.title)}</h2>
          ${r.text.map((t) => `<p>${txt(t)}</p>`).join("\n          ")}
          <p class="ex-steps">${r.sources.map(([c, h]) => `<a href="${esc(h)}" target="_blank" rel="noopener">${txt(c)}</a>`).join(" ")}</p>
        </div>
        <div>
          <h3>What to try</h3>
          <p class="try-this">${txt(r.try)}</p>
        </div>
      </div>
    </section>
`;
}

// The painted room. With scripts you pick a thing and read about it (room.js); without, all four are there.
function room(s) {
  const r = d.room;
  const w = s.walkers && r.walkers;
  return `    <section class="ex-sec ex-room wash wash--dawn" id="together" aria-labelledby="together-heading" data-room>
      <div class="hb-container">
        <h2 class="hb-display ex-h2" id="together-heading">Something to do together</h2>
        <p class="ex-room__how">Pick something in the room.</p>
        <div class="ex-room__in">
          <div>
            <div class="ex-map"><img src="${r.img}" width="${r.w}" height="${r.h}" alt="${esc(r.alt)}" loading="lazy" decoding="async" />
              <div class="ex-pins" hidden>${r.things.map((t, i) => `<button type="button" data-thing="${i}" style="left:${t.x}%;top:${t.y}%" aria-label="${esc(t.pin)}" tabindex="-1"></button>`).join("")}</div>
            </div>
            <div class="ex-things" role="group" aria-label="Things in the room" hidden>${r.things.map((t, i) => `<button type="button" data-thing="${i}" aria-pressed="false">${txt(t.name)}</button>`).join("")}</div>
          </div>
          <div class="ex-cards" aria-live="polite">
${r.cards[s.room].map((c, i) => `            <article data-card="${i}">
              <h3>${txt(c.title)}</h3>
              ${c.text.map((t) => `<p>${txt(t)}</p>`).join("\n              ")}
              <p class="try-this">${txt(c.try)}</p>
            </article>`).join("\n")}
          </div>
        </div>${w ? `
        <details class="ex-study"><summary>${txt(w.title)}</summary>${w.text.map((t) => `<p>${txt(t)}</p>`).join("")}<p><a href="${esc(w.href)}" target="_blank" rel="noopener">${txt(w.cite)}</a></p></details>` : ""}
      </div>
    </section>`;
}

const hard = (s) => `    <section class="ex-sec" id="hard" aria-labelledby="hard-heading">
      <div class="hb-container">
        <div class="ex-hard__head">
          <div>
            <h2 class="hb-display ex-h2" id="hard-heading">When it&rsquo;s hard</h2>
            <p>If you&rsquo;re in the middle of it, start here.</p>
          </div>
          <a class="hb-btn" href="/tools/right-now">Get three steps</a>
        </div>
${rows(s.hard.map(([m, h]) => {
    if (!d.moments[m]) throw new Error(`explore.json: no moment ${m}`);
    return { q: d.moments[m], href: h, line: opens(h) };
  }))}
      </div>
    </section>`;

const asks = (s) => `    <section class="ex-sec wash wash--dusk" id="questions" aria-labelledby="questions-heading">
      <div class="hb-container">
        <h2 class="hb-display ex-h2" id="questions-heading">Questions parents ask at this age</h2>
${rows([...s.questions, d.anyAge.at(-1)].map(question))}
      </div>
    </section>`;

// The name, who it's for, the lessons, their length and what they're about, as each class page says them.
const CLASSES = {
  "/classes/birth-to-12-months": ["baby class", "from birth to 12 months", 16, "3 hours", "why babies do what they do"],
  "/classes/toddlerhood": ["toddler class", "for ages 1 to 3", 13, "2.5 hours", "why toddlers do what they do"],
  "/classes/preschool": ["preschool class", "for ages 3 to 5", 15, "2.5 hours", "why children do what they do, and what being ready for kindergarten means"],
};
function stagePage(s) {
  const [name, ages, lessons, hours, about] = CLASSES[s.class];
  return `    <section class="ex-title ex-title--stage on-hill">
${ageNav(s)}
      <div class="hb-container ex-stage-head">
        <h1 class="hb-display">${txt(s.years)}: <span>${txt(s.name.charAt(0).toLowerCase() + s.name.slice(1))}</span></h1>
        <p class="hb-lead">${txt(s.summary)}</p>
      </div>
${picture(s)}${hill(null, { at: "bare", on: true })}    </section>
${look(s)}
${usual(s)}
${ready(s)}${room(s)}
${hard(s)}
${asks(s)}
${close(`Everything on this page is free. The ${name}, ${ages}, is ${lessons} short lessons of narrated slides on ${about}. That&rsquo;s about ${hours}, to watch or to read. It&rsquo;s $49, paid once, with lifetime access, and one lesson is free.`,
  `<a class="hb-btn hb-btn--paper" href="${esc(s.free)}">Watch the free lesson</a><a class="hb-btn hb-btn--quiet" href="${esc(s.class)}">See the class</a>`)}`;
}

// ---------- pick an age: /explore/ ----------
const FACES = [["wc-infant", 480, 534], ["wc-toddler", 480, 385], ["park-3", 450, 462], ["wc-preschool", 480, 350], ["wc-listen", 440, 404]];
// The five ages, each with somebody that age. Also on the 404 page (<!-- explore:ages -->).
const ageList = () => `        <ul class="ex-ages">
${d.stages.map((s, i) => `          <li><a href="${href(s)}"><span class="ex-ages__who"><img src="${people}${FACES[i][0]}-240.webp" srcset="${people}${FACES[i][0]}-240.webp 240w, ${people}${FACES[i][0]}.webp ${FACES[i][1]}w" sizes="(min-width: 901px) 190px, 84px" width="${FACES[i][1]}" height="${FACES[i][2]}" alt="" decoding="async" /></span><b>${txt(s.years)}</b><span class="ex-ages__name">${txt(s.name)}</span></a></li>`).join("\n")}
        </ul>`;
function gate() {
  return `    <section class="ex-title ex-title--gate">
      <div class="hb-container">
        <div class="ex-title__head">
          <h1 class="hb-display">Free help by age</h1>
          <p class="hb-lead">How old is your child? Pick an age for what you might see, what most children can do by then, things to try together, and help with the hard parts.</p>
        </div>
${ageList()}
      </div>
    </section>
    <section class="ex-sec wash wash--dusk" id="any-age" aria-labelledby="any-heading">
      <div class="hb-container">
        <h2 class="hb-display ex-h2" id="any-heading">At any age</h2>
${rows(d.anyAge.map(question))}
      </div>
    </section>
${close("The online classes spend more time on why children do what they do. There&rsquo;s one for babies, one for toddlers, one for preschoolers and one about the whole family. Each is $49 once, with lifetime access, and each has a free lesson.",
  `<a class="hb-btn hb-btn--paper" href="/classes/">See the classes</a>`)}`;
}

// ---------- write ----------
const template = read("explore", "index.html");
const MARK = /(<!-- explore:start -->\n)[\s\S]*?<!-- explore:end -->/;
if (!MARK.test(template)) throw new Error("explore/index.html: no explore markers");
const fill = (html, main) => html.replace(MARK, (_, a) => a + main + "\n<!-- explore:end -->");

const outputs = [["explore/index.html", fill(template, gate())]];
const AGES = /(<!-- explore:ages:start -->\n)[\s\S]*?( *<!-- explore:ages:end -->)/;
const lost = read("404.html");
if (!AGES.test(lost)) throw new Error("404.html: no explore:ages markers");
outputs.push(["404.html", lost.replace(AGES, (_, a, b) => `${a}${ageList()}\n${b}`)]);
// The front page's doorframe: pick an age, read what you might see and one thing to try, go on to that
// age's page. A free lesson sits under it, named as its class names it.
const FREE = { infant: "Serve and Return", toddlerhood: "Inside a Tantrum", preschool: "Sharing, Fairness, and Helping" };
const door = (s, i) => {
  const lesson = FREE[s.free.split("/")[3]];
  if (!lesson) throw new Error(`explore.json: no free lesson named for ${s.free}`);
  return `        <article data-for="${i}" aria-labelledby="for-${s.id}">
          <h3 id="for-${s.id}">${txt(heading(s))}</h3>
          <p>${txt(s.see)}</p>
          <p class="try-this">${txt(s.tryhome ?? s.try)}</p>
          <p class="pick-go"><a class="primary" href="${href(s)}">See more for ${txt(lower(s.years))}</a></p>
          <p class="pick-free">Free lesson for this age: <a href="${esc(s.free)}">${txt(lesson)}</a></p>
        </article>`;
};
const DOOR = /(<!-- explore:door:start -->\n)[\s\S]*?(<!-- explore:door:end -->)/;
const home = read("index.html");
if (!DOOR.test(home)) throw new Error("index.html: no explore:door markers");
outputs.push(["index.html", home.replace(DOOR, (_, a, b) => `${a}${d.stages.map(door).join("\n")}\n${b}`)]);
for (const s of d.stages) {
  const name = heading(s).replace(/^(?=\d)/, "Age ");   // "1 to 2" says nothing on its own in a search result or a shared link
  // The search description. Google shows about 160 letters.
  const desc = `What you might see from ${lower(s.years)}, ${lower(s.usual.title)}, things to try together, and help with the hard parts.`;
  if (desc.length > 160) throw new Error(`${s.slug}: the description is ${desc.length} letters`);
  const html = fill(template, stagePage(s))
    .replace(/<title>.*?<\/title>/, `<title>${esc(name)} | From Little Onward</title>`)
    .replace(/(<meta name="description" content=")[^"]*"/, (_, a) => `${a}${esc(desc)}"`)
    .replace(/(<meta property="og:title" content=")[^"]*"/, (_, a) => `${a}${esc(name)} | From Little Onward"`)
    .replace(/(<meta property="og:description" content=")[^"]*"/, (_, a) => `${a}${esc(desc)}"`)
    .replaceAll("/assets/img/og/explore.jpg", `/assets/img/og/explore-${s.slug}.jpg`)   // build-og-cards.mjs
    .replace(/(<meta property="og:image:alt" content=")Free help by age, birth to five/, (_, a) => a + esc(name))
    .replace(/(<link rel="canonical" href=")[^"]*"/, (_, a) => `${a}${SITE_ORIGIN}${href(s)}"`)
    .replace(/(<meta property="og:url" content=")[^"]*"/, (_, a) => `${a}${SITE_ORIGIN}${href(s)}"`)
    // This age is the current page; the menu's entry for the ages marks the section it sits in.
    .replace(/(<a class="nav__submenu-link" href="\/explore\/") aria-current="page"/, '$1 aria-current="true"');
  outputs.push([`explore/${s.slug}.html`, html]);
}

let drift = 0;
for (const [rel, html] of outputs) {
  const path = join(ROOT, rel);
  const cur = existsSync(path) ? readFileSync(path, "utf8") : "";
  if (cur === html) { if (!CHECK) console.log(`  · ${rel} (unchanged)`); continue; }
  if (CHECK) { console.error(`✗ drift: ${rel}`); drift++; continue; }
  writeFileSync(path, html);
  console.log(`  ✓ ${rel} (written)`);
}
if (CHECK) {
  console.log(drift ? `FAILED (${drift} drifted)` : `✓ explore pages match the data (${outputs.length} files)`);
  process.exit(drift ? 1 : 0);
}
