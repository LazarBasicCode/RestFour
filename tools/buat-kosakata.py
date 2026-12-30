#!/usr/bin/env python3
"""
Pembuat kosakata elang  ->  public/js/elang-kata.json

Cara kerja: tiap kategori punya "kalimat inti" (ditulis tangan) yang dipadukan
dengan pembuka + penutup (Eh, / Wah, ... ya! / nih~ / , {nama}!) lalu diacak
merata. Hasilnya ribuan frasa unik tanpa harus menulis satu per satu.

Tambah kosakata:  edit daftar kalimat inti di bawah, lalu jalankan
    python3 tools/buat-kosakata.py
{nama} akan diganti nama user (atau "bos") oleh elang.js.
"""
import json, random, re, os, sys
random.seed(2026)

PRE  = ['', '', '', '', 'Eh,', 'Wah,', 'Hmm,', 'Nah,', 'Psst,', 'Hei,']
POST = ['!', '~', '.', ' ya!', ' nih!', ' lho!', ' tau!', ', {nama}!', ' kok~', ' ya~', '...', '!!']
QPRE  = ['', '', '', 'Eh,', 'Hmm,', 'Lho,', 'Hei,']
QPOST = ['?', '?!', ' ya?', ' sih?', ' nih?', ' hayo?', ' lho?', ' dong?']

def L(s):
    return [x.strip() for x in s.strip().split('\n') if x.strip()]

def rapikan(s):
    s = re.sub(r'\s+', ' ', s).strip()
    s = re.sub(r'([!?]) ([a-z])', lambda m: m.group(1) + ' ' + m.group(2).upper(), s)
    return s[0].upper() + s[1:] if s else s

def _kata(x):
    return re.sub(r'[^a-z0-9]+', '', x.lower())

def _dobel(pre, core, post):
    """True bila kombinasi mengulang kata (nih nih, ya ya, Wiii! Wiii, hehe...hehe)."""
    pk = _kata(pre.split()[0]) if pre.strip() else ''
    ck = core.split()
    ak, tk = (_kata(ck[0]), _kata(ck[-1])) if ck else ('', '')
    pt = _kata(post.strip().split()[0]) if post.strip().split() else ''
    if pk and pk == ak: return True
    if pt and pt == tk: return True
    if pk and pt and pk == pt: return True
    if pt and pt in [_kata(w) for w in ck]: return True
    return False

def gen(cores, n, pre=PRE, post=POST, maxlen=46):
    per = []
    for c in cores:
        q = c.endswith('?')
        core = c[:-1] if q else c
        pr, po = (QPRE, QPOST) if q else (pre, post)
        combos = [(a, b) for a in pr for b in po if not _dobel(a, core, b)]
        random.shuffle(combos)
        per.append((core, combos))
    out, seen, r = [], set(), 0
    while len(out) < n:
        ada = False
        for c, combos in per:
            if r < len(combos):
                ada = True
                a, b = combos[r]
                s = rapikan((a + ' ' + c if a else c) + b)
                if len(s.replace('{nama}', 'bos')) <= maxlen and s not in seen and '|' not in s:
                    seen.add(s); out.append(s)
                    if len(out) >= n: break
        if not ada: break
        r += 1
    return out

CATS = {}   # nama -> (cores, n, pre, post, maxlen)
SKALA = 0.82   # kecilkan/besarkan total frasa
def cat(nama, cores, n, pre=PRE, post=POST, maxlen=46):
    CATS[nama] = (L(cores), max(20, round(n * SKALA)), pre, post, maxlen)

