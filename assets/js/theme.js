/* ==========================================================
   theme.js — tema terang/gelap yang dipakai SEMUA halaman
   (beranda, login, daftar, dashboard, kategori, admin).
   Kunci penyimpanan sama dengan dashboard: localStorage.theme
   ('dark' | 'light'). Kalau belum pernah dipilih, ikut tema OS.
   ========================================================== */
(function () {
  'use strict';
  var root = document.documentElement;

  /* ---------- Mode ringan (lite) ----------
     Aktif otomatis di HP (layar sentuh + sisi terpendek <= 767px), mode Hemat Data,
     atau RAM <= 2 GB. Mematikan blur kaca, canvas, ripple, dan animasi berat
     (lihat css/lite.css). Paksa dari URL: ?lite=1 (hidup) / ?lite=0 (mati);
     pilihan disimpan di localStorage.lite. */
  var lite = (function () {
    var q = /[?&]lite=([01])(?:&|#|$)/.exec(location.search);
    if (q) { try { localStorage.setItem('lite', q[1]); } catch (e) {} }
    var pref = null; try { pref = localStorage.getItem('lite'); } catch (e) {}
    var on;
    if (pref === '1') on = true;
    else if (pref === '0') on = false;
    else {
      var coarse = !!(window.matchMedia && matchMedia('(pointer: coarse)').matches);
      var small = Math.min(screen.width || 9999, screen.height || 9999) <= 767;
      var conn = navigator.connection || {};
      on = (coarse && small) || conn.saveData === true || (!!navigator.deviceMemory && navigator.deviceMemory <= 2);
    }
    if (on) root.classList.add('lite');
    return on;
  })();
  window.fxLite = { on: lite, set: function (v) { try { localStorage.setItem('lite', v ? '1' : '0'); } catch (e) {} location.reload(); } };

  // lite memakai jalur "reduce motion" yang sudah ada di semua skrip
  var reduce = lite || (window.matchMedia && matchMedia('(prefers-reduced-motion: reduce)').matches);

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
