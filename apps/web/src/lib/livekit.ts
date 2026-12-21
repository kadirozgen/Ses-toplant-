import { AccessToken, RoomServiceClient, TokenVerifier, TrackSource } from "livekit-server-sdk";
import { permissionsFor, type ParticipantMeta, type PublishSource, type RoomSettings } from "@kobi/shared";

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

const SOURCE_MAP: Record<PublishSource, TrackSource> = {
  microphone: TrackSource.MICROPHONE,
  camera: TrackSource.CAMERA,
  screen_share: TrackSource.SCREEN_SHARE,
  screen_share_audio: TrackSource.SCREEN_SHARE_AUDIO,
};

/** Rol ve oda ayarlarından LiveKit izinleri  */
export function livekitPermission(meta: ParticipantMeta, settings: RoomSettings) {
  const p = permissionsFor(meta, settings);
  return {
    canSubscribe: p.canSubscribe,
    canPublish: p.canPublish,
    canPublishData: p.canPublishData,
    canUpdateMetadata: p.canUpdateMetadata,
    canPublishSources: p.sources.map((s) => SOURCE_MAP[s]),
  };
}

export async function createJoinToken(opts: {
  roomName: string;
  identity: string;
  name: string;
  meta: ParticipantMeta;
  settings: RoomSettings;
  ttlSeconds: number;
}) {
  const at = new AccessToken(apiKey(), apiSecret(), {
    identity: opts.identity,
    name: opts.name,
    ttl: opts.ttlSeconds,
    metadata: JSON.stringify(opts.meta),
  });
  const perm = livekitPermission(opts.meta, opts.settings);
  at.addGrant({
    room: opts.roomName,
    roomJoin: true,
    canPublish: perm.canPublish,
    canSubscribe: true,
    canPublishData: perm.canPublishData,
    // El kaldırma katılımcı özniteliğiyle yapılır
    canUpdateOwnMetadata: true,
    canPublishSources: perm.canPublishSources,
  });
  return at.toJwt();
}

/** İstemcinin gönderdiği LiveKit token'ını doğrular: kimlik ve oda */
export async function verifyJoinToken(token: string) {
  try {
    const claims = await new TokenVerifier(apiKey(), apiSecret()).verify(token);
    const room = claims.video?.room;
    if (!claims.sub || !room) return null;
    return { identity: claims.sub, room };
  } catch {
    return null;
  }
}
