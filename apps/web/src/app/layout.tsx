import type { Metadata, Viewport } from "next";
import "./globals.css";

export const metadata: Metadata = {
  title: "Toplantı · KOBİ'ler için sesli toplantı",
  description: "Kurulum gerektirmeyen, herkesin kolayca kullanabileceği sesli toplantı ve ekran paylaşımı.",
};

export const viewport: Viewport = { width: "device-width", initialScale: 1 };

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="tr">
      <body>{children}</body>
    </html>
  );
}
