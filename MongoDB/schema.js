const mongoose = require('mongoose');

const Users = mongoose.Schema({
    username: { type: String },
    password: { type: String},
    email: { type: String },
    apikey: { type: String },
    defaultKey: { type: String },
    premium: { type: Array },
    limit: { type: Number },
    vipUntil: { type: Date },
    vipPermanent: { type: Boolean, default: false },
    banned: { type: Boolean, default: false },
    createdAt: { type: Date, default: Date.now }
}, { versionKey: false });
module.exports.User = mongoose.model('user', Users);
module.exports.Endpoint = mongoose.model('endpoint', mongoose.Schema({ path: { type: String, unique: true }, status: { type: String, default: 'hidup' }, vip: Boolean, cost: { type: Number, default: 1 } }, { versionKey: false }));
module.exports.Usage = mongoose.model('usage', mongoose.Schema({ day: String, path: String, user: String, count: Number }, { versionKey: false }));
module.exports.Log = mongoose.model('log', mongoose.Schema({ text: String, at: { type: Date, default: Date.now } }, { versionKey: false }));
module.exports.Backup = mongoose.model('backup', mongoose.Schema({ nama: { type: String, unique: true }, dibuatOleh: String, jumlahBaris: Number, size: Number, data: Buffer, mtime: { type: Date, default: Date.now } }, { versionKey: false }));
module.exports.Gagal = mongoose.model('gagal', mongoose.Schema({ path: { type: String, unique: true }, count: { type: Number, default: 0 } }, { versionKey: false }));
