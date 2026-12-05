import { describe, expect, it } from "vitest";
import { randomToken, sha256 } from "@/lib/crypto";
import { hashPassword, verifyPassword } from "@/lib/password";
import { checkImage } from "@/lib/image";
import { IMAGE_MAX_BYTES } from "@/lib/limits";

describe("passwords", () => {
  it("hashes with argon2id and verifies", async () => {
    const h = await hashPassword("correct horse");
    expect(h).toMatch(/^\$argon2id\$/);
    expect(h).not.toContain("correct horse");
    expect(await verifyPassword(h, "correct horse")).toBe(true);
    expect(await verifyPassword(h, "wrong horse")).toBe(false);
  });
  it("returns false for a malformed hash instead of throwing", async () => {
    expect(await verifyPassword("not-a-hash", "x")).toBe(false);
  });
});

describe("tokens", () => {
  it("are unique and URL-safe", () => {
    const a = randomToken();
    expect(a).toMatch(/^[A-Za-z0-9_-]{43}$/);
    expect(randomToken()).not.toBe(a);
  });
  it("sha256 is deterministic hex", () => {
    expect(sha256("abc")).toBe("ba7816bf8f01cfea414140de5dae2223b00361a396177a9cb410ff61f20015ad");
  });
});

describe("checkImage", () => {
  const png = new Uint8Array([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]);
  const jpeg = new Uint8Array([0xff, 0xd8, 0xff, 0xe0]);
  it("detects types from magic bytes", () => {
    expect(checkImage(png)).toMatchObject({ ok: true, ext: "png" });
    expect(checkImage(jpeg)).toMatchObject({ ok: true, ext: "jpg" });
  });
  it("rejects non-images even if named like one", () => {
    expect(checkImage(new TextEncoder().encode("<script>alert(1)</script>")).ok).toBe(false);
  });
  it("rejects oversized and empty files", () => {
    const big = new Uint8Array(IMAGE_MAX_BYTES + 1);
    big.set(png);
    expect(checkImage(big).ok).toBe(false);
    expect(checkImage(new Uint8Array()).ok).toBe(false);
  });
});
