import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { requireSession, recordAudit } from "@/lib/auth";

export async function GET() {
  try {
    const session = await requireSession();
    const isFinance = ["FINANCE_ADMIN", "SYS_ADMIN"].includes(session.role);

    const [declarations, computations, statements, salaryDocs] = await Promise.all([
      prisma.taxDeclaration.findMany({
        where: isFinance ? {} : { employeeId: session.employeeId },
        include: { employee: { select: { firstName: true, lastName: true, employeeNumber: true } } },
        orderBy: { submittedAt: "desc" },
      }),
      prisma.taxComputationRun.findMany({
        where: isFinance ? {} : { employeeId: session.employeeId },
        include: { employee: { select: { firstName: true, lastName: true } } },
        orderBy: { runAt: "desc" },
      }),
      prisma.annualStatement.findMany({
        where: isFinance ? {} : { employeeId: session.employeeId },
        orderBy: { generatedAt: "desc" },
      }),
      prisma.salaryDocument.findMany({
        where: isFinance ? {} : { employeeId: session.employeeId },
        include: { employee: { select: { firstName: true, lastName: true } } },
        orderBy: { issuedAt: "desc" },
      }),
    ]);

    return NextResponse.json({ declarations, computations, statements, salaryDocs });
  } catch (e: unknown) {
    return NextResponse.json({ error: e instanceof Error ? e.message : "ERROR" }, { status: 401 });
  }
}

export async function POST(req: Request) {
  try {
    const session = await requireSession();
    const body = await req.json();

    if (body.kind === "COMPUTE") {
      await requireSession(["FINANCE_ADMIN", "SYS_ADMIN"]);
      const gross = Number(body.grossIncome || 145000);
      const deductions = Number(body.totalDeductions || 14600);
      const taxable = Math.max(0, gross - deductions);
      const taxPayable = Math.round(taxable * 0.19 * 100) / 100;

      const run = await prisma.taxComputationRun.create({
        data: {
          employeeId: body.employeeId || session.employeeId!,
          taxYear: body.taxYear || "2026-27",
          grossIncome: gross,
          totalDeductions: deductions,
          taxableIncome: taxable,
          taxPayable,
          configVersion: "v2026.1",
        },
      });
      await recordAudit(session.email, "TAX_COMPUTATION_RUN", "TaxComputationRun", run.id);
      return NextResponse.json({ computation: run }, { status: 201 });
    }

    if (!session.employeeId) return NextResponse.json({ error: "No employee profile" }, { status: 400 });
    const decl = await prisma.taxDeclaration.create({
      data: {
        employeeId: session.employeeId,
        taxYear: body.taxYear || "2026-27",
        regime: body.regime || "NEW",
        itemsJson: JSON.stringify(body.items || [{ component: body.component || "80C / 401k", declaredAmount: Number(body.amount || 0), proofName: body.proofName || "receipt.pdf" }]),
      },
    });
    await recordAudit(session.email, "TAX_DECLARATION_SUBMITTED", "TaxDeclaration", decl.id);
    return NextResponse.json({ declaration: decl }, { status: 201 });
  } catch (e: unknown) {
    return NextResponse.json({ error: e instanceof Error ? e.message : "ERROR" }, { status: 500 });
  }
}
