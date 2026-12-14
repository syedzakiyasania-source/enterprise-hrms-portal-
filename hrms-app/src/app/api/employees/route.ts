import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { requireSession, hashPassword, recordAudit } from "@/lib/auth";
import { sendInvitationEmail } from "@/lib/email";

export async function GET() {
  try {
    const session = await requireSession();
    const canViewStatus = ["HR_ADMIN", "SYS_ADMIN", "MANAGER"].includes(session.role);
    const employees = await prisma.employee.findMany({
      include: {
        department: true,
        location: true,
        legalEntity: true,
        manager: { select: { id: true, firstName: true, lastName: true, designation: true } },
        user: { select: { role: true } },
        onboarding: true,
        invitations: { orderBy: { sentAt: "desc" }, take: 3 },
      },
      orderBy: { employeeNumber: "asc" },
    });
    const sanitized = employees.map((emp) => ({
      ...emp,
      employmentStatus: canViewStatus || emp.id === session.employeeId ? emp.employmentStatus : undefined,
    }));
    return NextResponse.json({ employees: sanitized });
  } catch (e: unknown) {
    const msg = e instanceof Error ? e.message : "ERROR";
    return NextResponse.json({ error: msg }, { status: msg === "UNAUTHENTICATED" ? 401 : 500 });
  }
}

export async function POST(req: Request) {
  try {
    const session = await requireSession(["HR_ADMIN", "SYS_ADMIN"]);
    const body = await req.json();
    const { firstName, lastName, email, designation, departmentId, locationId, legalEntityId, managerId, hireDate } = body;

    if (!firstName || !lastName || !email || !designation) {
      return NextResponse.json({ error: "Missing required fields" }, { status: 400 });
    }

    const existing = await prisma.employee.findUnique({ where: { email: email.toLowerCase().trim() } });
    if (existing) {
      return NextResponse.json({ error: "Employee with this email already exists" }, { status: 409 });
    }

    const count = await prisma.employee.count();
    const empNumber = `EMP-${String(count + 1).padStart(4, "0")}`;
    const defaultEntity = legalEntityId || (await prisma.legalEntity.findFirst())?.id;
    const defaultDept = departmentId || (await prisma.department.findFirst())?.id;
    const defaultLoc = locationId || (await prisma.location.findFirst())?.id;

    const pwdHash = await hashPassword("Password123!");
    const user = await prisma.user.create({
      data: { email: email.toLowerCase().trim(), passwordHash: pwdHash, role: "EMPLOYEE", status: "INVITED" },
    });

    const employee = await prisma.employee.create({
      data: {
        employeeNumber: empNumber,
        userId: user.id,
        firstName,
        lastName,
        email: email.toLowerCase().trim(),
        designation,
        legalEntityId: defaultEntity!,
        departmentId: defaultDept!,
        locationId: defaultLoc!,
        managerId: managerId || null,
        employmentStatus: "PRE_HIRE",
        hireDate: hireDate ? new Date(hireDate) : new Date(),
      },
    });

    await prisma.onboardingRecord.create({
      data: {
        employeeId: employee.id,
        status: "INVITATION_SENT",
        invitedAt: new Date(),
        tasksJson: JSON.stringify([
          { id: "t1", title: "Complete personal profile", done: false },
          { id: "t2", title: "Upload government ID & tax form", done: false },
          { id: "t3", title: "Acknowledge IT security policy", done: false },
        ]),
      },
    });

    const token = crypto.randomUUID();
    await prisma.invitationLog.create({
      data: {
        employeeId: employee.id,
        token,
        expiresAt: new Date(Date.now() + 72 * 3600 * 1000),
        sentBy: session.email,
        reason: "Initial onboarding invitation",
        correlationId: crypto.randomUUID(),
      },
    });

    const leaveTypes = await prisma.leaveType.findMany();
    for (const lt of leaveTypes) {
      await prisma.leaveBalance.create({
        data: { employeeId: employee.id, leaveTypeId: lt.id, available: lt.annualMax, pending: 0, used: 0 },
      });
    }

    const emailResult = await sendInvitationEmail(employee.email, `${employee.firstName} ${employee.lastName}`, token);
    await recordAudit(session.email, "EMPLOYEE_CREATED", "Employee", employee.id, { empNumber, emailSent: emailResult.sent });
    return NextResponse.json({ employee, activationToken: token, emailSent: emailResult.sent }, { status: 201 });
  } catch (e: unknown) {
    const msg = e instanceof Error ? e.message : "ERROR";
    return NextResponse.json({ error: msg }, { status: msg === "UNAUTHORIZED" ? 403 : 500 });
  }
}
