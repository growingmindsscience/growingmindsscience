/* Lessons a parent can do in about a minute. Nothing here is stored or sent. */
(() => {
  const still = matchMedia('(prefers-reduced-motion: reduce)');
  const all = (s, r) => [...r.querySelectorAll(s)];

  /* Shared: one card on at a time, a way back, and ticks that show how much is left. */
  function deck(root, cards, {steps, onShow}) {
    const back = root.querySelector('.moment__back'), ticks = all('.moment__ticks i', root);
    const trail = []; let on = null;
    function show(card, {from, focus = true, back: returning = false} = {}) {
      if (card === on) return;
      const old = on, scene = card.querySelector('.scene');
      const same = old && scene && old.querySelector('.scene img')?.getAttribute('src') === scene.querySelector('img').getAttribute('src');
      cards.forEach(c => c.classList.remove('is-leaving', 'is-painting'));
      if (old) old.classList.remove('is-on');
      if (old && scene && !same && !still.matches) {
        scene.style.setProperty('--w', scene.offsetWidth + 'px');
        if (from) { scene.style.setProperty('--bx', from[0]); scene.style.setProperty('--by', from[1]); }
        old.classList.add('is-leaving'); card.classList.add('is-painting');
        scene.addEventListener('animationend', e => {
          if (e.target === scene) { old.classList.remove('is-leaving'); card.classList.remove('is-painting'); }
        }, {once: true});
      }
      if (old && !returning) trail.push(old);
      card.classList.add('is-on'); on = card;
      const step = +card.dataset.step;
      ticks.forEach((t, i) => t.classList.toggle('is-done', i < step));
      back.hidden = !trail.length;
      onShow?.(card);
      if (focus) {
        card.focus({preventScroll: true});
        /* on a short screen, bring the whole card into view, and stop at the same place every time */
        const low = [...card.querySelectorAll('.act')].pop().getBoundingClientRect().bottom + 16 - innerHeight;
        const room = root.querySelector('.moment__bar').getBoundingClientRect().top - (document.querySelector('.site-header, header')?.offsetHeight || 0);
        if (low > 0 && room > 0) scrollBy({top: room, behavior: still.matches ? 'auto' : 'smooth'});
      }
    }
    cards.forEach(c => { c.tabIndex = -1; c.setAttribute('role', 'group'); c.setAttribute('aria-label', `Step ${c.dataset.step} of ${steps}. ${c.querySelector('.line').textContent}`); });
    back.addEventListener('click', () => { const to = trail.pop(); if (to) show(to, {back: true}); });
    return {show, restart(first) { trail.length = 0; show(first, {back: true}); }};
  }

  /* Play the moment */
  all('[data-moment="story"]', document).forEach(root => {
    const cards = all('.card', root), by = id => cards.find(c => c.dataset.card === id);
    const d = deck(root, cards, {steps: 6});
    root.addEventListener('click', e => {
      const b = e.target.closest('button[data-to]'); if (!b) return;
      const from = (b.dataset.from || '50 45').split(' ').map(Number);
      if (b.dataset.to === 'start') d.restart(by('start')); else d.show(by(b.dataset.to), {from});
    });
    d.show(by('start'), {focus: false}); root.dataset.ready = '1';
    /* the remaining scenes load quietly so no card waits for its picture */
    addEventListener('load', () => all('.scene img', root).forEach(i => { i.loading = 'eager'; }), {once: true});
  });

  /* Feel it yourself */
  all('[data-moment="count"]', document).forEach(root => {
    const tray = root.querySelector('.tray'), blocks = all('.block', tray), cards = all('.card', root);
    const by = id => cards.find(c => c.dataset.card === id);
    const letters = 'ABCDEFGHIJ', words = ['one', 'two', 'three', 'four', 'five', 'six', 'seven'];
    let given = [], mode = 'three';
    const loose = i => [1 + (i % 5) * 20.2, 1 + Math.floor(i / 5) * 20.5];
    function spot(n) { /* rows of five, centred on the mat */
      const row = Math.floor(n / 5), inRow = Math.min(5, given.length - row * 5), rows = Math.ceil(given.length / 5);
      return [50 + (n % 5 - (inRow - 1) / 2) * 18 - 8.75, (rows > 1 ? 47.5 + row * 20.5 : 56)];
    }
    function draw(labels = []) {
      blocks.forEach((b, i) => {
        const n = given.indexOf(b), [x, y] = n < 0 ? loose(i) : spot(n);
        b.style.setProperty('--x', x); b.style.setProperty('--y', y); b.style.setProperty('--n', Math.max(0, n));
        b.style.setProperty('--turn', (n < 0 ? (i * 37 % 9 - 4) : (i * 53 % 5 - 2)) + 'deg');
        b.setAttribute('aria-pressed', String(n >= 0));
        b.querySelector('b').textContent = n >= 0 && labels[n] || '';
      });
      tray.classList.toggle('has-some', given.length > 0);
    }
    function lock(on) { tray.classList.toggle('is-done', on); blocks.forEach(b => { b.disabled = on; }); }
    const tell = (card, text) => { card.querySelector('.answer').textContent = text; };
    const d = deck(root, cards, {steps: 5, onShow(card) {
      const id = card.dataset.card;
      cards.forEach(c => c.querySelector('.answer') && tell(c, ''));
      if (id === 'three') { mode = 'three'; given = []; lock(false); draw(); }
      if (id === 'letter') { mode = 'letter'; given = []; lock(false); draw(); }
      if (id === 'felt' || id === 'child') { given = given.length === 7 ? given : blocks.slice(0, 7); lock(true); draw(id === 'felt' ? [...letters] : words); }
      if (id === 'home') { given = given.slice(0, 3); lock(true); draw(words); }
    }});
    blocks.forEach(b => b.addEventListener('click', () => {
      given = given.includes(b) ? given.filter(x => x !== b) : [...given, b]; draw();
      cards.forEach(c => c.querySelector('.answer') && tell(c, ''));
    }));
    root.addEventListener('click', e => {
      const b = e.target.closest('button[data-to],button[data-check]'); if (!b) return;
      if (b.dataset.to) { if (b.dataset.to === 'three') d.restart(by('three')); else d.show(by(b.dataset.to)); return; }
      const card = b.closest('.card'), n = given.length;
      if (mode === 'three') {
        if (n === 3) d.show(by('letter'));
        else tell(card, n ? `That’s ${n}. ${n < 3 ? (n < 2 ? 'Two more.' : 'One more.') : 'Tap one to take it back.'}` : 'Tap a block to put it on the mat.');
      } else if (n === 7) d.show(by('felt'));
      else tell(card, n ? `That’s ${letters[n - 1]}. G is ${n < 7 ? 'more' : 'fewer'}.` : 'Tap a block to put it on the mat.');
    });
    d.show(by('three'), {focus: false});
    root.dataset.ready = '1';
  });
})();