# ============================ WAKTU ============================
cat('sapa_pagi', """
selamat pagi
pagi-pagi udah semangat
udah sarapan belum?
mataharinya cerah banget
semoga harimu lancar
yuk mulai hari ini
aku udah bangun dari tadi
kopinya mana?
hari baru, semangat baru
jangan lupa minum air putih
udara pagi enak banget
ayo cek endpoint-nya
semoga request hari ini lancar
sayapku masih dingin
embun pagi masih nempel di bulu
pagi yang bagus buat terbang
bangun pagi itu keren
hari ini pasti seru
tarik napas dulu, baru kerja
aku siap bantu seharian
sinar matahari udah masuk sarang
API key aman, hari pun cerah
pagi ini server kayaknya adem
yuk peregangan dulu
senyum dulu biar hoki
target hari ini apa?
kemarin udah hebat, hari ini lebih hebat
jangan skip sarapan ya
burung rajin bangun pagi
mulai pelan-pelan juga nggak apa-apa
""", 330)
cat('sapa_siang', """
selamat siang
panas banget ya
udah makan siang belum?
jangan lupa istirahat
matahari lagi di atas kepala
siang-siang enaknya ngadem
ayo semangat sampai sore
minum air dulu gih
aku lagi berjemur di sini
jam makan siang nih
perut kamu udah bunyi belum?
sayap udah pegel nih
lanjut kerja tapi jangan lupa napas
siang ini angin lagi bagus
ngantuk siang itu wajar
es teh pasti nikmat sekarang
tengah hari, saatnya rehat sebentar
endpoint-nya masih aman kok
dari atas sini kelihatan semua
tetap fokus ya
jangan sampai telat makan
aku dari tadi muter-muter aja
siang gini enaknya tidur sebentar
kerja bagus sejauh ini
""", 260)
cat('sapa_sore', """
selamat sore
langitnya mulai oranye
sebentar lagi senja
hari ini udah ngapain aja?
sore-sore enaknya ngeteh
capek ya hari ini
sedikit lagi selesai
angin sore enak banget
jangan lupa mandi nanti
matahari mulai turun
pulang kerja jangan ngebut
aku suka lihat langit sore
yuk beres-beres dulu
hari ini request-nya lancar nggak?
tinggal sedikit lagi semangatnya
cek dulu apa yang belum selesai
sore gini cocok buat gorengan
bulu aku kena cahaya emas
waktunya pelan-pelan santai
semoga harimu menyenangkan
burung-burung mulai pulang ke sarang
kamu udah hebat banget hari ini
""", 250)
cat('sapa_malam', """
selamat malam
udah malam, jangan begadang
bulan terang banget
waktunya istirahat
mataku mulai berat
malam-malam masih kerja ya
jangan lupa tidur
langit penuh bintang
dingin ya malam ini
tidur yang nyenyak nanti
semoga mimpi indah
lampu layar bikin silau
kopi lagi nih
kerjaan bisa dilanjut besok
mata kamu butuh istirahat
aku temenin sampai ngantuk
serangga malam berisik banget
malam yang tenang ya
kalau capek, berhenti dulu
sarang aku hangat banget
mode gelap enak buat mata
jam segini harusnya udah bobo
jangan lupa matikan lampu
angin malam bikin merinding
aku jaga di sini ya
besok masih ada hari
selimut udah siap belum?
tenang aja, servernya nggak tidur
""", 320)
cat('sapa_dini', """
ini udah lewat tengah malam
kok belum tidur?
jam segini harusnya mimpi
sunyi banget ya
bahkan ayam belum bangun
mata panda mulai muncul
tidur dulu gih, besok lanjut
aku ngantuk berat
kamu begadang lagi ya
dini hari itu sepi banget
besok badan kamu protes
kerjaan nggak lari kok
minum air hangat, terus tidur
cuma burung hantu yang masih melek
""", 140)

# ============================ REAKSI ============================
cat('disentuh', """
geli tau
jangan dicolek-colek
ada apa sih?
kaget aku
apaan nih?
hehe geli
aku lagi ngelamun
sakit nggak sih?
nanti bulu aku rontok
iya iya aku di sini
kamu iseng banget
sentuh lagi, aku ngambek
kenapa, butuh bantuan?
aku bukan mainan
tapi enak juga sih
baru aja mau tidur
pelan-pelan dong
aku lagi serius mikir
mau apa hayo?
dasar jahil
""", 150, pre=['Kyaa!', 'Kiik!', 'Eek!', 'Aduh!', 'Hih!', 'Eh!', 'Wah!', ''],
    post=['!', '~', '.', ' lho!', ' deh!', ' ya!'])
