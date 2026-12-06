/* EduDistance | sayt skriptləri (asılılıqsız) */
(function () {
  'use strict';
  var $ = function (s, c) { return (c || document).querySelector(s); };
  var $$ = function (s, c) { return Array.prototype.slice.call((c || document).querySelectorAll(s)); };
  var reduce = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  var body = document.body;

  /* header kölgəsi */
  var hdr = $('#hdr');
  var onScroll = function () { if (hdr) hdr.classList.toggle('is-stuck', window.scrollY > 8); };
  window.addEventListener('scroll', onScroll, { passive: true }); onScroll();

  /* desktop dropdown: klaviatura və toxunma üçün */
  $$('.nav__item.has-drop > .nav__link').forEach(function (a) {
    var li = a.parentNode;
    a.addEventListener('keydown', function (e) {
      if (e.key === 'ArrowDown' || e.key === ' ') { e.preventDefault(); li.classList.add('is-open'); a.setAttribute('aria-expanded', 'true'); var f = $('a', li.querySelector('.drop, .mega')); if (f) f.focus(); }
      if (e.key === 'Escape') { li.classList.remove('is-open'); a.setAttribute('aria-expanded', 'false'); }
    });
    li.addEventListener('focusout', function (e) { if (!li.contains(e.relatedTarget)) { li.classList.remove('is-open'); a.setAttribute('aria-expanded', 'false'); } });
    a.addEventListener('click', function (e) {
      if (window.matchMedia('(hover: none)').matches && !li.classList.contains('is-open')) { e.preventDefault(); $$('.nav__item.is-open').forEach(function (o) { o.classList.remove('is-open'); }); li.classList.add('is-open'); }
    });
  });

  /* mobil panel */
  var drawer = $('#drawer');
  var lastFocus = null;
  function drawerOpen(open) {
    if (!drawer) return;
    drawer.classList.toggle('is-open', open);
    drawer.setAttribute('aria-hidden', open ? 'false' : 'true');
    $$('.js-drawer-open').forEach(function (b) { b.setAttribute('aria-expanded', open ? 'true' : 'false'); });
    body.style.overflow = open ? 'hidden' : '';
    if (open) { lastFocus = document.activeElement; setTimeout(function () { var b = $('.drawer__head .js-drawer-close'); if (b) b.focus(); }, 50); }
    else if (lastFocus) lastFocus.focus();
  }
  $$('.js-drawer-open').forEach(function (b) { b.addEventListener('click', function () { drawerOpen(true); }); });
  $$('.js-drawer-close').forEach(function (b) { b.addEventListener('click', function () { drawerOpen(false); }); });
  $$('.mnav__toggle').forEach(function (b) {
    b.addEventListener('click', function () {
      var sub = b.nextElementSibling, open = !sub.classList.contains('is-open');
      sub.classList.toggle('is-open', open); b.setAttribute('aria-expanded', open ? 'true' : 'false');
    });
  });

  /* axtarış */
  var search = $('#search'), sInput = $('#searchInput'), sRes = $('#searchRes'), sQuick = sRes ? sRes.innerHTML : '', sTimer = null, sSel = -1;
  function searchOpen(open) {
    if (!search) return;
    search.classList.toggle('is-open', open);
    search.setAttribute('aria-hidden', open ? 'false' : 'true');
    body.style.overflow = open ? 'hidden' : '';
    if (open) setTimeout(function () { sInput.focus(); }, 60);
  }
  $$('.js-search-open').forEach(function (b) { b.addEventListener('click', function () { searchOpen(true); }); });
  $$('.js-search-close').forEach(function (b) { b.addEventListener('click', function () { searchOpen(false); }); });
  var esc = function (s) { return String(s).replace(/[&<>"']/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]; }); };
  /* axtarış mənbəyi: serverdə PHP, statik nüsxədə yerli indeks */
  var sIndex = null;
  function searchQuery(q) {
    if (!window.EDU.static) return fetch(window.EDU.search + '?format=json&q=' + encodeURIComponent(q)).then(function (r) { return r.json(); });
    var load = sIndex ? Promise.resolve(sIndex) : fetch(window.EDU.search + 'data.json').then(function (r) { return r.json(); }).then(function (d) { sIndex = d; return d; });
    return load.then(function (d) {
      var norm = function (s) { return String(s).replace(/İ/g, 'i').replace(/I/g, 'i').toLowerCase().replace(/ı/g, 'i').replace(/\u0307/g, ''); };
      var n = norm(q);
      var t = d.filter(function (h) { return norm(h.title).indexOf(n) > -1; });
      var x = d.filter(function (h) { return t.indexOf(h) < 0 && norm(h.text).indexOf(n) > -1; });
      return t.concat(x);
    });
  }
  /* statik nüsxədə axtarış səhifəsi */
  var hitsBox = $('.js-static-hits');
  if (window.EDU.static && hitsBox) {
    var q0 = (new URLSearchParams(location.search).get('q') || '').trim();
    if (q0.length > 1) searchQuery(q0).then(function (list) {
      hitsBox.innerHTML = list.length ? '<p class="muted">' + list.length + ' nəticə: «' + esc(q0) + '»</p><ul class="hits">' + list.map(function (h) { return '<li><a href="' + esc(h.url) + '"><span><small>' + esc(h.type) + '</small><b>' + esc(h.title) + '</b><em>' + esc(h.text.slice(0, 150)) + '</em></span></a></li>'; }).join('') + '</ul>' : '<p class="empty">Heç nə tapılmadı.</p>';
    });
  }
  if (sInput) {
    sInput.addEventListener('input', function () {
      clearTimeout(sTimer);
      var q = sInput.value.trim();
      if (q.length < 2) { sRes.innerHTML = sQuick; return; }
      sTimer = setTimeout(function () {
        searchQuery(q).then(function (list) {
          sSel = -1;
          if (!list.length) { sRes.innerHTML = '<p class="search__empty">Heç nə tapılmadı. Enter ilə bütün nəticələrə baxın.</p>'; return; }
          sRes.innerHTML = list.map(function (h) { return '<a class="search__hit" href="' + esc(h.url) + '"><b>' + esc(h.title) + '</b><small>' + esc(h.type) + '</small></a>'; }).join('');
        }).catch(function () {});
      }, 180);
    });
    sInput.addEventListener('keydown', function (e) {
      var hits = $$('.search__hit', sRes);
      if (!hits.length) return;
      if (e.key === 'ArrowDown' || e.key === 'ArrowUp') {
        e.preventDefault();
        sSel = (sSel + (e.key === 'ArrowDown' ? 1 : -1) + hits.length) % hits.length;
        hits.forEach(function (h, i) { h.classList.toggle('is-sel', i === sSel); });
      }
      if (e.key === 'Enter' && sSel >= 0) { e.preventDefault(); location.href = hits[sSel].href; }
    });
  }
  document.addEventListener('keydown', function (e) {
    if (e.key === 'Escape') { searchOpen(false); drawerOpen(false); lbClose(); }
    if ((e.key === '/' || (e.key === 'k' && (e.metaKey || e.ctrlKey))) && !/input|textarea|select/i.test(document.activeElement.tagName)) { e.preventDefault(); searchOpen(true); }
  });

  /* tab filtrləri (kurslar, xaricdə təhsil) */
  $$('.js-tabs').forEach(function (tabs) {
    var grid = tabs.getAttribute('data-grid') ? document.getElementById(tabs.getAttribute('data-grid')) : (tabs.closest('section') || document).querySelector('.js-filter-grid');
    if (!grid) return;
    $$('button[data-filter]', tabs).forEach(function (b) {
      b.addEventListener('click', function () {
        var f = b.getAttribute('data-filter');
        $$('button', tabs).forEach(function (x) { x.classList.toggle('is-active', x === b); x.setAttribute('aria-selected', x === b ? 'true' : 'false'); });
        $$('[data-cat]', grid).forEach(function (c) {
          var show = f === 'all' || c.getAttribute('data-cat') === f;
          c.hidden = !show;
          if (show && !reduce) { c.style.animation = 'none'; c.offsetHeight; c.style.animation = ''; }
        });
        grid.dispatchEvent(new Event('filtered'));
        var prm = tabs.getAttribute('data-param');
        if (prm && !b.hasAttribute('data-init')) { var u = new URL(location.href); if (f === 'all') u.searchParams.delete(prm); else u.searchParams.set(prm, f); history.replaceState(null, '', u); }
      });
    });
    // ?nov=, ?movzu= parametri ilə açılanda uyğun süzgəci seç
    var prm0 = tabs.getAttribute('data-param'), v0 = prm0 ? new URLSearchParams(location.search).get(prm0) : null;
    if (v0) { var b0 = tabs.querySelector('button[data-filter="' + v0.replace(/"/g, '') + '"]'); if (b0 && !b0.classList.contains('is-active')) { b0.setAttribute('data-init', '1'); b0.click(); b0.removeAttribute('data-init'); } }
  });

  /* ?kurs= ilə gələndə kurs seçimini doldur */
  var kurs = new URLSearchParams(location.search).get('kurs');
  if (kurs) $$('select[name="course"]').forEach(function (s) { $$('option', s).forEach(function (o) { if (o.value === kurs || o.textContent === kurs) s.value = o.value; }); });

  /* üfüqi zolaqlar */
  $$('.js-scroll').forEach(function (b) {
    b.addEventListener('click', function () {
      var rail = document.getElementById(b.getAttribute('data-target'));
      if (rail) rail.scrollBy({ left: (rail.clientWidth * 0.8) * parseInt(b.getAttribute('data-dir'), 10), behavior: reduce ? 'auto' : 'smooth' });
    });
  });

  /* elan slayderi */
  $$('.js-slider').forEach(function (sl) {
    var slides = $$('.promo__slide', sl), dots = $$('.dots button', sl), i = 0, timer = null, delay = parseInt(sl.getAttribute('data-auto'), 10) || 0;
    if (slides.length < 2) return;
    function go(n) {
      i = (n + slides.length) % slides.length;
      slides.forEach(function (s, k) { s.classList.toggle('is-active', k === i); s.setAttribute('aria-hidden', k === i ? 'false' : 'true'); });
      dots.forEach(function (d, k) { d.classList.toggle('is-active', k === i); });
    }
    function play() { if (delay && !reduce) { clearInterval(timer); timer = setInterval(function () { go(i + 1); }, delay); } }
    dots.forEach(function (d, k) { d.addEventListener('click', function () { go(k); play(); }); });
    var p = $('.js-prev', sl), n = $('.js-next', sl);
    if (p) p.addEventListener('click', function () { go(i - 1); play(); });
    if (n) n.addEventListener('click', function () { go(i + 1); play(); });
    sl.addEventListener('mouseenter', function () { clearInterval(timer); });
    sl.addEventListener('mouseleave', play);
    var x0 = null;
    sl.addEventListener('touchstart', function (e) { x0 = e.touches[0].clientX; }, { passive: true });
    sl.addEventListener('touchend', function (e) { if (x0 === null) return; var dx = e.changedTouches[0].clientX - x0; if (Math.abs(dx) > 40) { go(i + (dx < 0 ? 1 : -1)); play(); } x0 = null; });
    play();
  });

  /* hero slayderi */
  $$('.js-hero').forEach(function (hs) {
    var track = $('.hs__track', hs), cards = $$('.hs__card', hs), bars = $$('.hs__bars button', hs), i = 0, timer = null;
    var delay = parseInt(hs.getAttribute('data-auto'), 10) || 6000;
    if (cards.length < 2) return;
    hs.style.setProperty('--hs-dur', delay + 'ms');
    function go(n) {
      i = (n + cards.length) % cards.length;
      var x = cards[i].offsetLeft - cards[0].offsetLeft;
      track.style.transform = 'translateX(' + (-x) + 'px)';
      cards.forEach(function (c, k) {
        c.classList.toggle('is-active', k === i);
        var a = $('a', c); if (a) a.tabIndex = k === i ? 0 : -1;
      });
      bars.forEach(function (b, k) { b.classList.toggle('is-active', k === i); });
      play();
    }
    function play() { clearTimeout(timer); if (!reduce && !hs.classList.contains('is-paused')) timer = setTimeout(function () { go(i + 1); }, delay); }
    bars.forEach(function (b, k) { b.addEventListener('click', function () { go(k); }); });
    $('.js-prev', hs).addEventListener('click', function () { go(i - 1); });
    $('.js-next', hs).addEventListener('click', function () { go(i + 1); });
    cards.forEach(function (c, k) { c.addEventListener('click', function (e) { if (k !== i) { e.preventDefault(); go(k); } }); });
    hs.addEventListener('mouseenter', function () { hs.classList.add('is-paused'); clearTimeout(timer); });
    hs.addEventListener('mouseleave', function () { hs.classList.remove('is-paused'); play(); });
    hs.addEventListener('focusin', function () { hs.classList.add('is-paused'); clearTimeout(timer); });
    var x0 = null, y0 = null;
    hs.addEventListener('touchstart', function (e) { x0 = e.touches[0].clientX; y0 = e.touches[0].clientY; }, { passive: true });
    hs.addEventListener('touchend', function (e) { if (x0 === null) return; var dx = e.changedTouches[0].clientX - x0, dy = e.changedTouches[0].clientY - y0; if (Math.abs(dx) > 40 && Math.abs(dx) > Math.abs(dy)) go(i + (dx < 0 ? 1 : -1)); x0 = null; });
    window.addEventListener('resize', function () { track.style.transition = 'none'; go(i); track.offsetHeight; track.style.transition = ''; });
    document.addEventListener('visibilitychange', function () { if (document.hidden) clearTimeout(timer); else play(); });
    play();
  });

  /* üfüqi slayderlər: oxlar, siçanla dartma */
  $$('.js-rail').forEach(function (rail) {
    var nav = document.querySelector('.rail-nav[data-rail="' + rail.id + '"]');
    var btns = nav ? $$('button', nav) : [];
    function upd() {
      if (!btns.length) return;
      var max = rail.scrollWidth - rail.clientWidth - 4;
      btns[0].disabled = rail.scrollLeft <= 4;
      btns[1].disabled = rail.scrollLeft >= max;
    }
    btns.forEach(function (b) {
      b.addEventListener('click', function () {
        var step = Math.max(rail.clientWidth * 0.75, 280) * parseInt(b.getAttribute('data-dir'), 10);
        rail.scrollBy({ left: step, behavior: reduce ? 'auto' : 'smooth' });
      });
    });
    rail.addEventListener('scroll', upd, { passive: true });
    window.addEventListener('resize', upd);
    upd();
    var down = false, sx = 0, sl = 0, moved = false;
    rail.addEventListener('mousedown', function (e) { if (e.button !== 0) return; down = true; moved = false; sx = e.pageX; sl = rail.scrollLeft; });
    window.addEventListener('mousemove', function (e) {
      if (!down) return;
      var dx = e.pageX - sx;
      if (!moved && Math.abs(dx) > 6) { moved = true; rail.classList.add('is-drag'); }
      if (moved) { e.preventDefault(); rail.scrollLeft = sl - dx; }
    });
    window.addEventListener('mouseup', function () { if (!down) return; down = false; setTimeout(function () { rail.classList.remove('is-drag'); }, 0); });
    rail.addEventListener('dragstart', function (e) { e.preventDefault(); });
    rail.addEventListener('filtered', function () { rail.scrollTo({ left: 0 }); upd(); });
  });

  /* lightbox (şəkillər və video) */
  var lb = $('#lb'), lbMedia = lb ? $('.lb__media', lb) : null, lbCap = lb ? $('.lb__cap', lb) : null, lbList = [], lbIdx = 0, lbPrev = null;
  function lbShow(k) {
    lbIdx = (k + lbList.length) % lbList.length;
    var it = lbList[lbIdx];
    lbMedia.innerHTML = '<img src="' + esc(it.href) + '" alt="">';
    lbCap.textContent = it.cap || '';
  }
  function lbOpen(list, k) {
    lbList = list; lbPrev = document.activeElement;
    lb.classList.toggle('is-single', list.length < 2);
    lbShow(k);
    lb.classList.add('is-open'); lb.setAttribute('aria-hidden', 'false'); body.style.overflow = 'hidden';
    setTimeout(function () { $('.lb__x', lb).focus(); }, 30);
  }
  function lbClose() {
    if (!lb || !lb.classList.contains('is-open')) return;
    lb.classList.remove('is-open'); lb.setAttribute('aria-hidden', 'true'); body.style.overflow = '';
    setTimeout(function () { lbMedia.innerHTML = ''; }, 250);
    if (lbPrev) lbPrev.focus();
  }
  if (lb) {
    // Məqalə daxilindəki şəkil linkləri də lightbox-da açılsın
    $$('.prose a').forEach(function (a) { if (/\.(webp|jpe?g|png|gif)$/i.test(a.getAttribute('href') || '') && a.querySelector('img')) { a.classList.add('js-lb'); a.setAttribute('data-group', 'prose'); } });
    document.addEventListener('click', function (e) {
      var a = e.target.closest('.js-lb');
      if (!a) return;
      e.preventDefault();
      var g = a.getAttribute('data-group') || '';
      var items = $$('.js-lb[data-group="' + g + '"]').filter(function (x) { return !x.hasAttribute('aria-hidden'); });
      var list = items.map(function (x) { return { href: x.getAttribute('href'), cap: x.getAttribute('data-cap') || '' }; });
      var k = items.indexOf(a);
      lbOpen(list, k < 0 ? 0 : k);
    });
    $('.lb__prev', lb).addEventListener('click', function () { lbShow(lbIdx - 1); });
    $('.lb__next', lb).addEventListener('click', function () { lbShow(lbIdx + 1); });
    $('.js-lb-close', lb).addEventListener('click', lbClose);
    lb.addEventListener('click', function (e) { if (e.target === lb || e.target.classList.contains('lb__fig')) lbClose(); });
    document.addEventListener('keydown', function (e) {
      if (!lb.classList.contains('is-open') || lbList.length < 2) return;
      if (e.key === 'ArrowLeft') lbShow(lbIdx - 1);
      if (e.key === 'ArrowRight') lbShow(lbIdx + 1);
    });
    $$('.js-video').forEach(function (b) {
      b.addEventListener('click', function () {
        lbList = []; lbPrev = b; lb.classList.add('is-single');
        lbMedia.innerHTML = '<iframe src="https://www.youtube-nocookie.com/embed/' + encodeURIComponent(b.getAttribute('data-yt')) + '?autoplay=1&rel=0" allow="autoplay; encrypted-media; picture-in-picture" allowfullscreen title="Video"></iframe>';
        lbCap.textContent = '';
        lb.classList.add('is-open'); lb.setAttribute('aria-hidden', 'false'); body.style.overflow = 'hidden';
      });
    });
  }

  /* formalar: AJAX göndərmə */
  $$('.js-form').forEach(function (f) {
    f.addEventListener('submit', function (e) {
      var bad = false;
      $$('[required]', f).forEach(function (inp) {
        var ok = inp.value.trim() !== '' && (inp.type !== 'tel' || /^[0-9+()\s.-]{7,25}$/.test(inp.value.trim()));
        inp.closest('.fld').classList.toggle('is-bad', !ok);
        if (!ok && !bad) { bad = true; inp.focus(); }
      });
      if (bad) { e.preventDefault(); return; }
      if (window.EDU.static) {
        e.preventDefault();
        var wa = window.EDU.wa || '';
        f.classList.add('is-done'); var okb = $('.lform__ok', f); okb.hidden = false;
        okb.querySelector('p').innerHTML = 'Bu, saytın önizləmə nüsxəsidir, forma burada göndərilmir.' + (wa ? ' <a href="' + esc(wa) + '" target="_blank" rel="noopener">WhatsApp ilə yazın</a>.' : '');
        return;
      }
      if (!window.fetch || !window.FormData) return;
      e.preventDefault();
      var btn = $('button[type="submit"]', f), label = btn.innerHTML;
      btn.disabled = true; btn.textContent = btn.getAttribute('data-sending') || '...';
      var old = $('.alert', f); if (old) old.remove();
      fetch(f.action, { method: 'POST', body: new FormData(f), headers: { 'X-Requested-With': 'fetch' }, credentials: 'same-origin' })
        .then(function (r) { return r.json(); })
        .then(function (res) {
          if (res.ok) { f.classList.add('is-done'); var ok = $('.lform__ok', f); ok.hidden = false; ok.querySelector('p').textContent = res.message; }
          else { var a = document.createElement('div'); a.className = 'alert alert--err'; a.setAttribute('role', 'alert'); a.textContent = res.message; f.insertBefore(a, f.querySelector('.lform__grid')); }
        })
        .catch(function () { f.submit(); })
        .then(function () { btn.disabled = false; btn.innerHTML = label; });
    });
    $$('input, select, textarea', f).forEach(function (inp) { inp.addEventListener('input', function () { var fl = inp.closest('.fld'); if (fl) fl.classList.remove('is-bad'); }); });
  });

  /* paylaş */
  $$('.js-share').forEach(function (b) {
    b.addEventListener('click', function () {
      var url = b.getAttribute('data-url'), title = b.getAttribute('data-title');
      if (navigator.share) { navigator.share({ title: title, url: url }).catch(function () {}); return; }
      if (navigator.clipboard) navigator.clipboard.writeText(url).then(function () { var s = $('span', b), t = s.textContent; s.textContent = s.getAttribute('data-done'); setTimeout(function () { s.textContent = t; }, 1800); });
    });
  });

  /* mündəricat: aktiv başlıq */
  var toc = $('.js-toc');
  if (toc && 'IntersectionObserver' in window) {
    var links = $$('a', toc), map = {};
    links.forEach(function (a) { map[a.getAttribute('href').slice(1)] = a; });
    var io = new IntersectionObserver(function (ents) {
      ents.forEach(function (en) { if (en.isIntersecting) { links.forEach(function (l) { l.classList.remove('is-active'); }); var l = map[en.target.id]; if (l) l.classList.add('is-active'); } });
    }, { rootMargin: '-20% 0px -70% 0px' });
    Object.keys(map).forEach(function (id) { var h = document.getElementById(id); if (h) io.observe(h); });
  }

  /* rəqəm sayğacı */
  if ('IntersectionObserver' in window) {
    var cio = new IntersectionObserver(function (ents) {
      ents.forEach(function (en) {
        if (!en.isIntersecting) return;
        cio.unobserve(en.target);
        var el = en.target, to = parseInt(el.getAttribute('data-to'), 10);
        if (!to || reduce) return;
        var t0 = null, dur = 1400;
        (function step(ts) { if (!t0) t0 = ts; var p = Math.min((ts - t0) / dur, 1); el.textContent = Math.round(to * (1 - Math.pow(1 - p, 3))); if (p < 1) requestAnimationFrame(step); })(performance.now());
      });
    }, { threshold: .4 });
    $$('.js-count').forEach(function (el) { cio.observe(el); });

    /* görünəndə yumşaq peyda olma */
    if (!reduce) {
      var rio = new IntersectionObserver(function (ents) { ents.forEach(function (en) { if (en.isIntersecting) { en.target.classList.add('is-in'); rio.unobserve(en.target); } }); }, { rootMargin: '0px 0px -8% 0px' });
      $$('.sec__head, .pgrid .pcard, .cgrid .ccard, .feat, .member, .rtile, .acc__item, .cta__box, .rail').forEach(function (el) {
        if (el.getBoundingClientRect().top > window.innerHeight) { el.classList.add('rv'); rio.observe(el); }
      });
    }
  }
})();
