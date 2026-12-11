import { NextResponse } from "next/server";
import { requireSession, recordAudit } from "@/lib/auth";
import { sendHrNotificationEmail } from "@/lib/email";

export async function POST(req: Request) {
  try {
    const session = await requireSession(["HR_ADMIN", "SYS_ADMIN"]);
    const { to, subject, message } = await req.json();

    if (!to || !subject || !message) {
      return NextResponse.json({ error: "Recipient, subject, and message are required." }, { status: 400 });
    }

    const result = await sendHrNotificationEmail(to, subject, message);
    await recordAudit(session.email, "HR_NOTIFICATION_EMAIL", "Email", to, {
      subject,
      sent: result.sent,
      messageId: result.messageId,
      error: result.error,
    });

    if (!result.sent) {
      return NextResponse.json({ sent: false, error: result.error }, { status: 502 });
    }

    return NextResponse.json({ sent: true, messageId: result.messageId });
  } catch (e: unknown) {
    const msg = e instanceof Error ? e.message : "ERROR";
    return NextResponse.json({ error: msg }, { status: msg === "UNAUTHORIZED" ? 403 : 401 });
  }
}
