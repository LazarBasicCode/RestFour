const router = require('express').Router();
const crypto = require('crypto');
const { isAuthenticated, isOwnerUser } = require('../lib/auth');
const { verifyPassword, hashPassword, generateApikey } = require('../lib/functions');
const { User, Endpoint, Usage, Log } = require('../MongoDB/schema');

const WIB_OFFSET = 7 * 60 * 60 * 1000;
const HARI = 24 * 60 * 60 * 1000;
const NAMA_BULAN = [
    'Jan',
    'Feb',
    'Mar',
    'Apr',
    'Mei',
    'Jun',
    'Jul',
    'Agu',
    'Sep',
    'Okt',
    'Nov',
    'Des',
];
const WARNA_DONAT = ['#ff4655', '#2ee6e6', '#3ddc84', '#ffc65c', '#c99bff'];
const IKON_STATISTIK = [
    ['info', 'api'],
    ['warning', 'build'],
    ['danger', 'block'],
    ['success', 'group'],
];

// Panjang potongan tanggal "YYYY-MM-DD" untuk tiap periode kurva pemakaian
const POTONG_TANGGAL = { hari: 10, bulan: 7, tahun: 4 };

/** Data donat: total, gaya conic-gradient (warna solid), dan isi legenda. */
function buatDonat(baris) {
    const total = baris.reduce((jumlah, b) => jumlah + b.n, 0);
    let awal = 0;

    const potongan = baris.map((b, i) => {
        const dari = (awal / total) * 100;
        awal += b.n;
        const sampai = (awal / total) * 100;
        return `${WARNA_DONAT[i]} ${dari}% ${sampai}%`;
    });

    return {
        total,
        potong: total ? potongan.join(',') : '#3a3a40 0% 100%',
        rows: baris.map((b, i) => ({
            nama: String(b._id),
            n: b.n,
            warna: WARNA_DONAT[i],
        })),
    };
}

/** Data garis untuk SVG berukuran 1000 x 200. */
function buatGaris(data) {
    const maks = Math.max(1, ...data.map((d) => d.n));

    const titik = data.map((d, i) => ({
        x: data.length > 1 ? Math.round((i / (data.length - 1)) * 1000) : 500,
        y: Math.round(180 - (d.n / maks) * 160),
        label: String(d._id),
        n: d.n,
    }));

    const info = data.length
        ? `${data[0]._id} sampai ${data[data.length - 1]._id} · tertinggi ${maks}`
        : 'Belum ada data';

    return {
        titik,
        info,
        poly: titik.map((t) => `${t.x},${t.y}`).join(' '),
    };
}

/** Kunci hari (UTC tengah malam) dari tanggal yang sudah digeser ke WIB. */
const kunciHari = (d) => Date.UTC(d.getUTCFullYear(), d.getUTCMonth(), d.getUTCDate());

/** Kunci hari Senin dari minggu yang memuat hari tersebut. */
const kunciMinggu = (ms) => ms - ((new Date(ms).getUTCDay() + 6) % 7) * HARI;

const labelTanggal = (ms) => {
    const d = new Date(ms);
    return `${d.getUTCDate()} ${NAMA_BULAN[d.getUTCMonth()]}`;
};

/**
 * Jumlah data masuk per periode (harian, mingguan, bulanan, tahunan)
 * dalam bentuk [{ label, value }] untuk bar chart.
 */
function hitungPerPeriode(tanggal) {
    const wib = tanggal.map((t) => new Date(t.getTime() + WIB_OFFSET));
    const sekarang = new Date(Date.now() + WIB_OFFSET);
    const hariIni = kunciHari(sekarang);
    const tahunIni = sekarang.getUTCFullYear();
    const hitung = (cocok) => wib.filter(cocok).length;

    const harian = Array.from({ length: 14 }, (_, i) => {
        const kunci = hariIni - (13 - i) * HARI;
        return {
            label: labelTanggal(kunci),
            value: hitung((t) => kunciHari(t) === kunci),
        };
    });

    const mingguan = Array.from({ length: 12 }, (_, i) => {
        const kunci = kunciMinggu(hariIni) - (11 - i) * 7 * HARI;
        return {
            label: labelTanggal(kunci),
            value: hitung((t) => kunciMinggu(kunciHari(t)) === kunci),
        };
    });

    const bulanan = NAMA_BULAN.map((nama, bulan) => ({
        label: bulan === 0 ? `${nama} ${tahunIni}` : nama,
        value: hitung((t) => t.getUTCFullYear() === tahunIni && t.getUTCMonth() === bulan),
    }));

    const tahunan = Array.from({ length: 5 }, (_, i) => {
        const tahun = tahunIni - (4 - i);
        return {
            label: String(tahun),
            value: hitung((t) => t.getUTCFullYear() === tahun),
        };
    });

    return { harian, mingguan, bulanan, tahunan };
}

const formatWaktu = (tanggal) => tanggal.toLocaleString('id-ID', { timeZone: 'Asia/Jakarta' });

