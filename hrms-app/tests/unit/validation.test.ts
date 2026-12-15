import { describe, it, expect } from "vitest";
import {
  loginSchema,
  sendOtpSchema,
  payrollStructureSchema,
  expenseClaimSchema,
  ticketCreateSchema,
  handleApiError,
} from "@/lib/validation";

describe("HRMS Zod Validation Schemas", () => {
  it("validates valid login credentials", () => {
    const res = loginSchema.safeParse({ email: "employee@hrms.com", password: "Password123!" });
    expect(res.success).toBe(true);
  });

  it("rejects invalid email on login", () => {
    const res = loginSchema.safeParse({ email: "not-an-email", password: "123" });
    expect(res.success).toBe(false);
  });

  it("enforces minimum 8-char password on OTP registration", () => {
    const bad = sendOtpSchema.safeParse({ firstName: "A", lastName: "B", email: "a@b.com", password: "short" });
    expect(bad.success).toBe(false);
  });

  it("rejects negative basic salary in payrollStructureSchema", () => {
    const bad = payrollStructureSchema.safeParse({ kind: "STRUCTURE", employeeId: "e1", basicSalary: -500 });
    expect(bad.success).toBe(false);
  });

  it("rejects zero or negative expense claim amount", () => {
    const bad = expenseClaimSchema.safeParse({ amount: 0, merchant: "Uber" });
    expect(bad.success).toBe(false);
  });

  it("validates ticket creation payload", () => {
    const ok = ticketCreateSchema.safeParse({
      service: "IT",
      category: "VPN",
      subject: "VPN Access",
      description: "Need staging VPN access",
      priority: "HIGH",
    });
    expect(ok.success).toBe(true);
  });

  it("maps UNAUTHENTICATED and UNAUTHORIZED to 401 and 403", () => {
    expect(handleApiError(new Error("UNAUTHENTICATED")).status).toBe(401);
    expect(handleApiError(new Error("UNAUTHORIZED")).status).toBe(403);
  });
});
