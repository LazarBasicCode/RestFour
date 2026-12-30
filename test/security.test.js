process.env.MONGO_DB_URI = 'mongodb://localhost/test';
process.env.ACTIVATION_TOKEN_SECRET = 'test-activation-secret';
process.env.SESSION_SECRET = 'test-session-secret';

const test = require('node:test');
const assert = require('node:assert/strict');
const f = require('../lib/functions');
const csrf = require('../lib/csrf');

test('hashPassword memakai bcrypt dan verifyPassword menolak password salah', async () => {
    const h = await f.hashPassword('rahasia123');
    assert.match(h, /^\$2[aby]\$12\$/);
    assert.deepEqual(await f.verifyPassword('rahasia123', h), { ok: true, upgrade: false });
    assert.equal((await f.verifyPassword('salah', h)).ok, false);
});

test('hash SHA-256 lama masih bisa login dan ditandai untuk migrasi', async () => {
    const lama = f.legacyHash('passwordlama');
    assert.deepEqual(await f.verifyPassword('passwordlama', lama), { ok: true, upgrade: true });
    assert.equal((await f.verifyPassword('beda', lama)).ok, false);
});

test('generateApikey: 48 hex, unik', () => {
    const keys = new Set(Array.from({ length: 200 }, () => f.generateApikey()));
    assert.equal(keys.size, 200);
    for (const k of keys) assert.match(k, /^[0-9a-f]{48}$/);
});

test('apikeyFrom memprioritaskan header x-api-key, fallback ke query', () => {
    const req = (header, query) => ({ get: (n) => (n === 'x-api-key' ? header : undefined), query });
    assert.equal(f.apikeyFrom(req('abc', { apikey: 'zzz' })), 'abc');
    assert.equal(f.apikeyFrom(req(undefined, { apikey: 'zzz' })), 'zzz');
    assert.equal(f.apikeyFrom(req(undefined, { apikey: ['a', 'b'] })), '');
    assert.equal(f.apikeyFrom(req(undefined, {})), '');
});

const run = (req) => {
    const res = { locals: {}, code: null, status(c) { this.code = c; return this; }, send() { return this; } };
    let called = false;
    csrf(req, res, () => (called = true));
    return { res, called };
};
const mk = (method, token, headerToken) => ({
    user: { id: 1 },
    method,
    body: token === undefined ? {} : { csrf: token },
    session: { csrf: 'a'.repeat(48) },
    get: (n) => (n === 'x-csrf' ? headerToken : undefined),
});

test('CSRF: POST tanpa/ dengan token salah ditolak, token benar lolos', () => {
    assert.equal(run(mk('POST')).res.code, 403);
    assert.equal(run(mk('POST', 'b'.repeat(48))).res.code, 403);
    assert.equal(run(mk('POST', 'a'.repeat(48))).called, true);
    assert.equal(run(mk('POST', undefined, 'a'.repeat(48))).called, true);
    assert.equal(run(mk('GET')).called, true);
});

test('CSRF: user belum login tidak dicek (login/signup)', () => {
    const r = mk('POST');
    r.user = undefined;
    assert.equal(run(r).called, true);
});
