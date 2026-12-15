// Run with node scripts/smoke-flo-home.cjs (playwright-core and Chrome).
// Serve only local files. Keep app requests and telemetry offline.
const { chromium } = require('playwright-core');
const assert = require('node:assert/strict');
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
  await page.click('.start');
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
      await focused('#moment h1');
      assert.equal(page.url(), base + '#top');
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
}

(async () => {
  const browser = await chromium.launch({ channel: 'chrome' });
  try { await run(browser); } finally { await browser.close(); }
})().catch(error => { console.error(error); process.exitCode = 1; });