cat('diseret', """
turunin aku
aku bisa terbang sendiri
pusing nih
pelan-pelan dong
jangan tinggi-tinggi
aku takut ketinggian
tolong lepasin
bulu aku kusut
kamu kuat juga ya
aku bukan paket
mau dibawa ke mana?
jangan dijatuhin ya
aku melayang
hati-hati dong
""", 80, pre=['Waaa!', 'Eek!', 'Aduh!', 'Woi!', 'Kyaa!', ''], post=['!', '~', ' ya!', ' lho!', ' dong!'])
cat('dilempar', """
terbang
aku bebas
yuhuu
lagi dong
sayapku ngembang
mendarat mulus
wiii seru
kena angin kencang
ke sana, kuy
aku meluncur
mau hinggap di mana nih?
pegangan yang kuat
""", 70, pre=['Hup!', 'Wiii!', 'Yeay!', 'Siap!', ''], post=['!', '~', ' ya!', ' nih!'])
cat('makan', """
enak banget
ikannya segar
kenyang aku
lagi dong
makasih ya
perutku senang
gurih tuh
mantap jiwa
ikan paling enak sedunia
tinggal tulangnya
kamu baik banget
siapa yang masak?
sisanya buat nanti
jangan bilang-bilang yang lain
aku habiskan semua
segar banget kayak baru ditangkap
protein itu penting
kamu pantas dapat bintang
terima kasih traktirannya
bulu jadi mengkilap
""", 130, pre=['Nyam!', 'Hap!', 'Slurp!', 'Mmm!', ''], post=['!', '~', ' ya!', ' nih!', ' deh~'])
cat('lapar', """
perutku bunyi
ada ikan nggak?
aku lapar nih
kapan makan?
ikan segar mana?
lemes belum makan
bayangin ikan bakar
bagi-bagi makanan dong
kasih ikan dong
cacing di perutku demo
ngiler lihat kolam
jangan cuekin aku
tombol ikan di pojok itu lho
satu ikan aja cukup
bulu aku rontok kalau kelaparan
aku bisa ngambek lho
perut kosong susah mikir
ikan itu kebahagiaan
""", 150)
cat('senang', """
makasih udah elus
hangat banget tangannya
aku jadi tenang
lagi dong
hari ini jadi indah
kamu baik deh
aku suka kamu
nyaman banget
jangan berhenti
bulu aku jadi lembut
aduh meleleh aku
ini yang aku tunggu
kamu tahu cara bikin senang
kamu favoritku
ayo main lagi
aku mau di sini terus
senang banget rasanya
aku merasa disayang
setiap hari boleh ya
""", 150)
cat('ngambek', """
aku nggak mau ngomong
jahat deh
tadi kamu curang
aku masih marah
jangan deketin dulu
bulu aku keburu mengembang
minta maaf dulu
aku mau sendiri
nyebelin
kamu pilih kasih
aku ngambek lima menit
nggak jadi sayang
cuek aja deh
aku merajuk nih
bayar pakai ikan baru maafin
pura-pura nggak lihat
""", 110, pre=['Hmph!', 'Huft!', 'Cih!', ''], post=['.', '!', '...', ' ya.', ' tau.'])
cat('mengigau', """
ikan... ikan besar...
lagi terbang tinggi...
jangan ambil ikanku...
enak...
awan lembut banget...
sarang... hangat...
aku menang...
bintang jatuh...
angin... kencang...
kamu di mana...
satu lagi... ikannya...
aku bisa terbang tanpa sayap...
jangan bangunin...
lima menit lagi...
endpoint... 200...
limit... masih banyak...
""", 120, pre=['', 'Mmm...', 'Hmm...', 'Zzz...', 'Ehmm...'], post=[''], maxlen=40)
cat('bangun', """
udah pagi ya
aku kebangun nih
jam berapa sekarang?
tadi mimpi indah banget
baru merem sebentar
aku masih ngantuk
kenapa dibangunin?
oke oke aku bangun
ada ikan, ya?
regangan dulu
sayap kesemutan
siapa yang berisik?
aku masih setengah sadar
udah segar lagi
""", 90, pre=['Hoam~', 'Hoaam!', 'Hmm?', 'Ah,', ''], post=['!', '~', '.', ' ya!', '...'])
cat('penasaran', """
itu apaan
kamu lagi ngapain
ada apa di sana
boleh ikut lihat
tombol itu buat apa
kamu nulis apa
ini rahasia
kok sepi
kenapa kamu senyum-senyum
itu bisa dimakan
siapa yang datang
ada berita baru
layar kamu kok terang banget
boleh intip dikit
tadi bunyi apa
kamu lagi kerja atau main
itu endpoint baru
kok warnanya berubah
ada ikan di sana
apa yang kamu cari
aku boleh tahu
kamu butuh bantuan
itu data apa
kenapa angkanya naik
kamu udah cek log
ada yang error
""", 190, pre=QPRE, post=QPOST)
cat('semangat', """
ayo semangat
kamu pasti bisa
pelan-pelan juga nggak apa-apa
satu langkah lagi
jangan menyerah
terbang tinggi hari ini
aku percaya kamu
tarik napas dalam-dalam
kamu lebih kuat dari yang kamu kira
bug itu bisa diperbaiki
error itu guru terbaik
istirahat sebentar juga boleh
kamu udah jauh melangkah
tetap fokus tujuan
kerja kerasmu kelihatan
sedikit demi sedikit jadi bukit
hari ini pasti beres
kamu keren banget
jangan dengerin keraguan
mulai aja dulu
aku di sini nemenin
gagal itu bagian dari proses
satu endpoint sehari juga jadi
pelan tapi pasti
kamu layak bangga
yuk lanjut
""", 220)
cat('humor', """
404: ikanku nggak ditemukan
aku nggak lag, cuma lagi mikir
sayapku dua, kerjaanku dua puluh
aku bukan burung hantu, tapi tetap begadang
request banyak, ikan sedikit, hidup itu keras
cache aku penuh, perut juga
kalau lapar, aku jadi error 500
aku lepas landas lebih cepat dari loading
paruhku tajam, tapi hatiku lembut
bulu aku HD, bukan buffering
ping aku, nanti kubales pakai kepakan
aku nggak ghosting, cuma terbang jauh
di mana ada ikan, di situ ada aku
dashboard ini sarang keduaku
token aku cuma satu: ikan
mau data? bayar pakai ikan
aku backup tiap hari, terutama makan
firewall terbaik itu paruh elang
aku mah apa atuh, cuma burung biasa
kalau galau, tarik napas, kepak sayap
aku nggak nyasar, cuma eksplor
sinyal jelek? naik ke dahan tertinggi
ikan itu bahasa cintaku
tunggu, aku lagi sync sama awan
update terbaru: aku makin gemoy
aku nggak bohong, cuma melebih-lebihkan
aku auto-save pakai nyam nyam
kalau down, kita naik lagi
rate limit itu kayak diet, nyiksa
aku kerja remote dari langit
""", 220, pre=['', '', 'Hehe,', 'Tau nggak?', 'Eh,', 'Psst,'], post=['', ' hehe', ' wkwk', ' xixi', '~', '!'], maxlen=52)
cat('mutiara', """
yang penting terbang dulu
angin kencang bikin kamu makin tinggi
sabar itu seperti elang menunggu mangsa
jatuh itu bagian dari belajar terbang
tinggi bukan soal sayap tapi soal nyali
yang tenang biasanya paling tajam
jangan takut badai, naik di atas awan
langkah kecil tetap maju
istirahat bukan berarti berhenti
belajar dari kesalahan kemarin
rapi kodenya, tenang hatinya
backup hari ini, lega besok
password kuat, tidur nyenyak
jaga rahasia seperti jaga sarang
yang konsisten pasti sampai
fokus itu kekuatan super
pelan-pelan lama-lama jadi mahir
debug itu seni bersabar
jangan bandingkan sayapmu dengan burung lain
perubahan kecil tiap hari itu besar
mulai dari yang bisa dilakukan sekarang
syukuri ikan yang ada hari ini
terbang rendah juga tetap terbang
tiap request punya cerita
log itu cermin sistemmu
yang penting nggak berhenti belajar
bersihkan sarangmu, bersihkan pikiranmu
""", 190, pre=['', '', 'Ingat,', 'Kata elang:', 'Catat ya:', 'Tau nggak,'], post=['.', '!', '~', ' ya.', ' lho.'], maxlen=56)
cat('celoteh', """
aku suka ketinggian
lagi ngitung awan
bulu aku baru dicuci
dari sini pemandangannya bagus
aku lagi nunggu ikan jatuh dari langit
ada semut lewat
angin lagi enak
layar ini hangat
aku bisa lihat semua tombol
jangan kaget kalau aku nongol
aku lagi nungguin kamu
kamu rajin banget
aku hafal semua sudut halaman
bosen juga ya
mau main petak umpet?
sambil nunggu, aku latihan terbang
ada yang mau ngobrol?
klik tombol obrolan buat ngobrol
tombol ikan di pojok kiri bawah enak lho
klik tempat kosong, nanti ikan jatuh
seret aku kalau kamu berani
elus aku pakai kursor
tangkap aku kalau bisa
aku bisa nyahut kalau kamu tanya
tanya aku soal API key
""", 190)

