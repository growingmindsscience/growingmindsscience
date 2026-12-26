(() => {
  const get = q => document.querySelector(q);
  const all = q => [...document.querySelectorAll(q)];
  const pages=all('#stories article'), notes=all('#today article');
  let today=new Date().getDay(), story='cat1', age=1, object=0;
  const cur = (button, active) => {
    if(active)button.setAttribute('aria-current','true');
    else button.removeAttribute('aria-current');
  };
  function datePage(){
    notes.forEach((n,j)=>n.hidden=j!==today);
  }
  get('#another').addEventListener('click',()=>{
    today=(today+1)%notes.length;
    datePage();
  });
  const follow = get('.start');
  function showResponse(shared) {
    get('.painting.first').hidden=shared;
    get('.painting.together').hidden=!shared;
    get('.explain p:first-child').hidden=shared;
    get('.explain p:last-child').hidden=!shared;
    follow.querySelector('.action-label').textContent=shared ? 'Back to the first picture' : 'What could I say back?';
  }
  follow.addEventListener('click',()=>showResponse(get('.painting.together').hidden));

  // Each question and each age is a heading with its answer below it. Here the heading becomes a
  // button and one answer stays open. Nothing about the choice is stored or sent.
  function disclosure(name){
    const heads=all(`[data-toggle="${name}"]`);
    const buttons=heads.map(head=>{
      const button=document.createElement('button');
      button.type='button';
      button.className='toggle';
      button.dataset.toggle=name;
      button.setAttribute('aria-controls',head.dataset.panel);
      button.append(...head.childNodes);
      head.replaceWith(button);
      return button;
    });
    const panel=b=>document.getElementById(b.getAttribute('aria-controls'));
    const phone=matchMedia('(max-width:800px)');
    const open=chosen=>buttons.forEach(b=>{
      const on=b===chosen;
      b.setAttribute('aria-expanded',on);
      panel(b).classList.toggle('is-open',on);
    });
    buttons.forEach(b=>b.addEventListener('click',()=>{
      const before=b.getBoundingClientRect().top;
      // On a phone the questions are a list to choose from, so a second tap closes an answer again.
      open(name==='q' && phone.matches && b.getAttribute('aria-expanded')==='true' ? null : b);
      // On a phone the last answer closes above the new one. Keep the tapped question in place.
      const moved=b.getBoundingClientRect().top-before;
      if(moved)window.scrollBy({top:moved,behavior:'instant'});
    }));
    const first=()=>buttons.find(b=>panel(b).classList.contains('is-open'))||buttons[0];
    if(name==='q'){
      // Every question shows on a phone before any answer opens. A wider screen always has one beside the list.
      open(phone.matches ? null : first());
      phone.addEventListener('change',()=>{if(!phone.matches)open(first())});
    }else open(first());
    return i=>open(buttons[Math.min(i,buttons.length-1)]);
  }
  disclosure('q');
  const showAge=disclosure('age');

  function roomChange(){
    all('[data-age]').forEach(b=>b.setAttribute('aria-pressed',+b.dataset.age===age));
    all('[data-obj]').forEach(b=>b.setAttribute('aria-pressed',+b.dataset.obj===object));
    all('[data-case]').forEach(n=>n.hidden=n.dataset.case!==String(object)+String(age));
    // Each stage button names the idea it will show for the selected object.
    all('[data-title]').forEach((t,stage)=>{t.textContent=get(`[data-case="${object}${stage}"] h3`).textContent.replace(/\.$/,'')});
  }
  all('[data-age]').forEach(b=>b.addEventListener('click',()=>{age=+b.dataset.age;roomChange()}));
  all('[data-obj]').forEach(b=>b.addEventListener('click',()=>{object=+b.dataset.obj;roomChange()}));

  function display(key,focus=true) {
    const page=pages.find(p=>p.id===key);
    if(page) story=page.id;
    pages.forEach(p=>p.hidden=p!==page);
    all('[data-story]').forEach(b=>cur(b,!!page && story.startsWith(b.dataset.story)));
    if(!focus)return;
    if(key==='top'){
      showResponse(false);
      get('h1').focus({preventScroll:true});
      window.scrollTo({top:0,behavior:'instant'});
      return;
    }
    const section=page || get('#'+key);
    section.querySelector(key==='today' ? 'article:not([hidden]) h2' : 'h2').focus({preventScroll:true});
    section.scrollIntoView({block:'start',behavior:'instant'});
  }
  function route(hash,focus=true) {
    if(['room','stories','today','top'].includes(hash)||pages.some(p=>p.id===hash)) {
      display(hash==='stories'?story:hash,focus);
    }else if(!hash) display(pages.some(p=>!p.hidden)?'today':'top',focus);
  }
  function go(key) {
    if(key==='stories') key=story;
    if(location.hash!=='#'+key) {
      try{
        // A story opens partway down the page. Remember how far down the screen the story buttons were, so
        // the browser's Back returns there, even after a reload has closed something above them.
        if(pages.every(p=>p.hidden))history.replaceState({at:get('[data-story]').getBoundingClientRect().top},'');
        history.pushState(null,'','#'+key);
      }catch(e){location.hash=key}
    }
    route(key);
  }
  all('[data-open]').forEach(b=>b.addEventListener('click',e=>{
    if(b.tagName==='A' && (e.ctrlKey||e.metaKey||e.shiftKey||e.altKey))return;
    e.preventDefault();
    go(b.dataset.open||'top');
  }));
  // A room stage suggests a lesson without inferring the child's exact age.
  const years=all('[data-year-choice]'),topics=all('[data-three]');
  // The room can suggest a stage until the visitor chooses a specific lesson or opens a class's
  // details. The lesson sits above the room, so closing those would also move the room under a tap.
  // Keep this preference only in memory while this page remains open.
  let chosenYear=null, chosenStage=null;
  // Picking an age pencils today's date on the doorframe, the way a family would.
  const penciled=document.createElement('i');
  penciled.className='penciled';
  penciled.setAttribute('aria-hidden','true');
  penciled.dataset.date=new Date().toLocaleDateString('en-US',{month:'short',day:'numeric'});
  function pick(stage,year){
    if(year!==chosenYear)years.find(b=>+b.dataset.yearChoice===year).append(penciled);
    chosenYear=year;
    chosenStage=stage;
    lesson(stage,year);
    get(`[data-lesson="${stage}"] .fits`).textContent=year ? `Free lesson for a ${year}-year-old` : 'Free lesson for a baby under 1';
    // The rest of the page starts at that age too. Both sections are further down, so nothing moves here.
    age=stage;
    roomChange();
    showAge(year);
  }
  function lesson(stage,year=null){
    get('.sampler').dataset.stage=stage;
    years.forEach(b=>b.setAttribute('aria-pressed',String(+b.dataset.yearChoice===year)));
    get('.at-three').hidden=year!==3;
    topics.forEach(b=>b.setAttribute('aria-pressed',String(+b.dataset.three===stage)));
    all('[data-lesson]').forEach(article=>{
      article.hidden=+article.dataset.lesson!==stage;
      if(article.hidden)article.querySelector('details').open=false;
    });
  }
  years.forEach(button=>button.addEventListener('click',()=>{
    const year=+button.dataset.yearChoice;
    const stage=year===3 && chosenYear===3 ? chosenStage
      : year===0 ? 0 : year<3 || (year===3 && age===1) ? 1 : 2;
    pick(stage,year);
  }));
  topics.forEach(b=>b.addEventListener('click',()=>pick(+b.dataset.three,3)));
  all('[data-age]').forEach(b=>b.addEventListener('click',()=>{if(chosenYear===null&&!get('.full-course[open]'))lesson(+b.dataset.age)}));
  lesson(age);

  const navigate=(focus=true)=>{
    const at=history.state?.at;
    if(typeof at==='number' && pages.some(p=>!p.hidden)){
      pages.forEach(p=>p.hidden=true);
      const stories=all('[data-story]');
      stories.forEach(b=>cur(b,false));
      stories.find(b=>story.startsWith(b.dataset.story)).focus({preventScroll:true});
      window.scrollBy({top:stories[0].getBoundingClientRect().top-at,behavior:'instant'});
      return;
    }
    const fragment=location.hash.slice(1);
    const id=fragment==='class-picker'?'lessons':fragment;
    route(id,focus);
    if(['lessons','about','families','main','classes','class-finder','questions','tools','ages','library','evidence','community'].includes(id)){
      const el=get('#'+(['class-finder','classes'].includes(id)?'lessons':id));
      if(focus)el.focus({preventScroll:true});
      el.scrollIntoView({block:'start',behavior:'instant'});
    }
  };
  // Reopening the current deep link does not fire hashchange.
  document.addEventListener('click',e=>{
    const a=e.target.closest('a[href^="#"]:not([data-open])');
    if(a && a.hash===location.hash && !e.defaultPrevented)navigate();
  });
  window.addEventListener('hashchange',()=>navigate());
  document.addEventListener('keydown',e=>{
    if(e.key!=='Escape'||e.target.closest('.site-header'))return;
    if(e.target.closest('#stories article'))go('today');
  });
  // If a picture fails, hide the labels drawn over it so its description can be read.
  const noArt=img=>{const over=img.parentElement;if(over.matches('.note,.map,.painting,.sketch'))over.classList.add('no-art')};
  all('main img').forEach(img=>{
    if(img.complete&&!img.naturalWidth&&img.currentSrc)noArt(img);
    img.addEventListener('error',()=>noArt(img));
  });

  roomChange();
  datePage();
  document.documentElement.classList.add('ready');
  // Direct links and reloads need the same focus target as in-page navigation.
  navigate(Boolean(location.hash));
  // A reload can restore an old scroll position after this has run.
  // Realign lesson bookmarks once the browser has done that.
  const initialHash = location.hash;
  if (['#classes', '#class-finder', '#class-picker', '#lessons'].includes(initialHash)) {
    window.addEventListener('pageshow', () => requestAnimationFrame(() => {
      if (location.hash === initialHash && document.activeElement === get('#lessons')) {
        get('#lessons').scrollIntoView({block:'start', behavior:'instant'});
      }
    }), {once:true});
  }
})();
