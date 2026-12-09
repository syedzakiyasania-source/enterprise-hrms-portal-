import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { requireSession, recordAudit } from "@/lib/auth";

export async function GET() {
  try {
    const session = await requireSession();
    const isApprover = ["MANAGER", "HR_ADMIN", "SYS_ADMIN"].includes(session.role);

    const [balances, leaveTypes, holidays, requests, compOffs, wfhRequests] = await Promise.all([
      prisma.leaveBalance.findMany({
        where: session.employeeId ? { employeeId: session.employeeId } : {},
        include: { leaveType: true },
      }),
      prisma.leaveType.findMany(),
      prisma.holiday.findMany({ orderBy: { date: "asc" } }),
      prisma.leaveRequest.findMany({
        where: isApprover ? {} : { employeeId: session.employeeId },
        include: { leaveType: true, employee: { select: { firstName: true, lastName: true, employeeNumber: true } } },
        orderBy: { createdAt: "desc" },
      }),
      prisma.compOffRecord.findMany({
        where: isApprover ? {} : { employeeId: session.employeeId },
        include: { employee: { select: { firstName: true, lastName: true } } },
        orderBy: { createdAt: "desc" },
      }),
      prisma.wfhRequest.findMany({
        where: isApprover ? {} : { employeeId: session.employeeId },
        include: { employee: { select: { firstName: true, lastName: true } } },
        orderBy: { createdAt: "desc" },
      }),
    ]);

    return NextResponse.json({ balances, leaveTypes, holidays, requests, compOffs, wfhRequests });
  } catch (e: unknown) {
    const msg = e instanceof Error ? e.message : "ERROR";
    return NextResponse.json({ error: msg }, { status: 401 });
  }
}

export async function POST(req: Request) {
  try {
    const session = await requireSession();
    if (!session.employeeId) return NextResponse.json({ error: "No employee profile" }, { status: 400 });
    const body = await req.json();

    if (body.kind === "COMP_OFF") {
      const rec = await prisma.compOffRecord.create({
        data: {
          employeeId: session.employeeId,
          earnedDate: new Date(body.earnedDate),
          expiresOn: new Date(Date.now() + 90 * 24 * 3600 * 1000),
          days: Number(body.days || 1),
          reason: body.reason,
        },
      });
      return NextResponse.json({ compOff: rec }, { status: 201 });
    }

    if (body.kind === "WFH") {
      const wfh = await prisma.wfhRequest.create({
        data: {
          employeeId: session.employeeId,
          startDate: new Date(body.startDate),
          endDate: new Date(body.endDate),
          workLocation: body.workLocation || "Home",
          reason: body.reason,
        },
      });
      return NextResponse.json({ wfh }, { status: 201 });
    }

    // Standard Leave Request
    const { leaveTypeId, startDate, endDate, partialDay, reason } = body;
    const start = new Date(startDate);
    const end = new Date(endDate);
    if (end < start) return NextResponse.json({ error: "End date must be >= start date" }, { status: 422 });

    const days = partialDay && partialDay !== "FULL" ? 0.5 : Math.max(1, Math.round((end.getTime() - start.getTime()) / (86400000)) + 1);

    const bal = await prisma.leaveBalance.findUnique({
      where: { employeeId_leaveTypeId: { employeeId: session.employeeId, leaveTypeId } },
    });
    if (!bal || bal.available < days) {
      return NextResponse.json({ error: "Insufficient leave balance" }, { status: 422 });
    }

    const [created] = await prisma.$transaction([
      prisma.leaveRequest.create({
        data: { employeeId: session.employeeId, leaveTypeId, startDate: start, endDate: end, days, partialDay: partialDay || "FULL", reason },
      }),
      prisma.leaveBalance.update({
        where: { id: bal.id },
        data: { available: { decrement: days }, pending: { increment: days } },
      }),
    ]);

    await recordAudit(session.email, "LEAVE_REQUESTED", "LeaveRequest", created.id, { days });
    return NextResponse.json({ request: created }, { status: 201 });
  } catch (e: unknown) {
    return NextResponse.json({ error: e instanceof Error ? e.message : "ERROR" }, { status: 500 });
  }
}

export async function PATCH(req: Request) {
  try {
    const session = await requireSession();
    const { kind, id, decision, note } = await req.json();

    if (kind === "WFH") {
      await requireSession(["MANAGER", "HR_ADMIN", "SYS_ADMIN"]);
      const updated = await prisma.wfhRequest.update({ where: { id }, data: { status: decision } });
      return NextResponse.json({ wfh: updated });
    }

    if (kind === "COMP_OFF") {
      await requireSession(["MANAGER", "HR_ADMIN", "SYS_ADMIN"]);
      const updated = await prisma.compOffRecord.update({ where: { id }, data: { status: decision } });
      return NextResponse.json({ compOff: updated });
    }

    const lr = await prisma.leaveRequest.findUnique({ where: { id } });
    if (!lr) return NextResponse.json({ error: "Not found" }, { status: 404 });

    if (decision === "CANCELLED" && lr.employeeId === session.employeeId && lr.status === "PENDING") {
      await prisma.$transaction([
        prisma.leaveRequest.update({ where: { id }, data: { status: "CANCELLED" } }),
        prisma.leaveBalance.update({
          where: { employeeId_leaveTypeId: { employeeId: lr.employeeId, leaveTypeId: lr.leaveTypeId } },
          data: { available: { increment: lr.days }, pending: { decrement: lr.days } },
        }),
      ]);
      return NextResponse.json({ status: "CANCELLED" });
    }

    await requireSession(["MANAGER", "HR_ADMIN", "SYS_ADMIN"]);
    if (lr.status !== "PENDING") return NextResponse.json({ error: "Already decided" }, { status: 409 });

    if (decision === "APPROVED") {
      await prisma.$transaction([
        prisma.leaveRequest.update({ where: { id }, data: { status: "APPROVED", approverNote: note } }),
        prisma.leaveBalance.update({
          where: { employeeId_leaveTypeId: { employeeId: lr.employeeId, leaveTypeId: lr.leaveTypeId } },
          data: { pending: { decrement: lr.days }, used: { increment: lr.days } },
        }),
      ]);
    } else if (decision === "REJECTED") {
      await prisma.$transaction([
        prisma.leaveRequest.update({ where: { id }, data: { status: "REJECTED", approverNote: note } }),
        prisma.leaveBalance.update({
          where: { employeeId_leaveTypeId: { employeeId: lr.employeeId, leaveTypeId: lr.leaveTypeId } },
          data: { available: { increment: lr.days }, pending: { decrement: lr.days } },
        }),
      ]);
    }

    await recordAudit(session.email, `LEAVE_${decision}`, "LeaveRequest", id);
    return NextResponse.json({ status: decision });
  } catch (e: unknown) {
    return NextResponse.json({ error: e instanceof Error ? e.message : "ERROR" }, { status: 500 });
  }
}
