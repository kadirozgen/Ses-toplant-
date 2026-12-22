import { describe, expect, it } from "vitest";
import { DEFAULT_ROOM_SETTINGS, parseParticipantMeta, parseRoomSettings, permissionsFor } from "./moderation";

describe("moderasyon izinleri", () => {
  it("varsayılan: misafir konuşur, paylaşır, yazar", () => {
    const p = permissionsFor({ role: "guest" }, DEFAULT_ROOM_SETTINGS);
    expect(p.sources).toEqual(["microphone", "camera", "screen_share", "screen_share_audio"]);
    expect(p.canPublishData).toBe(true);
  });
  it("konuşma kilidi: misafir konuşamaz, söz verilirse konuşur; moderatör her zaman", () => {
    const s = { ...DEFAULT_ROOM_SETTINGS, audioLock: true };
    expect(permissionsFor({ role: "guest" }, s).sources).not.toContain("microphone");
    expect(permissionsFor({ role: "guest", speak: true }, s).sources).toContain("microphone");
    expect(permissionsFor({ role: "host" }, s).sources).toContain("microphone");
  });
  it("misafir paylaşımı ve sohbeti kapatılabilir", () => {
    const s = { ...DEFAULT_ROOM_SETTINGS, guestScreenShare: false, guestChat: false, audioLock: true, guestCamera: false };
    const g = permissionsFor({ role: "guest" }, s);
    expect(g.sources).toEqual([]);
    expect(g.canPublish).toBe(false);
    expect(g.canPublishData).toBe(false);
    expect(permissionsFor({ role: "host" }, s).canPublishData).toBe(true);
  });
  it("misafir kamerası kapatılabilir; moderatör her zaman kamera açabilir", () => {
    const s = { ...DEFAULT_ROOM_SETTINGS, guestCamera: false };
    expect(permissionsFor({ role: "guest" }, s).sources).not.toContain("camera");
    expect(permissionsFor({ role: "host" }, s).sources).toContain("camera");
  });
  it("bozuk metadata güvenli varsayılana döner", () => {
    expect(parseRoomSettings("{bozuk")).toEqual(DEFAULT_ROOM_SETTINGS);
    expect(parseParticipantMeta("x").role).toBe("guest");
    expect(parseParticipantMeta('{"role":"host"}').role).toBe("host");
  });
});

describe("sesli sohbet", () => {
  const s = { ...DEFAULT_ROOM_SETTINGS, voiceOnly: true };
  it("yalnız moderatör konuşur; kamera ve ekran yok", () => {
    expect(permissionsFor({ role: "host" }, s).sources).toEqual(["microphone"]);
    expect(permissionsFor({ role: "guest", speak: true }, s).sources).toEqual(["microphone"]);
    expect(permissionsFor({ role: "guest" }, s).canPublish).toBe(false);
    expect(permissionsFor({ role: "guest" }, s).canPublishData).toBe(true);
  });
});