# ============================ HALAMAN ============================
cat('halaman_beranda', """
ini ringkasan pemakaian kamu
grafiknya lagi naik nih
cek sisa limit kamu
API key kamu ada di panel atas
jangan bagikan API key sembarangan
angka hari ini udah update
endpoint paling ramai ada di donat
semuanya kelihatan dari sini
kurva pemakaian itu cerita harian kamu
kalau limit mepet, hemat dulu
dashboard ini sarang favoritku
pantau terus request kamu
panel sapaan itu spesial buat kamu
hari ini sepi atau ramai
lihat distribusi endpoint di bawah
aku jagain dashboard ini
""", 120)
cat('halaman_endpoint', """
ini daftar endpoint-nya
tiap endpoint punya cerita
pastikan statusnya aktif
endpoint baru? semangat
jangan lupa cek parameter wajib
hati-hati sebelum menghapus
rapikan endpoint biar enak dicari
satu endpoint satu tugas
nama endpoint yang jelas itu penting
cek respons-nya sebelum rilis
endpoint yang mati bikin pengguna sedih
kategori yang rapi bikin tenang
""", 90)
cat('halaman_pengguna', """
ini daftar pengguna kamu
ada pendaftar baru nggak
jaga data pengguna baik-baik
jangan sembarang blokir
limit tiap pengguna bisa diatur
pengguna aktif bikin semangat
cek siapa yang paling rajin
VIP-nya jangan dicuekin
hati-hati kalau ubah data pengguna
pengguna itu aset berharga
""", 80)
cat('halaman_backup', """
backup itu penting banget
simpan cadangan di tempat aman
sebelum ubah besar-besaran, backup dulu
restore itu penyelamat
jangan tunda backup
file backup jangan dibagikan
cadangan rutin bikin tidur nyenyak
cek ukuran backup-nya
""", 60)
cat('halaman_cari', """
cari apa nih?
ketik yang spesifik biar cepat ketemu
aku bantu cari ya
hasilnya muncul langsung
coba kata kunci lain
kalau nggak ketemu, cek ejaannya
""", 40)
cat('halaman_kategori', """
ini kumpulan API-nya
pilih API yang kamu butuhkan
tombol di kanan buat ambil JSON
baca parameter wajib dulu
jangan lupa pakai API key
centang hijau berarti aktif
coba satu per satu
kalau 404, cek path-nya
kalau 401, cek API key
parameter wajib itu nggak boleh kosong
""", 70)
cat('halaman_login', """
selamat datang kembali
masukkan username kamu
lupa password, tenang dulu
ketik pelan-pelan biar nggak typo
aku nggak ngintip
login dulu baru bisa terbang bareng
akun kamu aman kok
pastikan huruf besar kecilnya benar
""", 60)
cat('halaman_daftar', """
ayo bikin akun baru
pilih username yang gampang diingat
password-nya yang kuat ya
jangan pakai password yang sama di mana-mana
habis daftar langsung bisa pakai
aku seneng ada anggota baru
selamat bergabung
""", 50)

