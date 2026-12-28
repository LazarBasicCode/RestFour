require('./settings');
const mongoose = require('mongoose');
const { User } = require('./MongoDB/schema');
const { getHashedPassword, randomText } = require('./lib/functions');

const [username, password] = process.argv.slice(2);

(async () => {
    if (!username || !password) throw new Error('Pakai: node buat-owner.js username password');
    await mongoose.connect(MONGO_DB_URI, { useNewUrlParser: true, useUnifiedTopology: true });
    const apikey = randomText(10);
    await User.updateOne(
        { email: ownerEmail },
        {
            $set: { username, password: getHashedPassword(password) },
            $setOnInsert: { apikey, defaultKey: apikey, limit: limitCount },
        },
        { upsert: true },
    );
    console.log('Akun Owner siap:', username);
    process.exit(); // settings.js memasang file watcher, jadi harus keluar manual
})().catch((e) => {
    console.log(e.message);
    process.exit(1);
});
