import { describe, expect, it } from "vitest";
import { generateRoomCode, isRoomCode, parseRoomInput } from "./room";

describe("oda kodu", () => {
  it("üretilen kod geçerli biçimde", () => {
    for (let i = 0; i < 200; i++) expect(isRoomCode(generateRoomCode())).toBe(true);
  });

  it("link ya da koddan kodu çıkarır", () => {
    expect(parseRoomInput("abc-defg-hjk")).toBe("abc-defg-hjk");
    expect(parseRoomInput("  ABC-DEFG-HJK ")).toBe("abc-defg-hjk");
    expect(parseRoomInput("https://toplanti.example.com/t/abc-defg-hjk")).toBe("abc-defg-hjk");
    expect(parseRoomInput("https://toplanti.example.com/t/abc-defg-hjk?x=1")).toBe("abc-defg-hjk");
    expect(parseRoomInput("merhaba")).toBeNull();
    expect(parseRoomInput("https://x.com/t/abc-defg-hjkzz")).toBeNull();
  });
});
