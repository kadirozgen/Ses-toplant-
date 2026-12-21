export function initials(name: string) {
  const parts = name.trim().split(/\s+/).filter(Boolean);
  return ((parts[0]?.[0] ?? "?") + (parts.length > 1 ? parts[parts.length - 1][0] : "")).toLocaleUpperCase("tr");
}

export function roleOf(metadata: string | undefined): "host" | "guest" {
  try {
    return JSON.parse(metadata ?? "{}").role === "host" ? "host" : "guest";
  } catch {
    return "guest";
  }
}

/** Ekran paylaşımı yalnızca masaüstü tarayıcılarda sunulur (MVP kararı). */
export function canShareScreen() {
  if (typeof navigator === "undefined") return false;
  const mobile = /Android|iPhone|iPad|iPod|Mobile/i.test(navigator.userAgent) || (navigator.maxTouchPoints > 1 && /Macintosh/.test(navigator.userAgent));
  return !mobile && typeof navigator.mediaDevices?.getDisplayMedia === "function";
}

const AVATAR_COLORS = ["#0ea5e9", "#8b5cf6", "#f59e0b", "#ec4899", "#14b8a6", "#ef4444", "#6366f1", "#84cc16", "#f97316", "#06b6d4"];

/** İsimden sabit avatar rengi */
export function avatarColor(seed: string) {
  let h = 0;
  for (let i = 0; i < seed.length; i++) h = (h * 31 + seed.charCodeAt(i)) >>> 0;
  return AVATAR_COLORS[h % AVATAR_COLORS.length];
}

/** Klavye kısayolları yazı alanlarında çalışmasın */
export function isTypingTarget(t: EventTarget | null) {
  const el = t as HTMLElement | null;
  return !!el && (el.tagName === "INPUT" || el.tagName === "TEXTAREA" || el.isContentEditable);
}
