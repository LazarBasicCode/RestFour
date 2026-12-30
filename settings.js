// Semua konfigurasi sensitif dibaca dari environment variable (file .env, lihat .env.example).
// JANGAN menaruh password atau secret di file ini.
require('dotenv').config();

const need = (name) => {
    const v = process.env[name];
    if (!v) {
        console.error(`Environment variable ${name} wajib diisi (lihat .env.example)`);
        process.exit(1);
    }
    return v;
};

global.creator = process.env.CREATOR || 'RestFour';
// Bersihkan salah tempel yang umum: spasi/baris baru, tanda kutip, atau "MONGO_DB_URI=" ikut tersalin
global.MONGO_DB_URI = need('MONGO_DB_URI')
    .trim()
    .replace(/^["']|["']$/g, '')
    .replace(/^MONGO_DB_URI\s*=\s*/, '')
    .replace(/^["']|["']$/g, '')
    .trim();
global.ACTIVATION_TOKEN_SECRET = need('ACTIVATION_TOKEN_SECRET');
global.SESSION_SECRET = need('SESSION_SECRET');
global.your_email = process.env.EMAIL_USER || '';
global.email_password = process.env.EMAIL_PASS || '';
global.limitCount = Number(process.env.LIMIT_COUNT) || 10000; // limit harian user biasa
global.limitVip = Number(process.env.LIMIT_VIP) || 50000; // limit harian VIP (dipakai saat admin menambah user VIP)
global.ownerEmail = process.env.OWNER_EMAIL || ''; // email akun Owner (bisa buka menu Owner di /beranda)
global.YUOR_PORT = Number(process.env.PORT) || 8000;
global.loghandler = {
    noapikey: {
        status: 403,
        message: 'Input parameter apikey',
        creator: `${creator}`,
        result: 'error',
    },
    error: {
        status: 503,
        message: 'Service Unavaible, Sedang dalam perbaikan',
        creator: `${creator}`,
    },
    apikey: {
        status: 403,
        message: 'Forbiden, Invalid apikey',
        creator: `${creator}`,
    },
    noturl: {
        status: 403,
        message: 'Forbiden, Invlid url, masukkan parameter url',
        creator: `${creator}`,
    },
};
