// cek status, VIP, dan poin tiap endpoint, lalu catat pemakaian
const { User, Endpoint, Usage, Gagal, Log } = require('../MongoDB/schema');
const { apikeyFrom } = require('./functions');
const { isOwnerEmail } = require('../MongoDB/function');

const gagal = {}; // gagal beruntun per endpoint (cache memori, disimpan ke koleksi 'gagal')

module.exports = async (req, res, next) => {
    try {
        const path = req.path.replace(/\/+$/, '').toLowerCase();
        if (path === '/cekapikey') return next();
        const conf = await Endpoint.findOne({ path }).lean();
        const deny = (code, message) => res.status(code).json({ status: false, message });
        const status = conf && conf.status ? conf.status : 'hidup';
        if (conf && status !== 'hidup') return deny(503, 'Endpoint sedang ' + status);
        const key = apikeyFrom(req);
        const user = key && (await User.findOne({ apikey: key }).lean());
        if (!user) return next(); // biar route lama yang menolak
        if (user.banned) return deny(403, 'Akun dibanned');
        const owner = isOwnerEmail(user.email); // Owner: VIP otomatis, limit tak terbatas
        if (conf && conf.vip && !owner && !user.vipPermanent && !(user.vipUntil > new Date()))
            return deny(403, 'Khusus VIP');
        const cost = (conf && conf.cost) || 1;
        if (!owner && user.limit < cost) return deny(403, 'Limit habis');
        res.on('finish', () => {
            if (!req.route) return;
            const sebelum = gagal[path] || 0;
            gagal[path] = res.statusCode >= 500 ? sebelum + 1 : 0;
            if (gagal[path] !== sebelum)
                Gagal.updateOne({ path }, { count: gagal[path] }, { upsert: true }).exec().catch(() => {});
            if (gagal[path] === 3 && sebelum === 2)
                Log.create({ text: `Endpoint ${path} error 3x beruntun` }).catch(() => {});
            if (res.statusCode >= 400) return;
            const day = new Date().toLocaleDateString('en-CA', { timeZone: 'Asia/Jakarta' });
            Usage.updateOne(
                { day, path, user: user.username },
                { $inc: { count: 1 } },
                { upsert: true },
            ).exec();
            // route lama sudah memotong 1 poin, sisanya dipotong di sini
            if (cost > 1 && !owner) User.updateOne({ _id: user._id }, { $inc: { limit: 1 - cost } }).exec();
        });
        next();
    } catch (e) {
        next(e);
    }
};
module.exports.rusak = (path) => gagal[path] >= 3;
// Muat penghitung dari database (dipanggil sekali setelah MongoDB terhubung)
module.exports.muat = async () => {
    for (const g of await Gagal.find().lean()) gagal[g.path] = g.count;
};
