(() => {
  const $ = (s, r = document) => r.querySelector(s);
  const $$ = (s, r = document) => [...r.querySelectorAll(s)];
  const reduce = matchMedia('(prefers-reduced-motion: reduce)').matches;
  const body = document.body;

  // ---------- Particle field ----------
  const cv = $('#fx'), ctx = cv.getContext('2d');
  let W = 0, H = 0, dpr = Math.min(devicePixelRatio || 1, 2), pts = [];
  const mouse = { x: -999, y: -999 };
  function sizeCanvas() {
    W = innerWidth; H = innerHeight;
    cv.width = W * dpr; cv.height = H * dpr; ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    const n = Math.round(Math.min(90, (W * H) / 16000));
    pts = Array.from({ length: n }, () => ({
      x: Math.random() * W, y: Math.random() * H,
      vx: (Math.random() - .5) * .25, vy: (Math.random() - .5) * .25, r: Math.random() * 1.6 + .6
    }));
  }
  function frame() {
    ctx.clearRect(0, 0, W, H);
    for (const p of pts) {
      p.x += p.vx; p.y += p.vy;
      if (p.x < 0 || p.x > W) p.vx *= -1;
      if (p.y < 0 || p.y > H) p.vy *= -1;
      const dx = p.x - mouse.x, dy = p.y - mouse.y, d = Math.hypot(dx, dy);
      if (d < 140) { p.x += dx / d * 1.2; p.y += dy / d * 1.2; }
    }
    for (let i = 0; i < pts.length; i++) {
      const a = pts[i];
      ctx.beginPath(); ctx.arc(a.x, a.y, a.r, 0, 7); ctx.fillStyle = 'rgba(255,46,59,.55)'; ctx.fill();
      for (let j = i + 1; j < pts.length; j++) {
        const b = pts[j], d = Math.hypot(a.x - b.x, a.y - b.y);
        if (d < 130) {
          ctx.strokeStyle = `rgba(255,46,59,${(1 - d / 130) * 0.18})`;
          ctx.lineWidth = 1; ctx.beginPath(); ctx.moveTo(a.x, a.y); ctx.lineTo(b.x, b.y); ctx.stroke();
        }
      }
    }
    if (!reduce) requestAnimationFrame(frame);
  }
  sizeCanvas(); frame();
  addEventListener('resize', () => { sizeCanvas(); layout(); });
  addEventListener('pointermove', e => { mouse.x = e.clientX; mouse.y = e.clientY; });

  // ---------- Mind map layout ----------
  const stage = $('#stage'), links = $('#links'), center = $('#center');
  const nodes = $$('.node');
  const NS = 'http://www.w3.org/2000/svg';
  const defs = document.createElementNS(NS, 'defs');
  defs.innerHTML = '<linearGradient id="grad" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#ff2e3b"/><stop offset="1" stop-color="#5a0010"/></linearGradient>';
  links.appendChild(defs);
  const paths = nodes.map(() => { const p = document.createElementNS(NS, 'path'); links.appendChild(p); return p; });

  function layout() {
    const w = innerWidth, h = innerHeight, mobile = w <= 860;
    const cx = w / 2, cy = mobile ? h * 0.5 : h * 0.5;
    const rx = mobile ? Math.min(w / 2 - 78, 130) : Math.min(w * 0.34, 400);
    const ry = mobile ? Math.min(h * 0.3, 230) : Math.min(h * 0.33, 300);
    center.style.left = cx + 'px'; center.style.top = cy + 'px';
    links.setAttribute('viewBox', `0 0 ${w} ${h}`);
    $('#identity').style.left = cx + 'px';
    $('#identity').style.top = (cy + 104) + 'px';
    // phone: orb sits high, nodes form a two-column tree below it
    const MOBILE = [[-92, 118], [92, 118], [-92, 196], [92, 196], [-92, 274], [92, 274], [0, 352]];
    const mcy = mobile ? Math.max(200, h * 0.27) : cy;
    if (mobile) { center.style.top = mcy + 'px'; }
    nodes.forEach((n, i) => {
      const a = -Math.PI / 2 + i * (Math.PI * 2 / nodes.length);
      let x = cx + rx * Math.cos(a), y = cy + ry * Math.sin(a);
      if (mobile) { x = cx + MOBILE[i][0]; y = mcy + MOBILE[i][1]; }
      const cy2 = mobile ? mcy : cy;
      n.style.left = x + 'px'; n.style.top = y + 'px';
      n.style.setProperty('--i', i);
      // curved connector
      const mx = (cx + x) / 2, my = (cy2 + y) / 2;
      const nx = -(y - cy2), ny = (x - cx), len = Math.hypot(nx, ny) || 1;
      const k = 0.16, qx = mx + nx / len * k * Math.hypot(x - cx, y - cy2), qy = my + ny / len * k * Math.hypot(x - cx, y - cy2);
      const p = paths[i];
      p.setAttribute('d', `M ${cx} ${cy2} Q ${qx} ${qy} ${x} ${y}`);
      p.style.setProperty('--len', Math.ceil(p.getTotalLength ? p.getTotalLength() : 600));
    });
  }
  layout();
  // draw connectors and ready nodes after intro
  setTimeout(() => {
    links.classList.add('drawn');
    nodes.forEach((n, i) => setTimeout(() => n.classList.add('ready'), 350 + i * 110 + 900));
  }, 250);

  // Name scramble
  const name = $('#name'), finalName = name.dataset.text;
  function scramble(el, text, dur = 900) {
    if (reduce) { el.textContent = text; return; }
    const chars = 'AB#$%&/=?ËëÇç01';
    const start = performance.now();
    (function step(t) {
      const p = Math.min(1, (t - start) / dur);
      const out = text.split('').map((c, i) => (c === ' ' || i / text.length < p) ? c : chars[Math.floor(Math.random() * chars.length)]).join('');
      el.textContent = out;
      if (p < 1) requestAnimationFrame(step);
    })(start);
  }
  scramble(name, finalName, 1100);
  name.addEventListener('mouseenter', () => scramble(name, finalName, 600));

  // Orb parallax
  const orb = $('#orb');
  addEventListener('pointermove', e => {
    if (reduce || innerWidth <= 860) return;
    const dx = (e.clientX - innerWidth / 2) / innerWidth, dy = (e.clientY - innerHeight / 2) / innerHeight;
    orb.style.transform = `translate(${dx * 14}px, ${dy * 14}px)`;
  });

  // ---------- Panels ----------
  const panel = $('#panel');
  const titles = {};
  let current = null;

  function setActive(key) {
    nodes.forEach(n => n.classList.toggle('active', n.dataset.key === key));
    paths.forEach((p, i) => {
      const on = nodes[i].dataset.key === key;
      p.classList.toggle('hot', on); p.classList.toggle('dim', key && !on);
    });
  }
  function openPanel(key) {
    if (current === key && body.classList.contains('panel-open')) return closePanel();
    current = key;
    $$('.pane-set').forEach(s => s.hidden = s.dataset.set !== key);
    const set = $(`.pane-set[data-set="${key}"]`);
    const firstTab = set.querySelector('.tab');
    if (firstTab) selectTab(set, firstTab);
    else $$('.pane', set).forEach(p => p.classList.add('show'));
    $('#p-kicker').textContent = nodes.find(n => n.dataset.key === key).dataset.kicker;
    $('#p-title').textContent = nodes.find(n => n.dataset.key === key).dataset.title;
    body.classList.add('panel-open');
    setActive(key);
    $('.p-body').scrollTop = 0;
    history.replaceState(null, '', '#' + key);
  }
  function closePanel() {
    body.classList.remove('panel-open'); current = null; setActive(null);
    history.replaceState(null, '', location.pathname);
  }
  function selectTab(set, tab) {
    $$('.tab', set).forEach(t => t.setAttribute('aria-selected', String(t === tab)));
    const target = tab.dataset.pane;
    $$('.pane', set).forEach(p => p.classList.toggle('show', p.dataset.pane === target));
    // trigger skill bars
    $$('.pane.show .bar i', set).forEach(b => { b.style.width = '0'; requestAnimationFrame(() => requestAnimationFrame(() => b.style.width = b.dataset.w + '%')); });
  }
  nodes.forEach(n => n.addEventListener('click', () => openPanel(n.dataset.key)));
  $$('.tab').forEach(t => t.addEventListener('click', () => selectTab(t.closest('.pane-set'), t)));
  $('#close').addEventListener('click', closePanel);
  document.addEventListener('click', e => {
    if (!body.classList.contains('panel-open')) return;
    if (e.target.closest('#panel, .node, #doc, #lb, #mtop, .identity, #close')) return;
    closePanel();
  });
  $$('[data-open]').forEach(b => b.addEventListener('click', () => openPanel(b.dataset.open)));
  addEventListener('keydown', e => {
    if (e.key === 'Escape') { if (docV.classList.contains('open')) closeDoc(); else if (lb.classList.contains('open')) closeLB(); else closePanel(); }
    if (docV.classList.contains('open')) { if (e.key === 'ArrowRight') showDocPage(docIdx + 1); if (e.key === 'ArrowLeft') showDocPage(docIdx - 1); return; }
    const n = Number(e.key);
    if (n >= 1 && n <= nodes.length && !e.metaKey && !e.ctrlKey) openPanel(nodes[n - 1].dataset.key);
  });
  // deep link
  const h = location.hash.slice(1);
  if (h && nodes.some(n => n.dataset.key === h)) setTimeout(() => openPanel(h), 1400);


  // ---------- Lightbox ----------
  const lb = $('#lb'), lbImg = $('#lbImg'), lbCap = $('#lbCap');
  function openLB(src, title, sub) {
    lbImg.src = src; lbImg.alt = title;
    lbCap.innerHTML = ''; const t = document.createElement('div'); t.textContent = title; lbCap.appendChild(t);
    if (sub) { const s = document.createElement('small'); s.textContent = sub; lbCap.appendChild(s); }
    lb.classList.add('open'); requestAnimationFrame(() => requestAnimationFrame(() => lb.classList.add('show')));
  }
  function closeLB() { lb.classList.remove('show'); setTimeout(() => lb.classList.remove('open'), 400); }
  $$('[data-lb]').forEach(c => c.addEventListener('click', () => openLB(c.dataset.lb, c.dataset.title, c.dataset.url)));
  lb.addEventListener('click', e => { if (e.target === lb || e.target.closest('.x')) closeLB(); });

  // ---------- Document viewer (CV / cover letter as page images) ----------
  const docV = $('#doc'), docImg = $('#docImg'), docTitle = $('#docTitle'), docPage = $('#docPage');
  let docPages = [], docIdx = 0;
  function showDocPage(i) {
    docIdx = (i + docPages.length) % docPages.length;
    docImg.src = docPages[docIdx]; docImg.alt = docTitle.textContent + ' page ' + (docIdx + 1);
    docPage.textContent = 'Page ' + (docIdx + 1) + ' / ' + docPages.length;
    $('.stage-doc').scrollTop = 0;
  }
  function openDoc(title, pages) {
    docTitle.textContent = title; docPages = pages; showDocPage(0);
    docV.classList.add('open'); requestAnimationFrame(() => requestAnimationFrame(() => docV.classList.add('show')));
  }
  function closeDoc() { docV.classList.remove('show'); setTimeout(() => docV.classList.remove('open'), 400); }
  $$('[data-doc]').forEach(b => b.addEventListener('click', () => openDoc(b.dataset.title, JSON.parse(b.dataset.pages))));
  $('#docClose').addEventListener('click', closeDoc);
  $('#docPrev').addEventListener('click', () => showDocPage(docIdx - 1));
  $('#docNext').addEventListener('click', () => showDocPage(docIdx + 1));
  docV.addEventListener('click', e => { if (e.target === docV) closeDoc(); });


  // ---------- Experience pager + expandable highlights ----------
  $$('.xp-pager').forEach(pg => {
    const items = $$('.xp', pg); let idx = 0;
    const cnt = $('.cnt', pg);
    const show = i => { idx = (i + items.length) % items.length; items.forEach((el, k) => el.hidden = k !== idx); cnt.textContent = (idx + 1) + ' / ' + items.length; };
    show(0);
    $('[data-prev]', pg).addEventListener('click', () => show(idx - 1));
    $('[data-next]', pg).addEventListener('click', () => show(idx + 1));
    items.forEach(el => { const b = $('.xp-more', el); if (b) b.addEventListener('click', () => { const open = el.classList.toggle('open'); b.textContent = open ? '[-] collapse' : '[+] expand highlights'; b.setAttribute('aria-expanded', String(open)); }); });
  });

  // Size the contact card to its full height so the panel scrolls to the end (no inner scrollbar).
  const ccFrame = document.getElementById('contactCard');
  const fitCard = () => {
    try {
      const doc = ccFrame && ccFrame.contentDocument;
      const page = doc && doc.querySelector('.page');
      if (page) ccFrame.style.height = Math.ceil(page.getBoundingClientRect().height) + 6 + 'px';
    } catch (err) { /* cross-origin: the message fallback below still sizes it */ }
  };
  if (ccFrame) {
    ccFrame.addEventListener('load', () => { fitCard(); setTimeout(fitCard, 300); setTimeout(fitCard, 1200); });
    addEventListener('resize', fitCard);
    const contactNode = nodes.find(n => n.dataset.key === 'contact');
    if (contactNode) contactNode.addEventListener('click', () => { setTimeout(fitCard, 250); setTimeout(fitCard, 900); });
    fitCard();
  }
  // Contact card reports its height so the panel scrolls instead of the card.
  addEventListener('message', e => {
    const f = document.getElementById('contactCard');
    if (f && e.source === f.contentWindow && e.data && e.data.type === 'contact-card-height') f.style.height = e.data.h + 'px';
  });

  // Magnetic node hover (desktop)
  if (!reduce && matchMedia('(pointer:fine)').matches) {
    nodes.forEach(n => {
      n.addEventListener('pointermove', e => {
        const r = n.getBoundingClientRect(), dx = (e.clientX - (r.left + r.width / 2)) / r.width, dy = (e.clientY - (r.top + r.height / 2)) / r.height;
        n.style.setProperty('--mx', dx * 6 + 'px'); n.style.setProperty('--my', dy * 6 + 'px');
      });
      n.addEventListener('pointerleave', () => { n.style.removeProperty('--mx'); n.style.removeProperty('--my'); });
    });
  }
})();
