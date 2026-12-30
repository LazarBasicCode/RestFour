// REST API: endpoint diambil dari fitur Elysia Assistant (bot WhatsApp).
// Tiap endpoint didaftarkan lewat api(...) sehingga dokumentasinya (halaman kategori user)
// dan daftar endpoint di menu Endpoint admin otomatis ikut.
__path = process.cwd();

require('../settings.js');
const express = require('express');
const axios = require('axios');
const router = express.Router();
const { limitAdd, isLimit, cekKey, checkLimit } = require('../MongoDB/function');
const { apikeyFrom } = require('../lib/functions');

const creator = global.creator;
const UA =
    'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/132.0.0.0 Safari/537.36';
const http = axios.create({ timeout: 20000, headers: { 'User-Agent': UA } });

class Bad extends Error {} // kesalahan input pengguna -> HTTP 400

// ---------- kategori & dokumentasi ----------
const CATEGORIES = [
    { slug: 'downloader', title: 'Downloader', menu: 'Downloader API', icon: 'download', old: 'icon-cloud-download-93' },
    { slug: 'ai', title: 'AI', menu: 'AI API', icon: 'smart_toy', old: 'icon-bulb-63' },
    { slug: 'tools', title: 'Tools', menu: 'Tools API', icon: 'build', old: 'icon-settings-gear-63' },
    { slug: 'search', title: 'Search', menu: 'Search API', icon: 'search', old: 'icon-refresh-01' },
];
const docs = [];
global.apiCategories = CATEGORIES;

/**
 * Daftarkan satu endpoint GET.
 * params: [nama, contoh, wajib=true]. Limit hanya dipotong kalau request berhasil.
 * handler boleh mengembalikan data (dibungkus JSON) atau { image: Buffer, type }.
 */
function api(cat, name, path, params, handler) {
    docs.push({
        cat,
        name,
        path: '/api' + path,
        params: params.map(([n, example, required = true]) => ({ name: n, example, required })),
    });
    router.get(path, async (req, res, next) => {
        try {
            const apikey = apikeyFrom(req);
            if (!apikey) return res.json(loghandler.noapikey);
            if (!(await cekKey(apikey)))
                return res.status(403).send({
                    status: 403,
                    message: `apikey ${apikey} not found, please register first! ${req.protocol}://${req.get('host')}/users/signup`,
                    result: 'error',
                });
            for (const [n, , required = true] of params) {
                if (required && !String(req.query[n] || '').trim())
                    return res.status(400).json({ status: false, creator, message: `masukan parameter ${n}` });
            }
            if (await isLimit(apikey))
                return res.status(403).send({
                    status: 403,
                    message: 'your limit has been exhausted, reset every 12 PM',
                });

            let out;
            try {
                out = await handler(req);
            } catch (e) {
                if (e instanceof Bad) return res.status(400).json({ status: false, creator, message: e.message });
                console.error(`[${req.path}] ${e.message}`);
                return res.status(502).json({
                    status: false,
                    creator,
                    message: 'Penyedia data sedang tidak tersedia atau mengembalikan respons tidak valid.',
                });
            }
            if (out && out.image) res.type(out.type || 'image/png').send(out.image);
            else res.json({ status: true, creator, result: out });
            limitAdd(apikey);
        } catch (e) {
            next(e);
        }
    });
}

router.get('/cekapikey', async (req, res, next) => {
    try {
        const apikey = apikeyFrom(req);
        if (!apikey) return res.json(loghandler.noapikey);
        if (!(await cekKey(apikey)))
            return res.status(403).send({
                status: 403,
                message: `apikey ${apikey} not found, please register first! ${req.protocol}://${req.get('host')}/users/signup`,
                result: 'error',
            });
        res.send({ status: 200, apikey, limit: await checkLimit(apikey) });
    } catch (e) {
        next(e);
    }
});

const q = (req, n, def = '') => String(req.query[n] === undefined ? def : req.query[n]).trim();
const scraper = (n) => require('../lib/scraper/' + n);

