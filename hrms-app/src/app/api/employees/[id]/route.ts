import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { requireSession, recordAudit } from "@/lib/auth";

export async function PATCH(req: Request, { params }: { params: Promise<{ id: string }> }) {
  try {
    const session = await requireSession();
    const { id } = await params;
    const body = await req.json();

    if (session.employeeId !== id && !["HR_ADMIN", "SYS_ADMIN"].includes(session.role)) {
      return NextResponse.json({ error: "UNAUTHORIZED" }, { status: 403 });
    }

    const updated = await prisma.employee.update({
      where: { id },
      data: {
        phone: body.phone,
        emergencyContact: body.emergencyContact,
        ...( ["HR_ADMIN", "SYS_ADMIN"].includes(session.role) && body.designation ? { designation: body.designation } : {} ),
        ...( ["HR_ADMIN", "SYS_ADMIN"].includes(session.role) && body.employmentStatus ? { employmentStatus: body.employmentStatus } : {} ),
      },
    });

    await recordAudit(session.email, "EMPLOYEE_UPDATED", "Employee", id);
    return NextResponse.json({ employee: updated });
  } catch (e: unknown) {
    const msg = e instanceof Error ? e.message : "ERROR";
    return NextResponse.json({ error: msg }, { status: 500 });
  }
}
