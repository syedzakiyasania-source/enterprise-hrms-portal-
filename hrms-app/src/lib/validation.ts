import { NextResponse } from "next/server";
import { z, ZodError } from "zod";

export function apiError(code: string, message: string, status: number, details?: unknown) {
  return NextResponse.json(
    {
      error: {
        code,
        message,
        ...(details ? { details } : {}),
        correlationId: crypto.randomUUID(),
      },
    },
    { status }
  );
}

export function handleApiError(err: unknown) {
  if (err instanceof ZodError) {
    return apiError(
      "VALIDATION_ERROR",
      err.issues[0]?.message || "Invalid request payload.",
      422,
      err.issues.map((i) => ({ field: i.path.join("."), reason: i.message }))
    );
  }
  const msg = err instanceof Error ? err.message : "INTERNAL_ERROR";
  if (msg === "UNAUTHENTICATED") return apiError("UNAUTHENTICATED", "Authentication required.", 401);
  if (msg === "UNAUTHORIZED") return apiError("UNAUTHORIZED", "Insufficient permissions.", 403);

  console.error("API Error:", err);
  return apiError("INTERNAL_ERROR", "An unexpected server error occurred.", 500);
}

export const loginSchema = z.object({
  email: z.string().email("Valid work email is required."),
  password: z.string().min(1, "Password is required."),
});

export const sendOtpSchema = z.object({
  firstName: z.string().trim().min(1, "First name is required."),
  lastName: z.string().trim().min(1, "Last name is required."),
  email: z.string().email("Valid work email is required."),
  password: z.string().min(8, "Password must be at least 8 characters."),
});

export const employeeCreateSchema = z.object({
  firstName: z.string().trim().min(1, "First name is required."),
  lastName: z.string().trim().min(1, "Last name is required."),
  email: z.string().email("Valid work email is required."),
  designation: z.string().trim().min(1, "Designation is required."),
  departmentId: z.string().optional(),
  locationId: z.string().optional(),
  legalEntityId: z.string().optional(),
  managerId: z.string().optional(),
  hireDate: z.string().optional(),
});

export const leaveRequestSchema = z.object({
  leaveTypeId: z.string().min(1, "Leave type is required."),
  startDate: z.string().min(1, "Start date is required."),
  endDate: z.string().min(1, "End date is required."),
  partialDay: z.enum(["FULL", "FIRST_HALF", "SECOND_HALF"]).optional(),
  reason: z.string().trim().min(3, "Reason must be at least 3 characters."),
});

export const payrollStructureSchema = z.object({
  kind: z.literal("STRUCTURE"),
  employeeId: z.string().min(1, "Employee ID is required."),
  basicSalary: z.coerce.number().min(0, "Basic salary cannot be negative."),
  hra: z.coerce.number().min(0).default(0),
  allowances: z.coerce.number().min(0).default(0),
  otherEarnings: z.coerce.number().min(0).default(0),
  pfDeduction: z.coerce.number().min(0).default(0),
  professionalTax: z.coerce.number().min(0).default(0),
  tds: z.coerce.number().min(0).default(0),
  otherDeductions: z.coerce.number().min(0).default(0),
});

export const expenseClaimSchema = z.object({
  amount: z.coerce.number().positive("Expense amount must be greater than 0."),
  merchant: z.string().trim().min(1, "Merchant is required."),
  category: z.enum(["TRAVEL", "MEALS", "LODGING", "INTERNET", "OTHER"]).default("TRAVEL"),
  expenseDate: z.string().optional(),
  description: z.string().optional(),
  clientDetails: z.string().optional(),
  receiptName: z.string().optional(),
  currency: z.string().length(3).default("USD"),
});

export const ticketCreateSchema = z.object({
  service: z.enum(["HR", "IT", "FINANCE"]).default("HR"),
  category: z.string().trim().min(1).default("General"),
  subject: z.string().trim().min(3, "Subject must be at least 3 characters."),
  description: z.string().trim().min(5, "Description must be at least 5 characters."),
  priority: z.enum(["LOW", "MEDIUM", "HIGH", "URGENT"]).default("MEDIUM"),
});