async function tampil(req, res, owner) {
    const me = await User.findById(req.user._id).lean();
    const per = POTONG_TANGGAL[req.query.per] ? req.query.per : 'hari';
    const saring = owner ? {} : { user: me.username };

    const jumlah = (cocok, kunci, urut, batas) =>
        Usage.aggregate([
            { $match: cocok },
            { $group: { _id: kunci, n: { $sum: '$count' } } },
            { $sort: urut },
            { $limit: batas },
        ]);

    const hariIni = new Date().toLocaleDateString('en-CA', {
        timeZone: 'Asia/Jakarta',
    });
    const bulanIni = {
        day: { $regex: `^${hariIni.slice(0, 7)}` },
        ...saring,
    };

    const kurva = (
        await jumlah(saring, { $substrBytes: ['$day', 0, POTONG_TANGGAL[per]] }, { _id: -1 }, 30)
    ).reverse();
    const [pemakaianHariIni] = await jumlah({ day: hariIni, ...saring }, null, { _id: 1 }, 1);

    const jalur = require('./api')
        .stack.filter((l) => l.route && l.route.path !== '/cekapikey')
        .map((l) => l.route.path.toLowerCase());
    const tidakAktif = await Endpoint.find({
        path: { $in: jalur },
        status: { $ne: 'hidup' },
    }).lean();

    const statistik = {
        'Endpoint aktif': jalur.length - tidakAktif.length,
        Maintenance: tidakAktif.filter((e) => e.status === 'maintenance').length,
        Mati: tidakAktif.filter((e) => e.status === 'mati').length,
        Pengguna: await User.countDocuments(),
    };
    const statList = Object.keys(statistik).map((nama, i) => ({
        k: nama,
        v: statistik[nama],
        warna: IKON_STATISTIK[i % 4][0],
        ikon: IKON_STATISTIK[i % 4][1],
    }));

    let barDatasets = {};
    let aktivitas = [];
    if (owner) {
        const pengguna = await User.find({ createdAt: { $type: 'date' } }, 'createdAt').lean();
        barDatasets = hitungPerPeriode(pengguna.map((p) => p.createdAt));

        const log = await Log.find().sort({ at: -1 }).limit(5).lean();
        aktivitas = log.map((l) => ({
            judul: l.text,
            waktu: formatWaktu(l.at),
        }));
    }

    const isVip = !!(me.vipPermanent || (me.vipUntil && new Date(me.vipUntil) > new Date()));

    res.render('admin/dashboard', {
        layout: false,
        csrf: req.session.csrf,
        biasa: !owner,
        canCustomKey: owner || isVip,
        per,
        me: isOwnerUser(req) ? { ...me, limit: '∞' } : me,
        statList,
        barDatasets,
        aktivitas,
        pakai: pemakaianHariIni ? pemakaianHariIni.n : 0,
        kurvaG: buatGaris(kurva),
        donutEndpoint: buatDonat(await jumlah(bulanIni, '$path', { n: -1 }, 5)),
        donutUser: buatDonat(owner ? await jumlah(bulanIni, '$user', { n: -1 }, 5) : []),
    });
}

router.use(isAuthenticated, (req, res, next) => {
    req.session.csrf = req.session.csrf || crypto.randomBytes(24).toString('hex');

    if (req.method === 'POST' && (req.get('x-csrf') || req.body.csrf) !== req.session.csrf) {
        return res.status(403).send('Token tidak valid');
    }
    res.locals.csrf = req.session.csrf;
    next();
});

// Satu alamat untuk semua: user biasa dan Owner sama-sama masuk ke /beranda.
// Owner mendapat tampilan Owner, user mendapat tampilan user.
router.get('/', (req, res, next) => tampil(req, res, isOwnerUser(req)).catch(next));

router.post('/password', async (req, res, next) => {
    try {
        const { lama, baru } = req.body;

        if (typeof lama !== 'string' || typeof baru !== 'string' || baru.length < 6) {
            return res.status(400).send('Password baru minimal 6 karakter');
        }
        if (!(await verifyPassword(lama, req.user.password)).ok) {
            return res.status(400).send('Password lama salah');
        }

        await User.updateOne({ _id: req.user._id }, { password: await hashPassword(baru) });
        await Log.create({ text: `${req.user.username} ubah password` });
        res.redirect('/beranda');
    } catch (e) {
        next(e);
    }
});

// Buat ulang API key (mis. kalau key lama bocor). Tersedia untuk semua user.
router.post('/apikey/regenerate', async (req, res, next) => {
    try {
        const newKey = generateApikey();
        await User.updateOne({ _id: req.user._id }, { apikey: newKey });
        await Log.create({ text: `${req.user.username} regenerate apikey` });
        res.json({ ok: true, apikey: newKey });
    } catch (e) {
        next(e);
    }
});

router.post('/apikey', async (req, res, next) => {
    try {
        const me = await User.findById(req.user._id).lean();
        const isVip = !!(me && (me.vipPermanent || (me.vipUntil && new Date(me.vipUntil) > new Date())));
        if (!isOwnerUser(req) && !isVip) {
            return res.status(403).json({ ok: false, message: 'Fitur custom API key khusus Admin dan VIP' });
        }

        const newKey = String(req.body.apikey || '').trim();
        if (!/^[A-Za-z0-9_-]{4,40}$/.test(newKey)) {
            return res.status(400).json({
                ok: false,
                message: 'API key harus 4-40 karakter (huruf, angka, _ atau -)',
            });
        }

        const exists = await User.findOne({ apikey: newKey, _id: { $ne: req.user._id } }).lean();
        if (exists) {
            return res.status(409).json({ ok: false, message: 'API key sudah digunakan pengguna lain' });
        }

        await User.updateOne({ _id: req.user._id }, { apikey: newKey });
        await Log.create({ text: `${req.user.username} ubah apikey` });
        res.json({ ok: true, apikey: newKey });
    } catch (e) {
        next(e);
    }
});

module.exports = router;
