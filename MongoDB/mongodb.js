require('../settings');
const mongoose = require('mongoose');

const sleep = (ms) => new Promise((r) => setTimeout(r, ms));

// Koneksi awal diulang tiap 5 detik kalau database belum siap, supaya server tidak mati.
// /health melapor 503 selama database belum terhubung.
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
            await mongoose.connect(MONGO_DB_URI, { useNewUrlParser: true, useUnifiedTopology: true });
            return;
        } catch (e) {
            console.error('Gagal konek MongoDB, coba lagi 5 detik:', e.message);
            await sleep(5000);
        }
    }
}

module.exports.connectMongoDb = connectMongoDb;
