import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { requireSession, recordAudit } from "@/lib/auth";

export async function GET() {
  try {
    const session = await requireSession();
    const isPayrollAdmin = ["FINANCE_ADMIN", "HR_ADMIN", "SYS_ADMIN"].includes(session.role);

    const [structures, runs] = await Promise.all([
      prisma.salaryStructure.findMany({
        where: isPayrollAdmin ? {} : { employeeId: session.employeeId },
        include: { employee: { select: { id: true, firstName: true, lastName: true, employeeNumber: true, designation: true } } },
      }),
      prisma.payrollRun.findMany({
        where: isPayrollAdmin ? {} : { employeeId: session.employeeId },
        include: { employee: { select: { id: true, firstName: true, lastName: true, employeeNumber: true, designation: true } } },
        orderBy: [{ month: "desc" }, { processedAt: "desc" }],
      }),
    ]);

    const totalGross = runs.reduce((s, r) => s + r.grossSalary, 0);
    const totalNet = runs.reduce((s, r) => s + r.netSalary, 0);
    const totalDeductions = runs.reduce((s, r) => s + r.totalDeductions, 0);

    return NextResponse.json({
      structures,
      runs,
      summary: { totalGross, totalNet, totalDeductions, count: runs.length },
    });
  } catch (e: unknown) {
    return NextResponse.json({ error: e instanceof Error ? e.message : "ERROR" }, { status: 401 });
  }
}

export async function POST(req: Request) {
  try {
    const session = await requireSession(["FINANCE_ADMIN", "HR_ADMIN", "SYS_ADMIN"]);
    const body = await req.json();

    if (body.kind === "STRUCTURE") {
      const basicSalary = Number(body.basicSalary || 0);
      const hra = Number(body.hra || 0);
      const allowances = Number(body.allowances || 0);
      const otherEarnings = Number(body.otherEarnings || 0);
      const pfDeduction = Number(body.pfDeduction || 0);
      const professionalTax = Number(body.professionalTax || 0);
      const tds = Number(body.tds || 0);
      const otherDeductions = Number(body.otherDeductions || 0);

      const grossSalary = basicSalary + hra + allowances + otherEarnings;
      const totalDeductions = pfDeduction + professionalTax + tds + otherDeductions;
      const netSalary = Math.max(0, grossSalary - totalDeductions);

      const structure = await prisma.salaryStructure.upsert({
        where: { employeeId: body.employeeId },
        update: {
          basicSalary, hra, allowances, otherEarnings,
          pfDeduction, professionalTax, tds, otherDeductions,
          grossSalary, netSalary,
        },
        create: {
          employeeId: body.employeeId,
          basicSalary, hra, allowances, otherEarnings,
          pfDeduction, professionalTax, tds, otherDeductions,
          grossSalary, netSalary,
        },
      });

      await recordAudit(session.email, "SALARY_STRUCTURE_UPDATED", "SalaryStructure", structure.id, { employeeId: body.employeeId, netSalary });
      return NextResponse.json({ structure }, { status: 201 });
    }

    // Monthly Payroll Processing
    const month = body.month || new Date().toISOString().slice(0, 7);
    const year = Number(month.split("-")[0]);
    const structures = await prisma.salaryStructure.findMany({
      where: body.employeeId ? { employeeId: body.employeeId } : {},
    });

    if (structures.length === 0) {
      return NextResponse.json({ error: "No salary structures configured to process." }, { status: 400 });
    }

    const processed = [];
    for (const s of structures) {
      const totalDeductions = s.pfDeduction + s.professionalTax + s.tds + s.otherDeductions;
      const run = await prisma.payrollRun.upsert({
        where: { employeeId_month: { employeeId: s.employeeId, month } },
        update: {
          year,
          basicSalary: s.basicSalary, hra: s.hra, allowances: s.allowances, otherEarnings: s.otherEarnings,
          grossSalary: s.grossSalary, pfDeduction: s.pfDeduction, professionalTax: s.professionalTax,
          tds: s.tds, otherDeductions: s.otherDeductions, totalDeductions, netSalary: s.netSalary,
          status: "PROCESSED", processedBy: session.email, processedAt: new Date(),
        },
        create: {
          employeeId: s.employeeId, month, year,
          basicSalary: s.basicSalary, hra: s.hra, allowances: s.allowances, otherEarnings: s.otherEarnings,
          grossSalary: s.grossSalary, pfDeduction: s.pfDeduction, professionalTax: s.professionalTax,
          tds: s.tds, otherDeductions: s.otherDeductions, totalDeductions, netSalary: s.netSalary,
          status: "PROCESSED", processedBy: session.email,
        },
      });
      processed.push(run);
    }

    await recordAudit(session.email, "PAYROLL_PROCESSED", "PayrollRun", month, { count: processed.length });
    return NextResponse.json({ processedCount: processed.length, runs: processed }, { status: 201 });
  } catch (e: unknown) {
    const msg = e instanceof Error ? e.message : "ERROR";
    return NextResponse.json({ error: msg }, { status: msg === "UNAUTHORIZED" ? 403 : 500 });
  }
}
