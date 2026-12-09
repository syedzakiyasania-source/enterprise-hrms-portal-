export async function sendInvitationEmail(to: string, name: string, token: string) {
  const apiKey = process.env.RESEND_API_KEY;
  const from = process.env.RESEND_FROM_EMAIL || "HRMS <onboarding@resend.dev>";
  if (!apiKey) return { sent: false, reason: "RESEND_API_KEY not configured" };

  const activationUrl = `http://localhost:3000/?activate=${token}`;
  const res = await fetch("https://api.resend.com/emails", {
    method: "POST",
    headers: {
      Authorization: `Bearer ${apiKey}`,
      "Content-Type": "application/json",
    },
    body: JSON.stringify({
      from,
      to: [to],
      subject: "Welcome to Enterprise HRMS — Activate Your Account",
      html: `<p>Hi ${name},</p><p>You have been invited to the Enterprise HRMS Portal.</p><p><a href="${activationUrl}">Click here to activate your account</a> (Token: <code>${token}</code>)</p>`,
    }),
  });

  if (!res.ok) {
    const err = await res.text();
    console.error("Resend email error:", err);
    return { sent: false, error: err };
  }
  return { sent: true, data: await res.json() };
}
