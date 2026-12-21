import { MessageCircle } from "lucide-react";

/** WhatsApp'ı açar, mesaja toplantı linkini yazar. Kişiyi WhatsApp'ta kullanıcı seçer. */
export function whatsAppUrl(text: string) {
  return `https://wa.me/?text=${encodeURIComponent(text)}`;
}

export function WhatsAppButton({
  url,
  message = "Toplantıya katılmak için bu linke tıklayın:",
  label = "WhatsApp ile gönder",
  className = "",
  testId = "whatsapp-share",
}: {
  url: string;
  message?: string;
  label?: string;
  className?: string;
  testId?: string;
}) {
  return (
    <a
      href={whatsAppUrl(`${message}\n${url}`)}
      target="_blank"
      rel="noopener noreferrer"
      className={`inline-flex items-center justify-center gap-2 rounded-xl bg-[#25D366] px-4 py-2 font-semibold text-white hover:bg-[#1ebe5b] ${className}`}
      data-testid={testId}
    >
      <MessageCircle size={18} aria-hidden /> {label}
    </a>
  );
}
