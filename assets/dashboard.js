/**
 * Skrip halaman Dashboard: sapaan dan jam, API key, serta bar chart per periode.
 */
(() => {
    const SVG_NS = 'http://www.w3.org/2000/svg';
    const $ = (id) => document.getElementById(id);

    // ---------- Sapaan dan jam ----------
    function tampilkanWaktu() {
        const sekarang = new Date();
        const jam = sekarang.getHours();
        const sapaan = jam < 11 ? 'Pagi' : jam < 15 ? 'Siang' : jam < 18 ? 'Sore' : 'Malam';

        // Sapaan: nama pengguna dibungkus span supaya bisa di-highlight (dash-anim.js).
        // Ditulis ulang hanya saat sapaannya berganti, agar animasi tidak terputus
        // oleh refresh jam setiap 10 detik.
        const elSapa = $('sapa');
        if (elSapa.dataset.sapaan !== sapaan) {
            const lamaAktif = !!elSapa.querySelector('.hl-name.is-on');
            elSapa.dataset.sapaan = sapaan;
            elSapa.textContent = `Selamat ${sapaan}, `;
            const nama = document.createElement('span');
            nama.className = 'hl-name' + (lamaAktif ? ' is-on' : '');
            nama.textContent = elSapa.dataset.nama;
            nama.dataset.text = elSapa.dataset.nama; // dipakai lapisan teks hitam di CSS
            elSapa.appendChild(nama);
        }

        const setJika = (el, teks) => {
            if (el.textContent !== teks) el.textContent = teks;
        };
        setJika(
            $('jam'),
            sekarang.toLocaleTimeString('id-ID', { hour: '2-digit', minute: '2-digit' })
        );
        setJika(
            $('tgl'),
            sekarang.toLocaleDateString('id-ID', {
                weekday: 'long',
                day: 'numeric',
                month: 'long',
                year: 'numeric',
            })
        );
    }

    // ---------- API key: tampilkan / sembunyikan dan salin ----------
    function pasangApiKey() {
        const nilai = $('apikeyValue');
        const tombolMata = $('apikeyToggle');
        const tombolSalin = $('apikeyCopy');
        const SEMBUNYI = '••••••••••';
        let terlihat = false;

        const ikon = (tombol, nama) => {
            tombol.querySelector('.material-symbols-outlined').textContent = nama;
        };

        nilai.textContent = SEMBUNYI;

        tombolMata.addEventListener('click', () => {
            terlihat = !terlihat;
            nilai.textContent = terlihat ? nilai.dataset.key : SEMBUNYI;
            ikon(tombolMata, terlihat ? 'visibility_off' : 'visibility');
        });

        tombolSalin.addEventListener('click', async () => {
            try {
                await navigator.clipboard.writeText(nilai.dataset.key);
                ikon(tombolSalin, 'check');
                setTimeout(() => ikon(tombolSalin, 'content_copy'), 1500);
            } catch (e) {
                window.prompt('Salin API key:', nilai.dataset.key);
            }
        });

        // Buat ulang API key (kalau key lama bocor). Key lama langsung tidak berlaku.
        const tombolRegen = $('apikeyRegen');
        if (tombolRegen) {
            tombolRegen.addEventListener('click', async () => {
                if (!window.confirm('Buat API key baru? Key lama akan langsung berhenti bekerja.')) return;
                try {
                    const r = await fetch('/beranda/apikey/regenerate', {
                        method: 'POST',
                        headers: { 'x-csrf': tombolRegen.dataset.csrf || '' },
                    });
                    const d = await r.json();
                    if (!r.ok || !d.ok) throw new Error(d.message || 'Gagal membuat API key baru');
                    nilai.dataset.key = d.apikey;
                    if (terlihat) nilai.textContent = d.apikey;
                    ikon(tombolRegen, 'check');
                    setTimeout(() => ikon(tombolRegen, 'autorenew'), 1500);
                } catch (e) {
                    window.alert(e.message || 'Gagal menghubungi server');
                }
            });
        }

        const tombolEdit = $('apikeyEdit');
        const boxEdit = $('apikeyEditBox');
        const inputEdit = $('apikeyInput');
        const tombolSimpan = $('apikeySave');
        const tombolBatal = $('apikeyCancel');
        const msgEdit = $('apikeyMsg');

        if (tombolEdit && boxEdit && inputEdit && tombolSimpan && tombolBatal) {
            const tutup = () => {
                boxEdit.hidden = true;
                boxEdit.style.display = 'none';
                msgEdit.textContent = '';
            };

            tombolEdit.addEventListener('click', () => {
                const buka = boxEdit.hidden;
                if (buka) {
                    inputEdit.value = nilai.dataset.key || '';
                    msgEdit.textContent = '';
                    boxEdit.hidden = false;
                    boxEdit.style.display = 'flex';
                    inputEdit.focus();
                } else {
                    tutup();
                }
            });

            tombolBatal.addEventListener('click', tutup);

            const simpan = async () => {
                const val = inputEdit.value.trim();
                msgEdit.textContent = 'Menyimpan...';
                try {
                    const r = await fetch('/beranda/apikey', {
                        method: 'POST',
                        headers: {
                            'Content-Type': 'application/json',
                            'x-csrf': boxEdit.dataset.csrf || '',
                        },
                        body: JSON.stringify({ apikey: val }),
                    });
                    const d = await r.json();
                    if (!r.ok || !d.ok) {
                        msgEdit.textContent = d.message || 'Gagal menyimpan API key';
                        return;
                    }
                    nilai.dataset.key = d.apikey;
                    if (terlihat) nilai.textContent = d.apikey;
                    tutup();
                    ikon(tombolEdit, 'check');
                    setTimeout(() => ikon(tombolEdit, 'edit'), 1500);
                } catch (e) {
                    msgEdit.textContent = e.message || 'Gagal menghubungi server';
                }
            };

            tombolSimpan.addEventListener('click', simpan);
            inputEdit.addEventListener('keydown', (e) => {
                if (e.key === 'Enter') {
                    e.preventDefault();
                    simpan();
                }
            });
        }
    }

    // ---------- Bar chart per periode ----------
    function buatElemen(nama, atribut = {}) {
        const el = document.createElementNS(SVG_NS, nama);
        Object.entries(atribut).forEach(([k, v]) => el.setAttribute(k, v));
        return el;
    }

    function gambarBar(holder, periode) {
        let semuaData = {};
        try {
            semuaData = JSON.parse(holder.dataset.chartSets || '{}');
        } catch (e) {
            semuaData = {};
        }

        holder.dataset.activePeriod = periode;
        holder.innerHTML = '';

        const data = semuaData[periode] || [];
        if (!data.length) {
            holder.innerHTML = '<div class="donut-empty">Belum ada data untuk ditampilkan.</div>';
            return;
        }

        const kotak = holder.getBoundingClientRect();
        const W = Math.max(280, Math.round(kotak.width)) || 640;
        const H = Math.max(160, Math.round(kotak.height)) || 220;
        const padKiri = 28;
        const padKanan = 12;
        const padAtas = 20;
        const padBawah = 30;
        const lebarPlot = W - padKiri - padKanan;
        const tinggiPlot = H - padAtas - padBawah;

        const nilaiMaks = Math.max(1, ...data.map((d) => Number(d.value) || 0));
        const batasAtas = Math.ceil(nilaiMaks / 4) * 4 || 4;

        const svg = buatElemen('svg', {
            viewBox: `0 0 ${W} ${H}`,
            preserveAspectRatio: 'none',
        });

        // Garis mendatar dan angka sumbu Y
        [0, 0.25, 0.5, 0.75, 1].forEach((bagian) => {
            const y = padAtas + tinggiPlot * (1 - bagian);
            svg.append(
                buatElemen('line', {
                    x1: padKiri,
                    x2: W - padKanan,
                    y1: y,
                    y2: y,
                    class: 'trend-grid-line',
                }),
            );

            const angka = buatElemen('text', {
                x: 2,
                y: y + 3,
                class: 'trend-axis-label',
            });
            angka.textContent = Math.round(batasAtas * bagian);
            svg.append(angka);
        });

        const lebarSlot = lebarPlot / data.length;
        const lebarBatang = Math.min(46, lebarSlot * 0.5);

        data.forEach((d, i) => {
            const nilai = Number(d.value) || 0;
            const tinggi = (nilai / batasAtas) * tinggiPlot;
            const tengah = padKiri + lebarSlot * (i + 0.5);
            const y = padAtas + tinggiPlot - tinggi;

            svg.append(
                buatElemen('line', {
                    x1: tengah,
                    x2: tengah,
                    y1: padAtas,
                    y2: padAtas + tinggiPlot,
                    class: 'trend-grid-line-v',
                }),
            );

            const batang = buatElemen('rect', {
                x: tengah - lebarBatang / 2,
                y,
                width: lebarBatang,
                height: Math.max(3, tinggi),
                rx: 6,
                class: 'bar-rect',
            });
            const judul = buatElemen('title');
            judul.textContent = `${d.label}: ${nilai} pengguna baru`;
            batang.append(judul);
            svg.append(batang);

            const angkaBatang = buatElemen('text', {
                x: tengah,
                y: y - 8,
                class: 'bar-value-label',
            });
            angkaBatang.textContent = nilai;
            svg.append(angkaBatang);

            const labelX = buatElemen('text', {
                x: tengah,
                y: H - 8,
                'text-anchor': 'middle',
                class: 'trend-axis-label',
            });
            labelX.textContent = d.label;
            svg.append(labelX);
        });

        holder.append(svg);
    }

    function pasangBarChart() {
        const holder = document.querySelector('[data-barchart]');
        const tab = $('periodSwitcher');
        if (!holder || !tab) return;

        gambarBar(holder, holder.dataset.activePeriod);

        tab.addEventListener('click', (event) => {
            const tombol = event.target.closest('.period-btn');
            if (!tombol) return;

            tab.querySelectorAll('.period-btn').forEach((b) =>
                b.classList.toggle('is-active', b === tombol),
            );
            gambarBar(holder, tombol.dataset.period);
        });

        window.addEventListener('resize', () => gambarBar(holder, holder.dataset.activePeriod));
    }

    tampilkanWaktu();
    setInterval(tampilkanWaktu, 10000);
    pasangApiKey();
    pasangBarChart();
})();
