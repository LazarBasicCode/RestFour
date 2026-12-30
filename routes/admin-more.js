const { User, Endpoint, Usage, Log, Backup } = require('../MongoDB/schema');
const { hashPassword, generateApikey } = require('../lib/functions');

const list = () =>
    require('./api')
        .stack.filter((l) => l.route)
        .map((l) => l.route.path.toLowerCase())
        .filter((p) => p !== '/cekapikey')
        .sort();
const wrap = (fn) => (req, res, next) => fn(req, res).catch(next);
const vipDate = (v) => (v === 'on' ? new Date(Date.now() + 30 * 864e5) : null);

module.exports = (router) => {
    router.post(
        '/pengguna/tambah',
        wrap(async (req, res) => {
            const { username, email, password, vip } = req.body;
            if (
                ![username, email, password].every((v) => typeof v === 'string' && v) ||
                password.length < 6 ||
                (vip && !['on', 'permanent', 'off'].includes(vip))
            )
                return res.status(400).send('Data belum lengkap');
            const apikey = String(req.body.apikey || generateApikey());
            if (await User.findOne({ $or: [{ username }, { email }, { apikey }] }))
                return res.status(400).send('Username, email, atau API key sudah dipakai');
            await User.create({
                username,
                email,
                password: await hashPassword(password),
                apikey,
                defaultKey: apikey,
                vipUntil: vipDate(vip),
                vipPermanent: vip === 'permanent',
                limit: vip === 'on' || vip === 'permanent' ? global.limitVip : global.limitCount,
            });
            res.redirect('/pengguna');
        }),
    );

    router.post(
        '/pengguna/ubah',
        wrap(async (req, res) => {
            const { id, vip } = req.body,
                apikey = String(req.body.apikey || '');
            if (vip && !['on', 'permanent', 'off'].includes(vip))
                return res.status(400).send('Status VIP tidak valid');
            if (!apikey || (await User.findOne({ apikey, _id: { $ne: id } })))
                return res.status(400).send('API key kosong atau sudah dipakai');
            const data = { apikey, limit: Math.max(0, Number(req.body.limit) || 0) };
            if (vip) {
                data.vipUntil = vipDate(vip);
                data.vipPermanent = vip === 'permanent';
            }
            const lama = await User.findById(id).lean();
            await User.updateOne({ _id: id }, data);
            if (lama.apikey !== apikey) await Log.create({ text: lama.username + ' ubah API key' });
            if (vip === 'on' || vip === 'permanent')
                await Log.create({ text: lama.username + (vip === 'permanent' ? ' jadi VIP tetap' : ' jadi VIP') });
            res.redirect('/pengguna');
        }),
    );

    router.get(
        '/endpoint',
        wrap(async (req, res) => {
            const saved = new Map((await Endpoint.find().lean()).map((e) => [e.path, e]));
            const items = list().map((path) =>
                Object.assign({ path, status: 'hidup', cost: 1 }, saved.get(path), {
                    rusak: require('../lib/gate').rusak(path),
                }),
            );
            res.render('admin/endpoint', {
                layout: false,
                items,
                docs: require('./api').docs,
                apikey: (req.user && req.user.apikey) || '',
                csrf: req.session.csrf,
            });
        }),
    );

    router.post(
        '/endpoint',
        wrap(async (req, res) => {
            const json = (req.get('accept') || '').includes('application/json');
            const fail = (message) =>
                json ? res.status(400).json({ error: message }) : res.status(400).send(message);
            const validPaths = new Set(list());
            const paths = [
                ...new Set([].concat(req.body.paths || []).filter((path) => validPaths.has(path))),
            ];
            if (!paths.length) return fail('Pilih setidaknya satu endpoint');

            const { action } = req.body;
            const changes = {};
            if (['hidup', 'maintenance', 'mati'].includes(action)) {
                changes.status = action;
            } else if (action === 'edit') {
                if (req.body.cost !== undefined && req.body.cost !== '') {
                    if (typeof req.body.cost !== 'string' || !/^[1-9]\d*$/.test(req.body.cost))
                        return fail('Poin harus berupa bilangan bulat minimal 1');
                    const cost = Number(req.body.cost);
                    if (!Number.isSafeInteger(cost)) return fail('Poin terlalu besar');
                    changes.cost = cost;
                }
                if (req.body.access !== undefined && req.body.access !== '') {
                    if (!['vip', 'free'].includes(req.body.access))
                        return fail('Jenis akses tidak valid');
                    changes.vip = req.body.access === 'vip';
                }
                if (!Object.keys(changes).length)
                    return fail('Masukkan poin atau pilih akses VIP/Free');
            } else {
                return fail('Aksi endpoint tidak valid');
            }

            const saved = new Map(
                (await Endpoint.find({ path: { $in: paths } }).lean()).map((endpoint) => [
                    endpoint.path,
                    endpoint,
                ]),
            );
            const current = paths.map((path) =>
                Object.assign({ path, status: 'hidup', vip: false, cost: 1 }, saved.get(path)),
            );
            const changed = current.filter((endpoint) =>
                Object.keys(changes).some((key) => endpoint[key] !== changes[key]),
            );
            await Promise.all(
                changed.map((endpoint) =>
                    Endpoint.updateOne({ path: endpoint.path }, { $set: changes }, { upsert: true }),
                ),
            );
            if (changed.length)
                await Log.create({
                    text: `Endpoint diubah (${changes.status || 'poin/akses'}): ${changed.length} item`,
                });
            const items = current.map((endpoint) => Object.assign({}, endpoint, changes));
            if (json) return res.json({ items, updatedCount: changed.length });
            res.redirect('/endpoint');
        }),
    );

    router.get(
        '/notif',
        wrap(async (req, res) => res.json(await Log.find().sort({ at: -1 }).limit(5).lean())),
    );

    // Kabar untuk elang: log yang lebih baru dari ?sejak=
    router.get(
        '/notif/elang',
        wrap(async (req, res) => {
            const sekarang = new Date().toISOString();
            const sejak = new Date(String(req.query.sejak || sekarang));
            const data = Number.isNaN(sejak.getTime())
                ? []
                : await Log.find({ at: { $gt: sejak } }).sort({ at: -1 }).limit(10).lean();
            res.json({ sekarang, data: data.reverse() });
        }),
    );

    router.get(
        '/cari',
        wrap(async (req, res) => {
            const q = String(req.query.q || '').toLowerCase(),
                ada = (t) => String(t).toLowerCase().includes(q);
            res.render('admin/cari', {
                layout: false,
                csrf: req.session.csrf,
                q,
                hasil: {
                    Pengguna: (await User.find({}, 'username email').lean())
                        .filter((u) => ada(u.username) || ada(u.email))
                        .map((u) => [u.username + ' · ' + u.email, '/pengguna']),
                    Endpoint: list()
                        .filter(ada)
                        .map((p) => [p, '/endpoint']),
                    Backup: (await Backup.find({}, 'nama').lean())
                        .map((b) => b.nama)
                        .filter(ada)
                        .map((n) => [n, '/backup']),
                },
            });
        }),
    );

    require('./admin-backup')(router, wrap);

    router.get(
        '/backup/unduh',
        wrap(async (req, res) => {
            const [users, endpoints, usage] = await Promise.all([
                User.find().lean(),
                Endpoint.find().lean(),
                Usage.find().lean(),
            ]);
            res.attachment('backup-' + Date.now() + '.json').json({
                _meta: {
                    createdAt: new Date().toISOString(),
                    createdBy: req.user.username || req.user.email,
                    rowCount: users.length + endpoints.length + usage.length,
                },
                users,
                endpoints,
                usage,
            });
        }),
    );
};
