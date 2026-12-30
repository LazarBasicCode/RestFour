const LocalStrategy = require('passport-local').Strategy;
const { verifyPassword, hashPassword } = require('./functions');
const { User } = require('../MongoDB/schema');

module.exports = function(passport) {
    passport.use(new LocalStrategy(async (username, password, done) => {
        try {
            const user = typeof username === 'string' ? await User.findOne({ username }) : null;
            // Pesan sama untuk username salah / password salah (mencegah enumerasi akun)
            const gagal = () => done(null, false, { message: 'Username atau password salah' });
            if (!user) return gagal();
            const { ok, upgrade } = await verifyPassword(password, user.password);
            if (!ok) return gagal();
            // Akun lama (SHA-256) otomatis dimigrasi ke bcrypt saat login berhasil
            if (upgrade) await User.updateOne({ _id: user._id }, { password: await hashPassword(password) });
            return done(null, user);
        } catch (e) {
            return done(e);
        }
    }));
    passport.serializeUser(function(user, done) {
        done(null, user.id);
      });
    
      passport.deserializeUser(function(id, done) {
        User.findById(id).then((user) => done(null, user), (err) => done(err));
      });
}