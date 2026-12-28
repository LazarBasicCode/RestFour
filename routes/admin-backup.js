const fs = require('fs'),
    path = require('path'),
    express = require('express');
const { User, Endpoint, Usage } = require('../MongoDB/schema');

const dir = path.join(process.cwd(), 'backups'); // di luar folder assets, tidak bisa diakses publik
const aman = (n) => /^[\w-]+\.json$/.test(n) && path.join(dir, n);

async function simpan(awalan, dibuatOleh) {
    fs.mkdirSync(dir, { recursive: true });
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
    fs.writeFileSync(path.join(dir, nama), JSON.stringify(data));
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
            fs.mkdirSync(dir, { recursive: true });
            const files = fs
                .readdirSync(dir)
                .filter(aman)
                .map((nama) => {
                    const file = path.join(dir, nama);
                    const stat = fs.statSync(file);
                    let data;
                    try {
                        data = JSON.parse(fs.readFileSync(file, 'utf8'));
                    } catch (error) {
                        if (!(error instanceof SyntaxError)) throw error;
                    }
                    const arraysValid =
                        data &&
                        Array.isArray(data.users) &&
                        Array.isArray(data.endpoints) &&
                        Array.isArray(data.usage);
                    const valid =
                        arraysValid &&
                        data.users.some((user) => user && user.email === global.ownerEmail);
                    return {
                        nama,
                        size: stat.size,
                        mtime: stat.mtime,
                        mtimeMs: stat.mtimeMs,
                        dibuatOleh: data && data._meta && typeof data._meta.createdBy === 'string'
                            ? data._meta.createdBy
                            : '-',
                        jumlahBaris: arraysValid
                            ? data.users.length + data.endpoints.length + data.usage.length
                            : null,
                        valid,
                    };
                })
                .sort((a, b) => b.mtimeMs - a.mtimeMs);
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
            const { action, nama, konfirmasi } = req.body,
                file = aman(String(nama));
            if (action === 'buat') await simpan('backup', req.user.username || req.user.email);
            else if (!file || !fs.existsSync(file)) return res.status(404).send('File tidak ada');
            else if (action === 'unduh') return res.download(file);
            else if (action === 'hapus') fs.unlinkSync(file);
            else if (action === 'pulihkan') {
                if (konfirmasi !== 'PULIHKAN')
                    return res.status(400).send('Ketik PULIHKAN untuk memulihkan');
                await pulihkan(JSON.parse(fs.readFileSync(file)), req.user.username || req.user.email);
            }
            res.redirect('/admin/backup');
        }),
    );

    router.post(
        '/backup/unggah',
        express.text({ limit: '20mb' }),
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
