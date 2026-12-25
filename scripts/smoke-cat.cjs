// The cat that hides on some pages (assets/js/chrome.js): it never covers anything to read or press,
// what it says stays on the screen and off the links, it answers a click and a keyboard, and the footer
// only mentions it where there is one.
// Run: CHROMIUM_PATH=/path/to/chrome node scripts/smoke-cat.cjs (requires playwright-core).
const assert = require('node:assert/strict');
const fs = require('node:fs');
const http = require('node:http');
const path = require('node:path');
const { chromium } = require('playwright-core');

const root = path.resolve(__dirname, '..');
const types = { html: 'text/html', css: 'text/css', js: 'text/javascript', json: 'application/json', svg: 'image/svg+xml', webp: 'image/webp', woff2: 'font/woff2', png: 'image/png' };
const server = http.createServer((req, res) => {
  const url = decodeURIComponent(new URL(req.url, 'http://x').pathname);
  const file = [url, url + '.html', url + 'index.html', url + '/index.html'].map(p => path.join(root, p))
    .find(p => p.startsWith(root) && fs.existsSync(p) && fs.statSync(p).isFile());
  res.writeHead(file ? 200 : 404, { 'content-type': types[path.extname(file || '').slice(1)] || 'text/plain' });
  res.end(file ? fs.readFileSync(file) : 'no such page');
});

const WITH = ['/', '/about/', '/classes/toddlerhood', '/pricing', '/programs/', '/explore/1-to-2'];
const SECOND = ['/', '/explore/1-to-2', '/classes/family-systems', '/claims/', '/faq/', '/404']; // a picture there already has a cat in it
const WITHOUT = ['/articles/toddler-no', '/claims/tummy-time', '/tools/right-now', '/privacy/'];

async function open(browser, url, width, extra = {}) {
  const context = await browser.newContext({ viewport: { width, height: 850 }, reducedMotion: 'reduce', ...extra });
  const page = await context.newPage();
  await page.route('**/*', route => new URL(route.request().url()).hostname === '127.0.0.1' ? route.continue() : route.abort());
  await page.goto(url, { waitUntil: 'load' });
  await page.waitForTimeout(700);
  return page;
}

async function onPage(browser, base, url, width) {
  const page = await open(browser, base + url, width);
  const found = await page.evaluate(() => {
    const cats = document.querySelectorAll('.cat'), note = document.querySelector('.site-footer__cat');
    if (!cats.length) return { cats: 0, note: Boolean(note && !note.hidden) };
    const body = cats[0].getBoundingClientRect(), main = document.querySelector('main'), hit = [];
    const over = r => r.width > 1 && r.height > 1 && r.right > body.left + 6 && r.left < body.right - 6 && r.bottom > body.top + 6 && r.top < body.bottom - 22;
    const walk = document.createTreeWalker(main, NodeFilter.SHOW_TEXT), range = document.createRange();
    while (walk.nextNode()) {
      if (!walk.currentNode.nodeValue.trim() || walk.currentNode.parentElement.closest('.cat-spot')) continue;
      range.selectNodeContents(walk.currentNode);
      if ([...range.getClientRects()].some(over)) hit.push(walk.currentNode.nodeValue.trim().slice(0, 40));
    }
    main.querySelectorAll('a,button,input,select,textarea,summary,img').forEach(el => {
      if (!el.closest('.cat-spot') && over(el.getBoundingClientRect())) hit.push(el.outerHTML.slice(0, 60));
    });
    return { cats: cats.length, note: !note.hidden, line: note.textContent, hit, wide: body.width, tall: body.height, sideways: document.documentElement.scrollWidth - innerWidth };
  });
  if (found.cats) {
    await page.locator('.cat').click();
    await page.waitForFunction(() => document.querySelector('.cat-says').textContent.includes('Mrrp.'));
    await page.waitForTimeout(150);
    found.says = await page.evaluate(() => {
      const tag = document.querySelector('.cat-says').getBoundingClientRect(), header = document.querySelector('.site-header').getBoundingClientRect(), hit = [];
      document.querySelectorAll('main a,main button,main input,main select,main textarea,main summary').forEach(el => {
        const r = el.getBoundingClientRect();
        if (!el.closest('.cat-spot') && r.width > 1 && r.right > tag.left + 1 && r.left < tag.right - 1 && r.bottom > tag.top + 1 && r.top < tag.bottom - 1) hit.push(el.outerHTML.slice(0, 60));
      });
      return { left: Math.round(tag.left), right: Math.round(innerWidth - tag.right), top: Math.round(tag.top - header.bottom), below: Math.round(innerHeight - tag.bottom), hit };
    });
  }
  await page.context().close();
  return found;
}

