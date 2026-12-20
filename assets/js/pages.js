/* Shared script for the secondary pages (main.js is only for the homepage).
   - footer year in Persian digits
   - header: glass state on scroll + mobile menu
   - reveal-on-scroll, card spotlight
   - scroll-spy for [data-spy] navs, reading progress, expand/collapse all */
(() => {
  'use strict';
  document.documentElement.classList.add('js');
  const reduce = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  const fa = (n) => String(n).replace(/\d/g, (d) => '۰۱۲۳۴۵۶۷۸۹'[d]);

  document.querySelectorAll('[data-year]').forEach((node) => {
    node.textContent = fa(new Date().getFullYear());
  });

  /* Header */
  const nav = document.querySelector('[data-nav]');
  const progress = document.querySelector('[data-progress]');
  const onScroll = () => {
    if (nav) nav.classList.toggle('is-scrolled', window.scrollY > 12);
    if (progress) {
      const max = document.documentElement.scrollHeight - window.innerHeight;
      progress.style.setProperty('--p', max > 0 ? Math.min(1, window.scrollY / max) : 0);
    }
  };
  window.addEventListener('scroll', onScroll, { passive: true });
  onScroll();

  const toggle = document.querySelector('.nav-toggle');
  const sheet = document.getElementById('nav-sheet');
  if (toggle && sheet) {
    const set = (open) => {
      toggle.setAttribute('aria-expanded', String(open));
      toggle.setAttribute('aria-label', open ? 'بستن منو' : 'باز کردن منو');
      sheet.hidden = !open;
      if (open && nav) nav.classList.add('is-scrolled');
      else onScroll();
    };
    toggle.addEventListener('click', () => set(sheet.hidden));
    document.addEventListener('keydown', (e) => { if (e.key === 'Escape' && !sheet.hidden) { set(false); toggle.focus(); } });
    sheet.addEventListener('click', (e) => { if (e.target.closest('a')) set(false); });
  }

  /* Reveal */
  const revealEls = document.querySelectorAll('[data-reveal]');
  if (!reduce && 'IntersectionObserver' in window) {
    const io = new IntersectionObserver((entries) => {
      entries.forEach((entry) => {
        if (entry.isIntersecting) { entry.target.classList.add('is-in'); io.unobserve(entry.target); }
      });
    }, { rootMargin: '0px 0px -8% 0px', threshold: 0.08 });
    revealEls.forEach((el) => io.observe(el));
  } else {
    revealEls.forEach((el) => el.classList.add('is-in'));
  }

  /* Card spotlight */
  if (!reduce) {
    document.addEventListener('pointermove', (e) => {
      const card = e.target.closest && e.target.closest('.card');
      if (!card) return;
      const r = card.getBoundingClientRect();
      card.style.setProperty('--mx', `${e.clientX - r.left}px`);
      card.style.setProperty('--my', `${e.clientY - r.top}px`);
    }, { passive: true });
  }

  /* Scroll-spy */
  document.querySelectorAll('[data-spy]').forEach((spyNav) => {
    const links = [...spyNav.querySelectorAll('a[href^="#"]')];
    const targets = links.map((a) => document.getElementById(decodeURIComponent(a.hash.slice(1)))).filter(Boolean);
    if (!targets.length || !('IntersectionObserver' in window)) return;
    const visible = new Map();
    const activate = () => {
      let current = null;
      targets.forEach((t) => { if (visible.get(t)) current = current || t; });
      if (!current) return;
      links.forEach((a) => {
        const on = a.hash === `#${current.id}`;
        a.classList.toggle('is-active', on);
        if (on) {
          a.setAttribute('aria-current', 'true');
          const box = a.parentElement.closest('.subnav__inner');
          if (box) box.scrollTo({ left: a.offsetLeft - box.clientWidth / 2 + a.clientWidth / 2, behavior: reduce ? 'auto' : 'smooth' });
        } else a.removeAttribute('aria-current');
      });
    };
    const io = new IntersectionObserver((entries) => {
      entries.forEach((en) => visible.set(en.target, en.isIntersecting));
      activate();
    }, { rootMargin: '-30% 0px -60% 0px' });
    targets.forEach((t) => io.observe(t));
  });

  /* On small screens, start long accordions collapsed (first item stays open).
     Without JS everything stays open. */
  if (window.matchMedia('(max-width: 767px)').matches) {
    document.querySelectorAll('[data-collapse-mobile]').forEach((scope) => {
      scope.querySelectorAll(':scope > details').forEach((d, i) => { d.open = i === 0; });
    });
  }

  /* A link (or URL hash) pointing at a collapsed <details> opens it */
  const openTarget = (hash) => {
    if (!hash || hash.length < 2) return;
    const t = document.getElementById(decodeURIComponent(hash.slice(1)));
    if (t && t.tagName === 'DETAILS') t.open = true;
  };
  document.addEventListener('click', (e) => {
    const a = e.target.closest && e.target.closest('a[href^="#"]');
    if (a) openTarget(a.hash);
  });
  openTarget(location.hash);

  /* Expand / collapse all accordions */
  document.querySelectorAll('[data-toggle-all]').forEach((btn) => {
    const scope = document.querySelector(btn.dataset.toggleAll);
    if (!scope) return;
    const items = [...scope.querySelectorAll('details')];
    const label = () => {
      const allOpen = items.every((d) => d.open);
      btn.textContent = allOpen ? 'بستن همه' : 'باز کردن همه';
      btn.setAttribute('aria-expanded', String(allOpen));
    };
    btn.addEventListener('click', () => {
      const open = !items.every((d) => d.open);
      items.forEach((d) => { d.open = open; });
      label();
    });
    items.forEach((d) => d.addEventListener('toggle', label));
    label();
  });
})();
