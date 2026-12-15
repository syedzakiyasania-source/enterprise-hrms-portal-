import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { requireSession, recordAudit } from "@/lib/auth";
import { sendHrNotificationEmail } from "@/lib/email";

export async function GET() {
  try {
    const session = await requireSession();
    const isApprover = ["MANAGER", "FINANCE_ADMIN", "HR_ADMIN", "SYS_ADMIN"].includes(session.role);

    const [travelRequests, expenseClaims] = await Promise.all([
      prisma.travelRequest.findMany({
        where: isApprover ? {} : { employeeId: session.employeeId },
        include: { employee: { select: { firstName: true, lastName: true } } },
        orderBy: { createdAt: "desc" },
      }),
      prisma.expenseClaim.findMany({
        where: isApprover ? {} : { employeeId: session.employeeId },
        include: { lines: true, employee: { select: { firstName: true, lastName: true } } },
        orderBy: { submittedAt: "desc" },
      }),
    ]);

    return NextResponse.json({ travelRequests, expenseClaims });
  } catch (e: unknown) {
    return NextResponse.json({ error: e instanceof Error ? e.message : "ERROR" }, { status: 401 });
  }
}

export async function POST(req: Request) {
  try {
    const session = await requireSession();
    if (!session.employeeId) return NextResponse.json({ error: "No employee profile" }, { status: 400 });
    const body = await req.json();

    if (body.kind === "TRAVEL") {
      const tr = await prisma.travelRequest.create({
        data: {
          employeeId: session.employeeId,
          purpose: body.purpose,
          destination: body.destination,
          startDate: new Date(body.startDate),
          endDate: new Date(body.endDate),
          estimatedAmount: Number(body.estimatedAmount),
          currency: body.currency || "USD",
          costCenter: body.costCenter || "CC-ENG-01",
          clientVisited: body.clientVisited || null,
          travelMode: body.travelMode || null,
          accommodation: body.accommodation || null,
          supportingDocName: body.supportingDocName || null,
        },
      });
      return NextResponse.json({ travelRequest: tr }, { status: 201 });
    }

    const amount = Number(body.amount);
    const policyFlags = amount > 500 ? "EXCEEDS_SINGLE_RECEIPT_THRESHOLD" : null;
    const claimNumber = `EXP-${Date.now().toString().slice(-6)}`;

    const claim = await prisma.expenseClaim.create({
      data: {
        employeeId: session.employeeId,
        claimNumber,
        currency: body.currency || "USD",
        totalAmount: amount,
        clientDetails: body.clientDetails || null,
        description: body.description || null,
        policyFlags,
        lines: {
          create: [
            {
              expenseDate: new Date(body.expenseDate || Date.now()),
              category: body.category || "TRAVEL",
              merchant: body.merchant || "Vendor",
              amount,
              receiptName: body.receiptName || "receipt.pdf",
              receiptHash: `${body.merchant}-${amount}-${body.expenseDate}`,
            },
          ],
        },
      },
      include: { lines: true },
    });

    await recordAudit(session.email, "EXPENSE_CLAIM_SUBMITTED", "ExpenseClaim", claim.id, { amount, policyFlags });
    const finAdmin = await prisma.user.findFirst({ where: { role: "FINANCE_ADMIN" }, select: { email: true } });
    if (finAdmin?.email) {
      sendHrNotificationEmail(
        finAdmin.email,
        `New Expense Claim ${claimNumber}`,
        `<p><strong>${session.name || session.email}</strong> submitted Expense Claim <strong>${claimNumber}</strong> for <strong>$${amount}</strong>.${policyFlags ? ` (Flag: ${policyFlags})` : ""}</p>`
      ).catch(() => {});
    }
    return NextResponse.json({ claim }, { status: 201 });
  } catch (e: unknown) {
    return NextResponse.json({ error: e instanceof Error ? e.message : "ERROR" }, { status: 500 });
  }
}

export async function PATCH(req: Request) {
  try {
    const session = await requireSession(["MANAGER", "FINANCE_ADMIN", "HR_ADMIN", "SYS_ADMIN"]);
    const { kind, id, decision } = await req.json();

    if (kind === "TRAVEL") {
      const updated = await prisma.travelRequest.update({ where: { id }, data: { status: decision }, include: { employee: { select: { email: true, firstName: true } } } });
      if (updated.employee?.email) {
        sendHrNotificationEmail(updated.employee.email, `Travel Request ${decision}`, `<p>Hi ${updated.employee.firstName}, your travel request to <strong>${updated.destination}</strong> has been <strong>${decision}</strong>.</p>`).catch(() => {});
      }
      return NextResponse.json({ travelRequest: updated });
    }

    const updated = await prisma.expenseClaim.update({ where: { id }, data: { status: decision }, include: { employee: { select: { email: true, firstName: true } } } });
    await recordAudit(session.email, `EXPENSE_${decision}`, "ExpenseClaim", id);
    if (updated.employee?.email) {
      sendHrNotificationEmail(updated.employee.email, `Expense Claim ${updated.claimNumber} ${decision}`, `<p>Hi ${updated.employee.firstName}, your expense claim <strong>${updated.claimNumber}</strong> ($${updated.totalAmount}) is now <strong>${decision}</strong>.</p>`).catch(() => {});
    }
    return NextResponse.json({ claim: updated });
  } catch (e: unknown) {
    return NextResponse.json({ error: e instanceof Error ? e.message : "ERROR" }, { status: 500 });
  }
}
