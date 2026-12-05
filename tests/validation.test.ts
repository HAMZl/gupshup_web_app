import { describe, expect, it } from "vitest";
import { commentSchema, postSchema, registerSchema, usernameSchema } from "@/lib/validation";
import { COMMENT_MAX, POST_MAX } from "@/lib/limits";

describe("usernameSchema", () => {
  it("lowercases and trims", () => {
    expect(usernameSchema.parse("  Hamza_01 ")).toBe("hamza_01");
  });
  it.each(["ab", "a".repeat(21), "has space", "emoji😀", "dash-name"])("rejects %j", (name) => {
    expect(usernameSchema.safeParse(name).success).toBe(false);
  });
});

describe("registerSchema", () => {
  const base = { username: "ayesha", email: "A@Example.com", password: "longenough", confirmPassword: "longenough" };
  it("accepts valid input and normalises email", () => {
    expect(registerSchema.parse(base).email).toBe("a@example.com");
  });
  it("rejects mismatched passwords on confirmPassword", () => {
    const r = registerSchema.safeParse({ ...base, confirmPassword: "different1" });
    expect(r.success).toBe(false);
    expect(r.error?.issues[0].path).toEqual(["confirmPassword"]);
  });
  it("rejects short passwords", () => {
    expect(registerSchema.safeParse({ ...base, password: "short", confirmPassword: "short" }).success).toBe(false);
  });
  it("rejects invalid emails", () => {
    expect(registerSchema.safeParse({ ...base, email: "not-an-email" }).success).toBe(false);
  });
});

describe("postSchema", () => {
  it("trims and collapses excess blank lines", () => {
    expect(postSchema.parse({ content: "  hi\n\n\n\nthere  " }).content).toBe("hi\n\nthere");
  });
  it(`enforces the ${POST_MAX} character limit`, () => {
    expect(postSchema.safeParse({ content: "a".repeat(POST_MAX) }).success).toBe(true);
    expect(postSchema.safeParse({ content: "a".repeat(POST_MAX + 1) }).success).toBe(false);
  });
});

describe("commentSchema", () => {
  it("rejects whitespace-only comments", () => {
    expect(commentSchema.safeParse({ postId: "p1", content: "   \n " }).success).toBe(false);
  });
  it(`enforces the ${COMMENT_MAX} character limit`, () => {
    expect(commentSchema.safeParse({ postId: "p1", content: "a".repeat(COMMENT_MAX + 1) }).success).toBe(false);
  });
});
