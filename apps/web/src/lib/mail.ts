import nodemailer, { type Transporter } from "nodemailer";

export type Mail = { to: string; subject: string; text: string; html: string; at: number };

const g = globalThis as unknown as { __outbox?: Mail[]; __mailer?: Transporter };

/** Geliştirme ve testte e-postalar burada birikir (SMTP yoksa) */
export function devOutbox(): Mail[] {
  return (g.__outbox ??= []);
}

export function mailConfigured() {
  return !!process.env.SMTP_HOST;
}

/** Test/geliştirme kutusu açık mı (üretimde yalnız MAIL_DEV_OUTBOX=1 ile, CI için) */
export const devOutboxEnabled = () => process.env.NODE_ENV !== "production" || process.env.MAIL_DEV_OUTBOX === "1";

/** Şifre sıfırlama ve doğrulama ekranları gösterilsin mi */
export const mailUiEnabled = () => mailConfigured() || devOutboxEnabled();

function transporter() {
  if (!g.__mailer) {
    const port = Number(process.env.SMTP_PORT || 587);
    g.__mailer = nodemailer.createTransport({
      host: process.env.SMTP_HOST,
      port,
      secure: port === 465,
      auth: process.env.SMTP_USER ? { user: process.env.SMTP_USER, pass: process.env.SMTP_PASS } : undefined,
      // Aynı sunucudaki postfix'e host.docker.internal ile bağlanırken sertifika adı farklı olabilir
      tls: {
        servername: process.env.SMTP_TLS_SERVERNAME || undefined,
        rejectUnauthorized: process.env.SMTP_TLS_INSECURE !== "1",
      },
    });
  }
  return g.__mailer;
}

const esc = (s: string) => s.replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[c]!);

/** Tek büyük düğmeli, sade e-posta */
export async function sendActionMail(opts: { to: string; subject: string; greeting: string; body: string; button: string; url: string; footer: string }) {
  const text = `${opts.greeting}\n\n${opts.body}\n\n${opts.button}: ${opts.url}\n\n${opts.footer}`;
  const html = `<!doctype html><html lang="tr"><body style="margin:0;background:#f4f6f8;font-family:Arial,Helvetica,sans-serif;color:#0f1a24">
<table width="100%" cellpadding="0" cellspacing="0"><tr><td align="center" style="padding:32px 16px">
<table width="100%" style="max-width:520px;background:#fff;border-radius:16px;padding:32px" cellpadding="0" cellspacing="0">
<tr><td style="font-size:20px;font-weight:bold;color:#0b8668;padding-bottom:16px">Toplantı</td></tr>
<tr><td style="font-size:18px;padding-bottom:12px">${esc(opts.greeting)}</td></tr>
<tr><td style="font-size:17px;line-height:1.6;padding-bottom:24px">${esc(opts.body)}</td></tr>
<tr><td align="center" style="padding-bottom:24px"><a href="${esc(opts.url)}" style="display:inline-block;background:#0b8668;color:#fff;text-decoration:none;font-size:18px;font-weight:bold;padding:16px 32px;border-radius:12px">${esc(opts.button)}</a></td></tr>
<tr><td style="font-size:14px;color:#64748b;line-height:1.5">${esc(opts.footer)}<br><br>Düğme çalışmazsa bu adresi tarayıcıya yapıştırın:<br><span style="word-break:break-all">${esc(opts.url)}</span></td></tr>
</table></td></tr></table></body></html>`;

  if (!mailConfigured()) {
    devOutbox().push({ to: opts.to, subject: opts.subject, text, html, at: Date.now() });
    if (devOutbox().length > 50) devOutbox().shift();
    console.warn(`[e-posta] SMTP ayarlı değil, gönderilmedi: ${opts.subject} → ${opts.to}`);
    return;
  }
  await transporter().sendMail({
    from: process.env.MAIL_FROM || process.env.SMTP_USER,
    to: opts.to,
    subject: opts.subject,
    text,
    html,
  });
}
