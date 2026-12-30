// Header, navigasi, tema, modal, dan reveal konten halaman panel.
const icon = (n) => `<span class="material-symbols-outlined">${n}</span>`;
const main = document.querySelector('main'),
    aside = document.querySelector('aside');

document.querySelectorAll('[data-donut-segments]').forEach((chart) => {
    chart.style.setProperty('--donut-segments', chart.dataset.donutSegments);
});
document.querySelectorAll('[data-donut-color]').forEach((dot) => {
    dot.style.setProperty('--donut-color', dot.dataset.donutColor);
});

main.querySelector('header')?.remove();
const app = document.querySelector('.app-content');
const peran = aside.dataset.user ? 'User' : 'Owner';
const namaAkun = aside.dataset.userName || peran;
app.insertAdjacentHTML(
    'afterbegin',
    `<header class="app-header"><div class="header-capsule"><div class="header-inner">
<button type="button" class="sidebar-toggle-btn icon-btn" id="sidebarToggle" aria-label="Buka navigasi" aria-expanded="false">${icon('menu')}</button>
<div class="header-crumb"><span class="link">Dashboard</span><span>/</span><span class="current">${document.title}</span></div><div class="header-actions">
<button type="button" class="icon-btn" id="tema" aria-label="Ganti tema">${icon('light_mode')}</button><div class="header-divider"></div>
<div class="header-profile-dropdown"><button type="button" class="header-profile-trigger"><div class="header-profile-text"><span class="header-profile-name">${peran}</span><span class="header-profile-role">REST API</span></div><span class="material-symbols-outlined header-profile-caret">expand_more</span></button>
<div class="header-profile-panel"><button type="button" class="header-profile-menu-item" id="ganti">${icon('lock')} Ganti password</button><div class="header-profile-menu-divider"></div><a class="header-profile-menu-item is-danger" href="/users/logout">${icon('logout')} Logout</a></div></div></div></div></div></header>`,
);
app.querySelector('.header-profile-name').textContent = namaAkun;
const head = app.querySelector('.header-actions');
const overlay = document.createElement('div');
overlay.className = 'sidebar-overlay';
document.body.append(overlay);
const sidebarToggle = document.getElementById('sidebarToggle');
const tutupSidebar = () => {
    aside.classList.remove('is-open');
    overlay.classList.remove('is-active');
    sidebarToggle.setAttribute('aria-expanded', 'false');
};
sidebarToggle.onclick = () => {
    const buka = !aside.classList.contains('is-open');
    aside.classList.toggle('is-open', buka);
    overlay.classList.toggle('is-active', buka);
    sidebarToggle.setAttribute('aria-expanded', String(buka));
};
overlay.onclick = tutupSidebar;
aside.querySelectorAll('.nav-link').forEach((link) => (link.onclick = tutupSidebar));
document.addEventListener('keydown', (event) => {
    if (event.key === 'Escape') tutupSidebar();
});
// buka tutup dropdown; klik di luar menutup semuanya
document.addEventListener('click', (e) => {
    const pemicu = e.target.closest('.header-profile-trigger, #notifBtn, .dropdown-trigger');
    const kotak = pemicu && pemicu.parentElement;
    document
        .querySelectorAll('.header-profile-dropdown.is-open, .notif-dropdown.is-open, .dropdown.is-open')
        .forEach((x) => {
            if (x !== kotak) x.classList.remove('is-open');
        });
    if (kotak) kotak.classList.toggle('is-open');
});
document.body.insertAdjacentHTML(
    'beforeend',
    `<div class="modal-card" id="pw"><form method="post" action="/beranda/password"><h3>Ganti Password</h3><input type="hidden" name="csrf" value="${document.getElementById('csrf').value}">
<label>Password lama<input type="password" name="lama" required></label><label>Password baru<input type="password" name="baru" minlength="6" required></label><div class="modal-footer"><button class="btn-primary">Simpan</button></div></form></div>`,
);
const pw = document.getElementById('pw');
document.getElementById('ganti').onclick = () => pw.showModal();

document.getElementById('tema').onclick = (e) => {
    // tema dipakai bersama halaman publik lewat localStorage.theme (lihat js/theme.js)
    if (window.fxTheme) return window.fxTheme.toggle(e.currentTarget);
    localStorage.theme = document.body.classList.toggle('dark-mode') ? 'dark' : 'light';
};
if (window.fxTheme) window.fxTheme.refresh();

