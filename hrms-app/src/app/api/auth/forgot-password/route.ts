import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { sendPasswordResetEmail } from "@/lib/email";
import { recordAudit } from "@/lib/auth";

export async function POST(req: Request) {
  try {
    const { email } = await req.json();
    if (!email) {
      return NextResponse.json({ error: { message: "Email is required." } }, { status: 400 });
    }

    const normalized = email.toLowerCase().trim();
    const user = await prisma.user.findUnique({ where: { email: normalized }, include: { employee: true } });

    if (!user) {
      // Do not leak account existence
      return NextResponse.json({ sent: true, message: "If an account exists, a reset email has been sent." });
    }

    const token = crypto.randomUUID();
    await prisma.passwordResetToken.create({
      data: {
        userId: user.id,
        token,
        expiresAt: new Date(Date.now() + 30 * 60 * 1000),
      },
    });
    const name = user.employee ? `${user.employee.firstName} ${user.employee.lastName}` : user.email;
    const result = await sendPasswordResetEmail(user.email, name, token);

    await recordAudit(user.email, "PASSWORD_RESET_REQUESTED", "User", user.id, { sent: result.sent, messageId: result.messageId });
    return NextResponse.json({ sent: result.sent, messageId: result.messageId, error: result.error });
  } catch {
    return NextResponse.json({ error: { message: "Failed to process password reset." } }, { status: 500 });
  }
}
