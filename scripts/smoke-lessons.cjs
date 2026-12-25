/* Browser checks for the two lessons a parent can play:
   lens/leaving-the-playground and articles/counting-ladder.
   Run from the repo root: node scripts/smoke-lessons.cjs (Chromium from CHROMIUM_PATH, or an installed Chrome)
   Serves the repo itself on a spare local port and blocks every other address. */
const {chromium}=require('playwright-core');const http=require('node:http'),fs=require('node:fs'),path=require('node:path');
const ROOT=path.resolve(__dirname,'..');const TYPE={'.html':'text/html','.css':'text/css','.js':'text/javascript','.svg':'image/svg+xml','.webp':'image/webp','.woff2':'font/woff2','.json':'application/json','.png':'image/png','.jpg':'image/jpeg','.jpeg':'image/jpeg'};
const server=http.createServer((q,r)=>{let f=path.join(ROOT,decodeURIComponent(new URL(q.url,'http://x').pathname));if(!f.startsWith(ROOT)){r.writeHead(403);return r.end()}if(f.endsWith(path.sep))f+='index.html';if(!fs.existsSync(f)&&fs.existsSync(f+'.html'))f+='.html';if(!fs.existsSync(f)||fs.statSync(f).isDirectory()){r.writeHead(404);return r.end()}r.writeHead(200,{'content-type':TYPE[path.extname(f)]||'application/octet-stream'});fs.createReadStream(f).pipe(r)});
let bad=0,n=0;const ok=(name,c,x='')=>{n++;if(!c)bad++;console.log(c?'PASS':'FAIL',name,c?'':x)};
(async()=>{await new Promise(r=>server.listen(0,'127.0.0.1',r));const B='http://127.0.0.1:'+server.address().port;const exe=process.env.CHROMIUM_PATH;const b=await chromium.launch(exe?{executablePath:exe,args:['--no-sandbox']}:{channel:'chrome'});
 const mk=async(w,h,o={})=>{const c=await b.newContext({viewport:{width:w,height:h},reducedMotion:'reduce',...o.context});const p=await c.newPage();p.setDefaultTimeout(6000);p.on('pageerror',e=>ok('no page error',false,e.message));await p.route('**/*',r=>{const u=new URL(r.request().url());return u.origin!==B||u.pathname.startsWith('/_vercel')||(o.block&&o.block.test(u.pathname))?r.abort():r.continue()});return p};
 const on=p=>p.evaluate(()=>document.querySelector('.card.is-on').dataset.card);
 const ring=p=>p.evaluate(()=>{const e=document.activeElement,s=getComputedStyle(e);return e.closest('.moment')&&e.matches('button,a')?s.outlineStyle!=='none'&&parseFloat(s.outlineWidth)>=2:true});
 for(const [w,h] of [[1440,900],[390,664],[320,568]]){
  let p=await mk(w,h);await p.goto(B+'/lens/leaving-the-playground');await p.waitForTimeout(700);let rings=true;
  const path=[];const press=async re=>{for(let i=0;i<14;i++){await p.keyboard.press('Tab');rings=rings&&await ring(p);const t=await p.evaluate(()=>document.activeElement.textContent);if(re.test(t)){await p.keyboard.press('Enter');await p.waitForTimeout(80);path.push(await on(p));return}}throw Error('never reached '+re)};
  await p.locator('#main').focus();await press(/Time to go/);const f1=await p.evaluate(()=>document.activeElement.getAttribute('aria-label'));
  await press(/Slide or swing/);await press(/other reply/);await press(/so hard/);await press(/cry/);await press(/Head home/);ok(`story by keyboard ${w}`,path.join()==='choose,last,two,why,cry,home',path.join());ok(`focus names the step ${w}`,/Step 2 of 6/.test(f1),f1);ok(`focus rings ${w}`,rings);
  // back retraces exactly
  const b0=[];for(let i=0;i<6;i++){await p.locator('.moment__back').click();b0.push(await on(p))}ok(`back retraces ${w}`,b0.join()==='cry,why,two,last,choose,start'&&await p.locator('.moment__back').isHidden(),b0.join());
  // every choice of size fits: nothing clipped, all buttons 44px, no sideways scroll
  for(const u of ['/lens/leaving-the-playground','/articles/counting-ladder']){await p.goto(B+u);await p.waitForTimeout(500);const r=await p.evaluate(()=>{const small=[],clip=[];document.querySelectorAll('.moment button,.moment a.act').forEach(e=>{const r=e.getBoundingClientRect();if(r.width&&(r.height<43.5||r.width<43.5))small.push(e.textContent.trim().slice(0,12)+Math.round(r.width)+'x'+Math.round(r.height))});document.querySelectorAll('.card').forEach(c=>{const g=c.parentNode.getBoundingClientRect(),r=c.getBoundingClientRect();if(r.right>innerWidth+1||[...c.querySelectorAll('.say,.mark')].some(s=>{const q=s.getBoundingClientRect();return q.left<0||q.right>innerWidth}))clip.push(c.dataset.card)});return{small,clip,over:document.documentElement.scrollWidth-innerWidth}});ok(`sizes ${w} ${u.slice(1,9)}`,!r.small.length&&!r.clip.length&&r.over<=0,JSON.stringify(r))}
  // counting by keyboard
  await p.locator('#main').focus();const blocks=p.locator('.block');for(const i of [0,1,2]){await blocks.nth(i).focus();await p.keyboard.press('Space')}
  await p.locator('.card.is-on .act').focus();await p.keyboard.press('Enter');await p.waitForTimeout(80);ok(`3 accepted ${w}`,await on(p)==='letter');
  await p.locator('.card.is-on .act').first().click();ok('nothing given is gentle',/Tap a block/.test(await p.locator('.card.is-on .answer').textContent()));
  for(let i=0;i<8;i++){await blocks.nth(i).focus();await p.keyboard.press('Space')}await p.locator('.card.is-on .act').first().click();ok('eight',(await p.locator('.card.is-on .answer').textContent())==='That’s H. G is fewer.',await p.locator('.card.is-on .answer').textContent());
  await blocks.nth(7).click({force:true});await p.locator('.card.is-on .act').first().click();ok(`G accepted ${w}`,await on(p)==='felt');const l=await p.locator('.block b').allTextContents();ok('letters A to G',l.join('')==='ABCDEFG',l.join(''));
  await p.locator('.moment__back').click();ok('back clears the mat',await on(p)==='letter'&&await p.locator('.block[aria-pressed=true]').count()===0);
  await p.locator('.card.is-on .act',{hasText:'Show me'}).click();ok('show me',(await p.locator('.block b').allTextContents()).join('')==='ABCDEFG');
  ok('nothing stored',await p.evaluate(()=>![...Object.keys(localStorage),...Object.keys(sessionStorage)].some(k=>/moment|count|block/i.test(k))));
  await p.locator('.card.is-on .act').click();await p.locator('.card.is-on .act').click();await p.locator('.card.is-on a.act').click();await p.waitForTimeout(700);ok('lesson link lands clear of the header',await p.evaluate(()=>{const t=document.querySelector('#lesson-heading').getBoundingClientRect().top;return t>60&&t<innerHeight*.6}),String(await p.evaluate(()=>Math.round(document.querySelector('#lesson-heading').getBoundingClientRect().top))));
  await p.close()}
 // without scripts, and when the lesson's own script never arrives, every card can still be read
 for(const [name,o] of [['scripts off',{context:{javaScriptEnabled:false}}],['script missing',{block:/moments\.js/}]]){const p=await mk(390,844,o);await p.goto(B+'/lens/leaving-the-playground');await p.waitForTimeout(400);ok('story reads with '+name,await p.locator('.card:visible').count()===7&&await p.locator('.moment button:visible').count()===0);
  await p.goto(B+'/articles/counting-ladder');await p.waitForTimeout(400);ok('counting reads with '+name,await p.getByText('hand someone G of them').isVisible()&&await p.locator('.tray:visible').count()===0);await p.close()}
 console.log(bad?`${bad} of ${n} FAILED`:`ALL ${n} PASSED`);await b.close();server.close();process.exit(bad?1:0)})().catch(e=>{console.error(e.message);process.exit(1)});
