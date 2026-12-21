import "server-only";

/** Desteklenen sosyal giriş sağlayıcıları. Ortam değişkenleri tanımlı olanlar etkin olur. */
export const SOCIAL_PROVIDERS = [
  { id: "google", label: "Google", env: "GOOGLE" },
  { id: "microsoft", label: "Microsoft", env: "MICROSOFT" },
  { id: "apple", label: "Apple", env: "APPLE" },
  { id: "facebook", label: "Facebook", env: "FACEBOOK" },
  { id: "linkedin", label: "LinkedIn", env: "LINKEDIN" },
  { id: "github", label: "GitHub", env: "GITHUB" },
] as const;

export type SocialProviderId = (typeof SOCIAL_PROVIDERS)[number]["id"];

function creds(env: string) {
  const clientId = process.env[`${env}_CLIENT_ID`];
  const clientSecret = process.env[`${env}_CLIENT_SECRET`];
  return clientId && clientSecret ? { clientId, clientSecret } : null;
}

export function enabledSocialProviders(): { id: SocialProviderId; label: string }[] {
  return SOCIAL_PROVIDERS.filter((p) => creds(p.env)).map(({ id, label }) => ({ id, label }));
}

/** Better Auth `socialProviders` ayarı */
export function socialProvidersConfig() {
  const config: Record<string, Record<string, string>> = {};
  for (const p of SOCIAL_PROVIDERS) {
    const c = creds(p.env);
    if (!c) continue;
    config[p.id] = p.id === "microsoft" ? { ...c, tenantId: process.env.MICROSOFT_TENANT_ID ?? "common" } : c;
  }
  return config;
}
