import { betterAuth } from "better-auth";
import { drizzleAdapter } from "better-auth/adapters/drizzle";
import { nextCookies } from "better-auth/next-js";
import { headers } from "next/headers";
import { db, schema } from "./db";
import { socialProvidersConfig } from "./social";

export const auth = betterAuth({
  database: drizzleAdapter(db, {
    provider: "pg",
    schema: { user: schema.user, session: schema.session, account: schema.account, verification: schema.verification },
  }),
  emailAndPassword: { enabled: true, minPasswordLength: 8 },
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
