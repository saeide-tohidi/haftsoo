/* ==========================================================
   Haftsoo — organization landing · sign: «کندوی هفت‌کاشی»
   The sign: seven hexagonal tiles, one in the centre and six around it.
   ========================================================== */
(() => {
  'use strict';

  const REDUCED = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  const fa = (n) => String(n).replace(/\d/g, (d) => '۰۱۲۳۴۵۶۷۸۹'[d]);
  const $ = (s, root = document) => root.querySelector(s);
  const $$ = (s, root = document) => [...root.querySelectorAll(s)];
  const NS = 'http://www.w3.org/2000/svg';
  const el = (tag, attrs = {}, parent) => {
    const n = document.createElementNS(NS, tag);
    for (const k in attrs) n.setAttribute(k, attrs[k]);
    if (parent) parent.appendChild(n);
    return n;
  };
  const rad = (deg) => (deg * Math.PI) / 180;
  const f = (n) => +n.toFixed(2);
  const lerp = (a, b, t) => [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t];
  const S3 = Math.sqrt(3);

  /* ---------------- Hexagon geometry (pointy-top) ---------------- */
  const hexPts = (cx, cy, r) =>
    Array.from({ length: 6 }, (_, k) => [cx + r * Math.cos(rad(-90 + 60 * k)), cy + r * Math.sin(rad(-90 + 60 * k))]);
  /** Hexagon path with softly rounded corners (edge length = r). */
  const hexD = (cx, cy, r, round = 0) => {
    const P = hexPts(cx, cy, r), t = round / r;
    let d = '';
    P.forEach((p, i) => {
      const a = lerp(p, P[(i + 5) % 6], t), b = lerp(p, P[(i + 1) % 6], t);
      d += `${i ? 'L' : 'M'}${f(a[0])} ${f(a[1])}Q${f(p[0])} ${f(p[1])} ${f(b[0])} ${f(b[1])}`;
    });
    return d + 'Z';
  };

  /* Seven glazes. Index = position in the hive:
     0 centre, then 1 right, 2 bottom-right, 3 bottom-left, 4 left, 5 top-left, 6 top-right. */
  const TONES = [
    { c: '#F5B82E', light: '#FFE08A', dark: '#C98A0E', ink: '#0A1240', motif: 'rgba(10,18,64,.24)' },
    { c: '#2EC4B6', light: '#8DEBE0', dark: '#138F84', ink: '#0A1240', motif: 'rgba(255,255,255,.4)' },
    { c: '#E5484D', light: '#FF8A8E', dark: '#A92C35', ink: '#FFFFFF', motif: 'rgba(255,255,255,.32)' },
    { c: '#7FE3D8', light: '#D2F7F2', dark: '#2EC4B6', ink: '#0A1240', motif: 'rgba(10,18,64,.2)' },
    { c: '#4C5FC7', light: '#9AA7F0', dark: '#2A3A9A', ink: '#FFFFFF', motif: 'rgba(255,255,255,.3)' },
    { c: '#138F84', light: '#2EC4B6', dark: '#0B5E57', ink: '#FFFFFF', motif: 'rgba(255,255,255,.3)' },
    { c: '#FF8A8E', light: '#FFC9CB', dark: '#D2555B', ink: '#0A1240', motif: 'rgba(10,18,64,.2)' },
  ];
  const DIRS = [null, 0, 60, 120, 180, 240, 300].map((a) => (a === null ? { x: 0, y: 0 } : { x: Math.cos(rad(a)), y: Math.sin(rad(a)) }));

  let gid = 0;
  /** Paint one glazed tile (rim, glossy face, quiet line motif, highlight) into an SVG group. */
  function glaze(parent, cx, cy, r, tone, { dot = true, motif = true, shine = true, motifR = .48 } = {}) {
    const svg = parent.ownerSVGElement || parent;
    let defs = $('defs', svg);
    if (!defs) defs = el('defs', {}, svg);
    const id = `hvg${++gid}`;
    const g = el('linearGradient', { id, x1: 0, y1: 0, x2: .3, y2: 1 }, defs);
    el('stop', { offset: 0, 'stop-color': tone.light }, g);
    el('stop', { offset: .55, 'stop-color': tone.c }, g);
    el('stop', { offset: 1, 'stop-color': tone.c }, g);

    const lift = r * .045;
    el('path', { d: hexD(cx, cy, r, r * .14), fill: tone.dark }, parent);
    el('path', { d: hexD(cx, cy - lift, r * .83, r * .12), fill: `url(#${id})` }, parent);
    if (motif) el('path', { d: hexD(cx, cy - lift, r * motifR, r * .07), class: 't-motif', stroke: tone.motif }, parent);
    if (dot) el('circle', { cx, cy: cy - lift, r: r * .1, fill: tone.motif }, parent);
    if (shine) {
      const P = hexPts(cx, cy - lift, r * .7);
      const a = lerp(P[5], P[0], .28), b = lerp(P[5], P[0], .86), c = lerp(P[0], P[1], .14), e = lerp(P[0], P[1], .42);
      el('path', { d: `M${f(a[0])} ${f(a[1])}L${f(b[0])} ${f(b[1])}Q${f(P[0][0])} ${f(P[0][1])} ${f(c[0])} ${f(c[1])}L${f(e[0])} ${f(e[1])}`, class: 't-shine', 'stroke-width': f(r * .05) }, parent);
    }
  }

  /* ---------------- Header ---------------- */
  const header = $('.site-header');
  const onScroll = () => header.classList.toggle('is-scrolled', window.scrollY > 40);
  window.addEventListener('scroll', onScroll, { passive: true });
  onScroll();

  /* ---------------- Hive builder (hero + beliefs share it) ---------------- */
  // Tile box 100 × 115.47, gap 8 → hive box 316 × 302.5
  const TW = 100, TH = 200 / S3, GAP = 8, D = TW + GAP, HW = 2 * D + TW, HH = 2 * D * (S3 / 2) + TH;
  // DOM order follows RTL reading rows: top-right, top-left, right, centre, left, bottom-right, bottom-left
  const DOM_ORDER = [6, 5, 1, 0, 4, 2, 3];

  function buildHive(host, { interactive = false, labels = [] } = {}) {
    const tiles = [];
    DOM_ORDER.forEach((pos, n) => {
      const tone = TONES[pos];
      const cx = HW / 2 + D * DIRS[pos].x, cy = HH / 2 + D * DIRS[pos].y;
      const t = document.createElement(interactive ? 'button' : 'div');
      if (interactive) t.type = 'button';
      t.className = 'tile';
      t.style.cssText = `left:${f(((cx - TW / 2) / HW) * 100)}%;top:${f(((cy - TH / 2) / HH) * 100)}%;width:${f((TW / HW) * 100)}%;--c:${tone.c};--ink:${tone.ink};--i:${n}`;

      const svg = el('svg', { viewBox: `0 0 ${TW} ${f(TH)}`, 'aria-hidden': 'true', focusable: 'false' }, t);
      const R = TH / 2;
      if (interactive) el('path', { d: hexD(TW / 2, R, R * .9, 8), class: 't-empty' }, svg);
      const g = el('g', { class: 't-glaze' }, svg);
      glaze(g, TW / 2, R, R * .985, tone, interactive ? { dot: false, motifR: .6 } : {});
      if (interactive) {
        el('path', { d: hexD(TW / 2, R, R * .86, 8), class: 't-focus' }, svg);
        const s = document.createElement('span');
        s.className = 'tile__label';
        s.textContent = labels[pos] || '';
        t.appendChild(s);
      } else {
        t.classList.add('is-glazed');
      }
      host.appendChild(t);
      tiles[pos] = t;
    });
    return tiles;
  }

  /* ---------------- Story illustrations ---------------- */
  const ART = {
    // Many directions: a small hive where winding paths arrive from every side.
    directions(svg) {
      const C = { x: 300, y: 250 }, r = 27, d = S3 * r + 5;
      const P = [C, ...DIRS.slice(1).map((v) => ({ x: C.x + d * v.x, y: C.y + d * v.y }))];
      const ends = [
        null,
        [[420, 250], [470, 118], [548, 150]],
        [[372, 372], [474, 330], [522, 432]],
        [[246, 384], [238, 468], [150, 448]],
        [[168, 252], [140, 344], [56, 300]],
        [[214, 140], [120, 176], [104, 86]],
        [[362, 136], [440, 112], [384, 48]],
      ];
      // faint honeycomb ground
      for (let q = -6; q <= 6; q++) for (let rr = -5; rr <= 5; rr++) {
        const x = C.x + 58 * (q + rr / 2), y = C.y + 58 * rr * (S3 / 2);
        if (x < -40 || x > 640 || y < -40 || y > 540) continue;
        el('path', { d: hexD(x, y, 30, 4), fill: 'none', stroke: 'rgba(255,255,255,.04)', 'stroke-width': 1.5 }, svg);
      }
      ends.forEach((e, i) => {
        if (!e) return;
        const p = P[i], tone = TONES[i];
        const path = `M${f(p.x)} ${f(p.y)} C${e[0].join(' ')}, ${e[1].join(' ')}, ${e[2].join(' ')}`;
        el('path', { d: path, fill: 'none', stroke: 'rgba(255,255,255,.07)', 'stroke-width': 12, 'stroke-linecap': 'round' }, svg);
        el('path', { d: path, fill: 'none', stroke: tone.c, 'stroke-opacity': .75, 'stroke-width': 2.4, 'stroke-dasharray': '1 8', 'stroke-linecap': 'round' }, svg);
        const [x, y] = e[2];
        el('circle', { cx: x, cy: y, r: 20, fill: tone.c, opacity: .14 }, svg);
        el('circle', { cx: x, cy: y, r: 9, fill: tone.c, stroke: '#0A1240', 'stroke-width': 3 }, svg);
      });
      P.forEach((p, i) => glaze(svg, p.x, p.y, r, TONES[i], { dot: false, motif: false }));
    },

    // Seven trials on a winding road, a flag on the summit.
    khan(svg) {
      el('path', { d: 'M0 360 L80 300 L150 330 L230 270 L330 340 L430 280 L520 330 L600 290 L600 500 L0 500Z', fill: '#22348A', opacity: .55 }, svg);
      el('path', { d: 'M-30 500 L140 112 L250 260 L300 230 L420 500Z', fill: '#22348A' }, svg);
      el('path', { d: 'M140 112 L104 194 L124 182 L140 200 L160 180 L178 190Z', fill: '#E9F5F3', opacity: .85 }, svg);
      el('path', { d: 'M0 470 L120 410 L230 450 L340 400 L450 450 L560 410 L600 430 L600 500 L0 500Z', fill: '#0A1240', opacity: .85 }, svg);
      // the road: starts bottom-right (RTL), climbs to the summit
      const pts = [[530, 450], [420, 418], [478, 352], [360, 318], [420, 258], [300, 238], [226, 186], [140, 116]];
      let d = `M${pts[0][0]} ${pts[0][1]}`;
      for (let i = 1; i < pts.length; i++) {
        const [x0, y0] = pts[i - 1], [x1, y1] = pts[i];
        d += ` C${x0 - 40} ${y0 - 8}, ${x1 + 56} ${y1 + 18}, ${x1} ${y1}`;
      }
      el('path', { d, fill: 'none', stroke: 'rgba(255,255,255,.12)', 'stroke-width': 14, 'stroke-linecap': 'round' }, svg);
      el('path', { d, fill: 'none', stroke: '#7FE3D8', 'stroke-width': 2.5, 'stroke-dasharray': '2 9', 'stroke-linecap': 'round' }, svg);
      // flag on the summit
      el('line', { x1: 140, y1: 114, x2: 140, y2: 46, stroke: '#E9F5F3', 'stroke-width': 4, 'stroke-linecap': 'round' }, svg);
      el('path', { d: 'M142 50 Q164 42 184 52 Q204 62 224 54 L224 86 Q204 94 184 84 Q164 74 142 82Z', fill: '#F5B82E', stroke: '#0A1240', 'stroke-width': 3, 'stroke-linejoin': 'round' }, svg);
      el('circle', { cx: 140, cy: 44, r: 5, fill: '#E9F5F3' }, svg);
      // seven trials
      pts.slice(0, 7).forEach(([x, y], i) => {
        el('path', { d: hexD(x, y + 4, 17, 3), fill: '#0A1240', opacity: .5 }, svg);
        el('path', { d: hexD(x, y, 17, 3), fill: i < 3 ? '#2EC4B6' : '#E9F5F3', stroke: '#0A1240', 'stroke-width': 3 }, svg);
        const t = el('text', { x, y: y + 7, 'text-anchor': 'middle', 'font-family': 'Lalezar', 'font-size': 18, fill: '#0A1240' }, svg);
        t.textContent = fa(i + 1);
      });
      el('ellipse', { cx: 470, cy: 110, rx: 70, ry: 16, fill: '#fff', opacity: .05 }, svg);
      el('ellipse', { cx: 420, cy: 150, rx: 46, ry: 11, fill: '#fff', opacity: .04 }, svg);
    },

    // Seven valleys, seven birds, a plain sun disc ahead.
    valleys(svg) {
      el('circle', { cx: 130, cy: 120, r: 84, fill: '#FFD978', opacity: .07 }, svg);
      el('circle', { cx: 130, cy: 120, r: 58, fill: '#FFD978', opacity: .12 }, svg);
      el('circle', { cx: 130, cy: 120, r: 36, fill: '#FFD978' }, svg);
      el('circle', { cx: 130, cy: 120, r: 36, fill: 'none', stroke: '#F5B82E', 'stroke-width': 4 }, svg);
      const shades = ['#4C5FC7', '#3D4FB4', '#3343A3', '#2A3992', '#22348A', '#18276B', '#101B52'];
      shades.forEach((c, i) => {
        const y = 300 + i * 26;
        el('path', { d: `M0 ${y + 20} Q 150 ${y - 30 + (i % 2) * 30} 300 ${y + 10} T 600 ${y} V500 H0Z`, fill: c, opacity: .9 }, svg);
      });
      el('path', { d: 'M500 320 C 420 260, 260 200, 176 146', fill: 'none', stroke: 'rgba(255,255,255,.2)', 'stroke-dasharray': '2 8', 'stroke-width': 2, 'stroke-linecap': 'round' }, svg);
      const flock = [[470, 300, 1], [430, 265, .95], [510, 250, .9], [380, 235, .9], [460, 210, .85], [340, 195, .8], [410, 170, .8]];
      const birdTones = [1, 6, 0, 4, 3, 2, 5];
      flock.forEach(([x, y, s], i) => {
        const g = el('g', { transform: `translate(${x} ${y}) scale(${s})` }, svg);
        el('path', { d: 'M-22 -6 Q -10 -14 0 2 Q 10 -14 22 -6 Q 10 -6 0 8 Q -10 -6 -22 -6Z', fill: TONES[birdTones[i]].c }, g);
      });
    },
  };

  function buildArt() {
    $$('[data-art]').forEach((box) => {
      const svg = el('svg', { viewBox: '0 0 600 500', 'aria-hidden': 'true', preserveAspectRatio: 'xMidYMid slice' });
      ART[box.dataset.art](svg);
      box.appendChild(svg);
    });
  }

  /* ---------------- Beliefs hive ---------------- */
  const BELIEFS = [
    { label: 'لذت', title: 'یادگیری باید شیرین باشد', desc: 'کسی که از یادگیری لذت نبرد، ادامه‌اش نمی‌دهد. برای همین، لذت‌بخش بودن برای ما اصل کار است.' },
    { label: 'قدم کوچک', title: 'قدم‌های کوچک، نتیجه‌های بزرگ', desc: 'درس‌ها را کوتاه می‌سازیم؛ آن‌قدر که بشود همین امروز تمامش کرد و فردا با علاقه برگشت.' },
    { label: 'پیشرفت', title: 'پیشرفتت را می‌بینی', desc: 'همیشه معلوم است چقدر جلو آمده‌ای. هر مرحله‌ای که تمام می‌شود، یک تشویق کوچک دارد.' },
    { label: 'بدون ترس', title: 'اشتباه کردن ایرادی ندارد', desc: 'در بازی اگر ببازی، دوباره امتحان می‌کنی. یادگیری هم باید همین‌طور باشد: بدون ترس از اشتباه.' },
    { label: 'همراهی', title: 'با هم بهتر یاد می‌گیریم', desc: 'یادگیری کنار دیگران آسان‌تر است. می‌خواهیم آدم‌ها پیشرفت همدیگر را ببینند و به هم کمک کنند.' },
    { label: 'کاربردی', title: 'آموزش باید به کار بیاید', desc: 'چیزی یاد می‌دهیم که همین فردا به کارت بیاید؛ به زبان خودمان و با مثال‌هایی از زندگی خودمان.' },
    { label: 'کیفیت', title: 'اول کیفیت، بعد سرعت', desc: 'کمتر می‌سازیم، اما بهتر. هر پروژه باید آن‌قدر خوب باشد که خودمان هم دوست داشته باشیم با آن یاد بگیریم.' },
  ];
  // belief 0 sits in the centre; the rest go round from the top-right, counter-clockwise (RTL)
  const beliefAt = (pos) => (pos === 0 ? 0 : 7 - pos);
  const posOf = (b) => (b === 0 ? 0 : 7 - b);

  function beliefsHive() {
    const host = $('#belief-hive');
    const labels = TONES.map((_, pos) => BELIEFS[beliefAt(pos)].label);
    const tiles = buildHive(host, { interactive: true, labels });
    const glazed = new Set();
    const card = $('#belief-card');
    const dots = $('#belief-dots');
    dots.innerHTML = BELIEFS.map((_, b) => `<li style="--c:${TONES[posOf(b)].c}"></li>`).join('');

    tiles.forEach((t, pos) => {
      const b = BELIEFS[beliefAt(pos)];
      t.setAttribute('aria-label', `باور: ${b.title}`);
      t.setAttribute('aria-pressed', 'false');
      t.addEventListener('click', () => select(pos));
    });

    function select(pos) {
      const bi = beliefAt(pos), b = BELIEFS[bi], tone = TONES[pos], t = tiles[pos];
      const fresh = !glazed.has(pos);
      glazed.add(pos);

      tiles.forEach((n, k) => {
        n.classList.toggle('is-glazed', glazed.has(k));
        n.classList.toggle('is-current', k === pos);
        n.setAttribute('aria-pressed', String(glazed.has(k)));
      });
      if (fresh) { t.classList.remove('pop'); void t.offsetWidth; t.classList.add('pop'); }
      $$('li', dots).forEach((d, k) => d.classList.toggle('is-on', glazed.has(posOf(k))));

      $('[data-title]', card).textContent = b.title;
      $('[data-desc]', card).textContent = b.desc;
      card.style.setProperty('--c', tone.c);
      card.style.setProperty('--light', tone.light);
      card.classList.add('is-filled');
      card.classList.remove('flash'); void card.offsetWidth; card.classList.add('flash');

      const n = glazed.size;
      $('[data-lit]').textContent = n === 7
        ? 'هر هفت کاشی رنگ شد. این هم هفت باور هفت‌سو!'
        : `${fa(n)} از ${fa(7)} کاشی رنگ شد`;

      if (n === 7 && !host.classList.contains('is-complete')) {
        host.classList.add('is-complete');
        celebrate(host);
      }
    }
  }

  function celebrate(target) {
    if (REDUCED || typeof confetti !== 'function') return;
    const r = target.getBoundingClientRect();
    const origin = { x: (r.left + r.width / 2) / innerWidth, y: (r.top + r.height / 2) / innerHeight };
    const shared = { origin, colors: TONES.map((t) => t.c).concat('#FFFFFF'), disableForReducedMotion: true };
    confetti({ ...shared, particleCount: 70, spread: 360, startVelocity: 24, gravity: .6, scalar: 1, shapes: ['square'], ticks: 160 });
    setTimeout(() => confetti({ ...shared, particleCount: 50, spread: 360, startVelocity: 16, gravity: .5, scalar: .8, shapes: ['circle'], ticks: 140 }), 180);
  }

  /* ---------------- Growing honeycomb (future projects) ---------------- */
  function comb() {
    const box = $('#comb'), svg = $('#comb-svg');
    const VW = 760, VH = 440, C = { x: VW / 2, y: VH / 2 }, r = 30, d = S3 * r + 5;
    const AX_POS = { '0,0': 0, '1,0': 1, '0,1': 2, '-1,1': 3, '-1,0': 4, '0,-1': 5, '1,-1': 6 };
    const NEXT = '1,1';
    const fadeBy = [1, 1, .62, .38, .22, .12, .06];
    const blur = el('filter', { id: 'combGlow', x: '-60%', y: '-60%', width: '220%', height: '220%' }, el('defs', {}, svg));
    el('feGaussianBlur', { stdDeviation: 12 }, blur);
    const slots = el('g', {}, svg), hive = el('g', {}, svg);
    let next;
    for (let q = -7; q <= 7; q++) {
      for (let s = -5; s <= 5; s++) {
        const dist = (Math.abs(q) + Math.abs(s) + Math.abs(q + s)) / 2;
        if (dist > 6) continue;
        const x = C.x + d * (q + s / 2), y = C.y + d * s * (S3 / 2);
        if (x - r < 0 || x + r > VW || y - r < 0 || y + r > VH) continue;
        const key = `${q},${s}`;
        if (key in AX_POS) glaze(hive, x, y, r, TONES[AX_POS[key]], { dot: false, motif: false });
        else if (key === NEXT) next = { x, y };
        else el('path', { d: hexD(x, y, r * .94, 5), class: 'comb-slot', opacity: fadeBy[dist] }, slots);
      }
    }
    el('path', { d: hexD(next.x, next.y, r, 5), class: 'comb-next-glow', filter: 'url(#combGlow)' }, svg);
    el('path', { d: hexD(next.x, next.y, r * .94, 5), class: 'comb-next' }, svg);
    el('circle', { cx: next.x, cy: next.y, r: 5, fill: '#F5B82E' }, svg);
    const cap = document.createElement('span');
    cap.className = 'comb-caption';
    cap.textContent = 'اولین پروژه، به‌زودی';
    cap.style.left = `${f((next.x / VW) * 100)}%`;
    cap.style.top = `${f(((next.y + r + 10) / VH) * 100)}%`;
    box.appendChild(cap);
  }

  /* ---------------- Intro (the one orchestrated moment) ---------------- */
  function intro(tiles) {
    if (!window.gsap || REDUCED) return;
    const ring = [6, 5, 4, 3, 2, 1].map((p) => tiles[p]);
    const dir = [6, 5, 4, 3, 2, 1].map((p) => DIRS[p]);
    const centre = tiles[0];
    const tl = gsap.timeline({ defaults: { ease: 'power3.out' } });
    tl.from(ring, {
      x: (i) => dir[i].x * 240, y: (i) => dir[i].y * 240 - 60,
      rotation: (i) => (i % 2 ? -1 : 1) * 120, scale: .35, opacity: 0,
      duration: .95, ease: 'back.out(1.5)', stagger: .14,
    }, .2)
      .from(centre, { y: -320, scale: 1.35, opacity: 0, duration: .6, ease: 'power3.in' }, '-=.25')
      .addLabel('land')
      .to(ring, { x: (i) => dir[i].x * 12, y: (i) => dir[i].y * 12, duration: .13, ease: 'power2.out', yoyo: true, repeat: 1 }, 'land')
      .fromTo(centre, { scaleX: 1.1, scaleY: .88 }, { scaleX: 1, scaleY: 1, duration: .6, ease: 'elastic.out(1, .45)' }, 'land')
      .from('.hero-word', { y: 40, opacity: 0, duration: .9 }, 'land+=.15')
      .from('.hero-line', { y: 16, opacity: 0, duration: .7 }, 'land+=.4')
      .from('.scroll-cue', { opacity: 0, duration: .6 }, 'land+=.7');
    setTimeout(() => tl.progress(1), 5000); // never leave the hero half-built if rAF stalls
  }

  /* ---------------- Boot ---------------- */
  const heroTiles = buildHive($('#hero-hive'));
  buildArt();
  beliefsHive();
  comb();
  intro(heroTiles);
  $('[data-year]').textContent = fa(new Date().getFullYear());
})();
