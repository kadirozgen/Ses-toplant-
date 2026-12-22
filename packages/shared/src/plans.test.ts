import { describe, expect, it } from "vitest";
import { canAddMember, checkJoin, meetingEndsAt, planLimits } from "./plans";

const MIN = 60_000;

describe("plan sınırları", () => {
  it("bilinmeyen plan ücretsiz sayılır", () => {
    expect(planLimits("xyz").maxParticipants).toBe(10);
    expect(planLimits(null).maxMeetingMinutes).toBe(60);
  });

  it("premium sınırsız süre verir", () => {
    expect(meetingEndsAt("premium", 0)).toBeNull();
    expect(meetingEndsAt("free", 0)).toBe(60 * MIN);
  });

  it("ücretsiz planda 11. kişi giremez", () => {
    expect(checkJoin({ plan: "free", currentParticipants: 9, roomStartedAtMs: 0, nowMs: 1 }).ok).toBe(true);
    expect(checkJoin({ plan: "free", currentParticipants: 10, roomStartedAtMs: 0, nowMs: 1 })).toEqual({ ok: false, reason: "room_full" });
    expect(checkJoin({ plan: "premium", currentParticipants: 10, roomStartedAtMs: 0, nowMs: 1 }).ok).toBe(true);
    expect(checkJoin({ plan: "premium", currentParticipants: 50, roomStartedAtMs: 0, nowMs: 1 }).ok).toBe(false);
  });

  it("ücretsiz planda 60 dakika sonra girilemez", () => {
    expect(checkJoin({ plan: "free", currentParticipants: 1, roomStartedAtMs: 0, nowMs: 59 * MIN })).toEqual({ ok: true, endsAt: 60 * MIN });
    expect(checkJoin({ plan: "free", currentParticipants: 1, roomStartedAtMs: 0, nowMs: 60 * MIN })).toEqual({ ok: false, reason: "time_over" });
    expect(checkJoin({ plan: "premium", currentParticipants: 1, roomStartedAtMs: 0, nowMs: 600 * MIN })).toEqual({ ok: true, endsAt: null });
  });

  it("yeni oda için süre şimdiden başlar", () => {
    expect(checkJoin({ plan: "free", currentParticipants: 0, roomStartedAtMs: null, nowMs: 5 * MIN })).toEqual({ ok: true, endsAt: 65 * MIN });
  });

  it("ücretsiz çalışma alanı en fazla 3 üye", () => {
    expect(canAddMember("free", 2)).toBe(true);
    expect(canAddMember("free", 3)).toBe(false);
    expect(canAddMember("premium", 300)).toBe(true);
  });
});

describe("sesli sohbet paketi", () => {
  it("100 kişi ve 5 saat", () => {
    expect(checkJoin({ plan: "voice", currentParticipants: 99, roomStartedAtMs: 0, nowMs: 1 }).ok).toBe(true);
    expect(checkJoin({ plan: "voice", currentParticipants: 100, roomStartedAtMs: 0, nowMs: 1 }).ok).toBe(false);
    expect(meetingEndsAt("voice", 0)).toBe(300 * MIN);
  });
});
