/* ==========================================================
   theme.js — tema terang/gelap yang dipakai SEMUA halaman
   (beranda, login, daftar, dashboard, kategori, admin).
   Kunci penyimpanan sama dengan dashboard: localStorage.theme
   ('dark' | 'light'). Kalau belum pernah dipilih, ikut tema OS.
   ========================================================== */
(function () {
  'use strict';
  var root = document.documentElement;
  var reduce = window.matchMedia && matchMedia('(prefers-reduced-motion: reduce)').matches;

  function stored() { try { return localStorage.getItem('theme'); } catch (e) { return null; } }
  function isDark() {
    var t = stored();
    return t ? t !== 'light' : !!(window.matchMedia && matchMedia('(prefers-color-scheme: dark)').matches);
  }

  function paint(dark) {
    root.setAttribute('data-theme', dark ? 'dark' : 'light');
    root.style.colorScheme = dark ? 'dark' : 'light';
    if (document.body) document.body.classList.toggle('dark-mode', dark);
    var ico = document.querySelector('#tema .material-symbols-outlined');
    if (ico) ico.textContent = dark ? 'light_mode' : 'dark_mode';
    document.querySelectorAll('[data-theme-toggle]').forEach(function (b) { b.setAttribute('aria-pressed', dark); });
    var meta = document.querySelector('meta[name=theme-color]');
    if (meta) meta.setAttribute('content', dark ? '#0d1018' : '#f2f4f8');
  }

  function apply(mode, save) {
    if (save) { try { localStorage.setItem('theme', mode); } catch (e) {} }
    paint(mode === 'dark');
  }

  // Ganti tema dengan efek "tetesan" yang melebar dari tombol (View Transitions API)
  function toggle(btn) {
    var next = root.getAttribute('data-theme') === 'dark' ? 'light' : 'dark';
    if (!document.startViewTransition || reduce) return apply(next, true);
    var r = btn && btn.getBoundingClientRect ? btn.getBoundingClientRect() : { left: innerWidth - 40, top: 40, width: 0, height: 0 };
    var x = r.left + r.width / 2, y = r.top + r.height / 2;
    var end = Math.hypot(Math.max(x, innerWidth - x), Math.max(y, innerHeight - y));
    root.classList.add('theme-vt');
    var vt = document.startViewTransition(function () { apply(next, true); });
    vt.ready.then(function () {
      root.animate(
        { clipPath: ['circle(0px at ' + x + 'px ' + y + 'px)', 'circle(' + end + 'px at ' + x + 'px ' + y + 'px)'] },
        { duration: 700, easing: 'cubic-bezier(.22,1,.36,1)', pseudoElement: '::view-transition-new(root)' }
      );
    }).catch(function () {});
    vt.finished.then(function () { root.classList.remove('theme-vt'); }, function () { root.classList.remove('theme-vt'); });
  }

  // Terapkan secepat mungkin (menghindari kedip), lalu rapikan saat <body> siap
  paint(isDark());
  if (!document.body) document.addEventListener('DOMContentLoaded', function () { paint(isDark()); });

  // Sinkron antar tab
  window.addEventListener('storage', function (e) { if (e.key === 'theme') paint(isDark()); });

  window.fxTheme = { toggle: toggle, refresh: function () { paint(isDark()); }, set: function (m) { apply(m, true); }, isDark: isDark };

  // Tombol di halaman publik
  document.addEventListener('click', function (e) {
    var b = e.target.closest && e.target.closest('[data-theme-toggle]');
    if (b) toggle(b);
  });
})();