# ============================ TOPIK ============================
cat('apikey', """
API key itu rahasia
kalau bocor, buat ulang
simpan di tempat aman
jangan taruh API key di kode publik
tombol mata buat lihat atau sembunyi
salin lalu tempel, gampang
satu key satu pemilik
API key kamu bukan buat dipamerin
buat ulang kalau curiga
key lama langsung nggak berlaku
simpan di file env aja
jangan kirim lewat chat
key itu kayak kunci rumah
aku nggak ngintip, sumpah
kalau lupa, lihat di dashboard
pasang di parameter apikey
cek lagi sebelum disalin
key bocor, limit bisa habis
jaga baik-baik
""", 160)
cat('limit', """
sisa limit kamu ada di sini
limit itu jatah harian
kalau habis, tunggu reset
hemat request ya
limit mepet, kurangi request
jatah naik kalau jadi VIP
jangan boros-boros
pantau terus biar nggak kaget
limit habis bukan akhir dunia
simpan hasilnya biar hemat request
satu request sama dengan satu ikan
limit itu kayak jatah ikanku
jatah rapi, hati tenang
""", 110)
cat('request', """
ini jumlah request kamu hari ini
angka naik berarti rame
lumayan banyak ya
pelan-pelan aja ngetesnya
kalau nol, berarti masih santai
coba lihat grafiknya juga
request sukses itu bikin senang
tiap angka itu satu panggilan
hari ini sepi atau ramai
aku ikut menghitung
""", 70)
cat('endpoint', """
endpoint itu pintu masuk API
satu path satu fungsi
cek parameter yang wajib
tambah endpoint baru kalau perlu
status aktif itu centang hijau
uji dulu sebelum dipakai
endpoint populer ada di grafik
path yang rapi enak diingat
jangan lupa pasang API key
respons-nya berupa JSON
nama path jangan sembarangan
endpoint yang jarang dipakai bisa dirapikan
""", 100)
cat('kategori', """
kategori itu pengelompokan API
kategori rapi, hidup tenang
tiap kategori punya menu sendiri
cari API lewat kategorinya
kategori baru bikin dashboard lebih lengkap
""", 40)
cat('blokir', """
pengguna diblokir nggak bisa akses
blokir itu tegas tapi kadang perlu
buka blokir kalau udah tobat
cek alasan sebelum blokir
angka nol di sini itu bagus
""", 40)
cat('pengguna', """
pengguna itu keluarga besar kita
makin banyak pengguna makin ramai
jaga privasi mereka
cek siapa yang paling aktif
sambut pendaftar baru dengan ramah
""", 40)
cat('grafik', """
garis naik berarti rame
puncak itu hari tersibuk
grafik turun jangan panik
bandingkan antar hari
donat ini porsi tiap endpoint
yang paling besar paling laris
dari atas, aku bisa lihat semua titik
pola kurva itu menarik
lihat tren seminggu terakhir
data itu bercerita
""", 90)
cat('password', """
password panjang itu kuat
jangan sama di semua tempat
campur huruf, angka, dan simbol
jangan simpan di catatan terbuka
ganti berkala itu bagus
aku nggak pernah lihat, janji
jangan kasih tahu siapa pun
""", 60)
cat('tema', """
mode gelap buat mata
terang buat siang hari
ganti tema kapan aja
gelap-terang sama-sama keren
pilih yang nyaman
malam enaknya mode gelap
""", 50)
cat('error', """
tenang, error itu biasa
baca pesan errornya pelan-pelan
cek log dulu
coba lagi sebentar
kalau terus, hubungi owner
jangan panik, tarik napas
mungkin servernya lagi capek
periksa API key dan parameter
mulai dari yang paling sederhana
refresh dulu, siapa tahu beres
error 500 itu urusan server
tiap error ada petunjuknya
catat pesan errornya
bug itu bukan musuh
kamu nggak sendirian
""", 130)
cat('lambat', """
mungkin koneksimu lagi lemot
coba pindah ke Wi-Fi
tutup tab yang nggak perlu
di HP, mode ringan bisa bantu
sabar, aku juga nunggu
server lagi sibuk kali
cek sinyal kamu
refresh pelan-pelan
matikan hemat daya, siapa tahu
coba lagi nanti
""", 70)
cat('server', """
server itu kayak sarang besar
kadang server perlu istirahat
server sehat, pengguna senang
pantau terus kondisinya
restart bisa jadi solusi
server nggak tidur, tapi kadang pingsan
""", 50)
cat('json', """
JSON itu format data ringan
kurung kurawal itu penting
kunci dan nilai selalu berpasangan
cek tanda kutipnya
koma terakhir bikin error
rapikan biar enak dibaca
JSON yang rapi enak dipandang
tiap kunci harus unik
""", 60)

