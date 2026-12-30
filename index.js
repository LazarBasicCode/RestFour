__path = process.cwd()
require("./settings");
const crypto = require('crypto');
const net = require('net');
var express = require('express'),
    cors = require('cors'),
    flash = require('connect-flash'),
    rateLimit = require("express-rate-limit"),
    passport = require('passport'),
    expressLayout = require('express-ejs-layouts'),
    compression = require('compression'),
    session = require('express-session'),
    helmet = require('helmet'),
    cookieParser = require('cookie-parser'),
    secure = require('ssl-express-www'),
    cors = require ("cors"),
    schedule = require('node-schedule');
    
const PORT = process.env.PORT || 8080 || 5000 || 3000
var app = express()
var { color } = require('./lib/color.js')

const { isAuthenticated } = require('./lib/auth');
const { connectMongoDb } = require('./MongoDB/mongodb');
const { resetAllLimit, getApikey } = require('./MongoDB/function');
var apirouter = require('./routes/api'),
    userrouter = require('./routes/users');
connectMongoDb();
require('mongoose').connection.once('open', () => require('./lib/gate').muat().catch(() => {}));
app.set('trust proxy', 1);
app.disable('x-powered-by');
app.set("json spaces", 2)
// CSP dimatikan karena view memakai skrip/gaya inline; header keamanan lain tetap aktif
app.use(helmet({ contentSecurityPolicy: false, crossOriginEmbedderPolicy: false }));
app.use(compression());

const limiter = rateLimit({
  windowMs: 1 * 60 * 1000, 
  max: 2000, 
  message: 'Oops too many requests'
});
app.use(limiter);

// Health check: dipasang sebelum sesi supaya tetap menjawab walau database mati
app.get('/health', async (req, res) => {
  const db = require('mongoose').connection;
  // Di serverless instance bisa baru menyala: beri waktu maksimal 10 detik untuk konek
  for (let i = 0; i < 100 && db.readyState !== 1; i++) await new Promise((r) => setTimeout(r, 100));
  const dbUp = db.readyState === 1;
  const alasan = require('./MongoDB/mongodb').alasan;
  res.status(dbUp ? 200 : 503).json({ status: dbUp ? 'ok' : 'degraded', db: dbUp ? 'up' : 'down', ...(!dbUp && { alasan: alasan || 'masih menyambung', ciri: require('./MongoDB/mongodb').ciri() }), uptime: Math.round(process.uptime()) });
});

// Reset limit harian, dipanggil Vercel Cron (lihat vercel.json)
app.get('/cron/reset', async (req, res, next) => {
  const secret = process.env.CRON_SECRET;
  if (!secret || req.headers.authorization !== `Bearer ${secret}`)
    return res.status(401).json({ status: false, message: 'Unauthorized' });
  try {
    await resetAllLimit();
    res.json({ status: true });
  } catch (e) {
    next(e);
  }
});

// Di-require langsung supaya ikut terbawa saat Vercel membundel fungsi
app.engine('ejs', require('ejs').__express);
app.set('views', require('path').join(__dirname, 'views'));
app.set('view engine', 'ejs');
app.use(expressLayout);
app.use(express.static("public")) // di Vercel folder public/ dilayani langsung oleh CDN

app.enable('trust proxy');
app.set("json spaces",2)
app.use(cors())
const isLocalIPv4 = (hostname) => {
  if (net.isIP(hostname) !== 4) return false;
  const [first, second] = hostname.split('.').map(Number);
  return first === 10 ||
    first === 127 ||
    (first === 172 && second >= 16 && second <= 31) ||
    (first === 192 && second === 168);
};

app.use((req, res, next) => {
  const hostname = req.hostname.toLowerCase();
  if (hostname === 'localhost' || hostname === '::1' || isLocalIPv4(hostname)) return next();
  return secure(req, res, next);
});

app.use(session({
  secret: SESSION_SECRET,
  resave: false,
  saveUninitialized: false,
  cookie: {
    maxAge: 86400000,
    httpOnly: true,
    sameSite: 'lax',
    secure: 'auto', // aktif otomatis di HTTPS (trust proxy sudah diset)
  },
  // Sesi disimpan di MongoDB: tidak hilang saat restart dan aman untuk banyak instance
  store: require('./lib/sessionStore')(),
}));

app.use(express.urlencoded({ extended: true }));
app.use(express.json());
app.use(cookieParser());

app.use(passport.initialize());
app.use(passport.session());
require('./lib/config')(passport);

app.use(flash());

// CSRF global: semua request POST/PUT/PATCH/DELETE dari user yang login wajib membawa token sesi
app.use(require('./lib/csrf'));

app.use(function(req, res, next) {
  res.locals.success_msg = req.flash('success_msg');
  res.locals.error_msg = req.flash('error_msg');
  res.locals.error = req.flash('error');
  res.locals.user = req.user || null;
  next();
})

app.get('/', (req, res) => {
  // Ringkasan kategori + jumlah endpoint untuk halaman awal
  const cats = apirouter.categories.map((k) => ({
    slug: k.slug,
    title: k.title,
    menu: k.menu,
    total: apirouter.docs.filter((d) => d.cat === k.slug).length,
  }));
  res.render('home', {
    layout: 'home',
    cats,
    total: apirouter.docs.length,
    loggedIn: !!req.user,
  });
})
app.get('/docs', isAuthenticated, async(req, res) => {
  res.redirect('/beranda');
})
// Halaman dokumentasi per kategori (/downloader, /ai, /tools, /search), dibuat dari routes/api.js
apirouter.categories.forEach((kat) => {
  app.get('/' + kat.slug, isAuthenticated, async (req, res) => {
    let { apikey } = await getApikey(req.user.id)
    res.render('kategori', {
      apikey,
      kat,
      docs: apirouter.docs.filter((d) => d.cat === kat.slug),
      layout: false
    });
  })
})

app.use('/api', require('./lib/gate'), apirouter)
app.use('/users', userrouter)
app.use('/beranda', require('./routes/beranda'))
app.use(require('./routes/admin'))

app.use(function(err, req, res, next) {
    if (res.headersSent) return next(err);

    const upstreamStatus = err.response && (err.response.status || err.response.statusCode);
    const status = upstreamStatus ? 502 : 500;
    console.error(
        'Request failed:',
        req.method,
        req.baseUrl + req.path,
        err.name,
        upstreamStatus || err.code || status,
        err.message,
    );
    res.status(status).json({
        status: false,
        message: upstreamStatus
            ? 'Layanan API eksternal tidak tersedia'
            : 'Terjadi kesalahan internal',
    });
});

app.use(function (req, res, next) {
    res.status(404).json({
        status: false,
        message: "Page not found"
    })
})

// Di Vercel tidak perlu listen, jadwal, atau self-ping (pakai Vercel Cron)
if (!process.env.VERCEL) {
    app.listen(PORT, () => {
        console.log(color("Server running on port " + PORT,'green'))
        // jam 00.00 WIB
        schedule.scheduleJob({ rule: '0 0 * * *', tz: 'Asia/Jakarta' }, () => resetAllLimit())

        // Self-ping tiap 10 menit supaya Render gratis tidak tidur (RENDER_EXTERNAL_URL diisi otomatis oleh Render)
        const url = process.env.RENDER_EXTERNAL_URL
        if (url) {
            setInterval(() => {
                fetch(url + '/health').catch((e) => console.log('Self-ping gagal:', e.message))
            }, 10 * 60 * 1000)
        }
    })
}

module.exports = app
