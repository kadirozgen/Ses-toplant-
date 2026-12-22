import "server-only";
import { randomBytes } from "node:crypto";
import { checkJoin, parseRoomSettings, planLimits, type JoinErrorResponse, type JoinResponse, type ParticipantRole } from "@kobi/shared";
import { isAdminId } from "./admin";
import { createJoinToken, livekitPublicUrl, livekitRoomName, roomService } from "./livekit";
import { createLobbyRequest, hasValidPass } from "./lobby";
import { findRoomByCode, getMembership, type FoundRoom } from "./workspaces";

export type JoinResult = { ok: true; data: JoinResponse } | { ok: false; status: number; data: JoinErrorResponse };

export async function joinRoom(opts: {
  code?: string;
  /** Bekleme salonundan kabul edilen misafir için oda doğrudan verilir */
  found?: FoundRoom | null;
  displayName?: string;
  /** Bekleme salonunda moderatöre gösterilen referans kişi */
  reference?: string;
  user?: { id: string; name: string } | null;
  /** Daha önce kabul edilmiş misafirin geçişleri */
  passes?: string[];
  admitted?: boolean;
}): Promise<JoinResult> {
  const found = opts.found ?? (opts.code ? await findRoomByCode(opts.code) : null);
  if (!found) return { ok: false, status: 404, data: { code: "not_found", error: "Toplantı bulunamadı" } };

  const name = (opts.displayName ?? opts.user?.name ?? "").trim().slice(0, 50);
  if (!name) return { ok: false, status: 400, data: { code: "bad_request", error: "İsim gerekli" } };

  let role: ParticipantRole = "guest";
  let identity = `g_${randomBytes(6).toString("hex")}`;
  const member = opts.user ? await getMembership(found.workspaceId, opts.user.id) : null;
  const voiceOnly = found.plan === "voice";
  // Sesli sohbette site yöneticisi her salonda konuşabilir
  const siteAdmin = voiceOnly && !!opts.user && (await isAdminId(opts.user.id));
  if ((member || siteAdmin) && opts.user) {
    role = "host";
    // Aynı kişi ikinci sekmeden girerse eski bağlantı düşer; kimlik sabit kalır
    identity = `u_${opts.user.id}`;
  } else if (found.viaHostLink) {
    // Moderatör linkiyle gelen: hesabı olmasa da moderatör
    role = "host";
    identity = opts.user ? `u_${opts.user.id}` : `h_${randomBytes(6).toString("hex")}`;
  }

  const rs = roomService();
  const lkName = livekitRoomName(found.id);
  const [existing] = await rs.listRooms([lkName]);
  const now = Date.now();
  const startedAt = existing ? Number(existing.creationTime) * 1000 : null;
  // Aynı kişi yeniden giriyorsa kendisini saymayalım
  let current = existing?.numParticipants ?? 0;
  if (existing && identity.startsWith("u_")) {
    try {
      await rs.getParticipant(lkName, identity);
      current -= 1;
    } catch {
      /* odada değil */
    }
  }

  const decision = checkJoin({ plan: found.plan, currentParticipants: current, roomStartedAtMs: startedAt, nowMs: now });
  if (!decision.ok) {
    if (decision.reason === "time_over" && existing) await rs.deleteRoom(lkName).catch(() => undefined);
    return { ok: false, status: 403, data: { code: decision.reason, error: decision.reason } };
  }

  const settings = { ...parseRoomSettings(existing?.metadata), voiceOnly };
  if (existing && settings.locked && role === "guest") {
    return { ok: false, status: 403, data: { code: "locked", error: "locked" } };
  }

  // Bekleme salonu: dış misafir moderatör kabul edene kadar bekler; bir kez kabul edilen tekrar beklemez
  if (role === "guest" && found.lobby && !opts.admitted && !(await hasValidPass(found.id, opts.passes))) {
    const req = await createLobbyRequest(found.id, name, opts.reference);
    return { ok: false, status: 202, data: { code: "lobby", error: "lobby", requestId: req.id, secret: req.secret } };
  }

  if (!existing) {
    await rs.createRoom({
      name: lkName,
      maxParticipants: planLimits(found.plan).maxParticipants,
      emptyTimeout: 5 * 60,
      departureTimeout: 30,
      metadata: JSON.stringify(settings),
    });
  }

  const token = await createJoinToken({ roomName: lkName, identity, name, meta: { role }, settings, ttlSeconds: 12 * 60 * 60 });
  return {
    ok: true,
    data: {
      token,
      serverUrl: livekitPublicUrl(),
      roomName: lkName,
      roomTitle: found.kind === "personal" ? found.name : `${found.workspaceName} · ${found.name}`,
      role,
      plan: found.plan,
      endsAt: decision.endsAt,
      // Sesli sohbette dinleyici mikrofon yayınlayamaz
      muteOnEntry: role === "guest" && (settings.muteOnEntry || voiceOnly),
    },
  };
}