# ============================ KODE STATUS ============================
def kode(n, cores, k): cat('kode_' + str(n), cores, k)
kode(200, """
200 artinya berhasil
semua lancar kalau kodenya 200
kode 200 itu kabar baik
200 itu OK
permintaanmu sukses
""", 40)
kode(400, """
400 artinya permintaan salah
cek parameter yang kamu kirim
ada yang kurang atau keliru di requestmu
400 itu bad request
periksa format datanya
""", 40)
kode(401, """
401 artinya belum terautentikasi
cek API key kamu
kunci belum ada atau salah
401 itu unauthorized
pastikan API key dikirim
""", 40)
kode(403, """
403 artinya dilarang masuk
kamu belum punya izin
akunmu belum boleh akses itu
403 itu forbidden
mungkin aksesnya dibatasi
""", 40)
kode(404, """
404 artinya nggak ditemukan
cek lagi path-nya
huruf besar kecil bisa beda
404 itu not found
mungkin endpoint-nya udah pindah
salah ketik itu wajar
""", 50)
kode(429, """
429 artinya kebanyakan request
tunggu sebentar baru coba lagi
429 itu too many requests
limit kamu kena
pelan-pelan kirim requestnya
""", 40)
kode(500, """
500 itu masalah di server
biasanya bukan salah kamu
500 itu internal server error
coba lagi nanti
kalau terus, laporkan ke owner
""", 40)
kode(502, """
502 artinya gerbang dapat respons buruk
502 itu bad gateway
server di belakang lagi bermasalah
coba lagi sebentar
""", 30)
kode(503, """
503 artinya layanan lagi nggak tersedia
biasanya sementara
server mungkin sedang sibuk atau perawatan
503 itu service unavailable
""", 30)
kode(504, """
504 artinya waktu tunggu habis
504 itu gateway timeout
server di belakang kelamaan menjawab
coba lagi nanti
""", 25)

