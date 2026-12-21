import "server-only";
import { randomBytes, timingSafeEqual } from "node:crypto";
import { checkJoin, planLimits, type JoinErrorResponse, type JoinResponse, type ParticipantRole } from "@kobi/shared";
import { createJoinToken, livekitPublicUrl, livekitRoomName, roomService } from "./livekit";
import { findRoomByCode, getMembership } from "./workspaces";

export type JoinResult = { ok: true; data: JoinResponse } | { ok: false; status: number; data: JoinErrorResponse };

/** Moderatör linkindeki anahtar odanın güncel anahtarıyla eşleşiyor mu? */
export function isValidHostKey(expected: string, given: string | null | undefined): boolean {
  if (!given) return false;
  const a = Buffer.from(expected);
  const b = Buffer.from(given);
  return a.length === b.length && timingSafeEqual(a, b);
}

export async function joinRoom(opts: {
  code: string;
  displayName?: string;
  user?: { id: string; name: string } | null;
  /** Moderatör linkinden gelen anahtar (?m=...) */
  moderatorKey?: string | null;
}): Promise<JoinResult> {
  const found = await findRoomByCode(opts.code);
  if (!found) return { ok: false, status: 404, data: { code: "not_found", error: "Toplantı bulunamadı" } };

  const name = (opts.displayName ?? opts.user?.name ?? "").trim().slice(0, 50);
  if (!name) return { ok: false, status: 400, data: { code: "bad_request", error: "İsim gerekli" } };

  let role: ParticipantRole = "guest";
  let identity = `g_${randomBytes(6).toString("hex")}`;
  if (opts.user) {
    const membership = await getMembership(found.workspaceId, opts.user.id);
    if (membership) {
      role = "host";
      // Aynı kişi ikinci sekmeden girerse eski bağlantı düşer; kimlik sabit kalır
      identity = `u_${opts.user.id}`;
    }
  }
  if (role === "guest" && isValidHostKey(found.hostKey, opts.moderatorKey)) {
    // Moderatör linkiyle gelen: hesabı olmasa da moderatördür
    role = "host";
    identity = opts.user ? `u_${opts.user.id}` : `m_${randomBytes(6).toString("hex")}`;
  }

  const rs = roomService();
  const lkName = livekitRoomName(found.code);
  const [existing] = await rs.listRooms([lkName]);
  const now = Date.now();
  const startedAt = existing ? Number(existing.creationTime) * 1000 : null;
  // Aynı kişi yeniden giriyorsa kendisini saymayalım
  let current = existing?.numParticipants ?? 0;
  if (existing && role === "host") {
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

  if (!existing) {
    await rs.createRoom({
      name: lkName,
      maxParticipants: planLimits(found.plan).maxParticipants,
      emptyTimeout: 5 * 60,
      departureTimeout: 30,
    });
  }

  const token = await createJoinToken({ roomName: lkName, identity, name, role, ttlSeconds: 4 * 60 * 60 });
  return {
    ok: true,
    data: {
      token,
      serverUrl: livekitPublicUrl(),
      roomName: lkName,
      roomTitle: `${found.workspaceName} · ${found.name}`,
      role,
      plan: found.plan,
      endsAt: decision.endsAt,
    },
  };
}
