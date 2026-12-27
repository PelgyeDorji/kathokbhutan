(() => {
  const $ = s => document.querySelector(s), $$ = s => [...document.querySelectorAll(s)];
  const clamp = (v, a = 0, b = 1) => Math.min(b, Math.max(a, v));
  const ease = t => t < .5 ? 4 * t ** 3 : 1 - (-2 * t + 2) ** 3 / 2;
  const reduced = matchMedia('(prefers-reduced-motion: reduce)').matches;
  const root = document.documentElement, head = $('#head'), hero = $('#top');

  /* smooth scrolling */
  const lenis = !reduced && window.Lenis ? new Lenis({ lerp: .09 }) : null;
  if (lenis) { const raf = t => { lenis.raf(t); requestAnimationFrame(raf); }; requestAnimationFrame(raf); }
  const go = el => {
    const y = el === hero ? 0 : el.getBoundingClientRect().top + scrollY - (el.id === 'main' || el.classList.contains('ex') ? 0 : 70);
    lenis ? lenis.scrollTo(y, { duration: 1.4 }) : scrollTo(0, y);
  };

  /* loading screen: the logo fills in as the fonts and hero photos arrive */
  const loader = $('#loader');
  if (loader) {
    if (lenis) lenis.stop();
    const jobs = [...$$('#heroSlides img').map(i => i.complete ? 1 : new Promise(r => { i.onload = i.onerror = r; })), document.fonts.ready];
    let done = 0, shown = 0, over = false;
    const t0 = performance.now(); let prev = t0;
    jobs.forEach(j => Promise.resolve(j).then(() => done++));
    const finish = () => {
      if (over) return;
      over = true;
      root.classList.remove('loading');
      if (lenis && !root.classList.contains('menu-open')) lenis.start();
      setTimeout(() => { loader.hidden = true; }, 1300);
    };
    const tick = now => {
      const t = now - t0, goal = t > 6000 ? 1 : Math.min(done / jobs.length, t / 1500);
      shown += (goal - shown) * (1 - Math.exp(-(now - prev) / 130)); prev = now;
      if (goal === 1 && shown > .995) shown = 1;
      $('#loaderFill').style.clipPath = `inset(0 ${(1 - shown) * 100}% 0 0)`;
      $('#loaderLine').style.transform = `scaleX(${shown})`;
      shown < 1 ? requestAnimationFrame(tick) : setTimeout(finish, 250);
    };
    requestAnimationFrame(tick);
    setTimeout(finish, 8000);
  }

  /* small arrow: straight back to the top */
  const up = $('#up');
  up.addEventListener('click', () => { lenis ? lenis.scrollTo(0, { duration: .8 }) : scrollTo(0, 0); up.blur(); });

  /* mobile menu */
  const burger = $('#burger'), menu = $('#menu');
  const setMenu = open => {
    root.classList.toggle('menu-open', open);
    burger.setAttribute('aria-expanded', open);
    burger.setAttribute('aria-label', open ? 'Close menu' : 'Open menu');
    menu.inert = !open; $('#main').inert = open; $('.foot').inert = open;
    document.body.style.overflow = open ? 'hidden' : '';
    if (lenis) open ? lenis.stop() : lenis.start();
  };
  burger.addEventListener('click', () => setMenu(!root.classList.contains('menu-open')));
  addEventListener('keydown', e => { if (e.key === 'Escape' && root.classList.contains('menu-open')) { setMenu(false); burger.focus(); } });
  matchMedia('(min-width:1181px)').addEventListener('change', e => e.matches && setMenu(false));
  document.addEventListener('click', e => {
    const a = e.target.closest('a[href^="#"]'); if (!a) return;
    const el = document.getElementById(a.hash.slice(1)); if (!el) return;
    e.preventDefault(); if (root.classList.contains('menu-open')) setMenu(false);
    history.pushState(null, '', a.hash); go(el);
    if (a.className === 'skip') { el.tabIndex = -1; el.focus({ preventScroll: true }); }
  });

  /* dropdown menus: open on hover, click or keyboard */
  const items = $$('.nav__item');
  const setDrop = (it, on) => { it.classList.toggle('open', on); it.firstElementChild.setAttribute('aria-expanded', on); };
  const hover = matchMedia('(hover:hover)').matches;
  items.forEach(it => {
    const b = it.firstElementChild;
    if (hover) { it.addEventListener('mouseenter', () => setDrop(it, true)); it.addEventListener('mouseleave', () => setDrop(it, false)); }
    b.addEventListener('click', e => { const on = hover && e.detail ? true : !it.classList.contains('open'); items.forEach(o => setDrop(o, o === it && on)); });
    it.addEventListener('focusout', e => { if (!it.contains(e.relatedTarget)) setDrop(it, false); });
    it.addEventListener('keydown', e => { if (e.key === 'Escape') { setDrop(it, false); b.focus(); } });
  });
  document.addEventListener('click', e => { if (!e.target.closest('.nav__item')) items.forEach(o => setDrop(o, false)); });

  const cap = $('#heroCap');
  if (hero) {
  /* hero slideshow */
  const slides = $$('#heroSlides img'), pause = $('#heroPause');
  let cur = 0, timer = null;
  const dots = slides.map((s, i) => {
    const b = document.createElement('button'); b.setAttribute('aria-label', `Photo ${i + 1}: ${s.dataset.cap}`);
    b.onclick = () => { show(i); if (timer) play(true); }; $('#heroDots').append(b); return b;
  });
  function show(i) {
    cur = i; slides.forEach((s, n) => { s.classList.toggle('on', n === i); s.setAttribute('aria-hidden', n !== i); });
    dots.forEach((d, n) => d.classList.toggle('on', n === i)); cap.textContent = slides[i].dataset.cap;
  }
  function play(on) {
    clearInterval(timer); timer = on ? setInterval(() => !document.hidden && show((cur + 1) % slides.length), 5000) : null;
    pause.textContent = on ? 'Pause photos' : 'Play photos'; pause.setAttribute('aria-pressed', !on);
  }
  pause.onclick = () => play(!timer);
  show(0); play(!reduced);

  }

  /* split statement into words */
  $$('[data-words]').forEach(p => {
    const words = p.textContent.trim().split(/\s+/); p.textContent = '';
    words.forEach(w => { const s = document.createElement('span'); s.className = 'w'; s.textContent = w; p.append(s, ' '); });
  });
  const statement = $('[data-words]'), words = $$('.w');
  const scene = $('#scene'), short = !!scene && scene.classList.contains('scene--short'), sceneMedia = $('.scene__media'), scenePic = $('.scene__pic'), sceneName = $$('.scene__name span');

  /* scroll scenes */
  const media = $('#heroMedia'), slidesBox = $('#heroSlides'), content = $('#heroContent'), bar = $('#heroBar');
  const hw = $$('.hw'), reel = $('#reel'), reelMedia = $('#reelMedia'), py = $$('[data-py]');
  // lists and grids on inner pages come in from the right too, each item a little after the one before it
  [['.more h2', 1], ['.files a', 4], ['.posts > a', 1], ['.items > a', 4], ['.gal figure', 3], ['.media2 iframe', 2], ['.lgrid .lin', 5], ['.ex-nav a', 3], ['.ex__cap > *', 2]]
    .forEach(([q, n]) => $$('.inner ' + q.replace(/, /g, ', .inner ')).forEach((el, i) => { el.dataset.slide = 40 + i % n * 12; if (q[1] === 'e' && q.includes('cap')) el.dataset.within = .22; }));
  // home page: the same entrance from the right. Each group is [what moves, how many side by side]
  if (hero && !reduced) [['.about .label', 1, 30], ['.about .statement', 1, 55], ['.about .btn', 1, 40], ['.rin__img', 1, 45], ['.rin__txt > *', 4, 60], ['.assert .sec-head > *', 2, 45], ['.acc details', 3, 50], ['.places__title', 1, 40], ['.exp__item', 2, 50], ['.panel', 3, 45], ['.lineage .sec-head h2', 1, 40], ['.rail', 1, 70], ['.support h2', 1, 45], ['.support__btns', 1, 60], ['.support__img', 1, 75], ['.news .sec-head > *', 2, 40], ['.posts > a', 4, 40]]
    .forEach(([q, n, from]) => $$(q).forEach((el, i) => { el.removeAttribute('data-reveal'); el.dataset.slide = from + i % n * 12; }));
  $$('.panels').forEach(el => el.removeAttribute('data-reveal'));
  const sliders = $$('[data-slide]');
  let last = scrollY;
  const progress = el => { const t = el.offsetHeight - innerHeight; return t > 0 ? clamp(-el.getBoundingClientRect().top / t) : 0; };
  function update() {
    const left = root.scrollHeight - innerHeight - scrollY, end = clamp(left / (innerHeight * .25)); // 0 at the very bottom, so nothing stays half-way in
    const H = innerHeight, mob = innerWidth <= 860, y = scrollY, hp = hero ? progress(hero) : 1;
    if (!reduced && hero) {
      const s = ease(clamp(hp / .62)), ix = (mob ? 6 : 25) * s, iy = (mob ? 30 : 27) * s;
      media.style.clipPath = `inset(${iy}% ${ix}% round ${4 * s}px)`;
      slidesBox.style.transform = `scale(${1.1 - .1 * s})`;
      content.style.opacity = 1 - clamp(hp / .22); content.style.transform = `translateY(${-hp * 120}px)`;
      bar.style.opacity = 1 - clamp(hp / .12); bar.style.visibility = hp > .12 ? 'hidden' : '';
      const w1 = ease(clamp((hp - .28) / .38)), w2 = ease(clamp((hp - .38) / .38));
      [[w1, -45], [w1, 45], [w2, -45], [w2, 45]].forEach(([w, d], i) => { hw[i].style.opacity = w; hw[i].style.transform = `translateX(${(1 - w) * d}vw)`; });
      cap.style.opacity = clamp((hp - .55) / .2);
      if (reel) {
        const r = 1 - ease(clamp((H - reel.getBoundingClientRect().top) / (H * 1.7)));
        reelMedia.style.clipPath = `inset(${r * 12}% 0 ${r * 12}% ${r * 60}% round ${r * 6}px)`;
      }
    }
    if (!reduced && statement) {
      const sr = statement.getBoundingClientRect(), k = clamp((H * .85 - sr.top) / (sr.height + H * .3)) * words.length + (1 - end) * words.length;
      words.forEach((w, i) => w.classList.toggle('on', i < k));
    }
    if (!reduced && scene) {
      const top = scene.getBoundingClientRect().top, wrap = $('.phead'), side = wrap.getBoundingClientRect().left + parseFloat(getComputedStyle(wrap).paddingLeft);
      const grow = ease(clamp(1 - top / Math.max(1, scene.offsetTop))), p = short ? clamp((scene.offsetTop * .6 - top) / (scene.offsetHeight * .75)) : progress(scene);
      sceneMedia.style.clipPath = `inset(0 ${side * (1 - grow)}px round ${4 * (1 - grow)}px)`;
      sceneMedia.style.setProperty('--under', `${clamp(scene.offsetTop + sceneMedia.offsetHeight - H, 0, H * .5) * (1 - grow)}px`);
      scenePic.style.transform = `scale(${1.14 - .14 * p})`;
      sceneMedia.style.setProperty('--shade', .9 * (1 - clamp((p - .2) / .5)));
      sceneName.forEach((s, i) => { const w = ease(clamp((p - .1 - i * .08) / .7)); s.style.opacity = 1 - clamp((w - .45) / .5); s.style.transform = `translateX(${w * (i ? 90 : -90)}vw)`; });
    }
    if (!reduced) {
      sliders.forEach(el => { const w = (1 - clamp((H - el.getBoundingClientRect().top) / (H * (el.dataset.within || .5)))) * end; el.style.transform = w ? `translateX(${(w * w * el.dataset.slide).toFixed(2)}vw)` : ''; el.style.opacity = 1 - w * .8; });
      py.forEach(el => { const b = el.parentElement.getBoundingClientRect(); el.style.transform = `translateY(${clamp((b.top + b.height / 2 - H / 2) / H, -1, 1) * +el.dataset.py}%)`; });
    }
    up.classList.toggle('show', y > H * .6);
    head.classList.toggle('over-hero', !!hero && (reduced ? y < H - 80 : hp < .2));
    if (Math.abs(y - last) > 4) { const away = y > last && y > H * .4; head.classList.toggle('away', away); if (away) items.forEach(i => setDrop(i, false)); last = y; }
  }
  let queued = false;
  const queue = () => { if (!queued) { queued = true; requestAnimationFrame(() => { queued = false; update(); }); } };
  addEventListener('scroll', queue, { passive: true }); addEventListener('resize', queue); update();
  head.addEventListener('focusin', () => head.classList.remove('away'));

  /* going to another page: a curtain closes first, then the new page opens from behind it */
  const PAGE = /^[\w-]+\.html(#.*)?$/;
  if (!reduced) {
    document.addEventListener('click', e => {
      const a = e.target.closest('a[href]');
      if (!a || e.defaultPrevented || e.button || e.ctrlKey || e.metaKey || e.shiftKey || e.altKey || !PAGE.test(a.getAttribute('href')) || a.pathname === location.pathname) return;
      e.preventDefault(); if (lenis) lenis.stop();
      const c = document.createElement('div'); c.className = 'curtain curtain--in'; document.body.append(c);
      setTimeout(() => { location.href = a.href; }, 560);
    });
    addEventListener('pageshow', e => { if (e.persisted) { $$('.curtain').forEach(c => c.remove()); if (lenis && !root.classList.contains('menu-open')) lenis.start(); } });
  }

  /* reveal */
  const io = new IntersectionObserver(es => es.forEach(e => { if (e.isIntersecting) { e.target.classList.add('in'); io.unobserve(e.target); } }), { rootMargin: '0px 0px -8% 0px' });
  $$('[data-reveal]').forEach(el => io.observe(el));

  /* monastery panels: hover or keyboard focus expands; on touch the first tap expands, the second opens the page */
  const panels = $$('.panel');
  const expand = p => panels.forEach(o => o.classList.toggle('on', o === p));
  panels.forEach(p => {
    let openBefore = true;
    p.addEventListener('pointerenter', e => { if (e.pointerType === 'mouse') expand(p); });
    p.addEventListener('pointerdown', e => { openBefore = e.pointerType === 'mouse' || p.classList.contains('on'); });
    p.addEventListener('focus', () => { if (p.matches(':focus-visible')) expand(p); });
    p.addEventListener('click', e => { if (!openBefore) { e.preventDefault(); expand(p); openBefore = true; } });
  });

  /* lineage rail */
  if ($('#rail')) {
  const rail = $('#rail'), prev = $('#prev'), next = $('#next');
  const step = d => rail.scrollBy({ left: d * (rail.children[1].offsetLeft - rail.children[0].offsetLeft), behavior: reduced ? 'auto' : 'smooth' });
  prev.onclick = () => step(-1); next.onclick = () => step(1);
  const ends = () => { prev.disabled = rail.scrollLeft < 4; next.disabled = rail.scrollLeft > rail.scrollWidth - rail.clientWidth - 4; };
  rail.addEventListener('scroll', ends, { passive: true }); addEventListener('resize', ends); ends();
  let down = false, sx = 0, sl = 0, moved = false;
  rail.addEventListener('dragstart', e => e.preventDefault());
  rail.addEventListener('pointerdown', e => { if (e.pointerType === 'mouse' && e.button === 0) { down = true; moved = false; sx = e.clientX; sl = rail.scrollLeft; } });
  addEventListener('pointermove', e => { if (!down) return; const dx = e.clientX - sx; if (Math.abs(dx) > 6) { moved = true; rail.classList.add('drag'); } if (moved) rail.scrollLeft = sl - dx; });
  addEventListener('pointerup', () => { down = false; setTimeout(() => rail.classList.remove('drag')); });
  rail.addEventListener('click', e => { if (moved) { e.preventDefault(); moved = false; } }, true);

  }

  /* press a picture to enlarge it; press again for a closer look */
  const zooms = $$('.zoom');
  if (zooms.length && window.HTMLDialogElement) {
    const box = document.createElement('dialog'); box.className = 'box';
    box.innerHTML = '<button class="box__close" type="button">Close</button><div class="box__view" data-lenis-prevent><img alt=""></div>';
    document.body.append(box);
    const view = box.querySelector('.box__view'), pic = box.querySelector('img');
    zooms.forEach(a => a.addEventListener('click', e => {
      if (e.ctrlKey || e.metaKey || e.shiftKey) return;
      e.preventDefault(); const alt = a.querySelector('img').alt;
      pic.src = a.getAttribute('href'); pic.alt = alt; box.setAttribute('aria-label', alt); box.classList.remove('big');
      document.body.style.overflow = 'hidden'; if (lenis) lenis.stop(); box.showModal();
    }));
    pic.addEventListener('click', e => {
      const r = pic.getBoundingClientRect(), fx = (e.clientX - r.left) / r.width, fy = (e.clientY - r.top) / r.height;
      if (box.classList.toggle('big')) { view.scrollLeft = pic.offsetLeft + fx * pic.offsetWidth - view.clientWidth / 2; view.scrollTop = pic.offsetTop + fy * pic.offsetHeight - view.clientHeight / 2; }
    });
    view.addEventListener('click', e => { if (e.target === view) box.close(); });
    box.querySelector('.box__close').addEventListener('click', () => box.close());
    box.addEventListener('close', () => { document.body.style.overflow = ''; if (lenis) lenis.start(); });
  }

  /* contact form: hands the message to the visitor's email app */
  $$('.form').forEach(f => f.addEventListener('submit', e => {
    e.preventDefault(); const d = new FormData(e.target);
    location.href = `mailto:kathokweb@gmail.com?subject=${encodeURIComponent(d.get('subject'))}&body=${encodeURIComponent(`${d.get('message')}\n\n${d.get('name')}\n${d.get('email')}`)}`;
  }));
})();
