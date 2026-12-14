import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { hashPassword } from "@/lib/auth";
import { sendOtpEmail } from "@/lib/email";
import { ensureSeeded } from "@/lib/seed";

export async function POST(req: Request) {
  try {
    await ensureSeeded();
    const { firstName, lastName, email, password } = await req.json();

    if (!firstName || !lastName || !email || !password) {
      return NextResponse.json({ error: { message: "All registration fields are required." } }, { status: 400 });
    }
    if (String(password).length < 8) {
      return NextResponse.json({ error: { message: "Password must be at least 8 characters." } }, { status: 400 });
    }

    const normalizedEmail = email.toLowerCase().trim();
    const existing = await prisma.user.findUnique({ where: { email: normalizedEmail } });
    if (existing) {
      return NextResponse.json({ error: { message: "An account with this email already exists." } }, { status: 409 });
    }

    const otp = String(Math.floor(100000 + Math.random() * 900000));
    const otpHash = await hashPassword(otp);
    const passwordHash = await hashPassword(password);
    const expiresAt = new Date(Date.now() + 10 * 60 * 1000);

    await prisma.otpVerification.upsert({
      where: { email: normalizedEmail },
      update: {
        otpHash,
        expiresAt,
        attempts: 0,
        payloadJson: JSON.stringify({ firstName, lastName, passwordHash, role: "EMPLOYEE" }),
      },
      create: {
        email: normalizedEmail,
        otpHash,
        expiresAt,
        attempts: 0,
        payloadJson: JSON.stringify({ firstName, lastName, passwordHash, role: "EMPLOYEE" }),
      },
    });

    const emailRes = await sendOtpEmail(normalizedEmail, `${firstName} ${lastName}`, otp);
    if (!emailRes.sent) {
      return NextResponse.json({ error: { message: emailRes.error || "Failed to send OTP email." } }, { status: 502 });
    }

    return NextResponse.json({ sent: true, message: `6-digit OTP sent to ${normalizedEmail}. Expires in 10 minutes.` });
  } catch (e) {
    console.error("Send OTP error:", e);
    return NextResponse.json({ error: { message: "Failed to send OTP." } }, { status: 500 });
  }
}