// =====================================================================
// DOWNLOADER  (scraper dari bot: lib/scraper/*)
// =====================================================================
const unduh = (platform) => async (req) => {
    const { aiodl, detectPlatform } = scraper('aio');
    const url = q(req, 'url');
    if (platform && detectPlatform(url) !== platform) throw new Bad(`URL bukan link ${platform}`);
    return aiodl(url);
};
api('downloader', 'All In One', '/download/aio', [['url', 'https://www.tiktok.com/@tiktok/video/7106594312292453675']], unduh());
api('downloader', 'TikTok', '/download/tiktok', [['url', 'https://www.tiktok.com/@tiktok/video/7106594312292453675']], unduh('tiktok'));
api('downloader', 'Instagram', '/download/instagram', [['url', 'https://www.instagram.com/reel/Cf1HZNvvGuM/']], unduh('instagram'));
api('downloader', 'Facebook', '/download/facebook', [['url', 'https://www.facebook.com/facebook/videos/10153231379946729/']], unduh('facebook'));
api('downloader', 'Pinterest', '/download/pinterest', [['url', 'https://id.pinterest.com/pin/87186942777228203/']], unduh('pinterest'));
api('downloader', 'CapCut', '/download/capcut', [['url', 'https://www.capcut.com/t/Zs8Hbq5xk/']], unduh('capcut'));
api('downloader', 'Twitter / X', '/download/twitter', [['url', 'https://x.com/jack/status/20']], unduh('twitter'));
const yt = (format) => async (req) => {
    const r = await scraper('ytdl').ytdl(q(req, 'url'), format);
    if (!r || !r.status || !r.dl) throw new Bad((r && r.mess) || 'Gagal mengambil data YouTube');
    return { title: r.title, format, download: r.dl };
};
api('downloader', 'YouTube MP3', '/download/ytmp3', [['url', 'https://youtu.be/dQw4w9WgXcQ']], yt('mp3'));
api('downloader', 'YouTube MP4', '/download/ytmp4', [['url', 'https://youtu.be/dQw4w9WgXcQ']], yt('mp4'));

// =====================================================================
// AI
// =====================================================================
api('ai', 'Gemini', '/ai/gemini', [['text', 'jelaskan cara kerja blockchain'], ['sessionId', '', false]], async (req) => {
    const r = await scraper('gemini')({ message: q(req, 'text'), sessionId: q(req, 'sessionId') || null });
    return { text: r.text, sessionId: r.sessionId }; // kirim sessionId lagi untuk melanjutkan percakapan
});
const ambilJawaban = (d) => {
    if (typeof d === 'string') return d;
    if (!d || typeof d !== 'object') return '';
    for (const k of ['result', 'answer', 'response', 'data', 'message', 'text', 'content']) {
        const v = d[k];
        if (typeof v === 'string' && v.trim()) return v;
        if (v && typeof v === 'object') {
            const n = ambilJawaban(v);
            if (n) return n;
        }
    }
    return '';
};
api('ai', 'Claude', '/ai/claude', [['text', 'jelaskan cara kerja blockchain']], async (req) => {
    const prompt = q(req, 'text');
    try {
        const { data } = await http.post('https://text.pollinations.ai/', {
            messages: [{ role: 'user', content: prompt }],
            model: 'openai',
        });
        const answer = ambilJawaban(data);
        if (answer) return { answer };
    } catch (_) {}
    const r = await scraper('gemini')({
        message: prompt,
        instruction: 'Jawab dengan ringkas, akurat, dan terstruktur.',
    });
    if (!r || !r.text) throw new Error('jawaban kosong');
    return { answer: r.text };
});

