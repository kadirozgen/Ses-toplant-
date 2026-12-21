import "server-only";
import { DataPacket_Kind, TrackSource } from "livekit-server-sdk";
import {
  MOD_TOPIC,
  parseParticipantMeta,
  parseRoomSettings,
  type ModMessage,
  type ModerationAction,
  type ParticipantMeta,
  type RoomSettings,
} from "@kobi/shared";
import { livekitPermission, roomService, verifyJoinToken } from "./livekit";

export type ModResult = { ok: true; settings?: RoomSettings } | { ok: false; status: number; error: string };

/** İsteği yapanın, şu an odada moderatör olduğunu LiveKit token'ı ve canlı metadata ile doğrular. */
export async function authorizeModerator(bearer: string | null) {
  const token = bearer?.replace(/^Bearer\s+/i, "");
  if (!token) return null;
  const claims = await verifyJoinToken(token);
  if (!claims) return null;
  try {
    const me = await roomService().getParticipant(claims.room, claims.identity);
    return parseParticipantMeta(me.metadata).role === "host" ? claims : null;
  } catch {
    return null;
  }
}

/** İsteği yapan şu an odada mı (misafir ya da moderatör) */
export async function authorizeParticipant(bearer: string | null) {
  const token = bearer?.replace(/^Bearer\s+/i, "");
  if (!token) return null;
  const claims = await verifyJoinToken(token);
  if (!claims) return null;
  try {
    const me = await roomService().getParticipant(claims.room, claims.identity);
    return { ...claims, name: me.name, host: parseParticipantMeta(me.metadata).role === "host" };
  } catch {
    return null;
  }
}

async function send(room: string, identity: string, msg: ModMessage) {
  await roomService()
    .sendData(room, new TextEncoder().encode(JSON.stringify(msg)), DataPacket_Kind.RELIABLE, {
      destinationIdentities: [identity],
      topic: MOD_TOPIC,
    })
    .catch(() => undefined);
}

async function setMeta(room: string, identity: string, meta: ParticipantMeta, settings: RoomSettings, extra: { name?: string } = {}) {
  await roomService().updateParticipant(room, identity, {
    metadata: JSON.stringify(meta),
    permission: livekitPermission(meta, settings),
    ...extra,
  });
}

async function muteSources(room: string, identity: string, sources: TrackSource[]) {
  const rs = roomService();
  const p = await rs.getParticipant(room, identity);
  for (const t of p.tracks) if (sources.includes(t.source) && !t.muted) await rs.mutePublishedTrack(room, identity, t.sid, true);
}

export async function moderate(room: string, actor: string, a: ModerationAction): Promise<ModResult> {
  const rs = roomService();
  const [info] = await rs.listRooms([room]);
  if (!info) return { ok: false, status: 404, error: "Toplantı bulunamadı" };
  const settings = parseRoomSettings(info.metadata);

  const target = "identity" in a ? a.identity : null;
  let targetMeta: ParticipantMeta | null = null;
  if (target) {
    try {
      targetMeta = parseParticipantMeta((await rs.getParticipant(room, target)).metadata);
    } catch {
      return { ok: false, status: 404, error: "Katılımcı bulunamadı" };
    }
  }

  switch (a.action) {
    case "mute":
      await muteSources(room, a.identity, [TrackSource.MICROPHONE]);
      await send(room, a.identity, { type: "muted_by_host" });
      break;
    case "mute_all": {
      const list = await rs.listParticipants(room);
      for (const p of list) if (p.identity !== actor) await muteSources(room, p.identity, [TrackSource.MICROPHONE]).catch(() => undefined);
      for (const p of list) if (p.identity !== actor) await send(room, p.identity, { type: "muted_by_host" });
      break;
    }
    case "ask_unmute":
      // Zorla açmak yok: katılımcıya istek gider, kendisi açar
      await send(room, a.identity, { type: "ask_unmute" });
      break;
    case "camera_off":
      await muteSources(room, a.identity, [TrackSource.CAMERA]);
      await send(room, a.identity, { type: "camera_off_by_host" });
      break;
    case "camera_off_all": {
      const list = await rs.listParticipants(room);
      for (const p of list) {
        if (p.identity === actor) continue;
        await muteSources(room, p.identity, [TrackSource.CAMERA]).catch(() => undefined);
        await send(room, p.identity, { type: "camera_off_by_host" });
      }
      break;
    }
    case "stop_screen":
      await muteSources(room, a.identity, [TrackSource.SCREEN_SHARE, TrackSource.SCREEN_SHARE_AUDIO]);
      break;
    case "remove":
      if (a.identity === actor) return { ok: false, status: 400, error: "Kendinizi çıkaramazsınız" };
      await rs.removeParticipant(room, a.identity);
      break;
    case "promote":
      await setMeta(room, a.identity, { ...targetMeta!, role: "host" }, settings);
      await send(room, a.identity, { type: "promoted" });
      break;
    case "demote":
      if (a.identity === actor) return { ok: false, status: 400, error: "Kendi moderatörlüğünüzü kaldıramazsınız" };
      await setMeta(room, a.identity, { role: "guest", speak: false }, settings);
      await send(room, a.identity, { type: "demoted" });
      break;
    case "allow_speak":
      await setMeta(room, a.identity, { ...targetMeta!, speak: true }, settings);
      await rs.updateParticipant(room, a.identity, { attributes: { hand: "" } });
      await send(room, a.identity, { type: "ask_unmute" });
      break;
    case "revoke_speak":
      await setMeta(room, a.identity, { ...targetMeta!, speak: false }, settings);
      break;
    case "lower_hand":
      await rs.updateParticipant(room, a.identity, { attributes: { hand: "" } });
      break;
    case "lower_all_hands": {
      for (const p of await rs.listParticipants(room)) {
        if (p.attributes?.hand) await rs.updateParticipant(room, p.identity, { attributes: { hand: "" } });
      }
      break;
    }
    case "rename": {
      const name = a.name.trim().slice(0, 50);
      if (!name) return { ok: false, status: 400, error: "Ad boş olamaz" };
      await rs.updateParticipant(room, a.identity, { name });
      break;
    }
    case "settings": {
      const next: RoomSettings = { ...settings, ...a.settings };
      await rs.updateRoomMetadata(room, JSON.stringify(next));
      // Misafirlerin izinlerini yeni ayarlara göre güncelle
      for (const p of await rs.listParticipants(room)) {
        const meta = parseParticipantMeta(p.metadata);
        if (meta.role === "host") continue;
        await rs.updateParticipant(room, p.identity, { permission: livekitPermission(meta, next) }).catch(() => undefined);
      }
      return { ok: true, settings: next };
    }
    case "end":
      await rs.deleteRoom(room);
      break;
  }
  return { ok: true };
}
