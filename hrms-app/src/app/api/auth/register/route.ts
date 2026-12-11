import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { hashPassword, createSessionToken, recordAudit } from "@/lib/auth";
import { ensureSeeded } from "@/lib/seed";
import { sendWelcomeEmail, sendVerificationEmail } from "@/lib/email";

const ALLOWED_ROLES = [
  "EMPLOYEE",
  "MANAGER",
  "HR_ADMIN",
  "FINANCE_ADMIN",
  "IT_ADMIN",
  "LMS_ADMIN",
  "SYS_ADMIN",
];

export async function POST(req: Request) {
  try {
    await ensureSeeded();
    const { firstName, lastName, email, password, role } = await req.json();

    if (!firstName || !lastName || !email || !password) {
      return NextResponse.json(
        { error: { code: "VALIDATION_ERROR", message: "All fields are required." } },
        { status: 400 }
      );
    }

    const normalizedEmail = email.toLowerCase().trim();
    const existing = await prisma.user.findUnique({ where: { email: normalizedEmail } });
    if (existing) {
      return NextResponse.json(
        { error: { code: "CONFLICT", message: "An account with this email already exists." } },
        { status: 409 }
      );
    }

    const assignedRole = ALLOWED_ROLES.includes(role) ? role : "EMPLOYEE";
    const pwdHash = await hashPassword(password);

    const user = await prisma.user.create({
      data: {
        email: normalizedEmail,
        passwordHash: pwdHash,
        role: assignedRole,
        status: "ACTIVE",
      },
    });

    const entity = await prisma.legalEntity.findFirst();
    const dept = await prisma.department.findFirst();
    const loc = await prisma.location.findFirst();
    const count = await prisma.employee.count();
    const empNumber = `EMP-${String(count + 1).padStart(4, "0")}`;

    const employee = await prisma.employee.create({
      data: {
        employeeNumber: empNumber,
        userId: user.id,
        firstName,
        lastName,
        email: normalizedEmail,
        designation: "Pending Assignment",
        legalEntityId: entity!.id,
        departmentId: dept!.id,
        locationId: loc!.id,
        employmentStatus: "ACTIVE",
        hireDate: new Date(),
      },
    });

    const leaveTypes = await prisma.leaveType.findMany();
    for (const lt of leaveTypes) {
      await prisma.leaveBalance.create({
        data: { employeeId: employee.id, leaveTypeId: lt.id, available: lt.annualMax, pending: 0, used: 0 },
      });
    }

    const token = await createSessionToken({
      userId: user.id,
      email: user.email,
      role: user.role,
      employeeId: employee.id,
      name: `${employee.firstName} ${employee.lastName}`,
    });

    const fullName = `${employee.firstName} ${employee.lastName}`;
    const [welcomeRes, verifyRes] = await Promise.all([
      sendWelcomeEmail(user.email, fullName, assignedRole),
      sendVerificationEmail(user.email, fullName, crypto.randomUUID()),
    ]);

    await recordAudit(user.email, "USER_REGISTERED", "User", user.id, {
      role: assignedRole,
      empNumber,
      welcomeSent: welcomeRes.sent,
      verifySent: verifyRes.sent,
    });

    const res = NextResponse.json({
      user: {
        id: user.id,
        email: user.email,
        role: user.role,
        employeeId: employee.id,
        name: fullName,
      },
      emailDelivery: { welcome: welcomeRes, verification: verifyRes },
    }, { status: 201 });

    res.cookies.set("hrms_session", token, {
      httpOnly: true,
      sameSite: "lax",
      path: "/",
      maxAge: 60 * 60 * 24,
    });

    return res;
  } catch (error) {
    console.error("Register error:", error);
    return NextResponse.json(
      { error: { code: "INTERNAL_ERROR", message: "Registration failed." } },
      { status: 500 }
    );
  }
}
