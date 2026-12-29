const router = require('express').Router();
const crypto = require('crypto');
const { isOwner } = require('../lib/auth');
const { User } = require('../MongoDB/schema');

// Halaman Admin (= Owner), dipasang di root: /pengguna, /endpoint, /backup, /cari, /notif.
// Hanya path ini yang dijaga, jadi path lain tetap 404 biasa.
router.use(['/pengguna', '/endpoint', '/backup', '/cari', '/notif'], isOwner, (req, res, next) => {
    req.session.csrf = req.session.csrf || crypto.randomBytes(24).toString('hex');
    if (req.method === 'POST' && (req.get('x-csrf') || req.body.csrf) !== req.session.csrf)
        return res.status(403).send('Token tidak valid, muat ulang halaman');
    res.locals.csrf = req.session.csrf;
    next();
});

require('./admin-more')(router);

router.get('/pengguna', async (req, res, next) => {
    try {
        const users = (
            await User.find({}, 'username email limit banned apikey vipUntil vipPermanent').lean()
        ).map((u) =>
            u.email === global.ownerEmail ? { ...u, limit: '∞', vipPermanent: true } : u,
        );
        res.render('admin/pengguna', {
            layout: false,
            users,
            csrf: req.session.csrf,
            owner: global.ownerEmail,
        });
    } catch (e) {
        next(e);
    }
});

router.post('/pengguna', async (req, res, next) => {
    try {
        const ids = [].concat(req.body.ids || []);
        // akun Owner tidak boleh kena aksi apa pun
        const filter = { _id: { $in: ids }, email: { $ne: global.ownerEmail } };
        const action = req.body.action;
        if (action === 'ban') await User.updateMany(filter, { banned: true });
        else if (action === 'unban') await User.updateMany(filter, { banned: false });
        else if (action === 'reset')
            await User.updateMany(filter, [
                {
                    $set: {
                        limit: {
                            $cond: [
                                {
                                    $or: [
                                        { $eq: ['$vipPermanent', true] },
                                        { $gt: ['$vipUntil', new Date()] },
                                    ],
                                },
                                global.limitVip,
                                global.limitCount,
                            ],
                        },
                    },
                },
            ]);
        else if (action === 'atur') {
            const vip = req.body.vip;
            if (Array.isArray(vip) || (vip && !['30hari', 'permanent', 'basic'].includes(vip)))
                return res.status(400).send('Status VIP tidak valid');

            const hasLimit = req.body.jumlah !== undefined && req.body.jumlah !== '';
            const update = { $set: {} };
            if (hasLimit) {
                if (typeof req.body.jumlah !== 'string')
                    return res.status(400).send('Limit tidak valid');
                const n = Number(req.body.jumlah);
                if (!Number.isSafeInteger(n) || n < 0)
                    return res.status(400).send('Limit harus berupa bilangan bulat nol atau lebih');
                if (req.body.mode !== 'timpa' && req.body.mode !== 'tambah')
                    return res.status(400).send('Mode limit tidak valid');
                if (req.body.mode === 'tambah') update.$inc = { limit: n };
                else update.$set.limit = n;
            }
            if (vip === '30hari') {
                update.$set.vipUntil = new Date(Date.now() + 30 * 864e5);
                update.$set.vipPermanent = false;
            } else if (vip === 'permanent') {
                update.$set.vipUntil = null;
                update.$set.vipPermanent = true;
            } else if (vip === 'basic') {
                update.$set.vipUntil = null;
                update.$set.vipPermanent = false;
            }
            if (!Object.keys(update.$set).length && !update.$inc)
                return res.status(400).send('Pilih limit atau status VIP');
            if (!Object.keys(update.$set).length) delete update.$set;
            await User.updateMany(filter, update);
        } else if (action === 'hapus') await User.deleteMany(filter);
        res.redirect('/pengguna');
    } catch (e) {
        next(e);
    }
});

module.exports = router;
