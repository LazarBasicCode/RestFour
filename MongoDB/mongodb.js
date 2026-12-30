require('../settings');
const mongoose = require('mongoose');

const sleep = (ms) => new Promise((r) => setTimeout(r, ms));

// Koneksi awal diulang tiap 5 detik kalau database belum siap, supaya server tidak mati.
// /health melapor 503 selama database belum terhubung.
// Hanya kategori yang ditampilkan di /health, pesan asli tetap di log (bisa berisi data rahasia)
function jenis(e) {
    const m = String(e && e.message);
    if (/auth/i.test(m)) return 'username atau password database salah';
    if (/querySrv|ENOTFOUND|EBADRESP/i.test(m)) return 'DNS atau alamat cluster salah';
    if (/scheme|connection string|URI|must be escaped|parse/i.test(m)) return 'format MONGO_DB_URI salah';
    if (/whitelist|timed out|ETIMEDOUT|ECONN|Server selection/i.test(m)) return 'server database tidak terjangkau (cek Network Access dan cluster)';
    return 'lainnya (' + ((e && e.name) || 'Error') + ')';
}

// Ciri-ciri alamat untuk diagnosa, TANPA menampilkan isinya
function ciri() {
    const u = MONGO_DB_URI;
    return {
        awalanBenar: /^mongodb(\+srv)?:\/\//.test(u),
        jumlahAt: u.split('@').length - 1,
        adaSpasiAtauEnter: /\s/.test(u),
        adaKurungSiku: /[<>]/.test(u),
        adaPersen: u.includes('%'),
        masihContoh: /PASSWORD_BARU|db_password|USER:PASSWORD/.test(u),
        panjang: u.length,
        karakterTersembunyi: /[^\x20-\x7e]/.test(u),
        simbolDiPassword: /[^A-Za-z0-9]/.test((u.match(/\/\/[^:]*:(.*)@/) || [])[1] || ''),
        alamatClusterBenar: /@cluster0\.csjyaht\.mongodb\.net(\/|\?|$)/.test(u),
        akhiranBenar: /\/restapi\?retryWrites=true&w=majority$/.test(u),
        versiNode: process.version,
        pesan: module.exports.pesan,
    };
}
module.exports.ciri = ciri;

async function connectMongoDb() {
    const db = mongoose.connection;
    db.on('error', (e) => console.error('MongoDB error:', e.message));
    db.once('open', () => {
        console.log('Succes connect to MONGODB ✅');
        require('./schema').User.updateOne(
            { email: ownerEmail },
            { vipPermanent: true, vipUntil: null }
        ).exec();
    });
    for (;;) {
        try {
            await mongoose.connect(MONGO_DB_URI, { useNewUrlParser: true, useUnifiedTopology: true, serverSelectionTimeoutMS: 8000 });
            return;
        } catch (e) {
            module.exports.alasan = jenis(e);
            // pesan asli, dengan alamat dan password disamarkan
            const sandi = (MONGO_DB_URI.match(/\/\/[^:]*:([^@]*)@/) || [])[1];
            let pesan = String(e.message).replace(/mongodb(\+srv)?:\/\/\S+/gi, '[alamat]');
            if (sandi) pesan = pesan.split(sandi).join('[rahasia]');
            module.exports.pesan = pesan.slice(0, 150);
            console.error('Gagal konek MongoDB, coba lagi 5 detik:', e.message);
            await sleep(5000);
        }
    }
}

module.exports.connectMongoDb = connectMongoDb;
