(() => {
  const $ = s => document.querySelector(s), $$ = s => [...document.querySelectorAll(s)];
  const clamp = (v, a = 0, b = 1) => Math.min(b, Math.max(a, v));
  const ease = t => t < .5 ? 4 * t ** 3 : 1 - (-2 * t + 2) ** 3 / 2;
  const reduced = matchMedia('(prefers-reduced-motion: reduce)').matches;
  const root = document.documentElement, head = $('#head'), hero = $('#top');

  const morph = !reduced && !!$('.page'); // home page: its sections move with the scroll

  /* smooth scrolling */
  const lenis = !reduced && window.Lenis ? new Lenis({ lerp: morph ? .075 : .09, wheelMultiplier: morph ? .85 : 1 }) : null;
  if (lenis) { const raf = t => { lenis.raf(t); requestAnimationFrame(raf); }; requestAnimationFrame(raf); }
  const holdAt = el => el.matches('.hold') ? innerHeight * .8 : 0; // how far past its top a held section is fully shown
  const go = el => {
    const y = el === hero ? 0 : el.getBoundingClientRect().top + scrollY - (morph && el.matches('.page') ? -holdAt(el) : el.id === 'main' || el.classList.contains('ex') ? 0 : 70);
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
    const words = p.textContent.trim().split(/\s+/), glow = (p.dataset.glow || '').split(' '); p.textContent = '';
    words.forEach(w => { const s = document.createElement('span'); s.className = glow.includes(w) ? 'w glow' : 'w'; s.textContent = w; p.append(s, ' '); });
  });
  const split = p => p.textContent.trim().split(/\s+/).map((w, i, all) => { if (!i) p.textContent = ''; const s = document.createElement('span'); s.className = 'w'; s.textContent = w; p.append(s, i < all.length - 1 ? ' ' : ''); return s; });
  const about = $('.about'), aboutLine = $('#aboutLine'), aboutMore = $('.about__more'), statement = about ? null : $('[data-words]'), words = $$('.w');
  const scene = $('#scene'), short = !!scene && scene.classList.contains('scene--short'), sceneMedia = $('.scene__media'), scenePic = $('.scene__pic'), sceneName = $('.scene__name'), low = !!scene && scene.classList.contains('scene--low');

  /* scroll scenes */
  const media = $('#heroMedia'), slidesBox = $('#heroSlides'), content = $('#heroContent'), bar = $('#heroBar'), shade = $('.hero__shade');
  const reel = $('#reel'), reelMedia = $('#reelMedia'), py = $$('[data-py]');
  // only photos, and cards built around a photo, float in. Text, lists, buttons, forms and maps stay still. Each group is [what moves, how many side by side]
  const FLOAT = [['.rin__img', 1], ['.places .panel', 3], ['.lineage .panel', 4], ['.support__img', 1], ['.posts > a', 4], ['.items > a', 4], ['.lgrid .lin', 5], ['.gal figure', 3], ['.wide', 1], ['.row figure', 2], ['.row .zoom', 1]];
  const sliders = FLOAT.flatMap(([q, n]) => $$(q).map((el, i) => ({ el, far: 16 + i % n * 4, side: 1, y: 0 })))
    .filter((o, i, all) => !all.some((p, k) => p.el !== o.el ? p.el.contains(o.el) : k < i)); // a photo inside something that already floats does not float twice
  sliders.forEach(o => { o.el.style.willChange = 'transform'; });
  // they arrive diagonally: photos on the left from the lower left, photos on the right from the lower right, full-width photos take turns
  const sides = () => {
    let turn = -1;
    sliders.forEach(o => {
      let x = 0; for (let n = o.el; n; n = n.offsetParent) x += n.offsetLeft;
      const off = x + o.el.offsetWidth / 2 - innerWidth / 2;
      o.side = Math.abs(off) > innerWidth * .06 ? Math.sign(off) : (turn = -turn);
    });
  };
  sides(); addEventListener('resize', sides);

  /* home page: the monastery text and the Rinpoche section hold still and ease from one to the other. From there on the page scrolls normally.
     A held section taller than the screen scrolls to its end first, and only then holds. */
  const flow = morph ? $$('.page:not(.hold)').map(el => ({ el })) : [];
  const stages = morph ? $$('.about, .hold').map(el => ({ el, box: el.firstElementChild, tall: false })) : [];
  if (morph) {
    root.classList.add('morph');
    sliders.forEach(o => { o.stage = stages.find(s => s.el.contains(o.el)); o.inPage = !!o.el.closest('.page'); }); // home page cards are settled once most of the card is in view
    // titles come into focus word by word, like the monastery text
    const lit = (el, q) => $$('.page ' + q).filter(t => el.contains(t)).flatMap(split);
    stages.forEach(s => { s.y = 0; s.title = lit(s.el, 'h2'); s.lead = lit(s.el, '.lead'); }); flow.forEach(f => { f.head = f.el.querySelector('h2'); f.title = lit(f.el, 'h2'); });
    const fit = () => stages.forEach(s => { const over = innerHeight - s.box.offsetHeight; s.tall = over < -1; s.el.classList.toggle('tall', s.tall); s.box.style.setProperty('--top', Math.min(0, over) + 'px'); });
    fit(); addEventListener('resize', fit);
    const watch = new ResizeObserver(() => { fit(); queue(); }); stages.forEach(s => watch.observe(s.box));
    // keyboard: moving to a link in a section that is still hidden brings that section in
    $('#main').addEventListener('focusin', e => { const s = stages.find(s => s.el.contains(e.target)); if (s && s.seen < .9 && e.target.matches(':focus-visible')) go(s.el); });
    // arriving from another page at index.html#places and so on
    const aim = location.hash.length > 1 && document.getElementById(location.hash.slice(1));
    if (aim && aim.matches('.page')) addEventListener('load', () => setTimeout(() => { const y = aim.getBoundingClientRect().top + scrollY + holdAt(aim); lenis ? lenis.scrollTo(y, { immediate: true, force: true }) : scrollTo(0, y); }, 60));
  }
  const soft = t => t * t * (3 - 2 * t), out3 = t => 1 - (1 - t) ** 3; // soft start and stop; quick start that eases out
  const light = (words, t) => words.forEach((w, n) => w.classList.toggle('on', n < t * words.length));
  const blend = H => {
    stages.forEach((s, i) => {
      const r = s.el.getBoundingClientRect(), final = i === stages.length - 1;
      s.into = i ? -r.top : H;
      // leaving: starts gently. Arriving: rises and clears over a long stretch, slowing down as it settles
      const come = i ? clamp((s.into - .02 * H) / (.76 * H)) : 1, leave = final ? 0 : 1 - clamp((r.bottom - 1.02 * H) / (.7 * H));
      s.seen = out3(come) * (1 - soft(leave));
      const p = i ? clamp(s.into / Math.max(1, s.el.offsetHeight - H)) : 0;
      s.y = (s.tall ? 0 : (1 - out3(come)) * .32 * H) - soft(leave) * .3 * H;
      s.box.style.transform = `translateY(${s.y.toFixed(1)}px)`; s.box.style.opacity = s.seen; s.box.style.pointerEvents = s.seen > .5 ? 'auto' : 'none';
      if (i) {
        s.el.style.setProperty('--zoom', (1.2 - .18 * p).toFixed(4)); s.el.style.setProperty('--glide', `${(p * -24).toFixed(2)}%`);
        light(s.title, clamp((s.into - .14 * H) / (.4 * H))); light(s.lead, clamp((s.into - .24 * H) / (.5 * H)));
      }
    });
    // the sections that scroll normally: photos ease back in their frames and titles come into focus on the way up
    flow.forEach(f => {
      const r = f.el.getBoundingClientRect(); if (r.top > H || r.bottom < 0) return;
      f.el.style.setProperty('--zoom', (1.2 - .18 * clamp((H - r.top) / (H + r.height * .4))).toFixed(4));
      f.el.style.setProperty('--drift', (.5 - clamp((H - r.top) / (H + r.height))).toFixed(4)); // the symbols glide sideways
      light(f.title, clamp((H * .92 - f.head.getBoundingClientRect().top) / (H * .34)));
    });
  };
  let last = scrollY;
  const progress = el => { const t = el.offsetHeight - innerHeight; return t > 0 ? clamp(-el.getBoundingClientRect().top / t) : 0; };
  function update() {
    const left = root.scrollHeight - innerHeight - scrollY, end = clamp(left / (innerHeight * .25)); // 0 at the very bottom, so nothing stays half-way in
    const H = innerHeight, mob = innerWidth <= 860, y = scrollY, hp = hero ? progress(hero) : 1;
    if (!reduced && hero) {
      const s = ease(clamp(hp / .9)), inset = (mob ? 14 : 25) * s;
      media.style.clipPath = `inset(${inset}% round ${4 * s}px)`;
      slidesBox.style.transform = `scale(${(1 - inset / 50) * 1.02})`; // the whole photo gets smaller, so faces are never cropped
      content.style.opacity = 1 - clamp(hp / .4); content.style.transform = `translateY(${-hp * 24}vh)`;
      bar.style.opacity = 1 - clamp(hp / .12); bar.style.visibility = hp > .12 ? 'hidden' : '';
      cap.style.opacity = clamp((hp - .55) / .2); shade.style.opacity = 1 - .8 * s;
      if (reel) {
        const r = 1 - ease(clamp((H - reel.getBoundingClientRect().top) / (H * 1.7)));
        reelMedia.style.clipPath = `inset(${r * 12}% 0 ${r * 12}% ${r * 60}% round ${r * 6}px)`;
      }
    }
    if (morph) blend(H);
    if (!reduced && about) {
      // the section holds the screen while its words come into focus and the eight symbols glide past in a line
      const p = progress(about), k = clamp((p - .04) / .58) * words.length;
      words.forEach((w, i) => w.classList.toggle('on', i < k));
      aboutMore.classList.toggle('on', p > .65);
      const through = clamp((H - about.getBoundingClientRect().top) / (about.offsetHeight + H)), from = innerWidth * .3, to = innerWidth * .7 - aboutLine.offsetWidth;
      aboutLine.style.transform = `translate(${(from + (to - from) * through).toFixed(1)}px, -50%)`;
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
      sceneMedia.style.setProperty('--shade', .9 * (1 - clamp((p - .45) / .4)));
      // the title slowly grows and clears away over the top, the same on every page
      const w = clamp((p - .04) / .8);
      sceneName.style.scale = 1 + .4 * w; sceneName.style.translate = `0 ${-w * w * (low ? 115 : 80)}vh`;
      sceneName.style.setProperty('--seen', 1 - clamp((w - .6) / .35));
    }
    if (!reduced) {
      sliders.forEach(o => {
        const top = o.el.getBoundingClientRect().top - o.y, s = o.stage;
        const w = s ? Math.max(1 - clamp((s.into - H * .04) / (H * .74)), s.tall ? 1 - clamp((H - top) / Math.min(H * .35, o.el.offsetHeight * .8)) : 0) : (1 - clamp((H - top) / (o.inPage ? Math.min(H * .4, o.el.offsetHeight * .75) : H * .5))) * end, k = w * w;
        o.y = k * Math.min(H * .18, 150);
        o.el.style.transform = w ? `translate(${(k * o.side * o.far).toFixed(2)}vw, ${o.y.toFixed(1)}px)` : ''; o.el.style.opacity = 1 - w * .8;
      });
      py.forEach(el => { const b = el.parentElement.getBoundingClientRect(); el.style.transform = `translateY(${clamp((b.top + b.height / 2 - H / 2) / H, -1, 1) * +el.dataset.py}%) scale(var(--zoom,1))`; });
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
      setTimeout(() => { location.href = a.href; }, 860);
    });
    addEventListener('pageshow', e => { if (e.persisted) { $$('.curtain').forEach(c => c.remove()); if (lenis && !root.classList.contains('menu-open')) lenis.start(); } });
  }

  /* monastery and lineage panels: hover or keyboard focus expands; on touch the first tap expands, the second opens the page */
  const panels = $$('.panel');
  const expand = p => [...p.parentElement.children].forEach(o => o.classList.toggle('on', o === p));
  panels.forEach(p => {
    let openBefore = true;
    p.addEventListener('pointerenter', e => { if (e.pointerType === 'mouse') expand(p); });
    p.addEventListener('pointerdown', e => { openBefore = e.pointerType === 'mouse' || p.classList.contains('on'); });
    p.addEventListener('focus', () => { if (p.matches(':focus-visible')) expand(p); });
    p.addEventListener('click', e => { if (!openBefore) { e.preventDefault(); expand(p); openBefore = true; } });
  });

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