// modal bergaya SIDA: backdrop + modal-card, bisa digeser lewat judul, tutup dengan animasi
document.querySelectorAll('.modal-card').forEach((m) => {
    const bd = document.createElement('div');
    bd.className = 'modal-backdrop';
    document.body.append(bd);
    const h = m.querySelector('h3'),
        sub = m.querySelector('.modal-subtitle');
    h.className = 'modal-title';
    const bar = document.createElement('div');
    bar.className = 'modal-drag-handle';
    const t = document.createElement('div');
    t.append(h);
    if (sub && !sub.closest('form')) t.append(sub);
    bar.append(t);
    bar.insertAdjacentHTML(
        'beforeend',
        `<button type="button" class="modal-close-btn" aria-label="Tutup">${icon('close')}</button>`,
    );
    const form = m.querySelector('form');
    (form || m).before ? m.prepend(bar) : 0;
    if (h.closest('form')) bar.after(form); // judul dipindah keluar form
    if (form) form.classList.add('modal-body');
    else {
        const body = document.createElement('div');
        body.className = 'modal-body';
        [...m.children].filter((x) => x !== bar).forEach((x) => body.append(x));
        m.append(body);
    }
    let closeAnimation;
    m.showModal = () => {
        if (closeAnimation) {
            closeAnimation.cancel();
            closeAnimation = null;
        }
        bd.classList.add('is-active');
        m.classList.remove('is-dragging');
        m.classList.add('is-active');
        m.setAttribute('aria-hidden', 'false');
    };
    m.close = () => {
        if (!m.classList.contains('is-active') || closeAnimation) return;
        bd.classList.remove('is-active', 'is-dragging');
        m.classList.remove('is-dragging');
        closeAnimation = m.animate(
            [
                { opacity: 1, transform: getComputedStyle(m).transform },
                { opacity: 0, transform: 'translate(-50%, -50%) scale(.96)' },
            ],
            { duration: 240, easing: 'ease-in', fill: 'forwards' },
        );
        closeAnimation.onfinish = () => {
            m.classList.remove('is-active', 'is-dragging');
            m.setAttribute('aria-hidden', 'true');
            closeAnimation.cancel();
            closeAnimation = null;
        };
    };
    bd.onclick = bar.querySelector('.modal-close-btn').onclick = () => m.close();
    bar.onpointerdown = (e) => {
        if (e.target.closest('button')) return;
        e.preventDefault();
        const x0 = e.clientX;
        const y0 = e.clientY;
        const rect = m.getBoundingClientRect();
        const translate = getComputedStyle(m).translate;
        const offset = translate === 'none' ? [] : translate.split(/\s+/).map(parseFloat);
        const baseX = offset[0] || 0;
        const baseY = offset[1] || 0;
        bar.setPointerCapture(e.pointerId);
        bd.classList.add('is-dragging');
        m.classList.add('is-dragging');
        bar.onpointermove = (v) => {
            const minX = 16;
            const minY = 16;
            const maxX = Math.max(minX, window.innerWidth - rect.width - 16);
            const maxY = Math.max(minY, window.innerHeight - rect.height - 16);
            const left = Math.max(minX, Math.min(maxX, rect.left + v.clientX - x0));
            const top = Math.max(minY, Math.min(maxY, rect.top + v.clientY - y0));
            m.style.translate = `${baseX + left - rect.left}px ${baseY + top - rect.top}px`;
        };
        const selesaiGeser = (event, bolehTutup) => {
            bar.onpointermove = null;
            bar.onpointerup = null;
            bar.onpointercancel = null;
            bd.classList.remove('is-dragging');
            m.classList.remove('is-dragging');
            if (bolehTutup && event.clientY - y0 > 120) m.close();
        };
        bar.onpointerup = (event) => selesaiGeser(event, true);
        bar.onpointercancel = (event) => selesaiGeser(event, false);
    };
});
document.addEventListener('keydown', (e) => {
    if (e.key === 'Escape')
        document.querySelectorAll('.modal-card.is-active').forEach((m) => m.close());
});

