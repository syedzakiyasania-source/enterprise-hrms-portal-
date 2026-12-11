export interface EmailResult {
  sent: boolean;
  messageId?: string;
  error?: string;
}

async function sendResendEmail(to: string, subject: string, html: string): Promise<EmailResult> {
  const apiKey = process.env.RESEND_API_KEY;
  const from = process.env.RESEND_FROM_EMAIL || "HRMS <onboarding@resend.dev>";

  if (!apiKey) {
    return { sent: false, error: "RESEND_API_KEY is not configured in environment variables." };
  }

  try {
    const res = await fetch("https://api.resend.com/emails", {
      method: "POST",
      headers: {
        Authorization: `Bearer ${apiKey}`,
        "Content-Type": "application/json",
      },
      body: JSON.stringify({ from, to: [to], subject, html }),
    });

    const data = await res.json();
    if (!res.ok) {
      console.error("Resend API error:", data);
      return { sent: false, error: data?.message || "Failed to deliver email via Resend." };
    }

    return { sent: true, messageId: data?.id };
  } catch (err) {
    const msg = err instanceof Error ? err.message : "Network error";
    console.error("Resend request failed:", msg);
    return { sent: false, error: msg };
  }
}

export async function sendInvitationEmail(to: string, name: string, token: string): Promise<EmailResult> {
  const appUrl = process.env.NEXT_PUBLIC_APP_URL || "http://localhost:3000";
  const activationUrl = `${appUrl}/?activate=${token}`;
  return sendResendEmail(
    to,
    "Welcome to Enterprise HRMS — Activate Your Account",
    `<p>Hi ${name},</p><p>You have been invited to the Enterprise HRMS Portal.</p><p><a href="${activationUrl}">Click here to activate your account</a></p><p>Verification Token: <code>${token}</code></p>`
  );
}

export async function sendWelcomeEmail(to: string, name: string, role: string): Promise<EmailResult> {
  return sendResendEmail(
    to,
    "Welcome to Enterprise HRMS Portal",
    `<p>Hi ${name},</p><p>Your Enterprise HRMS account has been created with role <strong>${role}</strong>.</p><p>You can now access your self-service portal, leave balances, attendance, and documents.</p>`
  );
}

export async function sendVerificationEmail(to: string, name: string, token: string): Promise<EmailResult> {
  const appUrl = process.env.NEXT_PUBLIC_APP_URL || "http://localhost:3000";
  return sendResendEmail(
    to,
    "Verify Your Enterprise HRMS Email",
    `<p>Hi ${name},</p><p>Please verify your email address by clicking: <a href="${appUrl}/?verify=${token}">Verify Email</a></p>`
  );
}

export async function sendPasswordResetEmail(to: string, name: string, token: string): Promise<EmailResult> {
  const appUrl = process.env.NEXT_PUBLIC_APP_URL || "http://localhost:3000";
  const resetUrl = `${appUrl}/reset-password?token=${token}`;
  return sendResendEmail(
    to,
    "Enterprise HRMS — Password Reset Request",
    `<p>Hi ${name},</p><p>We received a request to reset your password. This link expires in 30 minutes.</p><p><a href="${resetUrl}">Reset Password</a></p><p>If you did not request this, please ignore this email.</p>`
  );
}

export async function sendHrNotificationEmail(to: string, subject: string, message: string): Promise<EmailResult> {
  return sendResendEmail(
    to,
    `[HR Notification] ${subject}`,
    `<p>${message}</p><p>— Enterprise HRMS Operations</p>`
  );
}

export async function sendOtpEmail(to: string, name: string, otp: string): Promise<EmailResult> {
  return sendResendEmail(
    to,
    "Enterprise HRMS — Your 6-Digit Verification OTP",
    `<p>Hi ${name},</p><p>Your 6-digit verification code for Enterprise HRMS registration is:</p><h2 style="letter-spacing:4px;">${otp}</h2><p>This code expires in 10 minutes. Do not share it with anyone.</p>`
  );
}
