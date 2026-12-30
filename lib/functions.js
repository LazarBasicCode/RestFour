require("../settings");
const axios = require('axios')
const crypto = require('crypto')
const bcrypt = require('bcryptjs')
const jwt = require('jsonwebtoken')

const getBuffer = async (url, options) => {
        try {
                options ? options : {}
                const res = await axios({
                        method: "get",
                        url,
                        headers: {
                                'DNT': 1,
                                'Upgrade-Insecure-Request': 1
                        },
                        ...options,
                        responseType: 'arraybuffer'
                })
                return res.data
        } catch (e) {
                console.log(`Error : ${e}`)
        }
}

// Teks acak yang aman secara kriptografis (bukan Math.random)
const randomText = (len) => crypto.randomBytes(Math.ceil(len / 2)).toString('hex').slice(0, len);

// API key baru: 48 karakter hex (192 bit)
const generateApikey = () => crypto.randomBytes(24).toString('hex');

// Hash lama (SHA-256 tanpa salt). Hanya dipakai untuk mengenali & memigrasi akun lama.
const legacyHash = (password) => crypto.createHash('sha256').update(password).digest('base64');

const hashPassword = (password) => bcrypt.hash(password, 12);

const timingSafeEq = (a, b) => {
    const x = Buffer.from(String(a)), y = Buffer.from(String(b));
    return x.length === y.length && crypto.timingSafeEqual(x, y);
};

// Mengembalikan { ok, upgrade }. upgrade=true berarti hash lama harus diganti bcrypt.
const verifyPassword = async (password, stored) => {
    if (typeof password !== 'string' || typeof stored !== 'string') return { ok: false, upgrade: false };
    if (/^\$2[aby]\$/.test(stored)) return { ok: await bcrypt.compare(password, stored), upgrade: false };
    const ok = timingSafeEq(legacyHash(password), stored);
    return { ok, upgrade: ok };
};

const createActivationToken = (payload) => {
    const activationToken = jwt.sign(payload, ACTIVATION_TOKEN_SECRET, { expiresIn: '30m' })
    return activationToken;
}



// API key dari header x-api-key (disarankan) atau query ?apikey= (tetap didukung)
const apikeyFrom = (req) => {
    const h = req.get('x-api-key');
    if (typeof h === 'string' && h.trim()) return h.trim();
    return typeof req.query.apikey === 'string' ? req.query.apikey : '';
};

module.exports = { apikeyFrom, createActivationToken, randomText, generateApikey, hashPassword, verifyPassword, legacyHash, getBuffer }
