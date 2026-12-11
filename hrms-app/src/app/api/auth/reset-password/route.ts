import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { hashPassword, recordAudit } from "@/lib/auth";

export async function POST(req: Request) {
  try {
    const { token, newPassword, confirmPassword } = await req.json();

    if (!token || !newPassword || !confirmPassword) {
      return NextResponse.json({ error: "All fields are required." }, { status: 400 });
    }
    if (newPassword !== confirmPassword) {
      return NextResponse.json({ error: "Passwords do not match." }, { status: 400 });
    }
    if (String(newPassword).length < 8) {
      return NextResponse.json({ error: "Password must be at least 8 characters." }, { status: 400 });
    }

    const record = await prisma.passwordResetToken.findUnique({
      where: { token },
      include: { user: true },
    });

    if (!record || record.used || record.expiresAt < new Date()) {
      return NextResponse.json({ error: "Reset token is invalid or has expired." }, { status: 400 });
    }

    const passwordHash = await hashPassword(newPassword);

    await prisma.$transaction([
      prisma.user.update({ where: { id: record.userId }, data: { passwordHash } }),
      prisma.passwordResetToken.updateMany({ where: { userId: record.userId, used: false }, data: { used: true } }),
    ]);

    await recordAudit(record.user.email, "PASSWORD_RESET_COMPLETED", "User", record.userId);
    return NextResponse.json({ ok: true, message: "Password reset successful. Redirecting to login..." });
  } catch {
    return NextResponse.json({ error: "Failed to reset password." }, { status: 500 });
  }
}