// =====================================================================
// TOOLS
// =====================================================================
api('tools', 'Kurs Mata Uang', '/tools/kurs', [['from', 'USD', false], ['to', 'IDR', false], ['amount', '1', false]], async (req) => {
    const from = q(req, 'from', 'USD').toUpperCase(),
        to = q(req, 'to', 'IDR').toUpperCase(),
        amount = Number(q(req, 'amount', '1'));
    if (!/^[A-Z]{3}$/.test(from) || !/^[A-Z]{3}$/.test(to)) throw new Bad('kode mata uang harus 3 huruf, contoh USD');
    if (!Number.isFinite(amount) || amount < 0) throw new Bad('amount harus angka');
    const { data } = await http.get(`https://open.er-api.com/v6/latest/${from}`);
    const rate = data && data.rates && data.rates[to];
    if (!rate) throw new Bad(`mata uang ${to} tidak ditemukan`);
    return { from, to, amount, rate, result: amount * rate, updated: data.time_last_update_utc };
});
api('tools', 'Translate', '/tools/translate', [['text', 'selamat pagi semuanya'], ['to', 'en', false], ['from', 'auto', false]], async (req) => {
    const to = q(req, 'to', 'id'),
        from = q(req, 'from', 'auto'),
        text = q(req, 'text');
    try {
        const { data } = await http.get('https://clients5.google.com/translate_a/t', {
            params: { client: 'dict-chrome-ex', sl: from, tl: to, q: text },
        });
        if (Array.isArray(data) && Array.isArray(data[0]) && typeof data[0][0] === 'string') {
            return { from: data[0][1] || from, to, text: data.map((x) => x[0]).join('') };
        }
        if (Array.isArray(data) && typeof data[0] === 'string') {
            return { from, to, text: data.join('') };
        }
    } catch (_) {}
    const src = from === 'auto' ? (to === 'en' ? 'id' : 'en') : from;
    const { data: mm } = await http.get('https://api.mymemory.translated.net/get', {
        params: { q: text, langpair: `${src}|${to}` },
    });
    const translated = mm && mm.responseData && mm.responseData.translatedText;
    if (!translated) throw new Error('respons tidak valid');
    return { from: src, to, text: translated };
});
api('tools', 'QR Code', '/tools/qrcode', [['text', 'https://example.com']], async (req) => {
    const { data } = await http.get('https://quickchart.io/qr', {
        params: { text: q(req, 'text'), size: 500, margin: 2 },
        responseType: 'arraybuffer',
    });
    return { image: Buffer.from(data), type: 'image/png' };
});
api('tools', 'Lacak IP', '/tools/trackip', [['ip', '8.8.8.8']], async (req) => {
    const ip = q(req, 'ip');
    if (!/^[0-9a-fA-F:.]{3,45}$/.test(ip)) throw new Bad('format IP tidak valid');
    const { data: d } = await http.get(`https://ipwho.is/${ip}`);
    if (!d || d.success === false) throw new Bad((d && d.message) || 'IP tidak ditemukan');
    return {
        ip: d.ip, type: d.type, country: d.country, region: d.region, city: d.city,
        latitude: d.latitude, longitude: d.longitude, timezone: d.timezone && d.timezone.id,
        isp: d.connection && d.connection.isp, org: d.connection && d.connection.org,
    };
});
api('tools', 'Hari Libur', '/tools/harilibur', [['year', String(new Date().getFullYear()), false]], async (req) => {
    const year = Number(q(req, 'year', new Date().getFullYear()));
    if (!Number.isInteger(year) || year < 1970 || year > 2100) throw new Bad('year tidak valid');
    const { data } = await http.get(`https://date.nager.at/api/v3/PublicHolidays/${year}/ID`);
    return data.map((h) => ({ date: h.date, name: h.localName, english: h.name }));
});
api('tools', 'Harga Kripto', '/tools/kripto', [['coin', 'bitcoin'], ['currency', 'idr', false]], async (req) => {
    const coin = q(req, 'coin').toLowerCase(),
        cur = q(req, 'currency', 'idr').toLowerCase();
    if (!/^[a-z0-9-]{1,60}$/.test(coin) || !/^[a-z]{2,5}$/.test(cur)) throw new Bad('parameter tidak valid');
    const { data } = await http.get('https://api.coingecko.com/api/v3/simple/price', {
        params: { ids: coin, vs_currencies: cur, include_24hr_change: true },
    });
    if (!data[coin]) throw new Bad(`koin ${coin} tidak ditemukan (pakai id CoinGecko, contoh: bitcoin)`);
    return { coin, currency: cur, price: data[coin][cur], change24h: data[coin][cur + '_24h_change'] };
});
const KODE_CUACA = {
    0: 'Cerah', 1: 'Cerah berawan', 2: 'Berawan sebagian', 3: 'Berawan', 45: 'Berkabut', 48: 'Kabut beku',
    51: 'Gerimis ringan', 53: 'Gerimis', 55: 'Gerimis lebat', 61: 'Hujan ringan', 63: 'Hujan', 65: 'Hujan lebat',
    71: 'Salju ringan', 73: 'Salju', 75: 'Salju lebat', 80: 'Hujan lokal ringan', 81: 'Hujan lokal', 82: 'Hujan lokal lebat',
    95: 'Badai petir', 96: 'Badai petir dengan es', 99: 'Badai petir lebat',
};
api('tools', 'Cuaca', '/tools/cuaca', [['kota', 'Surabaya']], async (req) => {
    const geo = await http.get('https://geocoding-api.open-meteo.com/v1/search', {
        params: { name: q(req, 'kota'), count: 1, language: 'id' },
    });
    const place = geo.data && geo.data.results && geo.data.results[0];
    if (!place) throw new Bad('kota tidak ditemukan');
    const { data } = await http.get('https://api.open-meteo.com/v1/forecast', {
        params: {
            latitude: place.latitude, longitude: place.longitude, timezone: 'auto',
            current: 'temperature_2m,relative_humidity_2m,apparent_temperature,precipitation,weather_code,wind_speed_10m',
        },
    });
    const c = data.current;
    return {
        kota: place.name, wilayah: place.admin1, negara: place.country, waktu: c.time,
        cuaca: KODE_CUACA[c.weather_code] || 'Tidak diketahui', suhu: c.temperature_2m, terasa: c.apparent_temperature,
        kelembapan: c.relative_humidity_2m, hujan_mm: c.precipitation, angin_kmh: c.wind_speed_10m,
    };
});

