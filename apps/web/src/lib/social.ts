/** Sosyal giriş sağlayıcıları. Yalnızca anahtarları ortam değişkenlerinde tanımlı olanlar açılır. */
export const SOCIAL_PROVIDERS = [
  { id: "google", label: "Google", env: "GOOGLE" },
  { id: "microsoft", label: "Microsoft", env: "MICROSOFT" },
  { id: "apple", label: "Apple", env: "APPLE" },
  { id: "facebook", label: "Facebook", env: "FACEBOOK" },
  { id: "github", label: "GitHub", env: "GITHUB" },
  { id: "linkedin", label: "LinkedIn", env: "LINKEDIN" },
] as const;

export type SocialProviderId = (typeof SOCIAL_PROVIDERS)[number]["id"];

export function socialCredentials(envPrefix: string) {
  const clientId = process.env[`${envPrefix}_CLIENT_ID`];
  const clientSecret = process.env[`${envPrefix}_CLIENT_SECRET`];
  return clientId && clientSecret ? { clientId, clientSecret } : null;
}

/** Sunucuda: giriş sayfasında gösterilecek sağlayıcılar */
export function enabledSocialProviders(): { id: SocialProviderId; label: string }[] {
  return SOCIAL_PROVIDERS.filter((p) => socialCredentials(p.env)).map(({ id, label }) => ({ id, label }));
}
