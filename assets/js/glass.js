/* ==========================================================
   glass.js — perilaku halaman dalam (dashboard, kategori, admin)
   klik ripple · skeleton · pil nav cair · kilau kursor · tilt ·
   magnet · swipe sidebar · transisi antar halaman · masuk dari login
   ========================================================== */
(function () {
  'use strict';
  var d = document, root = d.documentElement;
  var reduce = window.matchMedia && matchMedia('(prefers-reduced-motion: reduce)').matches;
  var lite = root.classList.contains('lite'); // HP: lewati ripple/percikan
  var fine = window.matchMedia && matchMedia('(hover: hover) and (pointer: fine)').matches;
  var T0 = window.__gxT0 || Date.now();

  /* ---------- progress bar ---------- */
  var bar = d.createElement('div'); bar.className = 'gx-bar'; d.body.appendChild(bar);
  var prog = 0.1, running = true;
  (function tick() { if (!running) return; prog += (0.88 - prog) * 0.08; bar.style.transform = 'scaleX(' + prog.toFixed(3) + ')'; setTimeout(tick, 120); })();

  /* ---------- kerangka loading: sisipkan placeholder ke tiap panel ---------- */
  var PANELS = '.stat-card, .stat-hero-card, .filter-card, .table-card, .dash-panel, .dash-card, .app-main .card';
  function addSkeletons() {
    d.querySelectorAll(PANELS).forEach(function (el) {
      if (el.closest('.modal-card') || el.querySelector(':scope > .gx-skl')) return;
      var k = d.createElement('div'); k.className = 'gx-skl'; k.setAttribute('aria-hidden', 'true');
      if (el.matches('.stat-card, .stat-hero-card')) { k.className += ' is-stat'; k.innerHTML = '<i></i><i class="w55"></i><i class="w40"></i>'; }
      else if (el.matches('.table-card')) { k.className += ' is-table'; k.innerHTML = '<i class="t"></i><i class="row"></i><i class="row"></i><i class="row"></i><i class="row"></i>'; }
      else if (el.matches('.dash-card')) { k.innerHTML = '<i class="t"></i><i class="w70"></i><i class="block"></i>'; }
      else { k.innerHTML = '<i class="t"></i><i class="w90"></i><i class="w70"></i><i class="w55"></i>'; }
      el.classList.add('gx-has-skl'); el.prepend(k);
    });
  }
  if (root.classList.contains('gx-loading')) addSkeletons();
  function removeSkeletons() {
    d.querySelectorAll('.gx-skl').forEach(function (k) { k.remove(); });
    d.querySelectorAll('.gx-has-skl').forEach(function (el) { el.classList.remove('gx-has-skl'); });
  }

  /* ---------- tandai elemen untuk animasi masuk berurutan ---------- */
  var STAGGER = '.dash-panel, .dash-card, .stats > *, .stat-card, .stat-hero-card, .filter-card, .table-card, .app-main .card, .page-wrap > *, .user-endpoint-page .row > *';
  function markStagger() {
    var i = 0, seen = new Set();
    d.querySelectorAll(STAGGER).forEach(function (el) {
      if (seen.has(el) || el.closest('.modal-card')) return;
      seen.add(el); el.classList.add('gx-stagger'); el.style.setProperty('--i', Math.min(i++, 14));
    });
  }
  function markGlass() {
    d.querySelectorAll('.stat-card, .filter-card, .table-card, .dash-card, .app-main .card, .stat-hero-card').forEach(function (el) { el.classList.add('gx-glass'); });
  }

  /* ---------- selesai loading: skeleton → konten ---------- */
  var finished = false;
  function ready() {
    if (finished) return; finished = true; running = false;
    markStagger(); markGlass();
    bar.classList.add('is-done');
    root.classList.remove('gx-loading');
    removeSkeletons();
    root.classList.add('gx-in');
    playIntro();
    var en = d.getElementById('gx-enter');
    if (en) {
      en.classList.add('is-open');
      setTimeout(function () { en.remove(); }, 1700);
    }
    setTimeout(function () { root.classList.remove('gx-in'); }, 2600);
  }
  function whenLoaded() {
    var min = reduce ? 0 : (d.getElementById('gx-enter') ? 1100 : 750);
    setTimeout(ready, Math.max(0, min - (Date.now() - T0)));
  }
  if (d.readyState === 'complete') whenLoaded(); else window.addEventListener('load', whenLoaded);
  setTimeout(ready, 4500); // pengaman
  window.addEventListener('pageshow', function (e) { if (e.persisted) location.reload(); });


  /* ---------- donat: semua segmen jadi nuansa biru ---------- */
  var BLUES = ['#2f5bff', '#5b86ff', '#8aa8ff', '#b4c9ff', '#1f3fb5'];
  function blueDonuts() {
    d.querySelectorAll('.donut-chart[data-donut-segments]').forEach(function (c) {
      var seg = c.dataset.donutSegments || ''; if (seg.indexOf('#3a3a40') > -1) return; // kosong: biarkan abu-abu
      var i = 0; c.style.setProperty('--donut-segments', seg.replace(/#[0-9a-fA-F]{3,8}|rgba?\([^)]*\)/g, function () { return BLUES[i++ % BLUES.length]; }));
      var legend = c.closest('.donut-widget'); if (!legend) return;
      legend.querySelectorAll('.donut-legend-dot').forEach(function (dot, k) { dot.style.setProperty('--donut-color', BLUES[k % BLUES.length]); });
    });
  }
  blueDonuts();

  /* ---------- dash panel: gambar latar + efek mengikuti kursor ---------- */
  var panel = d.querySelector('.dash-panel');
  if (panel) {
    var dp = d.createElement('div'); dp.className = 'gx-dp'; dp.setAttribute('aria-hidden', 'true');
    dp.innerHTML = '<div class="gx-dp-img"></div><div class="gx-dp-lens"><i></i></div><div class="gx-dp-scrim"></div><div class="gx-dp-spot"></div>';
    var orb = d.createElement('span'); orb.className = 'gx-dp-orb';
    panel.prepend(dp); panel.append(orb);
    if (fine && !reduce) {
      var tx = 0, ty = 0, cx = 0, cy = 0, ox = 0, oy = 0, inside = false, running2 = false;
      var loop = function () {
        cx += (tx - cx) * 0.14; cy += (ty - cy) * 0.14; ox += (tx - ox) * 0.09; oy += (ty - oy) * 0.09;
        var r = panel.getBoundingClientRect(), nx = r.width ? cx / r.width - 0.5 : 0, ny = r.height ? cy / r.height - 0.5 : 0;
        dp.style.setProperty('--mx', cx.toFixed(1) + 'px'); dp.style.setProperty('--my', cy.toFixed(1) + 'px');
        dp.style.setProperty('--px', (-nx * 26).toFixed(2) + 'px'); dp.style.setProperty('--py', (-ny * 14).toFixed(2) + 'px');
        orb.style.setProperty('--ox', ox.toFixed(1) + 'px'); orb.style.setProperty('--oy', oy.toFixed(1) + 'px');
        if (inside || Math.abs(tx - cx) > 0.4 || Math.abs(ty - cy) > 0.4) requestAnimationFrame(loop); else running2 = false;
      };
      panel.addEventListener('mouseenter', function (e) {
        var r = panel.getBoundingClientRect(); tx = cx = ox = e.clientX - r.left; ty = cy = oy = e.clientY - r.top;
        inside = true; panel.classList.add('is-hover'); if (!running2) { running2 = true; requestAnimationFrame(loop); }
      });
      panel.addEventListener('mousemove', function (e) {
        var r = panel.getBoundingClientRect(); tx = e.clientX - r.left; ty = e.clientY - r.top;
        if (!running2) { running2 = true; requestAnimationFrame(loop); }
      });
      panel.addEventListener('mouseleave', function () {
        inside = false; panel.classList.remove('is-hover');
        var r = panel.getBoundingClientRect(); tx = r.width / 2; ty = r.height / 2; // gambar kembali ke tengah
        if (!running2) { running2 = true; requestAnimationFrame(loop); }
      });
    }
  }

  /* ---------- animasi isi: angka naik ---------- */
  function countUp(el, delay) {
    var raw = el.textContent.trim(); if (!/^\d{1,9}$/.test(raw)) return;
    var end = parseInt(raw, 10), dur = 1400; el.textContent = '0';
    setTimeout(function () {
      var t0 = performance.now();
      (function f(t) { var p = Math.min(1, (t - t0) / dur), e = 1 - Math.pow(2, -10 * p); el.textContent = Math.round(end * (p === 1 ? 1 : e)); if (p < 1) requestAnimationFrame(f); else el.textContent = raw; })(t0);
    }, delay);
  }
  function startAt(el) { var s = el.closest('.gx-stagger'); return (s ? parseInt(s.style.getPropertyValue('--i') || 0, 10) : 0) * 80 + 350; }
  function playIntro() {
    if (reduce) return;
    if (d.querySelector('.dash-panel') && window.__dashAnimAktif && 'IntersectionObserver' in window) return;
    d.querySelectorAll('.stat-value, .stat-hero-value, .donut-center-value').forEach(function (el) { countUp(el, startAt(el) + 150); });
  }

  /* ---------- klik: cincin, percikan, riak di tombol ---------- */
  function burst(x, y) {
    ['gx-ripple', 'gx-ripple two'].forEach(function (c) {
      var r = d.createElement('span'); r.className = c; r.style.left = x + 'px'; r.style.top = y + 'px';
      d.body.appendChild(r); r.addEventListener('animationend', function () { r.remove(); });
    });
    for (var i = 0; i < 8; i++) {
      var s = d.createElement('span'); s.className = 'gx-spark';
      var a = (Math.PI * 2 * i) / 8 + Math.random() * 0.5, dist = 34 + Math.random() * 34;
      s.style.left = x + 'px'; s.style.top = y + 'px';
      s.style.setProperty('--dx', Math.cos(a) * dist + 'px'); s.style.setProperty('--dy', Math.sin(a) * dist + 'px');
      d.body.appendChild(s); s.addEventListener('animationend', function () { this.remove(); });
    }
  }
  var lastTouch = 0;
  window.addEventListener('mousedown', function (e) {
    if (Date.now() - lastTouch < 600 || reduce || lite) return;
    burst(e.clientX, e.clientY);
    var b = e.target.closest && e.target.closest('.btn-primary, .icon-btn, .btn');
    if (b) {
      var rc = b.getBoundingClientRect(), sz = Math.max(rc.width, rc.height) * 0.7, w = d.createElement('span');
      w.className = 'gx-wave'; w.style.width = w.style.height = sz + 'px';
      w.style.left = e.clientX - rc.left - sz / 2 + 'px'; w.style.top = e.clientY - rc.top - sz / 2 + 'px';
      b.appendChild(w); w.addEventListener('animationend', function () { w.remove(); });
    }
  }, true);
  window.addEventListener('touchstart', function (e) { lastTouch = Date.now(); var t = e.touches[0]; if (t && !reduce && !lite) burst(t.clientX, t.clientY); }, { passive: true });

  /* ---------- kilau spekular + tilt + magnet ---------- */
  if (fine && !reduce) {
    var raf = 0, last = null;
    d.addEventListener('mousemove', function (e) {
      last = e; if (raf) return;
      raf = requestAnimationFrame(function () {
        raf = 0; var ev = last, el = ev.target.closest && ev.target.closest('.gx-glass');
        if (el) {
          var r = el.getBoundingClientRect(), px = ev.clientX - r.left, py = ev.clientY - r.top;
          el.style.setProperty('--gx-x', px + 'px'); el.style.setProperty('--gx-y', py + 'px');
          if (el.classList.contains('stat-card')) {
            el.style.setProperty('--gx-ry', ((px / r.width - 0.5) * 9).toFixed(2) + 'deg');
            el.style.setProperty('--gx-rx', ((0.5 - py / r.height) * 9).toFixed(2) + 'deg');
          }
        }
        var m = ev.target.closest && ev.target.closest('.btn-primary, .icon-btn');
        if (m) {
          var b = m.getBoundingClientRect();
          m.style.transform = 'translate(' + ((ev.clientX - b.left - b.width / 2) * 0.22).toFixed(1) + 'px,' + ((ev.clientY - b.top - b.height / 2) * 0.22).toFixed(1) + 'px)';
        }
      });
    });
    d.addEventListener('mouseout', function (e) {
      var m = e.target.closest && e.target.closest('.btn-primary, .icon-btn'); if (m && !m.contains(e.relatedTarget)) m.style.transform = '';
      var c = e.target.closest && e.target.closest('.stat-card');
      if (c && !c.contains(e.relatedTarget)) { c.style.setProperty('--gx-rx', '0deg'); c.style.setProperty('--gx-ry', '0deg'); }
    });
  }

  /* ---------- pil navigasi cair ---------- */
  var group = d.querySelector('.app-sidebar .nav-group');
  if (group) {
    var pill = d.createElement('span'); pill.className = 'gx-pill'; group.prepend(pill);
    group.classList.add('gx-has-pill');
    var links = Array.prototype.slice.call(group.querySelectorAll('.nav-link'));
    var active = group.querySelector('.nav-link.is-active');
    var place = function (el, stretch) {
      if (!el) { pill.classList.remove('is-on'); return; }
      pill.style.height = el.offsetHeight + 'px';
      pill.style.transform = 'translateY(' + el.offsetTop + 'px)';
      pill.classList.add('is-on');
      if (stretch && !reduce) { pill.classList.add('is-stretch'); setTimeout(function () { pill.classList.remove('is-stretch'); }, 180); }
    };
    // posisi awal tanpa animasi
    pill.style.transition = 'none'; place(active); void pill.offsetWidth; pill.style.transition = '';
    links.forEach(function (l) {
      l.addEventListener('mouseenter', function () { place(l, true); });
      l.addEventListener('focus', function () { place(l, true); });
    });
    group.addEventListener('mouseleave', function () { place(active, true); });
    window.addEventListener('resize', function () { place(active); });
  }

  /* ---------- gestur geser untuk sidebar (layar sentuh) ---------- */
  var aside = d.querySelector('.app-sidebar');
  if (aside && aside.dataset.user) {
    var sx = 0, sy = 0, tracking = false;
    var overlay = function () { return d.querySelector('.sidebar-overlay'); };
    d.addEventListener('touchstart', function (e) {
      var t = e.touches[0]; sx = t.clientX; sy = t.clientY;
      tracking = (sx < 24 && !aside.classList.contains('is-open')) || aside.classList.contains('is-open');
    }, { passive: true });
    d.addEventListener('touchend', function (e) {
      if (!tracking) return; var t = e.changedTouches[0], dx = t.clientX - sx, dy = Math.abs(t.clientY - sy);
      if (dy > 60 || window.innerWidth > 991) return;
      var open = aside.classList.contains('is-open');
      if (!open && dx > 70) { aside.classList.add('is-open'); if (overlay()) overlay().classList.add('is-active'); }
      if (open && dx < -70) { aside.classList.remove('is-open'); if (overlay()) overlay().classList.remove('is-active'); }
    }, { passive: true });
  }

  /* ---------- pindah halaman yang halus ---------- */
  d.addEventListener('click', function (e) {
    if (e.defaultPrevented || e.button !== 0 || e.metaKey || e.ctrlKey || e.shiftKey || e.altKey) return;
    var a = e.target.closest && e.target.closest('a[href]');
    if (!a || a.target === '_blank' || a.hasAttribute('download') || a.host !== location.host) return;
    var url = a.getAttribute('href');
    if (!url || url.charAt(0) === '#' || url.indexOf('javascript:') === 0) return;
    if (a.pathname === location.pathname && a.search === location.search) return;
    e.preventDefault();
    bar.classList.remove('is-done'); bar.style.transition = 'transform 1.2s cubic-bezier(.22,1,.36,1)'; bar.style.transform = 'scaleX(.85)';
    root.classList.add('gx-leaving');
    setTimeout(function () { location.href = a.href; }, reduce ? 0 : 230);
  });

  /* ---------- tema: ikon mengikuti keadaan ---------- */
  if (window.fxTheme) window.fxTheme.refresh();
})();
