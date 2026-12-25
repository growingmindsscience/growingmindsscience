// Run with node scripts/smoke-flo-home.cjs (playwright-core, and Chromium from CHROMIUM_PATH or an installed Chrome).
// Serve only local files. Keep app requests and telemetry offline.
const { chromium } = require('playwright-core');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const root = path.resolve(__dirname, '..');
const base = 'http://localhost/';

async function run(browser) {
  const page = await browser.newPage({ viewport: { width: 320, height: 700 }, reducedMotion: 'reduce' });
  page.setDefaultTimeout(5000);
  const errors = [];
  page.on('pageerror', error => errors.push(error.message));
  await page.route('**/*', route => {
    const url = new URL(route.request().url());
    if (url.origin !== new URL(base).origin) return route.abort();
    if (url.pathname === '/') return route.fulfill({ path: path.join(root, 'index.html') });
    if (url.pathname.startsWith('/assets/')) return route.fulfill({ path: path.join(root, url.pathname) });
    return route.abort();
  });

  const focused = selector => page.waitForSelector(selector + ':focus');
  await page.goto(base);
  assert.equal(await page.evaluate(() => document.cookie), '');
  assert.match(await page.innerText('#moment .question p:visible'), /joint attention/);
  assert.equal(await page.locator('#today article:visible').count(), 1);
  assert.ok(await page.isVisible('#room'));
  await page.click('.start');
  assert.ok(await page.isVisible('.painting.together'));
  assert.match(await page.innerText('#moment .question p:visible'), /Oh, a kitty/);
  assert.equal(page.url(), base);
  await page.click('.start');
  assert.ok(await page.isVisible('.painting.first'));
  assert.equal(await page.evaluate(() => document.querySelector('#moment .pitch').firstElementChild.tagName), 'H1');
  assert.match(await page.innerText('#moment .lede'), /birth to five/);
  assert.deepEqual(await page.locator('.welcome-actions a').evaluateAll(links => links.map(a => a.getAttribute('href'))), ['#questions', '/tools/right-now', '/classes/']);

  // The classes and their price come straight after the opening.
  assert.equal(await page.evaluate(() => document.querySelector('#moment').nextElementSibling.id), 'lessons');
  assert.match(await page.innerText('#lessons .sample-intro'), /\$49, paid once/);

  // One header and one footer on every page, apart from the mark on the current page.
  const chrome = file => {
    const html = fs.readFileSync(path.join(root, file), 'utf8');
    return ['header', 'footer'].map(name => html.match(new RegExp(`<${name} class="site-${name}"[\\s\\S]*?</${name}>`))[0]
      .replace(/ aria-current="page"/g, ''));
  };
  assert.deepEqual(chrome('index.html'), chrome('pricing.html'));
  console.log('Passed opening links, class prices near the top, and the shared header and footer');

  // On a phone the questions start as five short lines, and a second press folds an answer away again.
  const answers = page.locator('button[data-toggle="q"]');
  const openAnswers = () => answers.evaluateAll(list => list.filter(b => b.getAttribute('aria-expanded') === 'true').length);
  assert.equal(await openAnswers(), 0);
  await answers.nth(1).click();
  assert.equal(await openAnswers(), 1);
  await answers.nth(1).click();
  assert.equal(await openAnswers(), 0);
  assert.equal(await page.isVisible('#' + await answers.nth(1).getAttribute('aria-controls')), false);

  // Choosing another is one click, and only one is open at a time.
  for (const [name, count] of [['q', 5], ['age', 5]]) {
    const heads = page.locator(`button[data-toggle="${name}"]`);
    assert.equal(await heads.count(), count);
    for (let i = count - 1; i >= 0; i--) {
      await heads.nth(i).click();
      assert.deepEqual(await heads.evaluateAll(list => list.map(b => b.getAttribute('aria-expanded'))),
        Array.from({ length: count }, (_, j) => String(j === i)));
      assert.ok(await page.isVisible('#' + await heads.nth(i).getAttribute('aria-controls')));
      assert.equal(await page.locator(`button[data-toggle="${name}"]`).evaluateAll(list =>
        list.filter(b => document.getElementById(b.getAttribute('aria-controls')).checkVisibility({ visibilityProperty: true })).length), 1);
    }
  }
  assert.equal(page.url(), base);
  assert.equal(await page.evaluate(() => document.cookie), '');
  console.log('Passed everyday questions and ages, one open at a time, nothing stored');

  // The claim shown here has to match the reviewed record, word for word.
  const record = JSON.parse(fs.readFileSync(path.join(root, 'keel/artifacts/claims/claims.v1.json'), 'utf8'));
  const claim = (record.claims || record).find(c => c.slug === 'bilingual-confusion');
  const shown = await page.innerText('#evidence');
  for (const text of [claim.claim_text, claim.verdict_label]) assert.ok(shown.includes(text), text);
  assert.deepEqual(await page.locator('#evidence .sources a').evaluateAll(links => links.map(a => a.getAttribute('href'))), claim.sources.map(s => s.url));
  assert.equal(await page.getAttribute('#evidence .sources time', 'datetime'), claim.last_reviewed);
  assert.deepEqual([claim.grade_strength, claim.grade_consensus], ['contradicted', 'consensus']);
  assert.deepEqual(await page.locator('#evidence [data-grade]').allInnerTexts(), ['Contradicted by evidence', 'Scientific consensus']);
  console.log('Passed evidence wording, sources and review date against the claim record');

  // Help stays in reach on a phone while the menu is closed.
  const menuLink = page.locator('.site-header .nav__cta a');
  assert.ok(await page.isVisible('#moment a[href="/tools/right-now"]'));
  assert.ok(!(await menuLink.isVisible()));
  await page.click('.nav-toggle');
  await menuLink.waitFor();
  assert.match(await menuLink.innerText(), /\$49/);
  await page.click('.site-header summary:has-text("Tools")');
  assert.ok(await page.isVisible('.site-header a[href="/milestones"]'));
  await page.click('.nav-toggle');
  await menuLink.waitFor({ state: 'hidden' });

  await page.goto(base + '#room');
  await focused('#room h2');
  // The lessons sit above the room. Choosing an age here suggests one without moving the page,
  // and leaves a class that is open for reading alone. Chrome would hide a jump, Safari would not.
  await page.addStyleTag({ content: '*{overflow-anchor:none!important}' });
  const roomTop = () => page.evaluate(() => Math.round(document.querySelector('#room h2').getBoundingClientRect().top));
  const shownLesson = () => page.locator('[data-lesson]:not([hidden])').getAttribute('data-lesson');
  const place = await roomTop();
  for (const stage of ['0', '2', '1']) {
    await page.click(`[data-age="${stage}"]`);
    assert.equal(await shownLesson(), stage);
    assert.equal(await roomTop(), place);
  }
  const details = page.locator('[data-lesson="1"] .full-course');
  await details.locator('summary').click();
  await page.evaluate(() => document.querySelector('#room h2').scrollIntoView());
  const reading = await roomTop();
  await page.click('[data-age="2"]');
  assert.equal(await shownLesson(), '1');
  assert.ok(await details.evaluate(d => d.open));
  assert.equal(await roomTop(), reading);
  await details.locator('summary').click();
  console.log('Passed the shared menu, and room choices that never move the page');
  // A phone has the marks on the picture, each with a name of its own. A wider screen lists the names too.
  const everyObject = async group => {
    for (const stage of [0, 1, 2]) {
      await page.click(`[data-age="${stage}"]`);
      for (const object of [0, 1, 2, 3]) {
        await page.click(`${group} [data-obj="${object}"]`);
        assert.ok(await page.isVisible(`[data-case="${object}${stage}"] .try-this`));
        assert.equal(await page.locator('[data-case]:not([hidden])').getAttribute('data-case'), `${object}${stage}`);
        assert.equal(await page.getAttribute(`${group} [data-obj="${object}"]`, 'aria-pressed'), 'true');
      }
    }
  };
  await everyObject('.pins');
  assert.deepEqual(await page.locator('.pins button').evaluateAll(list => list.map(b => b.getAttribute('aria-label'))),
    ['The bookshelf', 'The blocks', 'The laundry basket', 'The sleeping cat']);
  assert.equal(await page.isVisible('.objectlist'), false);
  // Without the picture there are no marks, so the names come back.
  await page.evaluate(() => document.querySelector('.map img').dispatchEvent(new Event('error')));
  assert.ok(await page.isVisible('.objectlist'));
  assert.equal(await page.isVisible('.pins'), false);
  await everyObject('.objectlist');
  await page.evaluate(() => document.querySelector('.map').classList.remove('no-art'));
  await page.setViewportSize({ width: 1000, height: 700 });
  await everyObject('.pins');
  await everyObject('.objectlist');
  await page.setViewportSize({ width: 320, height: 700 });
  console.log('Passed first glance, one-click response and every room choice, on a phone and a laptop');
  await page.click('[data-story="cat"]');
  await focused('#cat1 h2');
  await page.click('#cat1 [data-open="cat2"]');
  await page.goBack();
  await focused('#cat1 h2');
  await page.goForward();
  await focused('#cat2 h2');
  for (const story of ['cat', 'ba', 'book']) {
    for (const step of [1, 2, 3]) {
      const hash = '#' + story + step;
      await page.goto(base + hash);
      await page.reload();
      await focused(hash + ' h2');
      await page.keyboard.press('Escape');
      await focused('#today article:not([hidden]) h2');
      assert.equal(page.url(), base + '#today');
    }
  }
  console.log('Passed story history, reload, focus and Escape');

  await page.goto(base + '#room');
  await page.click('[data-age="0"]');
  assert.equal(await page.evaluate(() => document.cookie), '');
  await page.evaluate(() => { window.vaq = []; });
  await page.click('[data-year-choice="3"]');
  assert.equal(await page.evaluate(() => document.cookie), 'flo-origin=homepage-age-picker');
  await page.click('[data-three="2"]');
  await page.click('[data-age="1"]');
  await page.click('[data-year-choice="3"]');
  const sample = page.locator('.watch:visible');
  assert.equal(await sample.getAttribute('href'), '/nsc/classes/preschool/preview');
  await page.evaluate(() => document.addEventListener('click', e => e.preventDefault(), { once: true }));
  await sample.click();
  assert.deepEqual(await page.evaluate(() => window.vaq.map(args => args[1])), [
    { name: 'Preview Click', data: { from: '/', origin: 'homepage-age-picker', class: 'preschool' } }
  ]);
  // Native scroll restoration can reuse an offset from a different scene.
  await page.goto(base + '#today');
  await focused('#today article:not([hidden]) h2');
  await page.goto(base + '#classes');
  await focused('#lessons');
  await page.reload();
  await page.evaluate(() => document.fonts.ready);
  await page.waitForFunction(() => {
    const title = document.querySelector('#lesson-title').getBoundingClientRect();
    return title.top >= document.querySelector('.site-header').getBoundingClientRect().bottom - 1
      && title.bottom <= innerHeight;
  });
  console.log('Passed lesson bookmark reload after scene change');
  assert.deepEqual(errors, []);
  console.log('Passed explicit choice, attribution and single preview event');

  // If the homepage script never arrives, every answer reads in full and no dead control shows.
  await page.route('**/flo-home.js*', route => route.abort());
  await page.goto(base);
  await page.waitForFunction(() => !document.documentElement.classList.contains('js'));
  for (const selector of ['.answer', '.stage-panel', '[data-lesson]', '.reading-mode > details']) {
    const total = await page.locator(selector).count();
    assert.ok(total > 1, selector);
    assert.equal(await page.locator(selector + ':visible').count(), total, selector);
  }
  // The hidden cat belongs to the shared script, so it is the one button that still answers.
  assert.equal(await page.locator('main button:not(.cat):visible').count(), 0);
  assert.ok(await page.isVisible('#room img'));
  console.log('Passed full reading without the homepage script');
}

(async () => {
  const exe = process.env.CHROMIUM_PATH;
  const browser = await chromium.launch(exe ? { executablePath: exe, args: ['--no-sandbox'] } : { channel: 'chrome' });
  try { await run(browser); } finally { await browser.close(); }
})().catch(error => { console.error(error); process.exitCode = 1; });
