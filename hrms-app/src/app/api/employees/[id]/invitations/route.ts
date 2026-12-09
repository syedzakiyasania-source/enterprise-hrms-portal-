import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { requireSession, recordAudit } from "@/lib/auth";
import { sendInvitationEmail } from "@/lib/email";

export async function POST(req: Request, { params }: { params: Promise<{ id: string }> }) {
  try {
    const session = await requireSession(["HR_ADMIN", "SYS_ADMIN", "IT_ADMIN"]);
    const { id } = await params;
    const { reason } = await req.json();

    // Invalidate prior active tokens
    await prisma.invitationLog.updateMany({
      where: { employeeId: id, revoked: false },
      data: { revoked: true },
    });

    const token = crypto.randomUUID();
    const log = await prisma.invitationLog.create({
      data: {
        employeeId: id,
        token,
        expiresAt: new Date(Date.now() + 72 * 3600 * 1000),
        sentBy: session.email,
        reason: reason || "Resent by administrator",
        correlationId: crypto.randomUUID(),
      },
    });

    const emp = await prisma.employee.findUnique({ where: { id } });
    const emailResult = emp ? await sendInvitationEmail(emp.email, `${emp.firstName} ${emp.lastName}`, token) : { sent: false };

    await recordAudit(session.email, "INVITATION_RESENT", "Employee", id, { reason: log.reason, correlationId: log.correlationId, emailSent: emailResult.sent });
    return NextResponse.json({ invitation: log, emailSent: emailResult.sent, message: "Activation invitation resent and prior tokens invalidated." });
  } catch (e: unknown) {
    const msg = e instanceof Error ? e.message : "ERROR";
    return NextResponse.json({ error: msg }, { status: msg === "UNAUTHORIZED" ? 403 : 500 });
  }
}
