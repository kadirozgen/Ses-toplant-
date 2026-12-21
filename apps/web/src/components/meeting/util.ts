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
