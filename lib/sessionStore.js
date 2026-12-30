require('../settings');
const MongoStore = require('connect-mongo');
const { MongoClient } = require('mongodb');

const sleep = (ms) => new Promise((r) => setTimeout(r, ms));

// Klien khusus penyimpan sesi. Koneksi awal diulang tiap 5 detik kalau database belum siap,
// supaya server tidak crash dan sesi pulih sendiri begitu database hidup.
const clientPromise = (async () => {
    for (;;) {
        try {
            const client = new MongoClient(MONGO_DB_URI, { serverSelectionTimeoutMS: 5000 });
            await client.connect();
            return client;
        } catch (e) {
            console.error('Session store: gagal konek MongoDB, coba lagi 5 detik:', e.message);
            await sleep(5000);
        }
    }
})();

module.exports = () => MongoStore.create({ clientPromise, collectionName: 'sessions', ttl: 86400 });
