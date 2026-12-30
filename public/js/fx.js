/* ==========================================================
   fx.js — loader, skeleton, ripple klik, background mengikuti mouse
   Tanpa dependensi. Dipakai oleh home, login, dan signup.
   ========================================================== */
(function () {
  'use strict';
  var d = document, root = d.documentElement, body = d.body;
  var reduce = window.matchMedia && matchMedia('(prefers-reduced-motion: reduce)').matches;
  var lite = root.classList.contains('lite'); // HP: lewati canvas, ripple, tilt
  root.classList.remove('no-js');
  try { sessionStorage.removeItem('fxEnter'); } catch (e) {} // login gagal/kembali: bersihkan sisa transisi

  /* ---------- 1. Loading: topbar + splash → skeleton → konten ---------- */
  var topbar = d.querySelector('.fx-topbar');
  var loader = d.querySelector('.fx-loader');
  var loaderText = d.querySelector('.fx-loader__text');
  var texts = ['Menyiapkan halaman…', 'Menghubungkan ke server…', 'Hampir siap…'];
  var progress = 0.08, ti = 0, finished = false;

  function tick() {
    if (finished) return;
    progress += (0.88 - progress) * 0.09;
    if (topbar) topbar.style.transform = 'scaleX(' + progress.toFixed(3) + ')';
    setTimeout(tick, 120);
  }
  tick();
  if (loaderText) {
    loaderText.textContent = texts[0];
    var tt = setInterval(function () {
      if (finished) return clearInterval(tt);
      ti = Math.min(ti + 1, texts.length - 1);
      loaderText.textContent = texts[ti];
    }, 600);
  }

  var started = Date.now();
  function finish() {
    if (finished) return;
    finished = true;
    if (topbar) topbar.classList.add('is-done');
    if (loader) loader.classList.add('is-done');
    // skeleton terlihat sebentar, lalu diganti konten asli
    setTimeout(function () { body.classList.add('is-ready'); d.dispatchEvent(new Event('fx:ready')); }, reduce ? 0 : 750);
  }
  function whenLoaded() {
    var wait = Math.max(0, 900 - (Date.now() - started));
    setTimeout(finish, wait);
  }
  if (d.readyState === 'complete') whenLoaded(); else window.addEventListener('load', whenLoaded);
  setTimeout(finish, 3500); // pengaman

  // Loading saat pindah halaman
  d.addEventListener('click', function (e) {
    var a = e.target.closest && e.target.closest('a[href]');
    if (!a || a.target === '_blank' || e.metaKey || e.ctrlKey || e.shiftKey) return;
    var url = a.getAttribute('href');
    if (!url || url.charAt(0) === '#' || a.host !== location.host) return;
    if (topbar) { topbar.classList.remove('is-done'); topbar.style.transition = 'transform 1.2s var(--ease)'; topbar.style.transform = 'scaleX(.85)'; }
  });
  window.addEventListener('pageshow', function (e) { if (e.persisted) location.reload(); });

  /* ---------- 2. Ripple klik + percikan ---------- */
  function burst(x, y) {
    ['fx-ripple', 'fx-ripple fx-ripple--2'].forEach(function (c) {
      var r = d.createElement('span'); r.className = c;
      r.style.left = x + 'px'; r.style.top = y + 'px';
      body.appendChild(r); r.addEventListener('animationend', function () { r.remove(); });
    });
    for (var i = 0; i < 8; i++) {
      var s = d.createElement('span'); s.className = 'fx-spark';
      var a = (Math.PI * 2 * i) / 8 + Math.random() * 0.5, dist = 34 + Math.random() * 34;
      s.style.left = x + 'px'; s.style.top = y + 'px';
      s.style.setProperty('--dx', Math.cos(a) * dist + 'px');
      s.style.setProperty('--dy', Math.sin(a) * dist + 'px');
      body.appendChild(s); s.addEventListener('animationend', function () { this.remove(); });
    }
  }

  /* ---------- 3. Background mengikuti mouse (opsional: data-fx-bg) ---------- */
  var canvas = d.getElementById('fxCanvas'), blob = d.querySelector('.fx-blob');
  var mouse = { x: innerWidth / 2, y: innerHeight / 2, tx: innerWidth / 2, ty: innerHeight / 2, on: false };
  var waves = [];
  var pushWave = function () {};

  if (canvas && !reduce && !lite) {
    var ctx = canvas.getContext('2d'), W, H, dpr, dots = [], GAP = 34;
    var build = function () {
      dpr = Math.min(window.devicePixelRatio || 1, 2);
      W = innerWidth; H = innerHeight;
      canvas.width = W * dpr; canvas.height = H * dpr;
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      dots = [];
      for (var y = GAP / 2; y < H + GAP; y += GAP)
        for (var x = GAP / 2; x < W + GAP; x += GAP) dots.push({ x: x, y: y });
    };
    pushWave = function (x, y) { waves.push({ x: x, y: y, r: 0 }); };
    var dark = root.getAttribute('data-theme') === 'dark';
    new MutationObserver(function () { dark = root.getAttribute('data-theme') === 'dark'; }).observe(root, { attributes: true, attributeFilter: ['data-theme'] });
    var frame = function () {
      mouse.x += (mouse.tx - mouse.x) * 0.12;
      mouse.y += (mouse.ty - mouse.y) * 0.12;
      if (blob) blob.style.transform = 'translate(' + mouse.x.toFixed(1) + 'px,' + mouse.y.toFixed(1) + 'px)';
      ctx.clearRect(0, 0, W, H);
      for (var w = waves.length - 1; w >= 0; w--) { waves[w].r += 9; if (waves[w].r > 520) waves.splice(w, 1); }
      for (var i = 0; i < dots.length; i++) {
        var p = dots[i], dx = p.x - mouse.x, dy = p.y - mouse.y;
        var dist = Math.sqrt(dx * dx + dy * dy), near = Math.max(0, 1 - dist / 190);
        var ox = 0, oy = 0, boost = 0;
        if (near > 0 && dist > 0) { ox = (dx / dist) * near * 9; oy = (dy / dist) * near * 9; }
        for (var k = 0; k < waves.length; k++) {
          var wx = p.x - waves[k].x, wy = p.y - waves[k].y, wd = Math.sqrt(wx * wx + wy * wy);
          var diff = Math.abs(wd - waves[k].r);
          if (diff < 46 && wd > 0) {
            var f = (1 - diff / 46) * (1 - waves[k].r / 520);
            ox += (wx / wd) * f * 14; oy += (wy / wd) * f * 14; boost = Math.max(boost, f);
          }
        }
        var size = 1.3 + near * 2.6 + boost * 3;
        var mix = Math.min(1, near + boost);
        var c0 = dark ? [92, 104, 138, 0.5] : [165, 173, 196, 0.55], c1 = dark ? [124, 146, 255, 1] : [43, 75, 255, 1];
        ctx.fillStyle = 'rgba(' + Math.round(c0[0] + (c1[0] - c0[0]) * mix) + ',' + Math.round(c0[1] + (c1[1] - c0[1]) * mix) + ',' + Math.round(c0[2] + (c1[2] - c0[2]) * mix) + ',' + (c0[3] + (c1[3] - c0[3]) * mix).toFixed(2) + ')';
        ctx.beginPath(); ctx.arc(p.x + ox, p.y + oy, size, 0, 6.2832); ctx.fill();
      }
      requestAnimationFrame(frame);
    };
    build(); frame();
    var rt; window.addEventListener('resize', function () { clearTimeout(rt); rt = setTimeout(build, 150); });
  }

  window.addEventListener('mousemove', function (e) { mouse.tx = e.clientX; mouse.ty = e.clientY; mouse.on = true; });
  window.addEventListener('touchmove', function (e) { var t = e.touches[0]; if (t) { mouse.tx = t.clientX; mouse.ty = t.clientY; } }, { passive: true });

  var lastTouch = 0;
  function onPress(x, y) { if (reduce || lite) return; burst(x, y); pushWave(x, y); }
  window.addEventListener('mousedown', function (e) { if (Date.now() - lastTouch > 600) onPress(e.clientX, e.clientY); });
  window.addEventListener('touchstart', function (e) { lastTouch = Date.now(); var t = e.touches[0]; if (t) onPress(t.clientX, t.clientY); }, { passive: true });

  // gelombang di dalam tombol
  d.addEventListener('mousedown', function (e) {
    var b = e.target.closest && e.target.closest('.btn'); if (!b) return;
    var rc = b.getBoundingClientRect(), sz = Math.max(rc.width, rc.height) * 0.6;
    var w = d.createElement('span'); w.className = 'btn-wave';
    w.style.width = w.style.height = sz + 'px';
    w.style.left = e.clientX - rc.left - sz / 2 + 'px'; w.style.top = e.clientY - rc.top - sz / 2 + 'px';
    b.appendChild(w); w.addEventListener('animationend', function () { w.remove(); });
  });

  /* ---------- 4. Tilt 3D halus (data-tilt) ---------- */
  if (!reduce && !lite) d.querySelectorAll('[data-tilt]').forEach(function (el) {
    el.addEventListener('mousemove', function (e) {
      var r = el.getBoundingClientRect(), px = (e.clientX - r.left) / r.width - 0.5, py = (e.clientY - r.top) / r.height - 0.5;
      el.style.transform = 'perspective(900px) rotateY(' + (px * 6).toFixed(2) + 'deg) rotateX(' + (-py * 6).toFixed(2) + 'deg)';
    });
    el.addEventListener('mouseleave', function () { el.style.transform = ''; });
  });

  // sorotan mengikuti kursor pada kartu kategori
  d.querySelectorAll('.cat, .card').forEach(function (c) {
    c.addEventListener('mousemove', function (e) {
      var r = c.getBoundingClientRect();
      c.style.setProperty('--cx', e.clientX - r.left + 'px'); c.style.setProperty('--cy', e.clientY - r.top + 'px');
      c.style.setProperty('--sx', e.clientX - r.left + 'px'); c.style.setProperty('--sy', e.clientY - r.top + 'px');
    });
  });

  /* ---------- 5. Form: tampil/sembunyi password, validasi, loading ---------- */
  d.querySelectorAll('[data-eye]').forEach(function (btn) {
    btn.addEventListener('click', function () {
      var inp = d.getElementById(btn.getAttribute('data-eye')); if (!inp) return;
      var show = inp.type === 'password'; inp.type = show ? 'text' : 'password';
      btn.setAttribute('aria-pressed', show);
    });
  });
  d.querySelectorAll('.alert .close').forEach(function (b) {
    b.addEventListener('click', function () {
      var a = b.closest('.alert'); if (!a) return;
      a.style.transition = 'opacity .25s, transform .25s'; a.style.opacity = 0; a.style.transform = 'translateY(-6px)';
      setTimeout(function () { a.remove(); }, 250);
    });
  });

  function hint(input, msg) {
    var wrap = input.closest('.input'), field = input.closest('.field'), h = field.querySelector('.hint');
    if (!msg) { wrap.classList.remove('is-bad'); if (h) h.remove(); return true; }
    wrap.classList.remove('is-bad'); void wrap.offsetWidth; wrap.classList.add('is-bad');
    if (!h) { h = d.createElement('p'); h.className = 'hint'; field.appendChild(h); }
    h.textContent = msg; return false;
  }

  // Transisi login → dashboard: lingkaran warna dashboard melebar dari tombol,
  // dashboard lalu membukanya kembali (lihat assets/js/glass.js + views/admin/menu.ejs)
  function portal(btn) {
    var rc = btn.getBoundingClientRect(), x = Math.round(rc.left + rc.width / 2), y = Math.round(rc.top + rc.height / 2);
    var dark = root.getAttribute('data-theme') === 'dark', col = dark ? '#21273c' : '#eceef8';
    var por = d.createElement('div'); por.className = 'fx-portal';
    por.style.background = col; por.style.color = dark ? '#f8fafc' : '#2f3349';
    por.style.setProperty('--px', x + 'px'); por.style.setProperty('--py', y + 'px');
    por.innerHTML = '<div class="fx-loader__mark" aria-hidden="true"><i></i><i></i><b>API</b></div><p>Menyiapkan dashboard…</p>';
    body.appendChild(por);
    requestAnimationFrame(function () { requestAnimationFrame(function () { por.classList.add('is-open'); }); });
    try { sessionStorage.setItem('fxEnter', JSON.stringify({ x: x, y: y, c: col, t: Date.now() })); } catch (e) {}
  }

  d.querySelectorAll('form[data-fx-form]').forEach(function (form) {
    var btn = form.querySelector('button[type=submit]'), label = btn && btn.querySelector('.btn__label');
    var kind = form.getAttribute('data-fx-form');

    var pass = form.querySelector('[name=pass], [name=password]');
    var meter = form.querySelector('.meter'), meterLabel = form.querySelector('.meter-label');
    if (kind === 'signup' && pass && meter) {
      var names = ['Terlalu pendek', 'Lemah', 'Cukup', 'Kuat', 'Sangat kuat'];
      pass.addEventListener('input', function () {
        var v = pass.value, s = 0;
        if (v.length >= 6) s++; if (v.length >= 10) s++;
        if (/[A-Z]/.test(v) && /[a-z]/.test(v)) s++; if (/\d/.test(v) && /[^A-Za-z0-9]/.test(v)) s++;
        if (!v) s = 0; meter.setAttribute('data-s', s);
        if (meterLabel) meterLabel.textContent = v ? 'Kekuatan password: ' + names[s] : '';
      });
    }

    form.querySelectorAll('input').forEach(function (i) { i.addEventListener('input', function () { hint(i, ''); }); });

    form.addEventListener('submit', function (e) {
      var ok = true;
      if (kind === 'signup') {
        var em = form.querySelector('[name=email]'), us = form.querySelector('[name=username]');
        var p1 = form.querySelector('[name=pass]'), p2 = form.querySelector('[name=pass2]');
        if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(em.value.trim())) ok = hint(em, 'Format email belum benar') && ok;
        if (us.value.trim().length < 3) ok = hint(us, 'Username minimal 3 karakter') && ok;
        if (p1.value.length < 6) ok = hint(p1, 'Password minimal 6 karakter') && ok;
        if (p2.value !== p1.value) ok = hint(p2, 'Konfirmasi password tidak sama') && ok;
      }
      if (kind === 'login') {
        var lu = form.querySelector('[name=username]'), lp = form.querySelector('[name=password]');
        if (!lu.value.trim()) ok = hint(lu, 'Username wajib diisi') && ok;
        if (!lp.value) ok = hint(lp, 'Password wajib diisi') && ok;
      }
      if (!ok) { e.preventDefault(); return; }
      if (kind === 'login' && btn && !reduce) portal(btn);
      if (btn) { btn.classList.add('is-loading'); if (label) label.textContent = kind === 'signup' ? 'Membuat akun…' : 'Memproses…'; }
      if (topbar) { topbar.classList.remove('is-done'); topbar.style.transition = 'transform 2s var(--ease)'; topbar.style.transform = 'scaleX(.9)'; }
    });
  });

  /* ---------- 6. Konsol berketik di beranda (data-console) ---------- */
  var con = d.querySelector('[data-console]');
  if (con) {
    var script = [
      '<span class="c"># Ambil info gempa terbaru dari BMKG</span>\n',
      '<span class="m">GET</span> <span class="u">/api/search/gempa</span>?<span class="k">apikey</span>=<span class="s">kunci-kamu</span>\n\n',
      '<span class="c"># Respons · 200 OK</span>\n',
      '{\n  <span class="k">"status"</span>: <span class="s">true</span>,\n  <span class="k">"creator"</span>: <span class="s">"REST API"</span>,\n  <span class="k">"result"</span>: {\n    <span class="k">"magnitudo"</span>: <span class="s">"4.8"</span>,\n    <span class="k">"wilayah"</span>: <span class="s">"Jawa Timur"</span>\n  }\n}'
    ];
    var full = script.join(''), out = '', idx = 0, caret = '<span class="caret"></span>';
    var begin = function () {
      if (reduce) { con.innerHTML = full; return; }
      (function step() {
        if (idx >= full.length) { con.innerHTML = full + caret; return; }
        if (full[idx] === '<') idx = full.indexOf('>', idx) + 1; else idx++;
        con.innerHTML = full.slice(0, idx) + caret;
        setTimeout(step, full[idx - 1] === '\n' ? 260 : 18);
      })();
    };
    d.addEventListener('fx:ready', function () { setTimeout(begin, 500); });
  }
})();
