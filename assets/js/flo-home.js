/* The front page. Two things here need a script: the doorframe, where picking an age shows what you
   might see then, and the questions, where one answer opens at a time. Without this script the page
   lists every age and every answer. Which age or question is picked is never stored or sent. */
(() => {
  const get = q => document.querySelector(q);
  const all = q => [...document.querySelectorAll(q)];

  // The doorframe. Picking an age pencils today's date beside it, the way a family would.
  const frame=get('.pick'), marks=all('[data-mark]'), ages=all('[data-for]');
  const penciled=document.createElement('i');
  penciled.className='penciled';
  penciled.setAttribute('aria-hidden','true');
  penciled.dataset.date=new Date().toLocaleDateString('en-US',{month:'short',day:'numeric'});
  ages.forEach(a=>a.hidden=true);
  marks.forEach(b=>b.addEventListener('click',()=>{
    const mark=+b.dataset.mark;
    if(!b.contains(penciled))b.append(penciled);
    marks.forEach(m=>m.setAttribute('aria-pressed',String(m===b)));
    frame.dataset.year=mark;
    get('.pick-wait').hidden=true;
    ages.forEach(a=>a.hidden=+a.dataset.for!==Math.min(mark,ages.length-1));
  }));

  // Each question is a heading with its answer below it. Here the heading becomes a button and one
  // answer stays open.
  const questions=all('[data-toggle]').map(head=>{
    const button=document.createElement('button');
    button.type='button';
    button.className='toggle';
    button.dataset.toggle='q';
    button.setAttribute('aria-controls',head.dataset.panel);
    button.append(...head.childNodes);
    head.replaceWith(button);
    return button;
  });
  const panel=b=>document.getElementById(b.getAttribute('aria-controls'));
  const phone=matchMedia('(max-width:800px)');
  const open=chosen=>questions.forEach(b=>{
    const on=b===chosen;
    b.setAttribute('aria-expanded',on);
    panel(b).classList.toggle('is-open',on);
  });
  questions.forEach(b=>b.addEventListener('click',()=>{
    const before=b.getBoundingClientRect().top;
    // On a phone the questions are a list to choose from, so a second tap closes an answer again.
    open(phone.matches && b.getAttribute('aria-expanded')==='true' ? null : b);
    // On a phone the last answer closes above the new one. Keep the tapped question in place.
    const moved=b.getBoundingClientRect().top-before;
    if(moved)window.scrollBy({top:moved,behavior:'instant'});
  }));
  const first=()=>questions.find(b=>panel(b).classList.contains('is-open'))||questions[0];
  // Every question shows on a phone before any answer opens. A wider screen always has one beside the list.
  open(phone.matches ? null : first());
  phone.addEventListener('change',()=>{if(!phone.matches)open(first())});

  // One thing to watch for, a different one each day of the week.
  all('#today article').forEach((n,day)=>n.hidden=day!==new Date().getDay());

  // If a picture fails, hide the labels drawn over it so its description can be read.
  const noArt=img=>{const over=img.parentElement;if(over.matches('.note,.painting,.sketch'))over.classList.add('no-art')};
  all('main img').forEach(img=>{
    if(img.complete&&!img.naturalWidth&&img.currentSrc)noArt(img);
    img.addEventListener('error',()=>noArt(img));
  });
  document.documentElement.classList.add('ready');
})();
