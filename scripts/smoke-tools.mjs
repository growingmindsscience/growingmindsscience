/* Headless smoke test for the parent-tools layer.
   Usage: node scripts/smoke-tools.mjs   (from the repo root, after `npm i --no-save playwright-core`)
   Serves the repo root on :8267 (override with SMOKE_PORT) and drives Chromium via
   playwright-core: CHROMIUM_PATH if set, else the CI image's Chromium, else the
   installed Google Chrome. */
import { chromium } from 'playwright-core';
import { spawn } from 'node:child_process';
import { existsSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { setTimeout as sleep } from 'node:timers/promises';

const ROOT = fileURLToPath(new URL('..', import.meta.url));
const EXE = process.env.CHROMIUM_PATH ||
  ['/opt/pw-browsers/chromium-1194/chrome-linux/chrome', '/opt/pw-browsers/chromium/chrome-linux/chrome'].find(existsSync);
const PORT = Number(process.env.SMOKE_PORT) || 8267;
const BASE = `http://127.0.0.1:${PORT}`;
let fails = 0;
const ok = (c, m) => { console.log(`${c ? '✓' : '✗'} ${m}`); if (!c) fails++; };
const pdfPages = (buf) => (buf.toString('latin1').match(/\/Type\s*\/Page[^s]/g) || []).length;

const server = spawn('python3', ['-m', 'http.server', String(PORT), '--bind', '127.0.0.1'], { cwd: ROOT, stdio: 'ignore' });
await sleep(700);

const browser = await chromium.launch(EXE ? { executablePath: EXE, args: ['--no-sandbox'] } : { channel: 'chrome' });
const errors = [];
const ctx = await browser.newContext();
ctx.on('weberror', e => errors.push(String(e.error())));
const page = await ctx.newPage();
page.setDefaultTimeout(8000); // a local static server answers at once; fail fast on a missing element
// Ignore benign network noise that only exists off-Vercel (insights beacon,
// Google Fonts / external assets blocked locally). We only care about real JS.
const benign = /Failed to load resource|ERR_CONNECTION|net::ERR|insights|fonts\.g|favicon|_vercel/i;
page.on('console', m => { if (m.type() === 'error' && !benign.test(m.text())) errors.push(m.text()); });
page.on('pageerror', e => { if (!benign.test(String(e))) errors.push(String(e)); });

try {
  // --- Tools hub: profile empty state ---
  await page.goto(`${BASE}/tools/index.html`, { waitUntil: 'networkidle' });
  ok(await page.locator('[data-gms-profile] .gms-profile__add').count() > 0, 'hub: "Add your child" renders');

  // --- Add a toddler by birthdate (24 months old) ---
  const bd = new Date(); bd.setMonth(bd.getMonth() - 24);
  const iso = bd.toISOString().slice(0, 10);
  await page.click('[data-gms-profile] .gms-profile__add');
  await page.fill('.gms-editor input[type="text"]', 'Nora');
  await page.fill('.gms-editor input[type="date"]', iso);
  await page.click('.gms-editor button[type="submit"]');
  await page.waitForTimeout(200);
  const chip = await page.locator('[data-gms-profile] .gms-chip.is-active').innerText();
  ok(/Nora/.test(chip) && /13–18|19–24|25–36/.test(chip), `hub: chip shows name + band (${chip.replace(/\n/g,' ')})`);
  ok(await page.evaluate(() => document.activeElement && document.activeElement.classList.contains('gms-chip')), 'hub: focus lands on the new child chip');
  ok(await page.locator('[data-gms-tool-list] > .is-foryou').count() > 0, 'hub: age-matched card flagged "For your child"');
  ok(/is-foryou/.test(await page.locator('#sleep [data-gms-tool-list] > article').first().getAttribute('class')),
    'hub: age-matched card moves first in DOM order (keyboard order matches the screen)');

  // --- Future birthdays are refused with a calm inline message ---
  await page.locator('[data-gms-profile] .gms-link', { hasText: 'Add another' }).click();
  const future = new Date(); future.setMonth(future.getMonth() + 2);
  await page.fill('.gms-editor input[type="date"]', future.toISOString().slice(0, 10));
  await page.click('.gms-editor button[type="submit"]');
  ok(await page.locator('.gms-field__error:not([hidden])').count() === 1, 'hub: a future birthday is not accepted');
  ok(await page.locator('.gms-field__error').evaluate(e => getComputedStyle(e).color) === 'rgb(166, 55, 31)', 'hub: the error reads in the danger colour');
  await page.fill('.gms-editor input[type="date"]', '0202-05-01');
  await page.click('.gms-editor button[type="submit"]');
  ok(/more than 8 years ago/.test(await page.locator('.gms-field__error').innerText()), 'hub: a typo year (0202) is refused');
  ok(await page.locator('.gms-band', { hasText: '3–5 years' }).count() === 1, 'hub: a 3-to-5 stage chip is offered');
  await page.locator('.gms-editor .gms-link', { hasText: 'Cancel' }).click();

  // --- Persistence across reload ---
  await page.reload({ waitUntil: 'networkidle' });
  ok(await page.locator('[data-gms-profile] .gms-chip.is-active').count() > 0, 'hub: profile persists across reload');

  // --- Milestones auto-opens to band ---
  await page.goto(`${BASE}/milestones.html`, { waitUntil: 'networkidle' });
  await page.waitForTimeout(300);
  const ageVal = await page.locator('#ageFilter').inputValue();
  ok(/months/.test(ageVal) && ageVal !== 'All', `milestones: auto-opened to band (${ageVal})`);

  // --- Shared decoder toggle (meltdown) ---
  await page.goto(`${BASE}/tools/whats-underneath-the-meltdown.html`, { waitUntil: 'networkidle' });
  await page.click('.decoder-btn[data-pattern="limit"]');
  ok(await page.locator('.decoder-output[data-output="limit"]').isVisible(), 'meltdown: shared decoder toggles output');
  ok(await page.locator('.decoder-output[data-output="limit"] .gms-action--save').count() > 0, 'meltdown: Save action injected');
  const askMelt = await page.locator('.decoder-output[data-output="limit"] .gms-action--ask').getAttribute('href');
  ok(/melts%20down%20after%20I%20say%20no/.test(askMelt), 'meltdown: "Ask about this" carries the answer\'s own question');

  // --- Every chooser variant uses the shared toggle and gets Save actions ---
  const variants = [
    { slug: 'limits-without-escalation', btn: '.scenario-btn', out: '.scenario-output', key: 'meltdown' },
    { slug: 'repair-after-the-hard-moment', btn: '.scenario-btn', out: '.scenario-output', key: 'guilt' },
    { slug: 'whats-typical-by-stage', btn: '.stage-btn', out: '.stage-output', key: 'late' },
    { slug: 'routines-transitions-night-waking', btn: '.pattern-btn', out: '.pattern-output', key: 'fear' },
  ];
  for (const v of variants) {
    await page.goto(`${BASE}/tools/${v.slug}.html`, { waitUntil: 'networkidle' });
    ok(await page.locator(`${v.out} .gms-action--save`).count() > 0, `${v.slug}: Save actions injected`);
    await page.click(`${v.btn}[data-pattern="${v.key}"], ${v.btn}[data-scenario="${v.key}"], ${v.btn}[data-stage="${v.key}"]`);
    ok(await page.locator(`${v.out}[data-output="${v.key}"]`).isVisible(), `${v.slug}: toggle shows the chosen answer`);
  }

  // --- A saved repair answer keeps its script; the body does not run the sub-label in ---
  await page.goto(`${BASE}/tools/repair-after-the-hard-moment.html`, { waitUntil: 'networkidle' });
  await page.locator('.scenario-output:not([hidden]) .gms-action--save').click();
  const savedRepair = await page.evaluate(() => JSON.parse(localStorage.getItem('gms-shelf-v1')).items.find(i => /^repair-after/.test(i.key)));
  ok(savedRepair && savedRepair.tryLine.length > 0, `repair: saved answer keeps its script (${savedRepair && savedRepair.tryLine.slice(0, 40)})`);
  ok(savedRepair && await page.locator('.scenario-output:not([hidden]) .gms-action--save').getAttribute('aria-pressed') === 'true', 'repair: Save carries aria-pressed');
  await page.locator('.scenario-output:not([hidden]) .gms-action--save').click();
  // --- An #answer= hash changed in place opens that answer ---
  await page.goto(`${BASE}/tools/whats-underneath-the-meltdown.html`, { waitUntil: 'networkidle' });
  await page.evaluate(() => { location.hash = 'answer=sensory'; });
  await page.waitForTimeout(200);
  ok(await page.locator('.decoder-output[data-output="sensory"]').isVisible(), 'meltdown: an #answer= hash change opens that answer');

  // --- A saved-answer link (#answer=) opens that answer ---
  await page.goto(`${BASE}/tools/whats-underneath-the-meltdown.html#answer=sensory`, { waitUntil: 'networkidle' });
  ok(await page.locator('.decoder-output[data-output="sensory"]').isVisible() &&
    !(await page.locator('.decoder-output[data-output="overloaded"]').isVisible()), 'meltdown: #answer= deep link opens the saved answer');

  // --- Right-now router ---
  await page.goto(`${BASE}/tools/right-now.html`, { waitUntil: 'networkidle' });
  ok(await page.locator('.rn-choice').count() === 6, 'right-now: 6 situation choices');
  ok(/crying/i.test(await page.locator('.rn-choice').first().innerText()), 'right-now: the crying-baby choice comes first');
  ok(await page.locator('.rn-help a[href="tel:988"]').count() === 1 && await page.locator('.rn-help a[href="sms:988"]').count() === 1 && await page.locator('.rn-help a[href="tel:911"]').count() === 1, 'right-now: 988 call/text and 911 are tappable');
  ok(await page.evaluate(() => document.querySelector('.rn-help .hb-crisis').getBoundingClientRect().bottom <= innerHeight), 'right-now: crisis lines sit in the first screen');
  const rnLabels = (await page.locator('.rn-step__title, .rn-step__eyebrow, .rn-choice__name, .rn-choice__hint').allInnerTexts()).join(' ');
  ok(!/['"]/.test(rnLabels) && /’/.test(rnLabels) && /“no,”/.test(rnLabels), 'right-now: typographic quotes in the interface labels');
  await page.locator('.rn-choice', { hasText: 'Meltdown' }).click();
  ok(await page.locator('.rn-answer__title').isVisible(), 'right-now: answer renders');
  ok(new URL(page.url()).hash === '#meltdown', 'right-now: the answer has its own #hash');
  ok(await page.locator('.rn-seq li').count() === 3, 'right-now: 3-step sequence');
  const askHref = await page.locator('.rn-actions a', { hasText: 'Ask about this' }).getAttribute('href');
  ok(/ask-the-research#q=/.test(askHref), 'right-now: Ask link carries the question after the #, which is never sent');
  await page.locator('.rn-actions button', { hasText: 'Save this' }).click();
  ok(await page.locator('.rn-actions button', { hasText: /^Saved$/ }).getAttribute('aria-pressed') === 'true', 'right-now: Save confirms its pressed state');
  ok(await page.locator('.rn-actions button[aria-pressed="true"]').count() === 1, 'right-now: Save carries aria-pressed');
  ok(await page.evaluate(() => { const h = document.querySelector('.rn-answer__title'); return h.nextElementSibling && h.nextElementSibling.classList.contains('rn-answer__state'); }), 'right-now: state line sits under the answer title');
  ok(await page.locator('.rn-why__link[href="/tools/whats-underneath-the-meltdown"]').count() === 1, 'right-now: the full tool is linked under "Why this helps"');
  ok(await page.evaluate(() => document.querySelector('.rn-help a[href="tel:988"]').getBoundingClientRect().bottom <= innerHeight), 'right-now: crisis lines stay in the first screen of an answer');
  await page.getByRole('button', { name: 'One step at a time', exact: true }).click();
  ok(await page.locator('.rn-seq li:visible').count() === 1 &&
    await page.getByRole('button', { name: 'Previous step', exact: true }).isDisabled(), 'right-now: guided mode starts with only the first step');
  await page.getByRole('button', { name: 'Next step', exact: true }).click();
  ok(/Step 2 of 3/.test(await page.locator('.rn-guide__progress').innerText()) &&
    /Stay close and calm/.test(await page.locator('.rn-seq li:visible').innerText()), 'right-now: guided mode advances to the next advice');
  await page.getByRole('button', { name: 'Previous step', exact: true }).click();
  ok(/Make it safe/.test(await page.locator('.rn-seq li:visible').innerText()), 'right-now: guided mode can revisit a step');
  await page.getByRole('button', { name: 'Show all steps', exact: true }).click();
  ok(await page.locator('.rn-seq li:visible').count() === 3, 'right-now: all advice remains available without completing a flow');
  await page.evaluate(() => {
    Object.defineProperty(navigator, 'clipboard', { configurable: true, value: {
      writeText: text => { window.__copiedPhrase = text; return Promise.resolve(); }
    } });
  });
  await page.getByRole('button', { name: 'Copy words', exact: true }).click();
  ok(await page.evaluate(() => window.__copiedPhrase === "I’m here. You’re safe. We can wait."), 'right-now: copy uses the original spoken phrase');
  await page.locator('button', { hasText: 'Something else is happening' }).click();
  await page.waitForTimeout(150);
  ok(await page.locator('.rn-choice').count() === 6, 'right-now: back returns to choices');
  await page.locator('.rn-choice', { hasText: 'sleep' }).click();
  await page.goBack();
  await page.waitForTimeout(150);
  ok(/right-now/.test(page.url()) && await page.locator('.rn-choice').count() === 6, 'right-now: browser Back returns to the choices');
  await page.goto(`${BASE}/tools/right-now.html#repair`, { waitUntil: 'networkidle' });
  ok(/Repair/.test(await page.locator('.rn-answer__title').innerText()), 'right-now: #repair opens that answer directly');

  // Recorded narration is keyed by the exact original script, not UI labels.
  const recordedScripts = { meltdown: '00b846bd', limit: '42a2a31d', sleep: '9a756689', patience: '07ea2608', repair: 'a317b53c' };
  for (const [id, hash] of Object.entries(recordedScripts)) {
    await page.goto(`${BASE}/tools/right-now.html#${id}`, { waitUntil: 'networkidle' });
    const actual = await page.evaluate(() => GMS.listenHash(GMS._listenSeen.find(item => item.row.isConnected).text));
    ok(actual === hash && await page.getByRole('button', { name: 'Listen', exact: true }).isVisible(), `right-now: ${id} retains its original recording (${hash})`);
  }
  await page.goto(`${BASE}/tools/right-now.html#patience`, { waitUntil: 'networkidle' });
  ok(/step away/.test(await page.locator('.rn-answer__edge').innerText()), 'right-now: patience shows its step-away line');
  // Crying baby: safe put-down, never shake, when to call, sources, pocket card help line
  await page.goto(`${BASE}/tools/right-now.html#crying`, { waitUntil: 'networkidle' });
  const cry = await page.locator('.rn-answer').innerText();
  ok(/on their back in a safe crib/.test(cry) && /never shake a baby/i.test(cry) && /pediatrician/.test(cry) && /911/.test(cry), 'right-now: crying answer covers put-down, never shake, pediatrician, 911');
  ok(await page.locator('.rn-sources a[href*="cdc.gov"]').count() >= 1 && await page.locator('.rn-sources a[href*="healthychildren.org"]').count() === 1, 'right-now: crying answer cites CDC and AAP');
  ok(/988/.test(await page.evaluate(() => document.getElementById('rn-pocket').textContent)), 'right-now: pocket card carries the 988 / 911 line');
  ok(await page.evaluate(() => !/never shake|pediatrician/i.test(GMS._listenSeen.find(item => item.row.isConnected).text)), 'right-now: the safety lines stay out of the narration');
  // Sleep: illness and safe sleep line; an infant profile goes to the first-year guide
  await page.goto(`${BASE}/tools/right-now.html#sleep`, { waitUntil: 'networkidle' });
  ok(/firm, flat surface/.test(await page.locator('.rn-answer__when').innerText()), 'right-now: sleep answer names illness and safe sleep');
  await page.evaluate(() => { const d = new Date(); d.setMonth(d.getMonth() - 5); localStorage.setItem('gms-child-backup', localStorage.getItem('gms-child-v1') || ''); localStorage.setItem('gms-child-v1', JSON.stringify({ activeId: 'b', children: [{ id: 'b', name: '', birthdate: d.toISOString().slice(0, 10), band: null, createdAt: Date.now() }] })); });
  await page.reload({ waitUntil: 'networkidle' });
  ok(await page.locator('.rn-why__link[href="/tools/whats-typical-by-stage"]').count() === 1 && await page.locator('.rn-answer__when a').count() === 0, 'right-now: a baby under 12 months is sent to the first-year sleep guide');
  // A stage-only profile sends a range, and a stale stage sends nothing
  await page.evaluate(() => localStorage.setItem('gms-child-v1', JSON.stringify({ activeId: 'b', children: [{ id: 'b', name: 'Ada', birthdate: null, band: '13-18 months', bandSetAt: Date.now(), createdAt: Date.now() }] })));
  await page.reload({ waitUntil: 'networkidle' });
  ok(/For%20my%2013-%20to%2018-month-old/.test(await page.locator('.rn-actions a', { hasText: 'Ask about this' }).getAttribute('href')), 'profile: a stage is sent as a range');
  await page.evaluate(() => localStorage.setItem('gms-child-v1', JSON.stringify({ activeId: 'b', children: [{ id: 'b', name: 'Ada', birthdate: null, band: '4-6 months', bandSetAt: Date.now() - 400 * 864e5, createdAt: Date.now() - 400 * 864e5 }] })));
  await page.reload({ waitUntil: 'networkidle' });
  ok(!/For%20my/.test(await page.locator('.rn-actions a', { hasText: 'Ask about this' }).getAttribute('href')), 'profile: an outgrown stage sends no age');
  await page.goto(`${BASE}/tools/index.html`, { waitUntil: 'networkidle' });
  ok(await page.locator('.gms-profile__stale', { hasText: 'Is Ada still 4–6 months?' }).count() === 1, 'hub: an outgrown stage asks to be updated');
  await page.evaluate(() => { const b = localStorage.getItem('gms-child-backup'); if (b) localStorage.setItem('gms-child-v1', b); else localStorage.removeItem('gms-child-v1'); localStorage.removeItem('gms-child-backup'); });

  // Saved item shows on the hub shelf, with its answer and a link back to it
  await page.goto(`${BASE}/tools/index.html`, { waitUntil: 'networkidle' });
  await page.waitForTimeout(150);
  ok(await page.locator('[data-gms-shelf] .gms-shelf__card').count() > 0, 'hub: saved item appears on shelf');
  ok(await page.locator('[data-gms-shelf] .gms-shelf__body').count() > 0, 'hub: shelf card shows the saved answer text');
  ok(await page.locator('[data-gms-shelf] a[href="/tools/right-now#meltdown"]').count() > 0, 'hub: "Open tool" reopens the saved answer');
  ok(await page.locator('[data-gms-shelf-link]:not([hidden])').count() > 0, 'hub: "Saved for you" shortcut is shown');
  ok(await page.locator('[data-gms-shelf] .gms-shelf__seq li').count() === 3, 'hub: a saved right-now answer keeps its 3 steps');
  ok(await page.locator('[data-gms-tool-list] .row__desc', { hasText: 'inside your toddler during a tantrum' }).count() === 1, 'hub: guide rows say what each guide does');
  ok(await page.locator('a[href$="ask-the-research.html"]').count() === 0, 'hub: no stray .html link');

  // Print pocket card: the card is lifted to <body> and prints on a single page
  await page.goto(`${BASE}/tools/whats-underneath-the-meltdown.html`, { waitUntil: 'networkidle' });
  ok(await page.locator('[data-print-card]').count() > 0, 'meltdown: print pocket card button present');
  ok(await page.locator('.pocket-card .pocket-seq li').count() === 3, 'meltdown: pocket card has 3 steps');
  await page.evaluate(() => {
    window.print = () => { window.__printState = document.body.classList.contains('printing-pocket') && document.querySelector('.pocket-card').parentNode === document.body; };
  });
  await page.click('[data-print-card]');
  ok(await page.evaluate(() => window.__printState === true), 'meltdown: print mode isolates the pocket card');
  await page.evaluate(() => document.body.classList.add('printing-pocket'));
  await page.emulateMedia({ media: 'print' });
  ok(pdfPages(await page.pdf({ format: 'Letter' })) === 1, 'meltdown: pocket card prints on one page (no blank pages)');
  await page.emulateMedia({ media: 'screen' });

  // --- Communication snapshot: full run-through to a report ---
  await page.goto(`${BASE}/tools/communication-snapshot.html`, { waitUntil: 'networkidle' });
  await page.fill('#cs-age', '20');
  await page.locator('.cs-chip', { hasText: 'No, full term or close' }).click();
  ok(await page.locator('#cs-age').inputValue() === '20', 'snapshot: typed age survives the born-early answer');
  await page.locator('.cs-nav .btn--primary', { hasText: 'Continue' }).click();
  ok(await page.locator('.cs-step-title', { hasText: 'Words' }).count() > 0, 'snapshot: words step renders');
  await page.locator('.cs-chip', { hasText: 'None yet' }).first().click();
  await page.locator('.cs-item').nth(1).locator('.cs-chip', { hasText: '50 to 199' }).click();
  await page.locator('.cs-nav .btn--primary', { hasText: 'Continue' }).click();
  ok(await page.locator('.cs-item[data-behavior]').count() >= 8, 'snapshot: behavior items render');
  // A clean child apart from vocabulary: 'No' wherever 'No' is an answer (lost
  // skills, a parent hearing concern), 'Yes' everywhere else; zero words at 20m must flag.
  for (const item of await page.locator('.cs-item[data-behavior]').all()) {
    const labels = (await item.locator('.cs-chip').allTextContents()).map(t => t.trim());
    await item.locator('.cs-chip', { hasText: labels.includes('No') ? /^\s*No\s*$/ : /^\s*Yes\s*$/ }).first().click();
  }
  await page.locator('.cs-nav .btn--primary', { hasText: 'See the snapshot' }).click();
  ok(await page.locator('.cs-sev--discuss').count() > 0, 'snapshot: no words at 20m compiles to discuss');
  ok(await page.locator('.cs-flag', { hasText: 'No words yet' }).count() > 0, 'snapshot: no_words_16m flag surfaces');
  ok(await page.locator('.cs-flag', { hasText: 'concern about your child’s hearing' }).count() === 0, 'snapshot: a "No" to the hearing question adds no hearing flag');
  ok(await page.locator('.cs-report .btn--primary', { hasText: 'Print notes' }).count() > 0, 'snapshot: print visit notes offered');
  const csAsk = await page.locator('.cs-report a', { hasText: 'Ask the research' }).getAttribute('href');
  ok(decodeURIComponent(csAsk.split('#q=')[1]).length <= 500 && /while%20we%20wait/.test(csAsk), 'snapshot: AI question fits the 500-character prefill and keeps its ask');

  ok(await page.locator('.cs-now').count() === 0, 'snapshot: the emergency sentence is not shown where nothing calls for it');
  // The same answers with lost skills: the parent is told when that can't wait.
  await page.locator('.gms-link', { hasText: 'Start over' }).click();
  await page.locator('.cs-nav .btn--primary', { hasText: 'Continue' }).click();
  await page.locator('.cs-item').nth(0).locator('.cs-chip', { hasText: '50 to 99' }).click();
  await page.locator('.cs-item').nth(1).locator('.cs-chip', { hasText: '50 to 199' }).click();
  await page.locator('.cs-nav .btn--primary', { hasText: 'Continue' }).click();
  for (const item of await page.locator('.cs-item[data-behavior]').all()) {
    const labels = (await item.locator('.cs-chip').allTextContents()).map(t => t.trim());
    const lost = await item.getAttribute('data-behavior') === 'lost_skills';
    await item.locator('.cs-chip', { hasText: !lost && labels.includes('No') ? /^\s*No\s*$/ : /^\s*Yes\s*$/ }).first().click();
  }
  await page.locator('.cs-nav .btn--primary', { hasText: 'See the snapshot' }).click();
  ok(await page.locator('.cs-now strong', { hasText: 'call your local emergency number now' }).isVisible(), 'snapshot: lost skills says when a sudden change is an emergency');

  // A single "not yet" in the first year says to ask the doctor, as the milestone tracker does.
  // The one exception: strings of sounds are watched at 9 months and asked about from 10.
  for (const [age, missing, level, title] of [
    [6, 'takes_turns_vocalizing', 'discuss', 'Back-and-forth exchanges haven’t started yet'],
    [9, 'waves_gestures', 'discuss', 'Not yet using gestures'],
    [11, 'responds_to_name', 'discuss', 'Not yet turning to their name'],
    [9, 'babbles_consonants', 'watch', 'Not yet babbling in strings of sounds'],
    [10, 'babbles_consonants', 'discuss', 'Not yet babbling in strings of sounds'],
  ]) {
    await page.goto('about:blank');
    await page.goto(`${BASE}/tools/communication-snapshot.html`, { waitUntil: 'networkidle' });
    await page.fill('#cs-age', String(age));
    await page.locator('.cs-chip', { hasText: 'No, full term or close' }).click();
    await page.locator('.cs-nav .btn--primary', { hasText: 'Continue' }).click();
    if (await page.locator('.cs-step-title', { hasText: 'Words' }).count()) {
      await page.locator('.cs-item').nth(0).locator('.cs-chip').first().click();
      await page.locator('.cs-item').nth(1).locator('.cs-chip').first().click();
      await page.locator('.cs-nav .btn--primary', { hasText: 'Continue' }).click();
    }
    for (const item of await page.locator('.cs-item[data-behavior]').all()) {
      const labels = (await item.locator('.cs-chip').allTextContents()).map(t => t.trim());
      const answer = await item.getAttribute('data-behavior') === missing ? /^\s*Not yet\s*$/ : labels.includes('No') ? /^\s*No\s*$/ : /^\s*Yes\s*$/;
      await item.locator('.cs-chip', { hasText: answer }).first().click();
    }
    await page.locator('.cs-nav .btn--primary', { hasText: 'See the snapshot' }).click();
    ok(await page.locator(`.cs-sev--${level}`).count() === 1 && await page.locator('.cs-flag').count() === 1
      && await page.locator(`.cs-flag--${level}`, { hasText: title }).count() === 1, `snapshot: ${missing} not yet at ${age} months says ${level}`);
  }

  // --- Milestone navigator: hearing concern routes discuss (audiology-led) ---
  await page.goto(`${BASE}/tools/milestone-navigator.html`, { waitUntil: 'networkidle' });
  ok(await page.locator('.nv-domain').count() === 8, 'navigator: 8 worry domains render');
  await page.locator('.nv-domain', { hasText: 'Hearing and responding' }).click();
  await page.fill('#nv-age', '8');
  await page.locator('.nv-chip', { hasText: 'No, full term or close' }).click();
  ok(await page.locator('#nv-age').inputValue() === '8', 'navigator: typed age survives the born-early answer');
  await page.locator('.nv-nav .btn--primary', { hasText: 'Continue' }).click();
  // hr_skill_loss No, hr_concern Yes, hr_loud Yes, hr_turn Yes (name asked from 9m, so not at 8m)
  await page.locator('.nv-answer', { hasText: 'No' }).click();
  await page.locator('.nv-answer', { hasText: 'Yes' }).first().click();
  await page.locator('.nv-answer', { hasText: 'Yes' }).first().click();
  await page.locator('.nv-answer', { hasText: 'Yes' }).first().click();
  ok(await page.locator('.nv-class--discuss').count() > 0, 'navigator: hearing concern lands discuss');
  ok(/audiology/i.test(await page.locator('.nv-result').innerText()), 'navigator: action sheet leads with audiology');

  // --- Navigator: clean walking path lands typical with invitation ---
  await page.locator('.gms-link', { hasText: 'Check another area' }).click();
  await page.locator('.nv-domain', { hasText: 'Walking and movement' }).click();
  await page.fill('#nv-age', '14');
  await page.locator('.nv-chip', { hasText: 'No, full term or close' }).click();
  await page.locator('.nv-nav .btn--primary', { hasText: 'Continue' }).click();
  for (let i = 0; i < 6; i++) {
    const yes = page.locator('.nv-answer', { hasText: /^Yes$/ });
    const no = page.locator('.nv-answer', { hasText: /^No$/ });
    const q = await page.locator('.nv-title').innerText();
    // Answer so nothing flags: loss/asymmetry get No, skills get Yes.
    if (/lost|less than the other/i.test(q)) await no.first().click(); else await yes.first().click();
    if (await page.locator('.nv-class').count()) break;
  }
  ok(await page.locator('.nv-class--typical_range').count() > 0, 'navigator: clean walking path lands typical_range');
  ok(/bring it up with your pediatrician anyway/i.test(await page.locator('.nv-result').innerText()), 'navigator: typical result carries the standing invitation');

  // --- Activity library: profile-aware filters + Today's 3 ---
  const sentAge = [];
  const watchAge = r => { if (/age=/.test(`${r.url().split('#')[0]} ${r.headers().referer || ''}`)) sentAge.push(r.url()); };
  page.on('request', watchAge);
  await page.goto(`${BASE}/tools/activity-library.html`, { waitUntil: 'networkidle' });
  await page.waitForTimeout(300);
  ok(await page.locator('#al-grid .al-row').count() >= 8, 'activities: age-filtered grid renders');
  ok(await page.locator('#al-today-panel:not([hidden]) .al-card').count() === 3, "activities: Today's 3 renders for the profiled child");
  ok(await page.locator('#al-today-panel + #al-browse').count() === 1 && /^Today’s 3/.test(await page.locator('#al-today-panel').innerText()), "activities: with a child saved, Today's 3 comes before the list");
  await page.locator('.al-chip', { hasText: 'All ages' }).click();
  ok(await page.locator('#al-grid .al-row').count() === 24, 'activities: All ages shows the full sampler');
  ok(await page.evaluate(() => (document.activeElement.textContent || '').trim() === 'All ages'), 'activities: focus stays on the chosen filter');
  await page.locator('#al-today .al-done').first().click();
  ok(await page.locator('#al-today .al-done.is-done').count() === 1, 'activities: mark-done toggles');
  // The chosen age stands after the #, where no request carries it, and the visit counter is told the page alone.
  await page.locator('.al-chip', { hasText: '12–18 months' }).click();
  await page.reload({ waitUntil: 'networkidle' });
  ok(/activity-library\.html#age=12-18$/.test(page.url()) && await page.locator('.al-chip[aria-pressed="true"]', { hasText: '12–18 months' }).count() === 1, 'activities: the chosen age is kept after the #');
  ok(!sentAge.length, 'activities: no request carries the age');
  const told = await page.evaluate(() => {
    const rule = Array.from(window.vaq || []).map(a => Array.from(a)).find(a => a[0] === 'beforeSend');
    return rule && [location.href, `${location.origin}/tools/?utm_source=instagram&age=2#x`].map(url => rule[1]({ type: 'pageview', url }).url.replace(location.origin, ''));
  });
  ok(JSON.stringify(told) === '["/tools/activity-library.html","/tools/?utm_source=instagram"]', `activities: the visit counter is told the page alone (${JSON.stringify(told)})`);
  page.off('request', watchAge);
  await page.goto('about:blank');
  await page.goto(`${BASE}/tools/activity-library.html?age=12-18`, { waitUntil: 'networkidle' });
  ok(/activity-library\.html#age=12-18$/.test(page.url()), 'activities: an older link keeps its age, moved after the #');
  const listTop = Math.round(await page.locator('#al-browse-title').evaluate(h => h.getBoundingClientRect().top));
  ok(listTop > 0 && listTop < 160, `activities: a link that names an age opens at the list (its heading ${listTop}px down)`);
  ok(await page.locator('#al-next').getAttribute('href') === '/explore/1-to-2', 'activities: the list ends with the free page for the age picked');
  await page.goto(`${BASE}/tools/activity-library.html#age=24-36`, { waitUntil: 'networkidle' });
  await page.locator('.al-chip[aria-pressed="true"]', { hasText: '2–3 years' }).waitFor({ timeout: 5000 }).catch(() => {});
  ok(await page.locator('.al-chip[aria-pressed="true"]', { hasText: '2–3 years' }).count() === 1, 'activities: a link opened over the page brings its own filters');
  // The page's own links take the place after the #: the filters go back there, and an open activity stays open.
  const how = page.locator('#al-grid .al-row details').first();
  await how.locator('summary').click();
  await page.locator('a[href="#al-browse"]').click();
  await page.waitForTimeout(200);
  ok(/#age=24-36$/.test(page.url()), 'activities: the button to the ages keeps the chosen age in the address');
  await page.goBack();
  await page.waitForTimeout(200);
  ok(/#age=24-36$/.test(page.url()) && await how.evaluate(d => d.open), 'activities: Back keeps the open activity');
  await page.goBack();
  await page.waitForTimeout(200);
  ok(/#age=12-18$/.test(page.url()) && await page.locator('.al-chip[aria-pressed="true"]', { hasText: '12–18 months' }).count() === 1, 'activities: Back to another choice shows it');
  // With no child saved, the list comes first and the daily three are offered under it. The areas have plain names and keep their codes.
  const anon = await browser.newContext();
  const ap = await anon.newPage();
  await ap.goto(`${BASE}/tools/activity-library.html`, { waitUntil: 'networkidle' });
  await ap.locator('#al-grid .al-row').first().waitFor({ timeout: 5000 }).catch(() => {});
  ok(await ap.locator('#al-browse ~ #al-today-panel:not([hidden])').count() === 1 && /^Three ideas a day/.test(await ap.locator('#al-today-panel').innerText()) && await ap.evaluate(() => scrollY) === 0,
    'activities: with no child saved, the page starts at the top and the list comes first');
  await ap.locator('.al-chip', { hasText: 'Hands and fingers' }).click();
  ok(/#area=fine_motor$/.test(ap.url()), 'activities: an area keeps its code in the address');
  await anon.close();

  // --- Reading prompt cards: filters compose ---
  await page.goto(`${BASE}/tools/reading-prompt-cards.html`, { waitUntil: 'networkidle' });
  await page.waitForTimeout(300);
  ok(await page.locator('.rp-card').count() > 0, 'prompt cards: deck renders');
  await page.locator('.rp-chip', { hasText: 'All ages' }).click(); // the child saved above presets an age
  ok(await page.locator('.rp-card').count() === 6 && /^Showing 6 of 41 cards/.test(await page.locator('#rp-count').innerText()), 'prompt cards: starts with six of the 41 cards');
  ok(new Set((await page.locator('.rp-card .rp-badge--type').allInnerTexts()).slice(0, 5)).size === 5, 'prompt cards: the first five are one of each kind');
  await page.locator('#rp-show').click();
  ok(await page.locator('.rp-card').count() === 41 && await page.locator('#rp-show').count() === 0, 'prompt cards: Show more shows the rest');
  await page.locator('.rp-chip', { hasText: 'Finish the line' }).click();
  const typeBadges = await page.locator('.rp-card .rp-badge--type').allInnerTexts();
  ok(typeBadges.length > 0 && typeBadges.every(t => /Finish the line/.test(t)), 'prompt cards: a kind of card narrows to that kind');
  const matching = Number((await page.locator('#rp-count').innerText()).match(/(\d+) cards/)[1]);
  await page.evaluate(() => window.dispatchEvent(new Event('beforeprint')));
  ok(await page.locator('#rp-deck .deck-card').count() === matching, `prompt cards: printing takes every card that matches (${matching})`);
  await page.evaluate(() => window.dispatchEvent(new Event('afterprint')));

  // --- Claims Library: hub + a claim page ---
  await page.goto(`${BASE}/claims/index.html`, { waitUntil: 'networkidle' });
  ok(await page.locator('.cl-group .row--link').count() === 9, 'claims: hub lists all 9 claims');
  const glanceN = (await page.locator('.cl-glance__n').allInnerTexts()).reduce((a, n) => a + Number(n), 0);
  ok(glanceN === 9, `claims: strength counts add up to 9 (${glanceN})`);
  await page.goto(`${BASE}/claims/teething-fever.html`, { waitUntil: 'networkidle' });
  ok(/Contradicted by evidence/.test(await page.locator('.cl-scale__val').first().innerText()), 'claims: grade scale renders');
  ok(await page.locator('.cl-sources li').count() >= 2, 'claims: sources listed');

  // AI ?q= prefill — fills the box, does NOT send, cleans the URL
  await page.goto(`${BASE}/tools/ask-the-research.html?q=Why%20does%20my%20toddler%20melt%20down`, { waitUntil: 'networkidle' });
  await page.waitForTimeout(150);
  ok((await page.locator('#chatInput').inputValue()).includes('melt down'), 'ai: ?q= prefills the textarea');
  ok(await page.locator('.msg--user').count() === 0, 'ai: prefill does not auto-send');
  ok(!/[?]q=/.test(page.url()), 'ai: URL cleaned after prefill');

  // From a tool the question comes after the #: it fills the same box, and no request carries it.
  const carried = [];
  const watch = r => { if (/melt(%20|\+| )down/i.test(`${r.url().split('#')[0]} ${r.postData() || ''} ${r.headers().referer || ''}`)) carried.push(r.url()); };
  await page.goto('about:blank');
  page.on('request', watch);
  await page.goto(`${BASE}/tools/ask-the-research.html#q=For%20my%2020-month-old%3A%20why%20did%20she%20melt%20down%3F`, { waitUntil: 'networkidle' });
  await page.waitForTimeout(150);
  page.off('request', watch);
  ok(await page.locator('#chatInput').inputValue() === 'For my 20-month-old: why did she melt down?', 'ai: #q= prefills the textarea');
  ok(await page.locator('.msg--user').count() === 0 && !carried.length, 'ai: a question from a tool is not sent anywhere until the parent sends it');
  ok(!/#/.test(page.url()), 'ai: the question leaves the address too');

  // --- Storage blocked: Save says it lasts only for this visit ---
  const blocked = await browser.newContext();
  await blocked.addInitScript(() => { Object.defineProperty(window, 'localStorage', { get() { throw new DOMException('blocked', 'SecurityError'); } }); });
  const bp = await blocked.newPage();
  bp.on('pageerror', e => errors.push('blocked: ' + e));
  await bp.goto(`${BASE}/tools/right-now.html#meltdown`, { waitUntil: 'networkidle' });
  await bp.locator('.rn-actions button', { hasText: 'Save this' }).click();
  ok(await bp.locator('.rn-actions button', { hasText: 'Saved for this visit' }).count() === 1, 'storage blocked: Save says "Saved for this visit", not "Saved"');
  await bp.goto(`${BASE}/tools/index.html`, { waitUntil: 'networkidle' });
  ok(/isn’t letting this page save/.test(await bp.locator('.gms-profile__privacy').innerText()), 'storage blocked: the profile card says nothing will be kept');
  await blocked.close();

  ok(errors.length === 0, `no console/page errors (${errors.length})`);
  if (errors.length) errors.slice(0, 8).forEach(e => console.log('   !', e));
} catch (e) {
  console.log('✗ threw:', e.message); fails++;
} finally {
  await browser.close();
  server.kill('SIGKILL');
  console.log(fails ? `\nFAILED (${fails})` : '\nALL PASSED');
  process.exit(fails ? 1 : 0);
}
