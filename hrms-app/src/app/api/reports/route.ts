import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { requireSession, recordAudit } from "@/lib/auth";

export async function GET(req: Request) {
  try {
    const session = await requireSession();
    const { searchParams } = new URL(req.url);
    const type = (searchParams.get("type") || "EMPLOYEE").toUpperCase();
    const status = searchParams.get("status") || "";
    const startDate = searchParams.get("startDate");
    const endDate = searchParams.get("endDate");

    const isHrOrSys = ["HR_ADMIN", "SYS_ADMIN"].includes(session.role);
    const isFinOrHr = ["FINANCE_ADMIN", "HR_ADMIN", "SYS_ADMIN"].includes(session.role);
    const isMgr = session.role === "MANAGER";

    let rows: any[] = [];
    let columns: string[] = [];

    if (type === "EMPLOYEE") {
      const emps = await prisma.employee.findMany({
        include: { department: true, location: true },
        orderBy: { employeeNumber: "asc" },
      });
      columns = ["Employee #", "Name", "Email", "Designation", "Department", "Location", "Status"];
      rows = emps.map((e) => ({
        "Employee #": e.employeeNumber,
        Name: `${e.firstName} ${e.lastName}`,
        Email: e.email,
        Designation: e.designation,
        Department: e.department?.name || "-",
        Location: e.location?.name || "-",
        Status: isHrOrSys || isMgr || e.id === session.employeeId ? e.employmentStatus : "Restricted",
      }));
    } else if (type === "ATTENDANCE") {
      const events = await prisma.attendanceEvent.findMany({
        where: {
          ...(isHrOrSys || isMgr ? {} : { employeeId: session.employeeId }),
          ...(startDate || endDate ? { serverTime: { ...(startDate ? { gte: new Date(startDate) } : {}), ...(endDate ? { lte: new Date(endDate + "T23:59:59Z") } : {}) } } : {}),
        },
        include: { employee: { select: { firstName: true, lastName: true, employeeNumber: true } } },
        orderBy: { serverTime: "desc" },
        take: 200,
      });
      columns = ["Employee #", "Name", "Event", "Server Time", "Geofence"];
      rows = events.map((ev) => ({
        "Employee #": ev.employee?.employeeNumber || "-",
        Name: `${ev.employee?.firstName} ${ev.employee?.lastName}`,
        Event: ev.eventType,
        "Server Time": ev.serverTime.toISOString(),
        Geofence: ev.geofenceResult,
      }));
    } else if (type === "LEAVE") {
      const reqs = await prisma.leaveRequest.findMany({
        where: {
          ...(isHrOrSys || isMgr ? {} : { employeeId: session.employeeId }),
          ...(status ? { status } : {}),
        },
        include: { employee: { select: { firstName: true, lastName: true, employeeNumber: true } }, leaveType: true },
        orderBy: { createdAt: "desc" },
      });
      columns = ["Employee #", "Name", "Leave Type", "Start Date", "End Date", "Days", "Status"];
      rows = reqs.map((r) => ({
        "Employee #": r.employee?.employeeNumber || "-",
        Name: `${r.employee?.firstName} ${r.employee?.lastName}`,
        "Leave Type": r.leaveType?.name || "-",
        "Start Date": r.startDate.toISOString().slice(0, 10),
        "End Date": r.endDate.toISOString().slice(0, 10),
        Days: r.days,
        Status: r.status,
      }));
    } else if (type === "PAYROLL") {
      const runs = await prisma.payrollRun.findMany({
        where: isFinOrHr ? {} : { employeeId: session.employeeId },
        include: { employee: { select: { firstName: true, lastName: true, employeeNumber: true } } },
        orderBy: { month: "desc" },
      });
      columns = ["Month", "Employee #", "Name", "Gross Salary", "Total Deductions", "Net Salary", "Status"];
      rows = runs.map((r) => ({
        Month: r.month,
        "Employee #": r.employee?.employeeNumber || "-",
        Name: `${r.employee?.firstName} ${r.employee?.lastName}`,
        "Gross Salary": r.grossSalary,
        "Total Deductions": r.totalDeductions,
        "Net Salary": r.netSalary,
        Status: r.status,
      }));
    } else if (type === "FINANCE") {
      const claims = await prisma.expenseClaim.findMany({
        where: {
          ...(isFinOrHr || isMgr ? {} : { employeeId: session.employeeId }),
          ...(status ? { status } : {}),
        },
        include: { employee: { select: { firstName: true, lastName: true, employeeNumber: true } } },
        orderBy: { submittedAt: "desc" },
      });
      columns = ["Claim #", "Employee #", "Name", "Amount", "Currency", "Policy Flags", "Status"];
      rows = claims.map((c) => ({
        "Claim #": c.claimNumber,
        "Employee #": c.employee?.employeeNumber || "-",
        Name: `${c.employee?.firstName} ${c.employee?.lastName}`,
        Amount: c.totalAmount,
        Currency: c.currency,
        "Policy Flags": c.policyFlags || "OK",
        Status: c.status,
      }));
    }

    await recordAudit(session.email, "REPORT_GENERATED", "Report", type, { rowCount: rows.length });
    return NextResponse.json({ type, columns, rows, generatedAt: new Date().toISOString() });
  } catch (e: unknown) {
    return NextResponse.json({ error: e instanceof Error ? e.message : "ERROR" }, { status: 401 });
  }
}
