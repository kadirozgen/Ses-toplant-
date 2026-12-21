import type { Metadata, Viewport } from "next";
import "./globals.css";
import { InstallPrompt } from "@/components/InstallPrompt";

export const metadata: Metadata = {
  title: "Toplantı · Kolay sesli ve görüntülü toplantı",
  description: "Kurulum gerektirmeyen, herkesin kolayca kullanabileceği sesli ve görüntülü toplantı.",
  appleWebApp: { capable: true, title: "Toplantı", statusBarStyle: "black-translucent" },
  icons: { icon: "/icon-192.png", apple: "/apple-touch-icon.png" },
};

export const viewport: Viewport = { width: "device-width", initialScale: 1, themeColor: "#0b8668" };

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="tr">
      <body>
        <InstallPrompt />
        {children}
      </body>
    </html>
  );
}
