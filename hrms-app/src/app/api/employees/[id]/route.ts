import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { requireSession, recordAudit } from "@/lib/auth";

export async function PATCH(req: Request, { params }: { params: Promise<{ id: string }> }) {
  try {
    const session = await requireSession();
    const { id } = await params;
    const body = await req.json();

    const isAdmin = ["HR_ADMIN", "SYS_ADMIN"].includes(session.role);
    if (!isAdmin && (body.role !== undefined || body.designation !== undefined)) {
      return NextResponse.json(
        { error: "Only HR Admin or System Admin can assign or modify roles and designations." },
        { status: 403 }
      );
    }

    if (session.employeeId !== id && !isAdmin) {
      return NextResponse.json({ error: "UNAUTHORIZED" }, { status: 403 });
    }

    const bankDetails = body.bankDetails;
    const bankLast4 = bankDetails?.accountNumber ? String(bankDetails.accountNumber).slice(-4) : undefined;

    const updated = await prisma.employee.update({
      where: { id },
      data: {
        ...(body.phone !== undefined ? { phone: body.phone } : {}),
        ...(body.emergencyContact !== undefined ? { emergencyContact: body.emergencyContact } : {}),
        ...(bankDetails ? { bankDetailsJson: JSON.stringify(bankDetails), ...(bankLast4 ? { bankAccountLast4: bankLast4 } : {}) } : {}),
        ...(body.dependents ? { dependentsJson: JSON.stringify(body.dependents) } : {}),
        ...(body.emergencyContactInfo ? { emergencyContactJson: JSON.stringify(body.emergencyContactInfo) } : {}),
        ...(["HR_ADMIN", "SYS_ADMIN"].includes(session.role) && body.designation ? { designation: body.designation } : {}),
        ...(["HR_ADMIN", "SYS_ADMIN"].includes(session.role) && body.employmentStatus ? { employmentStatus: body.employmentStatus } : {}),
      },
    });

    if (["HR_ADMIN", "SYS_ADMIN"].includes(session.role) && body.role && updated.userId) {
      const allowedRoles = ["EMPLOYEE", "MANAGER", "HR_ADMIN", "FINANCE_ADMIN", "IT_ADMIN", "LMS_ADMIN", "SYS_ADMIN"];
      if (allowedRoles.includes(body.role)) {
        await prisma.user.update({ where: { id: updated.userId }, data: { role: body.role } });
      }
    }

    await recordAudit(session.email, "EMPLOYEE_UPDATED", "Employee", id);
    return NextResponse.json({ employee: updated });
  } catch (e: unknown) {
    const msg = e instanceof Error ? e.message : "ERROR";
    return NextResponse.json({ error: msg }, { status: 500 });
  }
}
