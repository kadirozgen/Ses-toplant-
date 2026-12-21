import { AccessToken, RoomServiceClient, TrackSource } from "livekit-server-sdk";
import type { ParticipantRole } from "@kobi/shared";

function env(name: string, fallback?: string) {
  const v = process.env[name] ?? fallback;
  if (!v) throw new Error(`${name} ortam değişkeni eksik`);
  return v;
}

/** Tarayıcı ve mobilin bağlanacağı adres (wss://...) */
export const livekitPublicUrl = () => env("NEXT_PUBLIC_LIVEKIT_URL", "ws://localhost:7880");
/** Sunucunun LiveKit API'sine eriştiği adres (http://...) */
const livekitApiUrl = () => env("LIVEKIT_API_URL", livekitPublicUrl().replace(/^ws/, "http"));
const apiKey = () => env("LIVEKIT_API_KEY", process.env.NODE_ENV === "production" ? undefined : "devkey");
const apiSecret = () => env("LIVEKIT_API_SECRET", process.env.NODE_ENV === "production" ? undefined : "secret");

export function roomService() {
  return new RoomServiceClient(livekitApiUrl(), apiKey(), apiSecret());
}

/**
 * LiveKit tarafındaki oda adı. Oda kimliğinden türetilir, linkteki koddan değil:
 * moderatör linki yenilediğinde süren toplantı bölünmez.
 */
export const livekitRoomName = (roomId: string) => `r_${roomId}`;
export const roomIdFromLivekitName = (name: string) => (name.startsWith("r_") ? name.slice(2) : null);

export async function createJoinToken(opts: {
  roomName: string;
  identity: string;
  name: string;
  role: ParticipantRole;
  ttlSeconds: number;
}) {
  const at = new AccessToken(apiKey(), apiSecret(), {
    identity: opts.identity,
    name: opts.name,
    ttl: opts.ttlSeconds,
    metadata: JSON.stringify({ role: opts.role }),
  });
  at.addGrant({
    room: opts.roomName,
    roomJoin: true,
    canPublish: true,
    canSubscribe: true,
    canPublishData: true,
    // El kaldırma katılımcı özniteliğiyle yapılır
    canUpdateOwnMetadata: true,
    // İlk sürümde kamera yok: yalnızca mikrofon ve ekran paylaşımı
    canPublishSources: [TrackSource.MICROPHONE, TrackSource.SCREEN_SHARE, TrackSource.SCREEN_SHARE_AUDIO],
  });
  return at.toJwt();
}