(async () => {
  await new Promise(resolve => server.listen(0, '127.0.0.1', resolve));
  const base = `http://127.0.0.1:${server.address().port}`;
  const browser = await chromium.launch(process.env.CHROMIUM_PATH ? { executablePath: process.env.CHROMIUM_PATH, args: ['--no-sandbox'] } : { channel: 'chrome' });
  try {
    for (const width of [320, 360, 390, 414, 768, 1024, 1366]) {
      const looks = await Promise.all(WITH.map(url => onPage(browser, base, url, width)));
      looks.forEach((look, i) => {
        assert.ok(look.cats <= 1, `${WITH[i]} at ${width}: one cat at most`);
        assert.equal(look.note, look.cats === 1, `${WITH[i]} at ${width}: the footer mentions a cat only where there is one`);
        if (look.cats) assert.deepEqual([look.hit, Math.max(0, look.sideways)], [[], 0], `${WITH[i]} at ${width}: the cat covers nothing`);
        if (look.cats) assert.ok(look.wide >= 44 && look.tall >= 44, `${WITH[i]} at ${width}: big enough to tap`);
        if (look.cats) assert.deepEqual([Math.min(0, look.says.left, look.says.right, look.says.top, look.says.below), look.says.hit], [0, []], `${WITH[i]} at ${width}: what the cat says is on the screen and off the links: ${JSON.stringify(look.says)}`);
      });
      assert.deepEqual(WITH.filter((url, i) => !looks[i].cats), [], `at ${width}: each of these pages has its cat`);
      console.log(`Passed ${width}px: the cat is on all ${WITH.length} pages and covers nothing`);
    }
    for (const url of new Set([...SECOND, '/about/', '/pricing'])) {
      const look = await onPage(browser, base, url, 1366);
      assert.match(look.line || '', SECOND.includes(url) ? /one more cat hiding/ : /a cat hiding/, `${url}: the footer counts the cat in the picture`);
    }
    console.log('Passed "one more cat" on the pages whose picture already has one');
    for (const url of WITHOUT) {
      const look = await onPage(browser, base, url, 390);
      assert.deepEqual([look.cats, look.note], [0, false], url);
    }
    console.log('Passed pages with no cat, where the footer does not mention one');

    // Press it, by hand and from the keyboard.
    const page = await open(browser, base + '/classes/toddlerhood', 1366);
    const cat = page.locator('.cat'), says = page.locator('.cat-says');
    assert.equal(await says.innerText(), '');
    await cat.click();
    await page.waitForFunction(() => document.querySelector('.cat-says').textContent.includes('Mrrp.'));
    assert.equal(await page.getAttribute('.cat-says a', 'href'), '/#moment');
    assert.match(await page.innerText('.site-footer__cat'), /You found the cat/);
    await page.keyboard.press('Escape');
    assert.equal(await says.innerText(), '');
    assert.equal(await page.evaluate(() => document.activeElement.className), 'cat');
    await page.keyboard.press('Enter');
    await page.waitForFunction(() => document.querySelector('.cat-says').textContent.includes('Mrrp.'));
    assert.equal(await page.evaluate(() => document.cookie + localStorage.length), '0');
    await page.context().close();
    console.log('Passed a click, the keyboard, Escape, and nothing stored');

    // The link in the tag goes to the scene that explains it.
    const home = await open(browser, base + '/#moment', 390);
    assert.match(await home.innerText('#moment'), /joint attention/);
    assert.match(await home.textContent('.site-footer__cat'), /one more cat/);
    await home.context().close();
    console.log('Passed the way back to joint attention');
  } finally { await browser.close(); server.close(); }
})().catch(error => { console.error(error); server.close(); process.exitCode = 1; });
