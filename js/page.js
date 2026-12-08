(() => {
  const $ = (s, r = document) => r.querySelector(s);
  const $$ = (s, r = document) => [...r.querySelectorAll(s)];
  const reduce = matchMedia('(prefers-reduced-motion: reduce)').matches;

  // ---------- Particle field ----------
  const cv = $('#fx'), ctx = cv.getContext('2d');
  let W = 0, H = 0, dpr = Math.min(devicePixelRatio || 1, 2), pts = [];
  const mouse = { x: -999, y: -999 };
  function sizeCanvas() {
    W = innerWidth; H = innerHeight;
    cv.width = W * dpr; cv.height = H * dpr; ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    const n = Math.round(Math.min(90, (W * H) / 16000));
    pts = Array.from({ length: n }, () => ({ x: Math.random() * W, y: Math.random() * H, vx: (Math.random() - .5) * .25, vy: (Math.random() - .5) * .25, r: Math.random() * 1.6 + .6 }));
  }
  function frame() {
    ctx.clearRect(0, 0, W, H);
    for (const p of pts) {
      p.x += p.vx; p.y += p.vy;
      if (p.x < 0 || p.x > W) p.vx *= -1;
      if (p.y < 0 || p.y > H) p.vy *= -1;
      const dx = p.x - mouse.x, dy = p.y - mouse.y, d = Math.hypot(dx, dy);
      if (d < 120) { p.x += dx / d * 1.2; p.y += dy / d * 1.2; }
    }
    for (let i = 0; i < pts.length; i++) {
      const a = pts[i];
      ctx.fillStyle = 'rgba(255,46,59,.55)'; ctx.beginPath(); ctx.arc(a.x, a.y, a.r, 0, 6.283); ctx.fill();
      for (let j = i + 1; j < pts.length; j++) {
        const b = pts[j], d = Math.hypot(a.x - b.x, a.y - b.y);
        if (d < 130) { ctx.strokeStyle = `rgba(255,46,59,${.16 * (1 - d / 130)})`; ctx.lineWidth = 1; ctx.beginPath(); ctx.moveTo(a.x, a.y); ctx.lineTo(b.x, b.y); ctx.stroke(); }
      }
    }
    if (!reduce) requestAnimationFrame(frame);
  }
  sizeCanvas(); frame();
  addEventListener('resize', sizeCanvas);
  addEventListener('pointermove', e => { mouse.x = e.clientX; mouse.y = e.clientY; });

  // ---------- Name scramble ----------
  const name = $('#name'), finalName = name.dataset.text;
  function scramble(el, text, dur = 900) {
    if (reduce) { el.textContent = text; return; }
    const chars = 'AB#$%&/=?ËëÇç01', start = performance.now();
    (function step(t) {
      const p = Math.min(1, (t - start) / dur);
      el.textContent = text.split('').map((c, i) => (c === ' ' || i / text.length < p) ? c : chars[Math.floor(Math.random() * chars.length)]).join('');
      if (p < 1) requestAnimationFrame(step);
    })(start);
  }
  scramble(name, finalName, 1100);
  name.addEventListener('mouseenter', () => scramble(name, finalName, 600));

  // ---------- Scroll: progress bar, reveal, scrollspy ----------
  const prog = $('#prog');
  addEventListener('scroll', () => { const m = document.documentElement.scrollHeight - innerHeight; prog.style.width = (m > 0 ? scrollY / m * 100 : 0) + '%'; }, { passive: true });
  const secs = $$('.sec'), links = $$('[data-nav]');
  const io = new IntersectionObserver(es => es.forEach(en => { if (en.isIntersecting) { en.target.classList.add('in'); $$('.pane.show .bar i', en.target).forEach(b => b.style.width = b.dataset.w + '%'); } }), { threshold: .08 });
  secs.forEach(s => io.observe(s));
  const spy = new IntersectionObserver(es => es.forEach(en => { if (en.isIntersecting) links.forEach(a => a.classList.toggle('on', a.dataset.nav === en.target.id)); }), { rootMargin: '-45% 0px -50% 0px' });
  secs.forEach(s => spy.observe(s));
  addEventListener('scroll', () => { if (scrollY < 200) links.forEach(a => a.classList.remove('on')); }, { passive: true });

  // ---------- Tabs ----------
  function selectTab(set, tab) {
    $$('.tab', set).forEach(t => t.setAttribute('aria-selected', String(t === tab)));
    $$('.pane', set).forEach(p => p.classList.toggle('show', p.dataset.pane === tab.dataset.pane));
    $$('.pane.show .bar i', set).forEach(b => { b.style.width = '0'; requestAnimationFrame(() => requestAnimationFrame(() => b.style.width = b.dataset.w + '%')); });
  }
  $$('.tab').forEach(t => t.addEventListener('click', () => selectTab(t.closest('.pane-set'), t)));

  // ---------- Lightbox ----------
  const lb = $('#lb'), lbImg = $('#lbImg'), lbCap = $('#lbCap');
  function openLB(src, title, sub) {
    lbImg.src = src; lbImg.alt = title; lbCap.innerHTML = '';
    const t = document.createElement('div'); t.textContent = title; lbCap.appendChild(t);
    if (sub) { const s = document.createElement('small'); s.textContent = sub; lbCap.appendChild(s); }
    lb.classList.add('open'); requestAnimationFrame(() => requestAnimationFrame(() => lb.classList.add('show')));
  }
  function closeLB() { lb.classList.remove('show'); setTimeout(() => lb.classList.remove('open'), 400); }
  $$('[data-lb]').forEach(c => c.addEventListener('click', () => openLB(c.dataset.lb, c.dataset.title, c.dataset.url)));
  lb.addEventListener('click', e => { if (e.target === lb || e.target.closest('.x')) closeLB(); });

  // ---------- Document viewer ----------
  const docV = $('#doc'), docImg = $('#docImg'), docTitle = $('#docTitle'), docPage = $('#docPage');
  let docPages = [], docIdx = 0;
  function showDocPage(i) {
    docIdx = (i + docPages.length) % docPages.length;
    docImg.src = docPages[docIdx]; docImg.alt = docTitle.textContent + ' page ' + (docIdx + 1);
    docPage.textContent = 'Page ' + (docIdx + 1) + ' / ' + docPages.length; $('.stage-doc').scrollTop = 0;
  }
  function openDoc(title, pages) { docTitle.textContent = title; docPages = pages; showDocPage(0); docV.classList.add('open'); requestAnimationFrame(() => requestAnimationFrame(() => docV.classList.add('show'))); }
  function closeDoc() { docV.classList.remove('show'); setTimeout(() => docV.classList.remove('open'), 400); }
  $$('[data-doc]').forEach(b => b.addEventListener('click', () => openDoc(b.dataset.title, JSON.parse(b.dataset.pages))));
  $('#docClose').addEventListener('click', closeDoc);
  $('#docPrev').addEventListener('click', () => showDocPage(docIdx - 1));
  $('#docNext').addEventListener('click', () => showDocPage(docIdx + 1));
  docV.addEventListener('click', e => { if (e.target === docV) closeDoc(); });
  addEventListener('keydown', e => {
    if (e.key === 'Escape') { if (docV.classList.contains('open')) closeDoc(); else if (lb.classList.contains('open')) closeLB(); }
    if (docV.classList.contains('open')) { if (e.key === 'ArrowRight') showDocPage(docIdx + 1); if (e.key === 'ArrowLeft') showDocPage(docIdx - 1); }
  });

  // ---------- Experience pager + expandable highlights ----------
  $$('.xp-pager').forEach(pg => {
    const list = $('.xp-list', pg), items = $$('.xp', pg), cnt = $('.cnt', pg);
    items.forEach(el => { el.hidden = false; });
    const cur = () => Math.max(0, Math.min(items.length - 1, Math.round(list.scrollLeft / list.clientWidth)));
    const upd = () => { cnt.textContent = (cur() + 1) + ' / ' + items.length; };
    const go = i => { i = Math.max(0, Math.min(items.length - 1, i)); list.scrollTo({ left: i * list.clientWidth, behavior: 'smooth' }); };
    list.addEventListener('scroll', upd, { passive: true }); upd();
    $('[data-prev]', pg).addEventListener('click', () => go(cur() === 0 ? items.length - 1 : cur() - 1));
    $('[data-next]', pg).addEventListener('click', () => go(cur() === items.length - 1 ? 0 : cur() + 1));
    // mouse drag / swipe
    let down = false, sx = 0, sl = 0, moved = false;
    list.addEventListener('pointerdown', e => { if (e.pointerType !== 'mouse' || e.button !== 0 || e.target.closest('button,a')) return; down = true; moved = false; sx = e.clientX; sl = list.scrollLeft; list.classList.add('drag'); });
    window.addEventListener('pointermove', e => { if (!down) return; const dx = e.clientX - sx; if (Math.abs(dx) > 4) moved = true; list.scrollLeft = sl - dx; });
    window.addEventListener('pointerup', () => { if (!down) return; down = false; list.classList.remove('drag'); go(cur()); });
    list.addEventListener('click', e => { if (moved) { e.preventDefault(); e.stopPropagation(); moved = false; } }, true);
    // keyboard
    list.tabIndex = 0;
    list.addEventListener('keydown', e => { if (e.key === 'ArrowRight') { e.preventDefault(); go(cur() + 1); } if (e.key === 'ArrowLeft') { e.preventDefault(); go(cur() - 1); } });
    window.addEventListener('resize', () => list.scrollTo({ left: cur() * list.clientWidth }));
    items.forEach(el => { const bt = $('.xp-more', el); if (bt) bt.addEventListener('click', () => { const open = el.classList.toggle('open'); bt.textContent = open ? '[-] collapse' : '[+] expand highlights'; bt.setAttribute('aria-expanded', String(open)); }); });
  });

  // ---------- Contact card: size iframe to its content ----------
  const cc = $('#contactCard');
  const fit = () => { try { const pgEl = cc.contentDocument.querySelector('.page'); if (pgEl) cc.style.height = Math.ceil(pgEl.getBoundingClientRect().height) + 6 + 'px'; } catch (_) {} };
  if (cc) { cc.addEventListener('load', () => { fit(); setTimeout(fit, 300); setTimeout(fit, 1200); }); addEventListener('resize', fit); fit(); }
})();
