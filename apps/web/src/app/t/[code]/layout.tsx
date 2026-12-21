import type { Metadata } from "next";

/** Kişiye özel sayfalar arama motorlarında görünmez */
export const metadata: Metadata = { robots: { index: false, follow: false } };

export default function PrivateLayout({ children }: { children: React.ReactNode }) {
  return children;
}
