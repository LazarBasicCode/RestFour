// Pengiriman email lewat Brevo (HTTPS port 443, jadi aman di Render gratis yang memblokir SMTP).
// Env yang dipakai:
//   BREVO_API_KEY  (wajib)  API key dari Brevo > SMTP & API > API Keys
//   EMAIL_USER     (wajib)  alamat sender yang SUDAH diverifikasi di Brevo
//   APP_NAME       (opsional) nama yang tampil di email, default = CREATOR
//   APP_URL        (opsional) alamat web untuk footer, default = RENDER_EXTERNAL_URL
//   SUPPORT_EMAIL  (opsional) alamat balasan/bantuan
//   SUPPORT_WA     (opsional) nomor WhatsApp bantuan, format 628xxxx
require('../settings');

const esc = (s) =>
  String(s ?? '').replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));

const brand = () => ({
  name: process.env.APP_NAME || global.creator || 'RestFour',
  url: (process.env.APP_URL || process.env.RENDER_EXTERNAL_URL || '').replace(/\/+$/, ''),
  supportEmail: process.env.SUPPORT_EMAIL || '',
  supportWa: (process.env.SUPPORT_WA || '').replace(/\D/g, ''),
});

const ACCENT = '#ef4b63';

// Kerangka email: tabel + CSS inline supaya tampil rapi di Gmail, Outlook, dan HP.
function layout({ preheader, bodyHtml }) {
  const b = brand();
  const help = [
    b.supportEmail && `<a href="mailto:${esc(b.supportEmail)}" style="color:${ACCENT};text-decoration:none;">${esc(b.supportEmail)}</a>`,
    b.supportWa && `<a href="https://wa.me/${b.supportWa}" style="color:${ACCENT};text-decoration:none;">WhatsApp</a>`,
  ].filter(Boolean).join(' &nbsp;·&nbsp; ');
  const site = b.url
    ? `<a href="${esc(b.url)}" style="color:#8b8d97;text-decoration:underline;">${esc(b.url.replace(/^https?:\/\//, ''))}</a>`
    : '';

  return `<!DOCTYPE html>
<html lang="id">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<meta name="color-scheme" content="light only">
<meta name="supported-color-schemes" content="light only">
<title>${esc(b.name)}</title>
</head>
<body style="margin:0;padding:0;background:#f3f4f7;">
<div style="display:none;max-height:0;overflow:hidden;opacity:0;color:transparent;">${esc(preheader)}&#847;&zwnj;&nbsp;&#847;&zwnj;&nbsp;&#847;&zwnj;&nbsp;</div>
<table role="presentation" width="100%" cellpadding="0" cellspacing="0" border="0" style="background:#f3f4f7;">
  <tr><td align="center" style="padding:32px 14px;">
    <table role="presentation" width="100%" cellpadding="0" cellspacing="0" border="0" style="max-width:560px;font-family:'Segoe UI',-apple-system,BlinkMacSystemFont,Roboto,Helvetica,Arial,sans-serif;">
      <tr><td style="background:#1c1d20;border-radius:16px 16px 0 0;padding:22px 32px;">
        <span style="display:inline-block;width:10px;height:10px;border-radius:50%;background:${ACCENT};vertical-align:middle;"></span>
        <span style="color:#ffffff;font-size:18px;font-weight:700;letter-spacing:.3px;vertical-align:middle;margin-left:8px;">${esc(b.name)}</span>
      </td></tr>
      <tr><td style="background:#ffffff;padding:36px 32px 30px;color:#2b2d33;font-size:15px;line-height:1.65;">
        ${bodyHtml}
      </td></tr>
      <tr><td style="background:#ffffff;border-radius:0 0 16px 16px;padding:0 32px 28px;">
        <div style="border-top:1px solid #ececf1;padding-top:18px;color:#8b8d97;font-size:12.5px;line-height:1.6;">
          ${help ? `Butuh bantuan? ${help}<br>` : ''}
          Email ini dikirim otomatis, mohon tidak membalas jika tidak diperlukan.
        </div>
      </td></tr>
      <tr><td align="center" style="padding:18px 10px 0;color:#8b8d97;font-size:12px;">
        &copy; ${new Date().getFullYear()} ${esc(b.name)}${site ? ' &nbsp;·&nbsp; ' + site : ''}
      </td></tr>
    </table>
  </td></tr>
</table>
</body>
</html>`;
}

