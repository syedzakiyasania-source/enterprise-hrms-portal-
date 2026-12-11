import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { verifyPassword, createSessionToken, recordAudit } from "@/lib/auth";
import { sendWelcomeEmail } from "@/lib/email";

const ALLOWED_ROLES = ["EMPLOYEE", "MANAGER", "HR_ADMIN", "FINANCE_ADMIN", "IT_ADMIN", "LMS_ADMIN", "SYS_ADMIN"];

export async function POST(req: Request) {
  try {
    const { email, otp } = await req.json();
    if (!email || !otp) {
      return NextResponse.json({ error: { message: "Email and 6-digit OTP are required." } }, { status: 400 });
    }

    const normalizedEmail = email.toLowerCase().trim();
    const record = await prisma.otpVerification.findUnique({ where: { email: normalizedEmail } });

    if (!record) {
      return NextResponse.json({ error: { message: "No OTP request found. Please request a new OTP." } }, { status: 400 });
    }
    if (record.expiresAt < new Date()) {
      return NextResponse.json({ error: { message: "OTP has expired. Please resend OTP." } }, { status: 400 });
    }
    if (record.attempts >= 5) {
      return NextResponse.json({ error: { message: "Maximum OTP attempts exceeded. Please resend OTP." } }, { status: 429 });
    }

    const valid = await verifyPassword(String(otp).trim(), record.otpHash);
    if (!valid) {
      const updated = await prisma.otpVerification.update({
        where: { email: normalizedEmail },
        data: { attempts: { increment: 1 } },
      });
      return NextResponse.json(
        { error: { message: `Invalid OTP. ${Math.max(0, 5 - updated.attempts)} attempt(s) remaining.` } },
        { status: 400 }
      );
    }

    const { firstName, lastName, passwordHash, role } = JSON.parse(record.payloadJson);
    const assignedRole = ALLOWED_ROLES.includes(role) ? role : "EMPLOYEE";

    const user = await prisma.user.create({
      data: { email: normalizedEmail, passwordHash, role: assignedRole, status: "ACTIVE" },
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

    await prisma.otpVerification.delete({ where: { email: normalizedEmail } });
    await sendWelcomeEmail(user.email, `${firstName} ${lastName}`, assignedRole);
    await recordAudit(user.email, "USER_REGISTERED_OTP_VERIFIED", "User", user.id, { role: assignedRole, empNumber });

    const token = await createSessionToken({
      userId: user.id,
      email: user.email,
      role: user.role,
      employeeId: employee.id,
      name: `${firstName} ${lastName}`,
    });

    const res = NextResponse.json({
      user: { id: user.id, email: user.email, role: user.role, employeeId: employee.id, name: `${firstName} ${lastName}` },
    }, { status: 201 });

    res.cookies.set("hrms_session", token, { httpOnly: true, sameSite: "lax", path: "/", maxAge: 60 * 60 * 24 });
    return res;
  } catch (e) {
    console.error("Verify OTP error:", e);
    return NextResponse.json({ error: { message: "OTP verification failed." } }, { status: 500 });
  }
}
