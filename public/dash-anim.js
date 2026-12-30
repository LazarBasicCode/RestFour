/**
 * Animasi teks Dashboard.
 *
 *  1. Semua teks di .dash-panel di-scramble (decode) BERSAMAAN.
 *     Huruf terbuka dalam urutan ACAK (bukan kiri ke kanan), jadi tidak
 *     terlihat seperti efek mengetik.
 *  2. Setelah scramble selesai, nama pengguna (.hl-name) di-highlight
 *     dengan highlighter wipe miring.
 *  3. Kartu, grafik, donat, dan periode mengulang animasi visual serta teks
 *     saat masuk layar, berurutan mengikuti arah scroll.
 *
 * Anti-nyangkut:
 *  - Skrip hanya boleh berjalan SEKALI (guard di window).
 *  - Teks asli disimpan di WeakMap global dan hanya direkam bila belum ada,
 *    sehingga huruf acak tidak pernah tersimpan sebagai "teks asli".
 *  - Saat menunggu giliran, teks DISEMBUNYIKAN (transparan), bukan diacak
 *    statis, jadi DOM selalu berisi teks asli kecuali saat animasi aktif.
 *  - Ada pengaman: setelah durasi lewat, teks dipaksa kembali ke aslinya.
 */
(() => {
    if (window.__dashAnimAktif) return;
    const panel = document.querySelector('.dash-panel');
    if (!panel) return;
    window.__dashAnimAktif = true;

    const semuaHighlight = () => document.querySelectorAll('.hl-name');

    if (
        !('IntersectionObserver' in window) ||
        (window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches)
    ) {
        semuaHighlight().forEach((h) => h.classList.add('is-on'));
        return;
    }

    // ---------- Pengaturan ----------
    const CHARS = 'ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789#%&@$*+=?<>/';
    const DURASI = 1600; // ms, semua teks dalam satu grup selesai bersamaan
    const TICK = 55; // ms, seberapa sering huruf acak berganti
    const JEDA_ANTAR_BLOK = 350; // ms, jeda berurutan antar blok saat scroll
    const SKIP =
        'script,style,svg,input,textarea,select,' +
        '#apikeyValue,#apikeyMsg,.stat-value,.stat-hero-value,.donut-center-value,' +
        '.material-symbols-outlined,.hl-name';
    const SELECTOR_ANGKA = '.stat-value, .stat-hero-value, .donut-center-value';
    const DURASI_ANGKA = 1400;

    const asli = (window.__dashAsli = window.__dashAsli || new WeakMap());
    const statusAngka = new WeakMap();
    const acak = () => CHARS[(Math.random() * CHARS.length) | 0];
    const tidur = (ms) => new Promise((r) => setTimeout(r, ms));

    // ---------- Grup animasi ----------
    const wrap = panel.parentElement;
    const grup = [];
    const buatGrup = (el, adaHighlight) =>
        grup.push({ el, adaHighlight, token: 0, aktif: false, tersentuh: [], raf: 0, aman: 0 });

    buatGrup(panel, true);
    Array.from(wrap.children).forEach((anak) => {
        if (anak === panel) return;
        if (anak.classList.contains('stat-grid') || anak.classList.contains('dash-grid')) {
            Array.from(anak.children).forEach((kartu) => buatGrup(kartu, false));
        } else {
            buatGrup(anak, false);
        }
    });

    function kumpulkanTeks(root) {
        const hasil = [];
        const walker = document.createTreeWalker(root, NodeFilter.SHOW_TEXT, {
            acceptNode(n) {
                if (!n.nodeValue.trim()) return NodeFilter.FILTER_REJECT;
                const induk = n.parentElement;
                if (!induk || induk.closest(SKIP)) return NodeFilter.FILTER_REJECT;
                return NodeFilter.FILTER_ACCEPT;
            },
        });
        while (walker.nextNode()) {
            const n = walker.currentNode;
            if (!asli.has(n)) asli.set(n, n.nodeValue); // rekam sekali saja
            hasil.push(n);
        }
        return hasil;
    }

    function pulihkanAngka(root) {
        root.querySelectorAll(SELECTOR_ANGKA).forEach((el) => {
            const state = statusAngka.get(el);
            if (!state) return;
            state.token++;
            cancelAnimationFrame(state.raf);
            state.raf = 0;
            el.textContent = state.text;
        });
    }

    function hitungNaik(root) {
        root.querySelectorAll(SELECTOR_ANGKA).forEach((el) => {
            let state = statusAngka.get(el);
            const text = state ? state.text : el.textContent.trim();
            if (!/^\d{1,9}$/.test(text)) return;
            if (!state) {
                state = { text, token: 0, raf: 0 };
                statusAngka.set(el, state);
            }

            const token = ++state.token;
            let mulai;
            el.textContent = '0';

            const frame = (now) => {
                if (state.token !== token) return;
                if (mulai === undefined) mulai = now;
                const progress = Math.min(1, (now - mulai) / DURASI_ANGKA);
                const eased = 1 - Math.pow(2, -10 * progress);
                el.textContent = String(
                    Math.round(Number(text) * (progress === 1 ? 1 : eased))
                );
                if (progress < 1) {
                    state.raf = requestAnimationFrame(frame);
                } else {
                    el.textContent = text;
                    state.raf = 0;
                }
            };

            state.raf = requestAnimationFrame(frame);
        });
    }

    // Hentikan animasi, kembalikan teks ke aslinya, lepas highlight.
    function batalkan(g) {
        g.token++;
        cancelAnimationFrame(g.raf);
        clearTimeout(g.aman);
        g.el.classList.remove('gx-replay');
        pulihkanAngka(g.el);
        g.tersentuh.forEach((n) => {
            if (asli.has(n) && n.nodeValue !== asli.get(n)) n.nodeValue = asli.get(n);
        });
        g.tersentuh = [];
        g.el.querySelectorAll('.hl-name').forEach((h) => h.classList.remove('is-on'));
    }

    // Siap diulang: teks asli utuh tapi disembunyikan sampai gilirannya.
    function reset(g) {
        batalkan(g);
        kumpulkanTeks(g.el);
        g.el.classList.add('sx-tunggu');
        g.aktif = false;
    }

    function scramble(g, token) {
        return new Promise((selesai) => {
            const nodes = kumpulkanTeks(g.el);
            g.tersentuh = nodes;

            const item = nodes.map((node) => {
                const teks = asli.get(node);
                // Waktu buka tiap huruf ACAK di seluruh durasi (tidak kiri ke kanan).
                const waktu = Array.from(teks, () => 120 + Math.random() * (DURASI - 120));
                return { node, teks, waktu, cache: [], tickTerakhir: -TICK };
            });

            // Pengaman: apa pun yang terjadi, paksa teks asli setelah durasi lewat.
            g.aman = setTimeout(() => {
                if (g.token !== token) return;
                item.forEach((it) => {
                    if (it.node.nodeValue !== it.teks) it.node.nodeValue = it.teks;
                });
            }, DURASI + 400);

            const mulai = performance.now();
            const frame = () => {
                if (g.token !== token) return selesai(false);
                const t = performance.now() - mulai;
                let sisa = 0;

                item.forEach((it) => {
                    const ganti = t - it.tickTerakhir >= TICK;
                    if (ganti) it.tickTerakhir = t;
                    let out = '';
                    for (let i = 0; i < it.teks.length; i++) {
                        const c = it.teks[i];
                        if (/\s/.test(c) || t >= it.waktu[i]) {
                            out += c;
                        } else {
                            if (ganti || it.cache[i] === undefined) it.cache[i] = acak();
                            out += it.cache[i];
                            sisa++;
                        }
                    }
                    if (it.node.nodeValue !== out) it.node.nodeValue = out;
                });

                if (sisa > 0) g.raf = requestAnimationFrame(frame);
                else selesai(true);
            };
            g.raf = requestAnimationFrame(frame);
        });
    }

    async function mainkan(g, jeda) {
        batalkan(g);
        const token = g.token;
        kumpulkanTeks(g.el);
        g.el.classList.add('sx-tunggu');
        g.aktif = true;

        if (jeda) await tidur(jeda);
        if (g.token !== token) return;

        g.el.classList.remove('sx-tunggu');
        g.el.querySelectorAll('.donut-legend-item').forEach((item, index) => {
            item.style.setProperty('--gx-replay-index', index);
        });
        void g.el.offsetWidth;
        g.el.classList.add('gx-replay');
        hitungNaik(g.el);
        const ok = await scramble(g, token);
        if (!ok || g.token !== token) return;

        if (g.adaHighlight) {
            // Highlighter wipe baru dimulai SETELAH semua teks selesai decode.
            g.el.querySelectorAll('.hl-name').forEach((h) => h.classList.add('is-on'));
        }
    }

    // ---------- Replay saat scroll ----------
    let arah = 1; // 1 = turun, -1 = naik
    let yTerakhir = window.scrollY;
    window.addEventListener(
        'scroll',
        () => {
            const y = window.scrollY;
            if (y !== yTerakhir) arah = y > yTerakhir ? 1 : -1;
            yTerakhir = y;
        },
        { passive: true }
    );

    const lite = document.documentElement.classList.contains('lite');
    const peta = new Map(grup.map((g) => [g.el, g]));

    const io = new IntersectionObserver(
        (entries) => {
            const masuk = [];
            entries.forEach((e) => {
                const g = peta.get(e.target);
                if (!g) return;
                const cukup =
                    e.isIntersecting &&
                    (e.intersectionRatio >= 0.2 ||
                        e.intersectionRect.height >= window.innerHeight * 0.4);

                if (cukup && !g.aktif) {
                    masuk.push({ g, atas: e.boundingClientRect.top });
                } else if (!e.isIntersecting && g.aktif && !lite) {
                    reset(g); // keluar total dari layar -> siap diulang
                }
            });

            if (!masuk.length) return;
            masuk.sort((a, b) => (a.atas - b.atas) * arah);
            masuk.forEach((m, i) => mainkan(m.g, i * JEDA_ANTAR_BLOK));
        },
        { threshold: Array.from({ length: 21 }, (_, i) => i / 20) }
    );

    grup.forEach((g) => {
        reset(g);
        io.observe(g.el);
    });
})();