// Tombol aman untuk Outlook (pakai tabel, bukan hanya padding link).
const button = (href, label) => `
<table role="presentation" cellpadding="0" cellspacing="0" border="0" align="center" style="margin:28px auto;">
  <tr><td align="center" bgcolor="${ACCENT}" style="border-radius:10px;">
    <a href="${esc(href)}" target="_blank" style="display:inline-block;padding:14px 34px;font-size:15px;font-weight:600;color:#ffffff;text-decoration:none;border-radius:10px;">${esc(label)}</a>
  </td></tr>
</table>`;

async function kirim({ to, subject, html, text, tags }) {
  const apiKey = process.env.BREVO_API_KEY;
  if (!apiKey) throw new Error('BREVO_API_KEY belum diisi');
  if (!global.your_email) throw new Error('EMAIL_USER belum diisi (harus sender yang sudah diverifikasi di Brevo)');

  const b = brand();
  const payload = {
    sender: { name: b.name, email: global.your_email },
    to: [{ email: to }],
    subject,
    htmlContent: html,
    textContent: text,
    tags,
  };
  if (b.supportEmail) payload.replyTo = { email: b.supportEmail, name: b.name };

  let lastErr;
  for (let i = 0; i < 2; i++) {
    try {
      const res = await fetch('https://api.brevo.com/v3/smtp/email', {
        method: 'POST',
        headers: { 'api-key': apiKey, 'content-type': 'application/json', accept: 'application/json' },
        body: JSON.stringify(payload),
        signal: AbortSignal.timeout(15000),
      });
      if (res.ok) return;
      lastErr = new Error(`Brevo ${res.status}: ${await res.text()}`);
      // Kesalahan permintaan (key salah, sender belum verifikasi, dll) tidak perlu diulang.
      if (res.status < 500 && res.status !== 429) break;
    } catch (e) {
      lastErr = e; // timeout / jaringan: coba sekali lagi
    }
    await new Promise((r) => setTimeout(r, 800));
  }
  throw lastErr;
}

const mailer = {
  kirim,

  // Email verifikasi pendaftaran. Link berlaku 30 menit (lihat createActivationToken).
  inboxGmailRegist: async (email, link, username) => {
    const b = brand();
    const sapa = username ? `Halo, ${esc(username)}!` : 'Halo!';
    const bodyHtml = `
        <h1 style="margin:0 0 14px;font-size:24px;line-height:1.3;color:#1c1d20;">${sapa} 👋</h1>
        <p style="margin:0 0 6px;">Terima kasih sudah mendaftar di <strong>${esc(b.name)}</strong>. Satu langkah lagi: verifikasi email kamu untuk mengaktifkan akun dan mendapatkan API key.</p>
        ${button(link, 'Verifikasi Email')}
        <p style="margin:0 0 18px;text-align:center;color:#8b8d97;font-size:13px;">Link ini berlaku selama <strong>30 menit</strong>.</p>
        <div style="background:#f7f7fa;border-radius:10px;padding:14px 16px;font-size:12.5px;color:#6b6d78;line-height:1.6;">
          Tombol tidak berfungsi? Salin dan tempel link ini ke browser:<br>
          <a href="${esc(link)}" style="color:${ACCENT};text-decoration:none;word-break:break-all;">${esc(link)}</a>
        </div>
        <p style="margin:22px 0 0;color:#8b8d97;font-size:13px;">Kalau kamu tidak merasa mendaftar, abaikan saja email ini. Tidak ada yang akan terjadi pada akunmu.</p>`;

    const text = [
      `${username ? `Halo, ${username}!` : 'Halo!'}`,
      '',
      `Terima kasih sudah mendaftar di ${b.name}.`,
      'Verifikasi email kamu lewat link berikut (berlaku 30 menit):',
      link,
      '',
      'Kalau kamu tidak merasa mendaftar, abaikan email ini.',
    ].join('\n');

    await kirim({
      to: email,
      subject: `Verifikasi email kamu - ${b.name}`,
      html: layout({ preheader: 'Aktifkan akunmu dalam 30 menit.', bodyHtml }),
      text,
      tags: ['verifikasi'],
    });
  },
};

module.exports = mailer;
