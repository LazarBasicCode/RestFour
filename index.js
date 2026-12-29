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
    cookieParser = require('cookie-parser'),
    MemoryStore = require('memorystore')(session),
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
    mainrouter = require('./routes/main'),
    userrouter = require('./routes/users');
connectMongoDb();
app.set('trust proxy', 1);
app.use(compression());

const limiter = rateLimit({
  windowMs: 1 * 60 * 1000, 
  max: 2000, 
  message: 'Oops too many requests'
});
app.use(limiter);

app.set('view engine', 'ejs');
app.use(expressLayout);
app.use(express.static("assets"))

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
  secret: 'secret',  
  resave: true,
  saveUninitialized: true,
  cookie: { maxAge: 86400000 },
  store: new MemoryStore({
    checkPeriod: 86400000
  }),
}));

app.use(express.urlencoded({ extended: true }));
app.use(express.json());
app.use(cookieParser());

app.use(passport.initialize());
app.use(passport.session());
require('./lib/config')(passport);

app.use(flash());

app.use(function(req, res, next) {
  res.locals.success_msg = req.flash('success_msg');
  res.locals.error_msg = req.flash('error_msg');
  res.locals.error = req.flash('error');
  res.locals.user = req.user || null;
  if (req.user) {
    req.session.csrf = req.session.csrf || crypto.randomBytes(24).toString('hex');
    res.locals.csrf = req.session.csrf;
  }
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

    const upstreamStatus = err.response && err.response.statusCode;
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

app.listen(PORT, () => {
    console.log(color("Server running on port " + PORT,'green'))
    // jam 00.00 WIB
    schedule.scheduleJob({ rule: '0 0 * * *', tz: 'Asia/Jakarta' }, () => resetAllLimit())
})

module.exports = app