if (!aside.dataset.user) {
    head.insertAdjacentHTML(
        'afterbegin',
        `<div class="notif-dropdown"><button type="button" class="icon-btn" id="notifBtn" aria-label="Notifikasi">${icon('notifications')}</button><div class="notif-panel"><div class="notif-panel-header"><h3 class="notif-panel-title">Notifikasi</h3></div><div class="notif-panel-body" id="notif" style="padding:0 16px">Memuat...</div></div></div>`,
    );
    head.insertAdjacentHTML(
        'afterbegin',
        '<form action="/cari"><input name="q" placeholder="Cari..." aria-label="Cari"></form>',
    );
    fetch('/notif')
        .then((r) => r.json())
        .then((d) => {
            const n = document.getElementById('notif');
            n.textContent = d.length ? '' : 'Belum ada notifikasi';
            d.forEach((x) => (n.appendChild(document.createElement('p')).textContent = x.text));
        });
}

// centang model referensi
document.querySelectorAll('input[type=checkbox]').forEach((c) => {
    const l = document.createElement('label');
    l.className = 'sel-checkbox';
    l.style.margin = 0;
    c.before(l);
    l.append(c);
    l.insertAdjacentHTML(
        'beforeend',
        '<span class="checkmark"><svg viewBox="0 0 24 24" aria-hidden="true"><g fill="none" stroke="currentColor" stroke-linecap="round" stroke-linejoin="round"><rect x="1.5" y="1.5" width="21" height="21" rx="5" stroke-width="3"/><polyline points="7 10 12 16 22 2" stroke-width="4"/><line x1="5" y1="12" x2="19" y2="12" stroke-width="3.5"/></g></svg></span>',
    );
});

// kartu filter: pencarian + dropdown yang langsung bekerja
const rows = [...document.querySelectorAll('tr.row')];
const kolom = {
    Endpoint: [
        ['Kategori', 'Semua kategori', 1, (t) => t.split('/')[1]],
        ['Status', 'Semua status', 2, (t) => t.split(' ')[0]],
    ],
    Pengguna: [
        ['Tipe', 'Semua tipe', 4, (t) => (t.startsWith('VIP') ? 'VIP' : 'Biasa')],
        ['Status', 'Semua status', 5, (t) => t],
    ],
}[document.title];
const tabel = document.querySelector('.table-card');
if (kolom && tabel) {
    const card = document.createElement('div');
    card.className = 'filter-card';
    card.innerHTML = `<div class="filter-grid"><div class="filter-search-row"><div class="field field-search-wide"><label class="field-label">Pencarian Cepat</label><div class="field-control">${icon('search').replace('outlined"', 'outlined icon-search"')}<input type="text" placeholder="Cari..." style="padding-left:36px"></div></div>
<div class="field field-reset"><button type="button" class="btn-rst" title="Reset Filter">${icon('restart_alt')}</button></div></div></div>`;
    const cari = card.querySelector('input'),
        grid = card.querySelector('.filter-grid'),
        pilih = [];
    const saring = () =>
        rows.forEach(
            (r) =>
                (r.hidden =
                    !r.textContent.toLowerCase().includes(cari.value.toLowerCase()) ||
                    pilih.some(
                        (p) => p.nilai && p.ambil(r.cells[p.i].textContent.trim()) !== p.nilai,
                    )),
        );
    cari.oninput = saring;
    kolom.forEach(([label, semua, i, ambil]) => {
        const p = { i, ambil, nilai: '', semua };
        pilih.push(p);
        const f = document.createElement('div');
        f.className = 'field';
        f.innerHTML = `<label class="field-label">${label}</label><div class="dropdown"><button type="button" class="dropdown-trigger"><span class="dropdown-value">${semua}</span>${icon('expand_more').replace('outlined"', 'outlined caret"')}</button><div class="dropdown-panel"></div></div>`;
        const panel = f.querySelector('.dropdown-panel');
        p.el = f;
        ['', ...new Set(rows.map((r) => ambil(r.cells[i].textContent.trim())))].forEach((v) => {
            const o = document.createElement('button');
            o.type = 'button';
            o.className = 'dropdown-option' + (v ? '' : ' is-selected');
            o.textContent = v || semua;
            o.onclick = () => {
                p.nilai = v;
                f.querySelector('.dropdown-value').textContent = o.textContent;
                panel
                    .querySelectorAll('.is-selected')
                    .forEach((x) => x.classList.remove('is-selected'));
                o.classList.add('is-selected');
                saring();
            };
            panel.append(o);
        });
        grid.append(f);
    });
    card.querySelector('.btn-rst').onclick = () => {
        cari.value = '';
        pilih.forEach((p) => p.el.querySelector('.dropdown-option').click());
        saring();
    };
    tabel.before(card);
}

