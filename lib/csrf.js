const crypto = require('crypto');

// Token CSRF per sesi. Hanya berlaku untuk user yang sudah login.
// Token dikirim lewat field form "csrf" atau header "x-csrf".
module.exports = function csrf(req, res, next) {
    if (!req.user) return next();
    req.session.csrf = req.session.csrf || crypto.randomBytes(24).toString('hex');
    res.locals.csrf = req.session.csrf;
    if (['GET', 'HEAD', 'OPTIONS'].includes(req.method)) return next();
    const token = req.get('x-csrf') || (req.body && req.body.csrf);
    const ok =
        typeof token === 'string' &&
        token.length === req.session.csrf.length &&
        crypto.timingSafeEqual(Buffer.from(token), Buffer.from(req.session.csrf));
    if (!ok) return res.status(403).send('Token tidak valid, muat ulang halaman');
    next();
};
