import { describe, it, expect } from "vitest";
import { hashPassword, verifyPassword, createSessionToken } from "@/lib/auth";
import { jwtVerify } from "jose";

describe("Authentication & JWT Integration", () => {
  it("hashes and verifies passwords with bcryptjs", async () => {
    const hash = await hashPassword("Password123!");
    expect(hash).not.toBe("Password123!");
    expect(await verifyPassword("Password123!", hash)).toBe(true);
    expect(await verifyPassword("WrongPassword", hash)).toBe(false);
  });

  it("signs and verifies JWT session tokens with role payload", async () => {
    const token = await createSessionToken({
      userId: "u1",
      email: "hr@hrms.com",
      role: "HR_ADMIN",
      employeeId: "e1",
      name: "Marcus Chen",
    });
    const secret = new TextEncoder().encode(process.env.JWT_SECRET || "hrms-enterprise-secret-key-2026-change-in-prod");
    const { payload } = await jwtVerify(token, secret);
    expect(payload.email).toBe("hr@hrms.com");
    expect(payload.role).toBe("HR_ADMIN");
  });
});