// checkbox: pilih semua dan bar aksi
const kotak = () => [...document.querySelectorAll('input[name=ids], input[name=paths]')];
const bar = document.querySelector('.sel-bar');
const sinkron = () => {
    const checks = kotak();
    const selected = checks.filter((c) => c.checked);
    const n = selected.length;
    if (bar) {
        bar.classList.toggle('is-open', n > 0);
        bar.querySelector('[data-sel-count]').textContent = n;
    }
    checks.forEach((c) => c.closest('tr').classList.toggle('is-selected', c.checked));
    const tableCard = bar && bar.closest('.table-card');
    const table = tableCard && tableCard.querySelector('table');
    if (table) table.classList.toggle('has-selection', n > 0);
    const master = document.getElementById('selall');
    if (master) {
        const visible = checks.filter((c) => !c.closest('tr').hidden);
        const visibleSelected = visible.filter((c) => c.checked).length;
        master.checked = visible.length > 0 && visibleSelected === visible.length;
        master.indeterminate = visibleSelected > 0 && visibleSelected < visible.length;
    }
};
document.addEventListener('change', (e) => {
    if (e.target.id === 'selall')
        kotak().forEach((c) => {
            if (!c.closest('tr').hidden) c.checked = e.target.checked;
        });
    sinkron();
});

(() => {
    if (
        !('IntersectionObserver' in window) ||
        document.documentElement.classList.contains('lite') ||
        (window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches) ||
        document.querySelector('.dash-panel')
    ) return;

    const targets = [
        ...document.querySelectorAll(
            '.dash-panel, .dash-card, .stats > *, .stat-card, .stat-hero-card, ' +
            '.filter-card, .table-card, .app-main .card, .page-wrap > *, .user-endpoint-page .row > *',
        ),
    ].filter((el) => !el.closest('.modal-card, .app-sidebar, .app-header'));
    if (!targets.length) return;

    const sudahDiinisialisasi = new WeakSet();
    const terlihat = new WeakSet();
    const introAwal = document.documentElement.classList.contains('gx-loading');
    let arah = 1;
    let yTerakhir = window.scrollY;

    window.addEventListener(
        'scroll',
        () => {
            const y = window.scrollY;
            if (y !== yTerakhir) arah = y > yTerakhir ? 1 : -1;
            yTerakhir = y;
        },
        { passive: true },
    );

    const observer = new IntersectionObserver(
        (entries) => {
            const masuk = [];
            entries.forEach((entry) => {
                const el = entry.target;
                const cukupTerlihat =
                    entry.isIntersecting &&
                    (entry.intersectionRatio >= 0.2 ||
                        entry.intersectionRect.height >= window.innerHeight * 0.4);

                if (!sudahDiinisialisasi.has(el)) {
                    sudahDiinisialisasi.add(el);
                    if (cukupTerlihat) {
                        terlihat.add(el);
                        if (!introAwal) masuk.push({ el, atas: entry.boundingClientRect.top });
                    }
                    return;
                }

                if (cukupTerlihat && !terlihat.has(el)) {
                    terlihat.add(el);
                    masuk.push({ el, atas: entry.boundingClientRect.top });
                } else if (!entry.isIntersecting && terlihat.has(el)) {
                    terlihat.delete(el);
                    el.classList.remove('scroll-replay');
                }
            });

            masuk
                .sort((a, b) => (a.atas - b.atas) * arah)
                .forEach((item, index) => {
                    window.setTimeout(() => {
                        if (!terlihat.has(item.el)) return;
                        item.el.classList.remove('scroll-replay');
                        void item.el.offsetWidth;
                        item.el.classList.add('scroll-replay');
                    }, index * 140);
                });
        },
        { threshold: Array.from({ length: 6 }, (_, index) => index / 5) },
    );

    targets.forEach((el) => observer.observe(el));
})();
document.querySelectorAll('[data-one]').forEach((b) =>
    b.addEventListener(
        'click',
        () => {
            const own = b.closest('tr').querySelector('[name=ids], [name=paths]');
            kotak().forEach((c) => (c.checked = c === own));
            sinkron();
        },
        true,
    ),
);
sinkron();
