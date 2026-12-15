(() => {
  const get = q => document.querySelector(q);
  const scene=get('#moment');
  const all = q => [...document.querySelectorAll(q)];
  const chapter=get('#discover'), pages=all('#stories article'), notes=all('#today article');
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
  function magic(open) {
    const selected=get('[data-case]:not([hidden])');
    const button=selected.querySelector('button.try');
    button.setAttribute('aria-expanded',String(open));
    selected.querySelector('.idea').hidden=!open;
    all('[data-effect]').forEach(n=>{
      n.toggleAttribute('hidden',!open || +n.dataset.effect!==object*3+age);
    });
    get('.map').classList.toggle('alive',open);
    if(open && window.matchMedia('(max-width: 800px)').matches){
      const mapTop=get('.map').getBoundingClientRect().top;
      const needed=selected.getBoundingClientRect().bottom-window.innerHeight+16;
      // Keep the handwritten response on the picture in view while the note opens.
      if(mapTop<0 || needed>0){
        const shift=Math.min(mapTop-10,Math.max(0,needed));
        window.scrollBy({top:shift,behavior:'instant'});
      }
    }
  }
  function roomChange(){
    all('[data-age]').forEach(b=>b.setAttribute('aria-pressed',+b.dataset.age===age));
    all('[data-obj]').forEach(b=>b.setAttribute('aria-pressed',+b.dataset.obj===object));
    all('[data-case]').forEach(n=>n.hidden=n.dataset.case!==String(object)+String(age));
    magic(false);
  }
  all('[data-age]').forEach(b=>b.addEventListener('click',()=>{age=+b.dataset.age;roomChange()}));
  all('[data-obj]').forEach(b=>b.addEventListener('click',()=>{if(object===+b.dataset.obj){
      magic(get('[data-case]:not([hidden]) .try').getAttribute('aria-expanded')!=='true');
    }else{object=+b.dataset.obj;roomChange()}}));
  all('.try').forEach(b=>b.addEventListener('click',()=>magic(b.getAttribute('aria-expanded')!=='true')));
  function display(key,focus=true) {
    const page=pages.find(p=>p.id===key);
    if(page) story=page.id;
    const home=key==='top';
    const section=page?'stories':key;
    scene.hidden=!home;
    chapter.hidden=home;
    ['stories','room','today'].forEach(id=>get('#'+id).hidden=id!==section);
    if (page) {
      pages.forEach(p=>p.hidden=p!==page);
      all('[data-story]').forEach(b=>cur(b,story.slice(0,-1)===b.dataset.story));
    }
    all('.chapters [data-open]').forEach(b=>cur(b,b.dataset.open===section));
    all('#discover details').forEach(d=>d.open=false);

    if (focus) {
      const heading = home ? get('h1') : section==='room' ? get('#room h2') : get('#'+section+' article:not([hidden]) h2');
      heading.focus({preventScroll:true});
      window.scrollTo({top:0,behavior:'instant'});
    }
  }
  function route(hash,focus=true) {
    if(['room','stories','today','top'].includes(hash)||pages.some(p=>p.id===hash)) {
      display(hash==='stories'?story:hash,focus);
    }else if(!hash) display('top',focus);
  }
  function go(key) {
    if(key==='stories') key=story;
    if(location.hash!=='#'+key) {
      try{history.pushState(null,'','#'+key)}catch(e){location.hash=key}
    }
    syncFeature(key,false);
    route(key);
  }
  all('[data-open]').forEach(b=>b.addEventListener('click',e=>{
    if(b.tagName==='A' && (e.ctrlKey||e.metaKey||e.shiftKey||e.altKey))return;
    e.preventDefault();
    go(b.dataset.open||'top');
  }));
  // A room stage suggests a lesson without inferring the child's exact age.
  const years=all('[data-year-choice]'),topics=all('[data-three]');
  // The room can suggest a stage until the visitor chooses a specific lesson.
  // Keep this preference only in memory while this page remains open.
  let chosenYear=null, chosenStage=null;
  function pick(stage,year){
    chosenYear=year;
    chosenStage=stage;
    lesson(stage,year);
  }
  function lesson(stage,year=null){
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
  all('[data-age]').forEach(b=>b.addEventListener('click',()=>{if(chosenYear===null)lesson(+b.dataset.age)}));
  lesson(age);

  // Expose their original URLs even when the rest of the page is collapsed.
  const features=all('[data-feature]');
  function syncFeature(id,focus){
    const target=document.getElementById(id);
    const match=target?.closest('[data-feature]');
    for(const panel of features)panel.hidden=match!==panel;
    if(!match)return;
    if(focus)match.focus({preventScroll:true});
    requestAnimationFrame(()=>target.scrollIntoView({block:'start',behavior:'instant'}));
  }
  const navigate=(focus=true)=>{
    const fragment=location.hash.slice(1);
    const id=fragment==='class-picker'?'lessons':fragment;
    syncFeature(id,focus);
    route(id,focus);
    if(['lessons','about','families','main','classes','class-finder'].includes(id)){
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
    const active=e.target.closest('[data-feature]');
    if(active)active.querySelector('.close-feature a')?.click();
    else if(!chapter.hidden && chapter.contains(e.target))go('top');
  });
  roomChange();
  datePage();
  document.documentElement.classList.add('ready');
  // Direct links and reloads need the same focus target as in-page navigation.
  navigate(Boolean(location.hash));
  // A reload can restore the scroll offset of a taller story above the sampler.
  // Realign lesson bookmarks once the browser has restored that old position.
  const initialHash = location.hash;
  if (['#classes', '#class-finder', '#class-picker', '#lessons'].includes(initialHash)) {
    window.addEventListener('pageshow', () => requestAnimationFrame(() => {
      if (location.hash === initialHash && document.activeElement === get('#lessons')) {
        get('#lessons').scrollIntoView({block:'start', behavior:'instant'});
      }
    }), {once:true});
  }
})();
