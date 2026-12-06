import { describe, expect, it } from "vitest";
import { canBan, canSetRole, isStaff } from "@/lib/permissions";

const admin = { id: "a", role: "ADMIN" as const };
const admin2 = { id: "a2", role: "ADMIN" as const };
const mod = { id: "m", role: "MODERATOR" as const };
const mod2 = { id: "m2", role: "MODERATOR" as const };
const member = { id: "u", role: "USER" as const };
const member2 = { id: "u2", role: "USER" as const };

describe("isStaff", () => {
  it("includes moderators and admins only", () => {
    expect(isStaff("ADMIN")).toBe(true);
    expect(isStaff("MODERATOR")).toBe(true);
    expect(isStaff("USER")).toBe(false);
  });
});

describe("canBan", () => {
  it("lets moderators and admins ban members", () => {
    expect(canBan(mod, member)).toBe(true);
    expect(canBan(admin, member)).toBe(true);
  });
  it("lets only admins ban moderators", () => {
    expect(canBan(admin, mod)).toBe(true);
    expect(canBan(mod, mod2)).toBe(false);
  });
  it("never allows banning an admin or yourself", () => {
    expect(canBan(admin, admin2)).toBe(false);
    expect(canBan(mod, admin)).toBe(false);
    expect(canBan(mod, mod)).toBe(false);
  });
  it("never lets members ban", () => {
    expect(canBan(member, member2)).toBe(false);
  });
});

describe("canSetRole", () => {
  it("is admin-only", () => {
    expect(canSetRole(admin, member.id)).toBe(true);
    expect(canSetRole(mod, member.id)).toBe(false);
    expect(canSetRole(member, member2.id)).toBe(false);
  });
  it("stops admins changing their own role", () => {
    expect(canSetRole(admin, admin.id)).toBe(false);
  });
});