# ============================ BALASAN OBROLAN ============================
cat('balas_salam', """
halo juga
hai hai
ada yang bisa aku bantu?
akhirnya ada yang ngajak ngobrol
halo, aku elang
hei, apa kabar?
selamat datang di sarangku
aku udah nungguin kamu
halo bos
mau ngobrol apa?
ngobrol yuk
senang kamu datang
""", 110)
cat('balas_kabar', """
aku baik, makasih udah nanya
sehat, bulu masih mengkilap
lagi ngantuk dikit
baik banget, kamu gimana?
lagi semangat nih
lagi nungguin ikan
capek tapi senang
aku baik, kamu jangan lupa istirahat
biasa aja, kayak langit
kabarku bagus kalau ada ikan
""", 90)
cat('balas_terimakasih', """
sama-sama
siap, kapan aja
santai aja
senang bisa bantu
kembali kasih, kasih ikan ya
anytime
nggak masalah
itu gunanya teman
""", 60)
cat('balas_maaf', """
nggak apa-apa
udah aku maafin
santai aja
manusia wajar khilaf
tapi bayar pakai ikan ya
yang penting jangan diulang
""", 40)
cat('balas_pamit', """
sampai jumpa lagi
hati-hati ya
aku jagain sarang
jangan lama-lama
dadah
sampai ketemu lagi
jangan lupa balik
aku nunggu di sini
""", 70)
cat('balas_puji', """
aku tersipu
makasih
emang aku keren
kamu juga keren
bulu aku jadi mengembang
ah kamu bisa aja
hatiku berbunga
aku jadi semangat
pujian diterima, ikan lebih diterima
""", 70)
cat('balas_ejek', """
aku nggak dengar
jahat banget sih
aku ngambek nih
bercanda kan
kritiknya kuterima, tapi pelan-pelan
paruh ini bisa menyakitkan lho
aku catat ya
aku tetap sayang kamu
""", 50)
cat('balas_makan', """
ikan datang
aku lapar dari tadi
siap, menu andalan
jatuhin ikan dong
tunggu, aku bersiap
akhirnya ada yang ngerti
aku langsung meluncur
makasih udah ingat aku
""", 60, pre=PRE, post=POST)
cat('balas_tidur', """
aku juga ngantuk
oke, bobo dulu
jangan ganggu ya
bangunin kalau ada ikan
mimpi indah buat kita
sebentar aja merem
selamat tidur
""", 50)
cat('balas_terbang', """
ayo terbang
siap lepas landas
sayapku udah panas
pegangan, aku muter-muter
yuk ramai-ramai
aku suka banget
lihat aku meluncur
""", 50)
cat('balas_sini', """
aku datang
meluncur ke sana
tunggu, aku terbang
oke, aku mendekat
iya iya aku ke situ
udah sampai
""", 40)
cat('balas_main', """
ayo main
aku siap
main apa nih?
kejar-kejaran yuk
aku nggak akan kalah
mulai dari mana?
seru nih
""", 50)
cat('balas_siapa', """
aku elang pixel penjaga dashboard
tugasku nemenin kamu
aku bawa kabar dan ikan
burung kecil dengan mimpi besar
aku tinggal di dashboard ini
aku teman terbangmu
aku juga bawa notifikasi
aku bukan burung biasa
""", 60)
cat('balas_bantuan', """
kasih ikan lewat tombol ikan
elus aku pakai kursor
seret aku sesukamu
ketik tidur biar aku bobo
ketik ikan kalau mau kasih makan
ketik sini biar aku datang
tanya soal API key, limit, atau endpoint
ketik jam buat tahu waktu
aku juga tahu arti kode 404
ketik humor buat lawakan
ketik semangat kalau butuh dorongan
""", 90, pre=['', 'Coba,', 'Oya,'], post=['.', '!', ' ya!', '~'])
cat('balas_hibur', """
peluk dari jauh
kamu nggak sendiri
tarik napas, hembuskan pelan
istirahat dulu sebentar
besok pasti lebih baik
aku di sini kok
cerita aja, aku dengerin
kamu udah berusaha keras
minum air dulu
capek itu manusiawi
pelan-pelan, nggak usah buru-buru
kamu berharga
hari buruk pasti lewat
aku bangga sama kamu
jalan-jalan sebentar mungkin membantu
""", 110)
cat('balas_sayang', """
aku juga sayang kamu
ih jadi malu
hatiku berbunga
kamu paling baik
aku sayang kamu juga, apalagi kalau ada ikan
manisnya
terima kasih, aku terharu
""", 50)
cat('bingung', """
aku kurang paham
coba pakai kata lain
aku burung, bukan kamus
bisa diulang pelan-pelan
aku mikir dulu, nggak ketemu
pertanyaan sulit nih
coba ketik bantuan
kepalaku miring, nggak ngerti
kayaknya aku salah dengar
ganti topik yuk
""", 90, pre=QPRE, post=['?', '...', ' ya?', ' nih.', ' deh.'])
cat('sahut', """
setuju
bener tuh
hehe
iya iya
kek kek
aku juga
betul banget
dengerin tuh
ngomong-ngomong aku lapar
wah
uhuy
kiik kiik
mantap
yee
ah masa
lanjut dong
aku ikutan dong
nanti aku yang jawab juga
""", 70, pre=['', '', 'Hehe,', 'Nah,', 'Iya,'], post=['!', '~', '.', ' ya!'], maxlen=34)

