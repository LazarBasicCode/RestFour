const express = require('express'),
    zlib = require('zlib');
const { User, Endpoint, Usage, Backup } = require('../MongoDB/schema');

// Backup disimpan di MongoDB (dikompres gzip), karena filesystem Vercel tidak bisa ditulis
const aman = (n) => /^[\w-]+\.json$/.test(n) && n;

async function simpan(awalan, dibuatOleh) {
    const nama = `${awalan}-${Date.now()}.json`;
    const [users, endpoints, usage] = await Promise.all([
        User.find().lean(),
        Endpoint.find().lean(),
        Usage.find().lean(),
    ]);
    const data = {
        _meta: {
            createdAt: new Date().toISOString(),
            createdBy: dibuatOleh || 'Owner',
            rowCount: users.length + endpoints.length + usage.length,
        },
        users,
        endpoints,
        usage,
    };
    const json = JSON.stringify(data);
    await Backup.create({
        nama,
        dibuatOleh: data._meta.createdBy,
        jumlahBaris: data._meta.rowCount,
        size: Buffer.byteLength(json),
        data: zlib.gzipSync(json),
    });
    return nama;
}

async function pulihkan(data, dibuatOleh) {
    const set = [
        [User, data.users],
        [Endpoint, data.endpoints],
        [Usage, data.usage],
    ];
    if (
        !set.every(([, d]) => Array.isArray(d)) ||
        !data.users.some((u) => u.email === global.ownerEmail)
    )
        throw new Error('File backup tidak valid');
    // periksa semua dulu, baru hapus data lama
    for (const [M, d] of set) for (const x of d) await new M(x).validate();
    await simpan('sebelum-pulihkan', dibuatOleh);
    for (const [M, d] of set) {
        await M.deleteMany({});
        await M.insertMany(d);
    }
}

module.exports = (router, wrap) => {
    router.get(
        '/backup',
        wrap(async (req, res) => {
            const files = (await Backup.find({}, '-data').sort({ mtime: -1 }).lean()).map((f) => ({
                ...f,
                mtimeMs: f.mtime.getTime(),
                valid: true,
            }));
            const [users, endpoints, usage] = await Promise.all([
                User.countDocuments(),
                Endpoint.countDocuments(),
                Usage.countDocuments(),
            ]);
            res.render('admin/backup', {
                layout: false,
                files,
                csrf: req.session.csrf,
                dibuatOleh: req.user.username || req.user.email,
                jumlahData: { users, endpoints, usage, total: users + endpoints + usage },
            });
        }),
    );

    router.post(
        '/backup',
        wrap(async (req, res) => {
            const { action, nama, konfirmasi } = req.body;
            if (action === 'buat') await simpan('backup', req.user.username || req.user.email);
            else {
                const file = aman(String(nama)) && (await Backup.findOne({ nama: String(nama) }));
                if (!file) return res.status(404).send('File tidak ada');
                const isi = () => zlib.gunzipSync(file.data);
                if (action === 'unduh') return res.attachment(file.nama).send(isi());
                if (action === 'hapus') await Backup.deleteOne({ _id: file._id });
                else if (action === 'pulihkan') {
                    if (konfirmasi !== 'PULIHKAN')
                        return res.status(400).send('Ketik PULIHKAN untuk memulihkan');
                    await pulihkan(JSON.parse(isi()), req.user.username || req.user.email);
                }
            }
            res.redirect('/backup');
        }),
    );

    router.post(
        '/backup/unggah',
        express.text({ limit: '4mb' }),
        wrap(async (req, res) => {
            try {
                await pulihkan(JSON.parse(req.body), req.user.username || req.user.email);
                res.send('Data dipulihkan');
            } catch (e) {
                res.status(400).send(e.message);
            }
        }),
    );
};
