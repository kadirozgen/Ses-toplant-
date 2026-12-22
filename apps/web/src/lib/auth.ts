import { betterAuth } from "better-auth";
import { drizzleAdapter } from "better-auth/adapters/drizzle";
import { nextCookies } from "better-auth/next-js";
import { headers } from "next/headers";
import { db, schema } from "./db";
import { socialProvidersConfig } from "./social";
import { eq } from "drizzle-orm";
import { mailUiEnabled, sendActionMail } from "./mail";
import { SITE_URL } from "./site";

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
    // E-posta ile açılan hesap, adres doğrulanmadan kullanılamaz (e-posta kurulu değilse kimse kilitlenmesin)
    requireEmailVerification: mailUiEnabled(),
    // Şifre sıfırlama bağlantısı da adresin o kişiye ait olduğunu gösterir
    onPasswordReset: async ({ user }) => {
      await db.update(schema.user).set({ emailVerified: true }).where(eq(schema.user.id, user.id));
    },
    // Aynı adresle yeniden kayıt denenirse ekranda belli edilmez, sahibine haber verilir
    onExistingUserSignUp: async ({ user }) => {
      await sendActionMail({
        to: user.email,
        subject: "Zaten bir hesabınız var",
        greeting: `Merhaba ${user.name},`,
        body: "Bu e-posta adresiyle hesabınız zaten açık. Şifrenizi hatırlamıyorsanız aşağıdaki düğmeden yenisini belirleyebilirsiniz.",
        button: "Şifremi yenile",
        url: `${SITE_URL}/sifremi-unuttum`,
        footer: "Bu denemeyi siz yapmadıysanız bu e-postayı silebilirsiniz. Şifreniz değişmez.",
      });
    },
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
  emailVerification: {
    sendOnSignUp: true,
    // Doğrulamadan girmeye çalışana e-posta yeniden gider
    sendOnSignIn: true,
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
  // Engellenen hesap yeni oturum açamaz (şifre, e-posta doğrulama ya da Google fark etmez)
  databaseHooks: {
    session: {
      create: {
        before: async (session) => {
          const [u] = await db.select({ blocked: schema.user.blocked }).from(schema.user).where(eq(schema.user.id, session.userId));
          if (u?.blocked) return false;
        },
      },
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
