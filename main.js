/* S.A Marketing — رفتارهای صفحه (بدون وابستگی) */
(() => {
  'use strict';
  const $ = (s, r = document) => r.querySelector(s);
  const $$ = (s, r = document) => [...r.querySelectorAll(s)];
  const reduce = matchMedia('(prefers-reduced-motion: reduce)').matches;

  const header = $('.header');
  const burger = $('.burger');
  const nav = $('#nav');

  /* --- تقسیم تیتر اصلی به کلمه برای انیمیشن --- */
  $$('[data-split]').forEach(el => {
    let i = 0;
    const wrap = (node) => {
      [...node.childNodes].forEach(n => {
        if (n.nodeType === 3) {
          const frag = document.createDocumentFragment();
          n.textContent.split(/(\s+)/).forEach(part => {
            if (!part.trim()) { frag.append(part); return; }
            const s = document.createElement('span');
            s.className = 'w'; s.style.setProperty('--i', i++); s.textContent = part;
            frag.append(s);
          });
          n.replaceWith(frag);
        } else if (n.nodeType === 1) {
          // عبارت برجسته (em) یک‌تکه بماند تا خط نشکند
          if (n.tagName === 'EM') { n.classList.add('w'); n.style.setProperty('--i', i++); } else wrap(n);
        }
      });
    };
    wrap(el);
  });

  /* --- ظاهر شدن هنگام اسکرول --- */
  const revealEls = $$('.rv, [data-split]');
  if ('IntersectionObserver' in window && !reduce) {
    const io = new IntersectionObserver((entries) => {
      entries.forEach(e => { if (e.isIntersecting) { e.target.classList.add('in'); io.unobserve(e.target); } });
    }, { threshold: .15, rootMargin: '0px 0px -6% 0px' });
    revealEls.forEach(el => io.observe(el));
  } else {
    revealEls.forEach(el => el.classList.add('in'));
  }

  /* --- منوی موبایل --- */
  const setMenu = (open) => {
    nav.classList.toggle('is-open', open);
    burger.setAttribute('aria-expanded', String(open));
  };
  burger.addEventListener('click', (e) => { e.stopPropagation(); setMenu(!nav.classList.contains('is-open')); });
  nav.addEventListener('click', (e) => { if (e.target.closest('a')) setMenu(false); });
  document.addEventListener('click', (e) => {
    if (nav.classList.contains('is-open') && !nav.contains(e.target)) setMenu(false);
  });
  document.addEventListener('keydown', (e) => {
    if (e.key === 'Escape' && nav.classList.contains('is-open')) { setMenu(false); burger.focus(); }
  });

  /* --- هایلایت منوی فعال --- */
  const links = $$('.nav [data-spy]');
  const sections = $$('[data-section]');
  const spy = () => {
    const y = scrollY + innerHeight * .35;
    let cur = null;
    sections.forEach(s => { if (s.offsetTop <= y) cur = s; });
    const id = cur ? (cur.dataset.parent || cur.id) : '';
    links.forEach(a => a.classList.toggle('is-active', a.dataset.spy === id));
  };

  /* --- اسکرول: نوار پیشرفت، سربرگ، دکمهٔ بالا --- */
  const bar = $('.progress i');
  const topBtn = $('.fab--top');
  let ticking = false;
  const onScroll = () => {
    if (ticking) return;
    ticking = true;
    requestAnimationFrame(() => {
      const max = document.documentElement.scrollHeight - innerHeight;
      bar.style.setProperty('--p', max > 0 ? (scrollY / max).toFixed(4) : 0);
      header.classList.toggle('is-scrolled', scrollY > 20);
      topBtn.classList.toggle('is-on', scrollY > 700);
      spy();
      ticking = false;
    });
  };
  addEventListener('scroll', onScroll, { passive: true });
  addEventListener('resize', onScroll);
  onScroll();
  topBtn.addEventListener('click', () => scrollTo({ top: 0, behavior: reduce ? 'auto' : 'smooth' }));

  /* --- تب‌های خدمات --- */
  const tabs = $$('.tab');
  const select = (i, focus) => {
    tabs.forEach((t, k) => {
      const on = k === i;
      t.setAttribute('aria-selected', on);
      t.tabIndex = on ? 0 : -1;
      $('#' + t.getAttribute('aria-controls')).hidden = !on;
      if (on && focus) t.focus();
    });
  };
  tabs.forEach((t, i) => {
    t.addEventListener('click', () => select(i));
    t.addEventListener('keydown', (e) => {
      // در حالت راست‌به‌چپ، فلش راست = تب قبلی
      const dir = { ArrowLeft: 1, ArrowRight: -1 }[e.key];
      if (dir) { e.preventDefault(); select((i + dir + tabs.length) % tabs.length, true); }
      if (e.key === 'Home') { e.preventDefault(); select(0, true); }
      if (e.key === 'End') { e.preventDefault(); select(tabs.length - 1, true); }
    });
  });
  // لینک‌های بخش «چه کمکی می‌تونیم بکنیم؟» تب مربوطه را باز می‌کنند
  $$('[data-tab]').forEach(a => a.addEventListener('click', () => select(+a.dataset.tab)));

  /* --- شمارندهٔ اعداد (نمایش با ارقام فارسی) --- */
  const fa = new Intl.NumberFormat('fa-IR', { useGrouping: false });
  const counters = $$('[data-count]');
  if ('IntersectionObserver' in window && !reduce) {
    const co = new IntersectionObserver((entries) => {
      entries.forEach(e => {
        if (!e.isIntersecting) return;
        co.unobserve(e.target);
        const el = e.target, end = +el.dataset.count, t0 = performance.now(), dur = 1400;
        const tick = (t) => {
          const p = Math.min((t - t0) / dur, 1);
          el.textContent = fa.format(Math.round(end * (1 - Math.pow(1 - p, 3))));
          if (p < 1) requestAnimationFrame(tick);
        };
        requestAnimationFrame(tick);
      });
    }, { threshold: .6 });
    counters.forEach(c => co.observe(c));
  }

  /* --- پنجرهٔ پخش ویدیو / نمایش عکس نمونه‌کارها --- */
  const box = $('#lightbox');
  if (box && typeof box.showModal === 'function') {
    const stage = $('.lightbox__stage', box);
    const ttl = $('.lightbox__title', box);
    let opener = null;
    const close = () => { if (box.open) box.close(); };
    $$('.work__media').forEach(btn => btn.addEventListener('click', () => {
      opener = btn;
      stage.textContent = '';
      let el;
      if (btn.dataset.video) {
        el = document.createElement('video');
        el.src = btn.dataset.video;
        el.controls = true; el.autoplay = true; el.playsInline = true;
        el.poster = btn.querySelector('img')?.getAttribute('src') || '';
      } else {
        el = document.createElement('img');
        el.src = btn.dataset.image; el.alt = btn.dataset.title || '';
      }
      stage.append(el);
      ttl.textContent = btn.dataset.title || '';
      box.showModal();
      if (el.play) el.play().catch(() => {});   // اگر مرورگر پخش خودکار را نپذیرفت، کاربر دکمهٔ پخش را می‌زند
    }));
    $('.lightbox__close', box).addEventListener('click', close);
    // کلیک روی پس‌زمینهٔ تیره پنجره را می‌بندد
    box.addEventListener('click', (e) => { if (e.target === box) close(); });
    // با بسته شدن، ویدیو متوقف و حذف می‌شود
    box.addEventListener('close', () => { stage.textContent = ''; opener && opener.focus(); });
  }
})();
