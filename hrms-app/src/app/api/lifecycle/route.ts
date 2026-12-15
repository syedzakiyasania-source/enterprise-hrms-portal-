import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { requireSession, recordAudit } from "@/lib/auth";
import { sendHrNotificationEmail } from "@/lib/email";

export async function GET() {
  try {
    const session = await requireSession();
    const isAdmin = ["HR_ADMIN", "SYS_ADMIN", "MANAGER"].includes(session.role);

    const [history, offboardings] = await Promise.all([
      prisma.employmentHistory.findMany({
        where: isAdmin ? {} : { employeeId: session.employeeId },
        include: { employee: { select: { firstName: true, lastName: true, employeeNumber: true } } },
        orderBy: { effectiveDate: "desc" },
      }),
      prisma.offboardingRecord.findMany({
        where: isAdmin ? {} : { employeeId: session.employeeId },
        include: { employee: { select: { firstName: true, lastName: true, employeeNumber: true, email: true } } },
        orderBy: { initiatedAt: "desc" },
      }),
    ]);

    return NextResponse.json({ history, offboardings });
  } catch (e: unknown) {
    return NextResponse.json({ error: e instanceof Error ? e.message : "ERROR" }, { status: 401 });
  }
}

export async function POST(req: Request) {
  try {
    const session = await requireSession();
    const body = await req.json();

    if (body.kind === "OFFBOARDING") {
      const targetEmpId = body.employeeId || session.employeeId;
      const isHr = ["HR_ADMIN", "SYS_ADMIN"].includes(session.role);
      if (targetEmpId !== session.employeeId && !isHr) {
        return NextResponse.json({ error: "UNAUTHORIZED" }, { status: 403 });
      }

      const off = await prisma.offboardingRecord.create({
        data: {
          employeeId: targetEmpId,
          exitType: isHr ? (body.exitType || "RESIGNATION") : "RESIGNATION",
          lastWorkingDay: new Date(body.lastWorkingDay || Date.now() + 30 * 86400000),
          noticeDays: Number(body.noticeDays || 30),
          reason: body.reason || "Personal reasons",
          initiatedBy: session.email,
        },
        include: { employee: { select: { email: true, firstName: true, lastName: true } } },
      });

      await recordAudit(session.email, "OFFBOARDING_INITIATED", "OffboardingRecord", off.id, { exitType: off.exitType });
      if (off.employee?.email) {
        sendHrNotificationEmail(off.employee.email, "Offboarding Initiated", `<p>Hi ${off.employee.firstName}, offboarding (${off.exitType}) has been initiated. Last working day: ${off.lastWorkingDay.toISOString().slice(0, 10)}.</p>`).catch(() => {});
      }
      return NextResponse.json({ offboarding: off }, { status: 201 });
    }

    // Promotion / Transfer / History (HR_ADMIN or SYS_ADMIN only)
    await requireSession(["HR_ADMIN", "SYS_ADMIN"]);
    const { employeeId, changeType, previousValue, newValue, reason, effectiveDate } = body;

    const entry = await prisma.employmentHistory.create({
      data: {
        employeeId,
        changeType: changeType || "PROMOTION",
        effectiveDate: effectiveDate ? new Date(effectiveDate) : new Date(),
        previousValue: previousValue || null,
        newValue: newValue || null,
        reason: reason || null,
        changedBy: session.email,
      },
    });

    if (changeType === "PROMOTION" && newValue) {
      await prisma.employee.update({ where: { id: employeeId }, data: { designation: newValue } });
    }

    await recordAudit(session.email, `LIFECYCLE_${changeType}`, "EmploymentHistory", entry.id, { employeeId, newValue });
    return NextResponse.json({ entry }, { status: 201 });
  } catch (e: unknown) {
    const msg = e instanceof Error ? e.message : "ERROR";
    return NextResponse.json({ error: msg }, { status: msg === "UNAUTHORIZED" ? 403 : 500 });
  }
}

export async function PATCH(req: Request) {
  try {
    const session = await requireSession(["HR_ADMIN", "SYS_ADMIN", "IT_ADMIN", "FINANCE_ADMIN"]);
    const { id, ...updates } = await req.json();

    const updated = await prisma.offboardingRecord.update({
      where: { id },
      data: {
        ...(updates.ktDone !== undefined ? { ktDone: Boolean(updates.ktDone) } : {}),
        ...(updates.assetsReturned !== undefined ? { assetsReturned: Boolean(updates.assetsReturned) } : {}),
        ...(updates.itRevoked !== undefined ? { itRevoked: Boolean(updates.itRevoked) } : {}),
        ...(updates.hrCleared !== undefined ? { hrCleared: Boolean(updates.hrCleared) } : {}),
        ...(updates.financeCleared !== undefined ? { financeCleared: Boolean(updates.financeCleared) } : {}),
        ...(updates.settlementStatus ? { settlementStatus: updates.settlementStatus } : {}),
        ...(updates.status ? { status: updates.status } : {}),
        ...(updates.exitInterviewNotes !== undefined ? { exitInterviewNotes: updates.exitInterviewNotes } : {}),
      },
      include: { employee: { select: { id: true, email: true, firstName: true } } },
    });

    if (updates.status === "COMPLETED") {
      await prisma.employee.update({ where: { id: updated.employeeId }, data: { employmentStatus: "TERMINATED" } });
      await prisma.employmentHistory.create({
        data: {
          employeeId: updated.employeeId,
          changeType: "EXIT",
          effectiveDate: updated.lastWorkingDay,
          previousValue: "ACTIVE",
          newValue: "TERMINATED",
          reason: updated.reason,
          changedBy: session.email,
        },
      });
      if (updated.employee?.email) {
        sendHrNotificationEmail(updated.employee.email, "Offboarding Completed", `<p>Hi ${updated.employee.firstName}, your offboarding and final clearance have been completed.</p>`).catch(() => {});
      }
    }

    await recordAudit(session.email, "OFFBOARDING_UPDATED", "OffboardingRecord", id, { status: updated.status });
    return NextResponse.json({ offboarding: updated });
  } catch (e: unknown) {
    const msg = e instanceof Error ? e.message : "ERROR";
    return NextResponse.json({ error: msg }, { status: msg === "UNAUTHORIZED" ? 403 : 500 });
  }
}
