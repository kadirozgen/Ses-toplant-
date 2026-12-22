/** Oda düzeyindeki moderatör ayarları (LiveKit oda metadata'sında JSON olarak tutulur). */
export interface RoomSettings {
  /** Kilitliyken yeni misafir giremez (şirket üyeleri ve moderatör linki girebilir) */
  locked: boolean;
  /** Konuşma kilidi: misafirler yalnızca moderatör söz verirse konuşabilir */
  audioLock: boolean;
  /** Misafirler ekran paylaşabilir mi */
  guestScreenShare: boolean;
  /** Misafirler sohbete yazabilir mi */
  guestChat: boolean;
  /** Yeni katılanlar sessizde başlasın */
  muteOnEntry: boolean;
  /** Misafirler kamera açabilir mi (moderatör her zaman kapatabilir) */
  guestCamera: boolean;
  /** Sesli Sohbet paketi: yalnız moderatörler konuşur; kamera ve ekran paylaşımı yok. Plandan gelir, toplantıda değiştirilemez. */
  voiceOnly: boolean;
}

export const DEFAULT_ROOM_SETTINGS: RoomSettings = {
  locked: false,
  audioLock: false,
  guestScreenShare: true,
  guestChat: true,
  muteOnEntry: false,
  guestCamera: true,
  voiceOnly: false,
};

export function parseRoomSettings(metadata: string | undefined | null): RoomSettings {
  try {
    return { ...DEFAULT_ROOM_SETTINGS, ...(JSON.parse(metadata || "{}") as Partial<RoomSettings>) };
  } catch {
    return { ...DEFAULT_ROOM_SETTINGS };
  }
}

/** Katılımcı metadata'sı */
export interface ParticipantMeta {
  role: "host" | "guest";
  /** Konuşma kilidi açıkken moderatörün söz verdiği misafir */
  speak?: boolean;
}

export function parseParticipantMeta(metadata: string | undefined | null): ParticipantMeta {
  try {
    const m = JSON.parse(metadata || "{}") as Partial<ParticipantMeta>;
    return { role: m.role === "host" ? "host" : "guest", speak: !!m.speak };
  } catch {
    return { role: "guest" };
  }
}

export type PublishSource = "microphone" | "camera" | "screen_share" | "screen_share_audio";

/** Bir katılımcının yayın izinleri, rolüne ve oda ayarlarına göre */
export function permissionsFor(meta: ParticipantMeta, settings: RoomSettings) {
  const host = meta.role === "host";
  const sources: PublishSource[] = [];
  if (settings.voiceOnly) {
    // speak: moderatörün geçici olarak söz verdiği dinleyici
    if (host || meta.speak) sources.push("microphone");
  } else {
    if (host || !settings.audioLock || meta.speak) sources.push("microphone");
    if (host || settings.guestCamera) sources.push("camera");
    if (host || settings.guestScreenShare) sources.push("screen_share", "screen_share_audio");
  }
  return {
    canSubscribe: true,
    canPublish: sources.length > 0,
    canPublishData: host || settings.guestChat,
    canUpdateMetadata: true,
    sources,
  };
}

export type ModerationAction =
  | { action: "mute"; identity: string }
  | { action: "mute_all" }
  | { action: "ask_unmute"; identity: string }
  | { action: "stop_screen"; identity: string }
  | { action: "camera_off"; identity: string }
  | { action: "camera_off_all" }
  | { action: "remove"; identity: string }
  | { action: "promote"; identity: string }
  | { action: "demote"; identity: string }
  | { action: "allow_speak"; identity: string }
  | { action: "revoke_speak"; identity: string }
  | { action: "lower_hand"; identity: string }
  | { action: "lower_all_hands" }
  | { action: "rename"; identity: string; name: string }
  | { action: "settings"; settings: Partial<RoomSettings> }
  | { action: "end" };

/** Moderatörden katılımcıya giden veri mesajlarının konusu */
export const MOD_TOPIC = "mod";
export type ModMessage = { type: "ask_unmute" } | { type: "muted_by_host" } | { type: "camera_off_by_host" } | { type: "promoted" } | { type: "demoted" };
