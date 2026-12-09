import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { verifyPassword, createSessionToken, recordAudit } from "@/lib/auth";
import { ensureSeeded } from "@/lib/seed";

export async function POST(req: Request) {
  try {
    await ensureSeeded();
    const { email, password } = await req.json();
    if (!email || !password) {
      return NextResponse.json({ error: { code: "VALIDATION_ERROR", message: "Email and password are required." } }, { status: 400 });
    }

    const user = await prisma.user.findUnique({
      where: { email: email.toLowerCase().trim() },
      include: { employee: true },
    });

    if (!user || !(await verifyPassword(password, user.passwordHash))) {
      return NextResponse.json({ error: { code: "UNAUTHENTICATED", message: "Invalid email or password." } }, { status: 401 });
    }

    if (user.status === "SUSPENDED") {
      return NextResponse.json({ error: { code: "UNAUTHORIZED", message: "Account is suspended." } }, { status: 403 });
    }

    await prisma.user.update({ where: { id: user.id }, data: { lastLoginAt: new Date() } });

    const token = await createSessionToken({
      userId: user.id,
      email: user.email,
      role: user.role,
      employeeId: user.employee?.id,
      name: user.employee ? `${user.employee.firstName} ${user.employee.lastName}` : user.email,
    });

    await recordAudit(user.email, "USER_LOGIN", "User", user.id);

    const res = NextResponse.json({
      user: {
        id: user.id,
        email: user.email,
        role: user.role,
        employeeId: user.employee?.id,
        name: user.employee ? `${user.employee.firstName} ${user.employee.lastName}` : user.email,
      },
    });

    res.cookies.set("hrms_session", token, {
      httpOnly: true,
      sameSite: "lax",
      path: "/",
      maxAge: 60 * 60 * 24,
    });

    return res;
  } catch (error) {
    console.error("Login error:", error);
    return NextResponse.json({ error: { code: "INTERNAL_ERROR", message: "Login failed." } }, { status: 500 });
  }
}
