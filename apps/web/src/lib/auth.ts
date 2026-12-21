import { betterAuth } from "better-auth";
import { drizzleAdapter } from "better-auth/adapters/drizzle";
import { nextCookies } from "better-auth/next-js";
import { headers } from "next/headers";
import { db, schema } from "./db";
import { socialProvidersConfig } from "./social";
import { sendActionMail } from "./mail";

export const auth = betterAuth({
  database: drizzleAdapter(db, {
    provider: "pg",
    schema: { user: schema.user, session: schema.session, account: schema.account, verification: schema.verification },
  }),
  emailAndPassword: {
    enabled: true,
    minPasswordLength: 8,
    resetPasswordTokenExpiresIn: 60 * 60,
    revokeSessionsOnPasswordReset: true,
    sendResetPassword: async ({ user, url }) => {
      await sendActionMail({
        to: user.email,
        subject: "Şifrenizi yenileyin",
        greeting: `Merhaba ${user.name},`,
        body: "Şifrenizi yenilemek için aşağıdaki düğmeye basın. Bu bağlantı 1 saat geçerlidir.",
        button: "Yeni şifre belirle",
        url,
        footer: "Bu isteği siz yapmadıysanız bu e-postayı silebilirsiniz. Şifreniz değişmez.",
      });
    },
  },
  // Doğrulama zorunlu değil (kullanım kolay kalsın); kayıtta e-posta gönderilir, panelde hatırlatılır
  emailVerification: {
    sendOnSignUp: true,
    autoSignInAfterVerification: true,
    expiresIn: 60 * 60 * 24 * 3,
    sendVerificationEmail: async ({ user, url }) => {
      await sendActionMail({
        to: user.email,
        subject: "E-posta adresinizi doğrulayın",
        greeting: `Hoş geldiniz ${user.name},`,
        body: "Hesabınızı korumak için e-posta adresinizi doğrulayın. Tek yapmanız gereken aşağıdaki düğmeye basmak.",
        button: "E-postamı doğrula",
        url,
        footer: "Bu hesabı siz açmadıysanız bu e-postayı silebilirsiniz.",
      });
    },
  },
  socialProviders: socialProvidersConfig(),
  // Apple girişi form POST ile döner
  trustedOrigins: ["https://appleid.apple.com"],
  account: { accountLinking: { enabled: true, trustedProviders: ["google", "microsoft", "apple"] } },
  // Cloudflare + ters vekil arkasında gerçek istemci IP'si (hız sınırı kişi başı çalışsın)
  advanced: { ipAddress: { ipAddressHeaders: ["cf-connecting-ip", "x-forwarded-for", "x-real-ip"] } },
  plugins: [nextCookies()],
});

export async function getSession() {
  return auth.api.getSession({ headers: await headers() });
}
