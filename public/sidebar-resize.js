/**
 * Sidebar bisa diperlebar atau diperkecil dengan menyeret garis di tepi kanannya.
 * Dilepas di bawah SNAP menjadi mode ikon, di atasnya menempel ke lebar normal.
 * Klik dua kali pada garis untuk bolak-balik antara mode ikon dan lebar normal.
 * Tampilan garisnya (.sidebar-resizer) ada di css/style.css.
 */
(() => {
    const sidebar = document.querySelector('.app-sidebar');
    if (!sidebar) return;

    const root = document.documentElement;
    const MIN = 72; // mode ikon
    const EXPANDED_MIN = 200; // lebar terkecil yang masih menampilkan teks
    const MAX = 340;
    const SNAP = 140;
    const DEFAULT = 260;
    const KEY = 'sidebarW';

    const maxWidth = () => Math.max(MIN, Math.min(MAX, window.innerWidth - 48));
    const apply = (w) => root.style.setProperty('--sidebar-w', `${w}px`);
    const current = () => Math.round(sidebar.getBoundingClientRect().width);
    const snapTo = (w) => (w < SNAP ? MIN : Math.min(maxWidth(), Math.max(EXPANDED_MIN, w)));

    const save = (w) => {
        try {
            localStorage.setItem(KEY, w);
        } catch (e) {
            /* penyimpanan tidak tersedia, abaikan */
        }
    };

    const handle = document.createElement('div');
    handle.className = 'sidebar-resizer';
    handle.setAttribute('aria-hidden', 'true');
    handle.title = 'Seret untuk ubah lebar · klik 2x untuk ciutkan/lebarkan';
    sidebar.append(handle);

    try {
        const saved = parseInt(localStorage.getItem(KEY), 10);
        if (saved) apply(snapTo(saved));
    } catch (e) {
        /* abaikan */
    }

    let snapTimer;

    function animateTo(width) {
        clearTimeout(snapTimer);
        document.body.classList.add('is-snapping-sidebar');
        void sidebar.offsetWidth; // paksa browser membaca transisi sebelum nilai berubah
        apply(width);
        save(width);
        snapTimer = setTimeout(() => {
            document.body.classList.remove('is-snapping-sidebar');
            window.dispatchEvent(new Event('resize'));
        }, 360);
    }

    handle.addEventListener('pointerdown', (event) => {
        if (event.button !== 0) return;
        event.preventDefault();

        clearTimeout(snapTimer);
        document.body.classList.remove('is-snapping-sidebar');
        document.body.classList.add('is-resizing-sidebar');
        handle.setPointerCapture(event.pointerId);

        const move = (e) => apply(Math.min(maxWidth(), Math.max(MIN, e.clientX)));

        const stop = () => {
            handle.removeEventListener('pointermove', move);
            handle.removeEventListener('pointerup', stop);
            handle.removeEventListener('pointercancel', stop);
            document.body.classList.remove('is-resizing-sidebar');
            animateTo(snapTo(current()));
        };

        handle.addEventListener('pointermove', move);
        handle.addEventListener('pointerup', stop);
        handle.addEventListener('pointercancel', stop);
    });

    handle.addEventListener('dblclick', () => {
        animateTo(current() <= MIN ? Math.min(DEFAULT, maxWidth()) : MIN);
    });
})();
