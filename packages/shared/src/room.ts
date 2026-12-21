const ALPHABET = "abcdefghjkmnpqrstuvwxyz23456789"; // karışan harfler (i, l, o, 0, 1) yok

/** "abc-defg-hij" biçiminde okunması kolay oda kodu üretir. */
export function generateRoomCode(random: () => number = Math.random): string {
  const part = (n: number) => Array.from({ length: n }, () => ALPHABET[Math.floor(random() * ALPHABET.length)]).join("");
  return `${part(3)}-${part(4)}-${part(3)}`;
}

const CODE_RE = /^[a-z2-9]{3}-[a-z2-9]{4}-[a-z2-9]{3}$/;

export function isRoomCode(value: string): boolean {
  return CODE_RE.test(value);
}

/** Kullanıcının yapıştırdığı link ya da koddan oda kodunu çıkarır. */
export function parseRoomInput(input: string): string | null {
  const trimmed = input.trim().toLowerCase();
  if (isRoomCode(trimmed)) return trimmed;
  const match = trimmed.match(/\/t\/([a-z2-9]{3}-[a-z2-9]{4}-[a-z2-9]{3})(?:[/?#]|$)/);
  return match ? match[1] : null;
}

export type ParticipantRole = "host" | "guest";

export interface JoinResponse {
  token: string;
  serverUrl: string;
  roomName: string;
  roomTitle: string;
  role: ParticipantRole;
  plan: string;
  /** ms cinsinden bitiş zamanı, sınırsızsa null */
  endsAt: number | null;
  /** Moderatör "girişte sessiz" ayarını açtıysa mikrofon kapalı başlar */
  muteOnEntry: boolean;
}

export interface JoinErrorResponse {
  error: string;
  code: "not_found" | "room_full" | "time_over" | "bad_request" | "locked" | "lobby" | "denied";
  /** code "lobby": bekleme odası isteği; durum GET /api/lobby/{requestId}?s={secret} ile sorulur */
  requestId?: string;
  secret?: string;
}

/** Bekleme odası durum yanıtı */
/** Bekleme odasında moderatörle yazışma */
export type LobbyMessage = { from: "host" | "guest"; text: string; at: number };
export const LOBBY_MESSAGE_MAX = 200;
export const LOBBY_MESSAGES_LIMIT = 20;

export type LobbyStatusResponse =
  | { status: "pending"; messages?: LobbyMessage[] }
  | { status: "denied" }
  | { status: "expired" }
  | { status: "admitted"; join: JoinResponse; pass?: string };

export const JOIN_ERROR_MESSAGES: Record<JoinErrorResponse["code"], string> = {
  not_found: "Bu toplantı bulunamadı. Linki kontrol edin.",
  room_full: "Toplantı dolu. Ücretsiz planda en fazla 10 kişi katılabilir.",
  time_over: "Bu toplantının süresi doldu. Ücretsiz planda toplantılar 60 dakika sürer.",
  bad_request: "Lütfen adınızı girin.",
  locked: "Moderatör toplantıyı kilitledi. Yeni katılım şu an kapalı.",
  lobby: "Moderatör sizi birazdan içeri alacak.",
  denied: "Moderatör giriş isteğinizi kabul etmedi.",
};
