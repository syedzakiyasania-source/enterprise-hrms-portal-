import { describe, it, expect } from "vitest";

function calculatePayroll(input: {
  basic: number; hra: number; allowances: number; otherEarnings: number;
  pf: number; pt: number; tds: number; otherDeductions: number;
}) {
  const gross = input.basic + input.hra + input.allowances + input.otherEarnings;
  const totalDeductions = input.pf + input.pt + input.tds + input.otherDeductions;
  const net = Math.max(0, gross - totalDeductions);
  return { gross, totalDeductions, net };
}

function calculateLeaveDays(start: Date, end: Date, partialDay?: string) {
  if (partialDay && partialDay !== "FULL") return 0.5;
  return Math.max(1, Math.round((end.getTime() - start.getTime()) / 86400000) + 1);
}

describe("HRMS Business Calculations", () => {
  it("computes gross, total deductions, and net salary accurately", () => {
    const res = calculatePayroll({
      basic: 5000, hra: 2000, allowances: 1000, otherEarnings: 500,
      pf: 600, pt: 200, tds: 700, otherDeductions: 100,
    });
    expect(res.gross).toBe(8500);
    expect(res.totalDeductions).toBe(1600);
    expect(res.net).toBe(6900);
  });

  it("computes full-day and half-day leave durations", () => {
    expect(calculateLeaveDays(new Date("2026-12-21"), new Date("2026-12-23"), "FULL")).toBe(3);
    expect(calculateLeaveDays(new Date("2026-12-21"), new Date("2026-12-21"), "FIRST_HALF")).toBe(0.5);
  });
});
