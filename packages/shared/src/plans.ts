export type PlanId = "free" | "premium";

export interface PlanLimits {
  /** Bir toplantıya aynı anda katılabilecek en fazla kişi */
  maxParticipants: number;
  /** Bir toplantının en uzun süresi (dakika). null = sınırsız */
  maxMeetingMinutes: number | null;
  /** Çalışma alanındaki en fazla üye. null = sınırsız */
  maxMembers: number | null;
}

export const PLANS: Record<PlanId, PlanLimits & { name: string }> = {
  free: { name: "Ücretsiz", maxParticipants: 10, maxMeetingMinutes: 60, maxMembers: 3 },
  premium: { name: "Premium", maxParticipants: 50, maxMeetingMinutes: null, maxMembers: null },
};

export function planLimits(plan: string | null | undefined): PlanLimits {
  return plan === "premium" ? PLANS.premium : PLANS.free;
}

/** Toplantının bitmesi gereken zaman (ms). Sınırsızsa null. */
export function meetingEndsAt(plan: string, startedAtMs: number): number | null {
  const { maxMeetingMinutes } = planLimits(plan);
  return maxMeetingMinutes == null ? null : startedAtMs + maxMeetingMinutes * 60_000;
}

export type JoinRefusal = "room_full" | "time_over";

/** Yeni bir katılımcının girip giremeyeceğine karar verir. */
export function checkJoin(opts: {
  plan: string;
  currentParticipants: number;
  roomStartedAtMs: number | null;
  nowMs: number;
}): { ok: true; endsAt: number | null } | { ok: false; reason: JoinRefusal } {
  const limits = planLimits(opts.plan);
  if (opts.currentParticipants >= limits.maxParticipants) return { ok: false, reason: "room_full" };
  const endsAt = opts.roomStartedAtMs == null ? meetingEndsAt(opts.plan, opts.nowMs) : meetingEndsAt(opts.plan, opts.roomStartedAtMs);
  if (endsAt != null && opts.nowMs >= endsAt) return { ok: false, reason: "time_over" };
  return { ok: true, endsAt };
}

export function canAddMember(plan: string, currentMembers: number): boolean {
  const { maxMembers } = planLimits(plan);
  return maxMembers == null || currentMembers < maxMembers;
}
