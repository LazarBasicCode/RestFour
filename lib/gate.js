// cek status, VIP, dan poin tiap endpoint, lalu catat pemakaian
const { User, Endpoint, Usage } = require('../MongoDB/schema');
const { isOwnerEmail } = require('../MongoDB/function');

const gagal = {}; // gagal beruntun per endpoint, hilang saat restart

module.exports = async (req, res, next) => {
    try {
        const path = req.path.replace(/\/+$/, '').toLowerCase();
        if (path === '/cekapikey') return next();
        const conf = await Endpoint.findOne({ path }).lean();
        const deny = (code, message) => res.status(code).json({ status: false, message });
        const status = conf && conf.status ? conf.status : 'hidup';
        if (conf && status !== 'hidup') return deny(503, 'Endpoint sedang ' + status);
        const user =
            typeof req.query.apikey === 'string' &&
            (await User.findOne({ apikey: req.query.apikey }).lean());
        if (!user) return next(); // biar route lama yang menolak
        if (user.banned) return deny(403, 'Akun dibanned');
        const owner = isOwnerEmail(user.email); // Owner: VIP otomatis, limit tak terbatas
        if (conf && conf.vip && !owner && !user.vipPermanent && !(user.vipUntil > new Date()))
            return deny(403, 'Khusus VIP');
        const cost = (conf && conf.cost) || 1;
        if (!owner && user.limit < cost) return deny(403, 'Limit habis');
        res.on('finish', () => {
            if (!req.route) return;
            gagal[path] = res.statusCode >= 500 ? (gagal[path] || 0) + 1 : 0;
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
