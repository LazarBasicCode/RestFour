require ("../settings");
const jwt = require('jsonwebtoken');

const mailer = {
  inboxGmailRegist: async (email, codeverify) => {
    {
      const inboxGmail = `<div
        style="width: 600px; height: 500px;margin: auto;font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, Oxygen, Ubuntu, Cantarell, 'Open Sans', 'Helvetica Neue', sans-serif;">
        <div
            style="line-height: 2; letter-spacing: 0.5px; position: relative; padding: 10px 20px; width: 540px;min-height: 360px; margin: auto; border: 1px solid #DDD; border-radius: 14px;">
            <h3>Welcome to Api ZeeoneOfc - an awesome REST API!</h3>
            <p>
                Thanks for signing up! You must follow this link 
                within 30 minutes of registration to activate your account:
            </p>
            <a style="cursor: pointer;text-align: center; display: block; width: 160px; margin: 30px auto; padding: 10px 10px; border: 1px solid #00FFFA; border-radius: 14px; color: #FF5700; text-decoration: none; font-size: 1rem; font-weight: 500;"
                href="${codeverify}">Verify Your Account</a>
            <span style="display: block;">If you are not doing that action, please 
feel free to ignore <br>this email.
<br>
<br>
If you have any problem, please contact via <span
                    style="color: #4D96FF;"><a href="https://api.whatsapp.com/send?phone=62887435047326">WhatsApp</a></span></span>
            <span style="display: block;"><br>Regards,<br>ZeeoneOfc</span>
        </div>
    </div>
      `;

      const apiKey = process.env.BREVO_API_KEY;
      if (!apiKey) throw new Error('BREVO_API_KEY belum diisi');

      // Kirim lewat HTTPS (port 443), jadi tidak kena blokir SMTP di Render gratis
      const res = await fetch('https://api.brevo.com/v3/smtp/email', {
        method: 'POST',
        headers: { 'api-key': apiKey, 'content-type': 'application/json', accept: 'application/json' },
        body: JSON.stringify({
          sender: { name: 'RestFour', email: your_email }, // harus sender yang sudah diverifikasi di Brevo
          to: [{ email }],
          subject: 'Verifikasi Email - RestFour',
          htmlContent: inboxGmail,
        }),
        signal: AbortSignal.timeout(15000),
      });
      if (!res.ok) throw new Error(`Brevo ${res.status}: ${await res.text()}`);
    }
  }
};
module.exports = mailer;
