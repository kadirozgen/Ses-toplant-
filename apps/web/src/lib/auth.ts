import { betterAuth } from "better-auth";
import { drizzleAdapter } from "better-auth/adapters/drizzle";
import { nextCookies } from "better-auth/next-js";
import { headers } from "next/headers";
import { db, schema } from "./db";
import { SOCIAL_PROVIDERS, socialCredentials } from "./social";

function socialProviders() {
  const out: Record<string, Record<string, string>> = {};
  for (const p of SOCIAL_PROVIDERS) {
    const c = socialCredentials(p.env);
    if (!c) continue;
    out[p.id] = p.id === "microsoft" ? { ...c, tenantId: process.env.MICROSOFT_TENANT_ID || "common" } : c;
  }
  return out;
}

export const auth = betterAuth({
  database: drizzleAdapter(db, {
    provider: "pg",
    schema: { user: schema.user, session: schema.session, account: schema.account, verification: schema.verification },
  }),
  emailAndPassword: { enabled: true, minPasswordLength: 8 },
  socialProviders: socialProviders(),
  // Aynı e-postayla şifreli hesabı olan kişi Google vb. ile girince hesapları birleşir
  account: { accountLinking: { enabled: true, trustedProviders: ["google", "microsoft", "apple"] } },
  // Apple dönüşü form POST ile appleid.apple.com'dan gelir
  trustedOrigins: socialCredentials("APPLE") ? ["https://appleid.apple.com"] : [],
  plugins: [nextCookies()],
});

export async function getSession() {
  return auth.api.getSession({ headers: await headers() });
}
