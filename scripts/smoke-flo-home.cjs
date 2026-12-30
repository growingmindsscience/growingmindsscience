// Run with node scripts/smoke-flo-home.cjs (playwright-core, and Chromium from CHROMIUM_PATH or an installed Chrome).
// Serve only local files. Keep app requests and telemetry offline.
const { chromium } = require('playwright-core');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const root = path.resolve(__dirname, '..');
const base = 'http://localhost/';

const offline = page => page.route('**/*', route => {
  const url = new URL(route.request().url());
  if (url.origin !== new URL(base).origin) return route.abort();
  if (url.pathname === '/') return route.fulfill({ path: path.join(root, 'index.html') });
  if (url.pathname.startsWith('/assets/')) return route.fulfill({ path: path.join(root, url.pathname) });
  return route.abort();
});

async function run(browser) {
  const page = await browser.newPage({ viewport: { width: 320, height: 700 }, reducedMotion: 'reduce' });
  page.setDefaultTimeout(5000);
  const errors = [];
  page.on('pageerror', error => errors.push(error.message));
  await offline(page);

  const focused = selector => page.waitForSelector(selector + ':focus');
  await page.goto(base);
  assert.equal(await page.evaluate(() => document.cookie), '');

  // The opening: what this is, one small lesson in the picture, and one next step.
  assert.equal(await page.evaluate(() => document.querySelector('#moment .pitch').firstElementChild.tagName), 'H1');
  assert.match(await page.innerText('#moment .lede'), /birth to five.*guides and tools are free.*\$49 each/s);
  assert.match(await page.innerText('#moment .explain'), /joint attention.*Oh, a kitty/s);
  assert.deepEqual(await page.locator('.welcome-actions a').evaluateAll(links => links.map(a => a.getAttribute('href'))), ['#age', '/tools/right-now', '/classes/']);
  assert.equal(await page.evaluate(() => document.querySelector('#moment').nextElementSibling.id), 'age');
  assert.equal(await page.locator('#today article:visible').count(), 1);

  // One header and one footer on every page, apart from the mark on the current page.
  const chrome = file => {
    const html = fs.readFileSync(path.join(root, file), 'utf8');
    return ['header', 'footer'].map(name => html.match(new RegExp(`<${name} class="site-${name}"[\\s\\S]*?</${name}>`))[0]
      .replace(/ aria-current="page"/g, ''));
  };
  assert.deepEqual(chrome('index.html'), chrome('pricing.html'));
  console.log('Passed the opening and the shared header and footer');

  // The doorframe. Nothing is shown before a pick; every mark shows its own age and links to that age's page.
  const ages = JSON.parse(fs.readFileSync(path.join(root, 'assets/data/explore.json'), 'utf8')).stages;
  const answer = page.locator('.pick-answer article:visible');
  const marks = page.locator('.year-row button');
  assert.equal(await marks.count(), 6);
  assert.equal(await answer.count(), 0);
  assert.ok(await page.isVisible('.pick-wait'));
  await page.click('.welcome-actions a[href="#age"]');
  await focused('#age');
  // Chrome would hide a jump, Safari would not.
  await page.addStyleTag({ content: '*{overflow-anchor:none!important}' });
  const top = i => marks.nth(i).evaluate(b => Math.round(b.getBoundingClientRect().top));
  for (const [i, stage] of [[3, 3], [0, 0], [5, 4], [1, 1], [4, 4], [2, 2]]) {
    const age = ages[stage], place = await top(i);
    await marks.nth(i).click();
    assert.equal(await top(i), place, 'the mark stays under the finger');
    assert.deepEqual(await marks.evaluateAll(list => list.map(b => b.getAttribute('aria-pressed'))), [0, 1, 2, 3, 4, 5].map(n => String(n === i)));
    assert.equal(await answer.count(), 1);
    assert.equal(await answer.locator('h3').innerText(), `${age.years}: ${age.name[0].toLowerCase()}${age.name.slice(1)}`);
    assert.ok((await answer.innerText()).includes(age.see));
    assert.ok((await answer.locator('.try-this').innerText()).includes(age.tryhome || age.try));
    assert.deepEqual(await answer.locator('a').evaluateAll(links => links.map(a => a.getAttribute('href'))), [`/explore/${age.slug}`, age.free]);
    assert.equal(await page.isVisible('.pick-wait'), false);
  }
  assert.equal(page.url(), base + '#age');
  console.log('Passed the doorframe: every age, nothing moving under the finger');

  // On a phone the questions start as six short lines, and a second press folds an answer away again.
  const answers = page.locator('button[data-toggle="q"]');
  const openAnswers = () => answers.evaluateAll(list => list.filter(b => b.getAttribute('aria-expanded') === 'true').length);
  assert.equal(await openAnswers(), 0);
  await answers.nth(1).click();
  assert.equal(await openAnswers(), 1);
  await answers.nth(1).click();
  assert.equal(await openAnswers(), 0);
  assert.equal(await page.isVisible('#' + await answers.nth(1).getAttribute('aria-controls')), false);

  // Choosing another is one click, and only one is open at a time.
  assert.equal(await answers.count(), 6);
  for (let i = 5; i >= 0; i--) {
    await answers.nth(i).click();
    assert.deepEqual(await answers.evaluateAll(list => list.map(b => b.getAttribute('aria-expanded'))),
      Array.from({ length: 6 }, (_, j) => String(j === i)));
    assert.equal(await answers.evaluateAll(list =>
      list.filter(b => document.getElementById(b.getAttribute('aria-controls')).checkVisibility({ visibilityProperty: true })).length), 1);
  }
  // A wider screen always has one answer beside the list.
  await page.setViewportSize({ width: 1000, height: 700 });
  await page.reload();
  assert.equal(await openAnswers(), 1);
  await page.setViewportSize({ width: 320, height: 700 });
  await page.reload();
  console.log('Passed the questions, one open at a time');

  // Kindergarten is answered here and in full on the page for 4 to 5.
  assert.ok(fs.readFileSync(path.join(root, 'explore/4-to-5.html'), 'utf8').includes('id="kindergarten"'));
  assert.equal(await page.locator('#answer-kindergarten a[href="/explore/4-to-5#kindergarten"]').count(), 1);

  // What's free: four ways in, each with a line saying what it is.
  assert.deepEqual(await page.locator('#tools .needs a').evaluateAll(links => links.map(a => a.getAttribute('href'))),
    ['/tools/right-now', '/tools/#guides', '/tools/', '/articles/']);
  assert.match(await page.innerText('#tools'), /No account needed, except for Tallykin.*AI that answers/s);
  assert.equal(await page.locator('#tools a[href="/articles/milestone-worry#when-to-ask"]').count(), 1);
  assert.ok(fs.readFileSync(path.join(root, 'articles/milestone-worry.html'), 'utf8').includes('id="when-to-ask"'));
  assert.ok(fs.readFileSync(path.join(root, 'tools/index.html'), 'utf8').includes('id="guides"'));
  console.log('Passed what is free, and where each way leads');

  // The classes say what they are, what they cost, and give one lesson each for free.
  assert.match(await page.innerText('#classes'), /voice is an AI model of his own.*\$49 each, paid once.*Lifetime access.*full refund within 14 days if you.ve watched 4 lessons or fewer/s);
  assert.deepEqual(await page.locator('.class-list h3 a').evaluateAll(links => links.map(a => a.getAttribute('href'))),
    ['/classes/birth-to-12-months', '/classes/toddlerhood', '/classes/preschool', '/classes/family-systems']);
  assert.deepEqual(await page.locator('.class-list .go').evaluateAll(links => links.map(a => a.getAttribute('href'))),
    ['infant', 'toddlerhood', 'preschool', 'family'].map(c => `/nsc/classes/${c}/preview`));
  assert.match(await page.innerText('.class-foot'), /\$119.*\$159/s);

  // Help stays in reach on a phone while the menu is closed.
  assert.ok(await page.isVisible('#moment a[href="/tools/right-now"]'));
  const menuLink = page.locator('.site-header .nav__cta a');
  assert.ok(!(await menuLink.isVisible()));
  await page.click('.nav-toggle');
  await menuLink.waitFor();
  assert.match(await menuLink.innerText(), /\$49/);
  await page.click('.site-header summary:has-text("guides and tools")');
  assert.ok(await page.isVisible('.site-header a[href="/milestones"]'));
  await page.click('.nav-toggle');
  await menuLink.waitFor({ state: 'hidden' });
  console.log('Passed the classes and the shared menu');

  // On a phone a finger dragged up the open list moves the whole menu, down to its last row.
  const touch = await browser.newPage({ viewport: { width: 390, height: 700 }, isMobile: true, hasTouch: true, reducedMotion: 'reduce' });
  await offline(touch);
  await touch.goto(base);
  await touch.tap('.nav-toggle');
  await touch.tap('.site-header summary:has-text("guides and tools")');
  const finger = await touch.context().newCDPSession(touch);
  for (let swipe = 0; swipe < 5; swipe += 1) {
    await finger.send('Input.dispatchTouchEvent', { type: 'touchStart', touchPoints: [{ x: 200, y: 600 }] });
    for (let y = 580; y >= 200; y -= 20) await finger.send('Input.dispatchTouchEvent', { type: 'touchMove', touchPoints: [{ x: 200, y }] });
    await finger.send('Input.dispatchTouchEvent', { type: 'touchEnd', touchPoints: [] });
    await touch.waitForTimeout(200);
  }
  const lastRow = await touch.locator('.site-header .nav__list > li').last().boundingBox();
  assert.ok(lastRow.y + lastRow.height <= 700, `the menu's last row ends at ${Math.round(lastRow.y + lastRow.height)} on a screen of 700`);
  await touch.close();
  console.log('Passed swiping the open menu to its end');

  // Picking an age on the doorframe is counted once, without saying which age. Nothing else is.
  assert.equal(await page.evaluate(() => document.cookie), 'flo-origin=homepage-age-picker');
  await page.context().clearCookies();
  await page.reload();
  await answers.nth(0).click();
  assert.equal(await page.evaluate(() => document.cookie), '');
  await page.evaluate(() => { window.vaq = []; });
  await marks.nth(3).click();
  assert.equal(await page.evaluate(() => document.cookie), 'flo-origin=homepage-age-picker');
  const sample = answer.locator('.pick-free a');
  assert.equal(await sample.getAttribute('href'), '/nsc/classes/preschool/preview');
  await page.evaluate(() => document.addEventListener('click', e => e.preventDefault(), { once: true }));
  await sample.click();
  assert.deepEqual(await page.evaluate(() => window.vaq.map(args => args[1])), [
    { name: 'Preview Click', data: { from: '/', origin: 'homepage-age-picker', class: 'preschool' } }
  ]);

  // Old bookmarks to a part of this page still land somewhere sensible.
  for (const [hash, part] of [['#classes', '#lesson-title'], ['#tools', '#tools-heading'], ['#ages', '#age-title'], ['#questions', '#questions-title']]) {
    await page.goto('about:blank');
    await page.goto(base + hash);
    await page.evaluate(() => document.fonts.ready);
    await page.waitForFunction(q => {
      const title = document.querySelector(q).getBoundingClientRect();
      return title.top >= document.querySelector('.site-header').getBoundingClientRect().bottom - 1 && title.bottom <= innerHeight;
    }, part);
  }
  console.log('Passed bookmarks to a part of the page');
  assert.deepEqual(errors, []);
  console.log('Passed explicit choice, attribution and single preview event');

  // If the homepage script never arrives, every answer reads in full and no dead control shows.
  await page.route('**/flo-home.js*', route => route.abort());
  await page.goto(base);
  await page.waitForFunction(() => !document.documentElement.classList.contains('js'));
  for (const selector of ['.answer', '.pick-answer article']) {
    const total = await page.locator(selector).count();
    assert.ok(total > 1, selector);
    assert.equal(await page.locator(selector + ':visible').count(), total, selector);
  }
  // The hidden cat belongs to the shared script, so it is the one button that still answers.
  assert.equal(await page.locator('main button:not(.cat):visible').count(), 0);
  assert.equal(await page.isVisible('.door'), false);
  console.log('Passed full reading without the homepage script');
}

(async () => {
  const exe = process.env.CHROMIUM_PATH;
  const browser = await chromium.launch(exe ? { executablePath: exe, args: ['--no-sandbox'] } : { channel: 'chrome' });
  try { await run(browser); } finally { await browser.close(); }
})().catch(error => { console.error(error); process.exitCode = 1; });