// =====================================================================
// SEARCH
// =====================================================================
api('search', 'Wikipedia', '/search/wiki', [['query', 'Indonesia'], ['lang', 'id', false]], async (req) => {
    const lang = q(req, 'lang', 'id').toLowerCase();
    if (!/^[a-z]{2,3}$/.test(lang)) throw new Bad('lang tidak valid, contoh: id atau en');
    const wikiHeaders = { 'User-Agent': 'MyRestAPI/1.0 (https://github.com/zeeoneofficial/my-rest-api)' };
    const s = await http.get(`https://${lang}.wikipedia.org/w/rest.php/v1/search/title`, {
        params: { q: q(req, 'query'), limit: 1 },
        headers: wikiHeaders,
    });
    const page = s.data && s.data.pages && s.data.pages[0];
    if (!page || !page.key) throw new Bad('artikel tidak ditemukan');
    const { data: d } = await http.get(
        `https://${lang}.wikipedia.org/api/rest_v1/page/summary/${encodeURIComponent(page.key)}`,
        { headers: wikiHeaders },
    );
    return {
        title: d.title, description: d.description, extract: d.extract,
        url: d.content_urls && d.content_urls.desktop && d.content_urls.desktop.page,
        thumbnail: d.thumbnail && d.thumbnail.source,
    };
});
api('search', 'Al-Quran', '/search/quran', [['surah', '36'], ['ayat', '1-5', false]], async (req) => {
    const surah = Number(q(req, 'surah'));
    if (!Number.isInteger(surah) || surah < 1 || surah > 114) throw new Bad('surah harus angka 1-114');
    const m = q(req, 'ayat').match(/^(\d{1,3})(?:\s*-\s*(\d{1,3}))?$/);
    if (q(req, 'ayat') && !m) throw new Bad('format ayat: 5 atau 1-5');
    const { data } = await http.get(`https://api.alquran.cloud/v1/surah/${surah}/editions/quran-uthmani,id.indonesian`);
    const [ar, id] = data.data;
    const a = m ? Number(m[1]) : 1,
        b = m ? Number(m[2] || m[1]) : ar.ayahs.length;
    if (a < 1 || b < a || b > ar.ayahs.length) throw new Bad(`surah ini hanya punya ${ar.ayahs.length} ayat`);
    return {
        surah: { nomor: ar.number, nama: ar.englishName, arab: ar.name, arti: ar.englishNameTranslation, jumlah_ayat: ar.numberOfAyahs, tempat: ar.revelationType },
        ayat: ar.ayahs
            .filter((x) => x.numberInSurah >= a && x.numberInSurah <= b)
            .map((x, i) => ({ nomor: x.numberInSurah, arab: x.text, terjemahan: id.ayahs[x.numberInSurah - 1].text })),
    };
});
api('search', 'Info Gempa BMKG', '/search/gempa', [['tipe', 'terbaru', false]], async (req) => {
    const tipe = q(req, 'tipe', 'terbaru').toLowerCase();
    const file = { terbaru: 'autogempa', dirasakan: 'gempadirasakan', m5: 'gempaterkini' }[tipe];
    if (!file) throw new Bad('tipe: terbaru, dirasakan, atau m5');
    const { data } = await http.get(`https://data.bmkg.go.id/DataMKG/TEWS/${file}.json`);
    const rapih = (g) => ({
        tanggal: g.Tanggal, jam: g.Jam, magnitudo: g.Magnitude, kedalaman: g.Kedalaman,
        wilayah: g.Wilayah, koordinat: g.Coordinates, potensi: g.Potensi || g.Dirasakan || null,
        shakemap: g.Shakemap ? 'https://static.bmkg.go.id/' + g.Shakemap : null,
    });
    const g = data.Infogempa.gempa;
    return Array.isArray(g) ? g.map(rapih) : rapih(g);
});
const FEED = { terkini: 'terkini', politik: 'politik', ekonomi: 'ekonomi', hukum: 'hukum', olahraga: 'olahraga', teknologi: 'tekno', dunia: 'dunia', hiburan: 'hiburan', lifestyle: 'lifestyle', otomotif: 'otomotif', bola: 'bola' };
const dekode = (s) =>
    String(s)
        .replace(/<!\[CDATA\[([\s\S]*?)\]\]>/g, '$1')
        .replace(/&amp;/g, '&').replace(/&lt;/g, '<').replace(/&gt;/g, '>').replace(/&quot;/g, '"').replace(/&#0?39;|&apos;/g, "'")
        .replace(/<[^>]+>/g, '').trim();
api('search', 'Berita Antara', '/search/berita', [['kategori', 'terkini', false]], async (req) => {
    const k = q(req, 'kategori', 'terkini').toLowerCase();
    if (!FEED[k]) throw new Bad('kategori: ' + Object.keys(FEED).join(', '));
    const { data } = await http.get(`https://www.antaranews.com/rss/${FEED[k]}.xml`, { responseType: 'text' });
    const items = [...String(data).matchAll(/<item>([\s\S]*?)<\/item>/g)].slice(0, 10).map(([, it]) => {
        const g = (t) => { const r = it.match(new RegExp(`<${t}[^>]*>([\\s\\S]*?)</${t}>`)); return r ? dekode(r[1]) : ''; };
        return { title: g('title'), link: g('link'), date: g('pubDate') };
    }).filter((x) => x.title && x.link);
    if (!items.length) throw new Error('feed kosong');
    return items;
});

module.exports = router;
module.exports.docs = docs;
module.exports.categories = CATEGORIES;