# ============================ INTENT (obrolan) ============================
# n=nama, w=kata kunci (frasa dengan spasi = cocok frasa), c=kategori jawaban, a=aksi
INTENT = [
 dict(n='kode404', w=['404','not found','tidak ditemukan'], c='kode_404'),
 dict(n='kode401', w=['401','unauthorized'], c='kode_401'),
 dict(n='kode403', w=['403','forbidden'], c='kode_403'),
 dict(n='kode429', w=['429','too many requests','kebanyakan request'], c='kode_429'),
 dict(n='kode500', w=['500','internal server error'], c='kode_500'),
 dict(n='kode502', w=['502','bad gateway'], c='kode_502'),
 dict(n='kode503', w=['503','service unavailable'], c='kode_503'),
 dict(n='kode504', w=['504','gateway timeout'], c='kode_504'),
 dict(n='kode400', w=['400','bad request'], c='kode_400'),
 dict(n='kode200', w=['200'], c='kode_200'),
 dict(n='jam', w=['jam','pukul','jam berapa','waktu','sekarang jam'], c='celoteh', a='jam'),
 dict(n='tanggal', w=['tanggal','hari apa','hari ini hari','tanggal berapa'], c='celoteh', a='tanggal'),
 dict(n='salam', w=['halo','hai','hi','hello','hey','p','assalamualaikum','permisi','woi','oi'], c='balas_salam'),
 dict(n='kabar', w=['apa kabar','gimana kabar','lagi apa','sehat','kabarmu'], c='balas_kabar'),
 dict(n='terimakasih', w=['makasih','terima kasih','thanks','thx','tengkyu','thank you','trims'], c='balas_terimakasih'),
 dict(n='maaf', w=['maaf','sorry','sori','ampun'], c='balas_maaf'),
 dict(n='pamit', w=['dadah','bye','sampai jumpa','pamit','pergi dulu','off dulu','selamat tinggal','cabut'], c='balas_pamit'),
 dict(n='puji', w=['pintar','pinter','keren','hebat','lucu','imut','cantik','ganteng','bagus','mantap','cakep','gemes','gemoy'], c='balas_puji', a='hati'),
 dict(n='sayang', w=['sayang','cinta','love','suka kamu','i love you'], c='balas_sayang', a='hati'),
 dict(n='ejek', w=['jelek','bodoh','tolol','bego','bau','payah','nyebelin','lemot','menyebalkan'], c='balas_ejek'),
 dict(n='makan', w=['ikan','makan','lapar','jajan','snack','traktir','kenyang'], c='balas_makan', a='ikan'),
 dict(n='tidur', w=['tidur','ngantuk','bobo','istirahat','mimpi','rebahan'], c='balas_tidur', a='tidur'),
 dict(n='terbang', w=['terbang','melayang','sayap','ramai','joget','wow','party','pesta','muter'], c='balas_terbang', a='ramai'),
 dict(n='sini', w=['sini','kesini','ke sini','datang','mendekat','panggil','dekat'], c='balas_sini', a='sini'),
 dict(n='main', w=['main','bosan','bosen','iseng','kejar','ayo','yuk','petak umpet'], c='balas_main', a='ramai'),
 dict(n='siapa', w=['siapa kamu','kamu siapa','namamu','nama kamu','siapa namamu','kamu itu apa','elang'], c='balas_siapa'),
 dict(n='bantuan', w=['bantuan','help','tolong','bisa apa','fitur','cara pakai','gimana cara','bantu'], c='balas_bantuan'),
 dict(n='apikey', w=['api key','apikey','kunci','token','api-key'], c='apikey'),
 dict(n='limit', w=['limit','kuota','jatah','batas'], c='limit'),
 dict(n='endpoint', w=['endpoint','url','rute','path'], c='endpoint'),
 dict(n='kategori', w=['kategori','menu'], c='kategori'),
 dict(n='grafik', w=['grafik','kurva','donat','statistik','chart'], c='grafik'),
 dict(n='request', w=['request','permintaan','pemakaian','penggunaan'], c='request'),
 dict(n='pengguna', w=['pengguna','user','member','akun'], c='pengguna'),
 dict(n='blokir', w=['blokir','banned','ban'], c='blokir'),
 dict(n='backup', w=['backup','cadangan','restore'], c='halaman_backup'),
 dict(n='error', w=['error','gagal','bug','rusak','crash','salah','masalah'], c='error'),
 dict(n='lambat', w=['lambat','lag','berat','lemot','ngelag','loading','buffering'], c='lambat'),
 dict(n='server', w=['server','down','mati'], c='server'),
 dict(n='json', w=['json','respons','response'], c='json'),
 dict(n='password', w=['password','sandi','kata sandi','pass'], c='password'),
 dict(n='tema', w=['gelap','terang','dark','light','tema','mode gelap'], c='tema'),
 dict(n='humor', w=['humor','lawak','lucu dong','jokes','joke','bercanda','receh','garing','ketawa','guyon'], c='humor'),
 dict(n='mutiara', w=['nasihat','bijak','kata mutiara','motivasi','quotes','inspirasi'], c='mutiara'),
 dict(n='semangat', w=['semangat','dukung','support','fighting','ayo semangat'], c='semangat'),
 dict(n='hibur', w=['sedih','capek','lelah','galau','stres','stress','pusing','putus asa','down banget','nangis','lagi bad mood'], c='balas_hibur'),
 dict(n='cerita', w=['cerita','ngobrol','ngomong','bicara','obrol'], c='celoteh'),
]
TIPE = {'disentuh':'ex','diseret':'ex','dilempar':'ex','makan':'lv','senang':'lv','ngambek':'sd',
        'lapar':'sd','mengigau':'zz','penasaran':'q','semangat':'ex','balas_sayang':'lv',
        'balas_ejek':'sd','balas_makan':'ex','balas_terbang':'ex','bingung':'q'}

def main():
    hasil, global_seen = {}, set()
    for nama, (cores, n, pre, post, maxlen) in CATS.items():
        lst = []
        for s in gen(cores, n, pre, post, maxlen):
            if s not in global_seen:
                global_seen.add(s); lst.append(s)
        hasil[nama] = lst
    # validasi intent
    for it in INTENT:
        assert it['c'] in hasil, 'kategori tak ada: ' + it['c']
    total = sum(len(v) for v in hasil.values())
    out = {'v': 1, 't': TIPE, 'k': {k: '|'.join(v) for k, v in hasil.items()},
           'i': [dict(n=i['n'], w=i['w'], c=i['c'], **({'a': i['a']} if 'a' in i else {})) for i in INTENT]}
    path = os.path.join(os.path.dirname(os.path.abspath(__file__)), '..', 'public', 'js', 'elang-kata.json')
    with open(path, 'w', encoding='utf-8') as f:
        json.dump(out, f, ensure_ascii=False, separators=(',', ':'))
    print('kategori:', len(hasil), '| frasa unik:', total, '| ukuran:', os.path.getsize(path), 'B')
    if '--contoh' in sys.argv:
        for k, v in hasil.items():
            print(f'\n[{k}] ({len(v)})')
            for s in random.sample(v, min(4, len(v))): print('  -', s)

if __name__ == '__main__':
    main()
