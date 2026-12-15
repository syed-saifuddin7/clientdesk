
import { Resend } from "resend";

const resend = new Resend(process.env.RESEND_API_KEY);

export async function sendPasswordResetEmail({
  to,
  url,
}: {
  to: string;
  url: string;
}) {
  const { data, error } = await resend.emails.send({
    from: "ClientDesk <onboarding@clientdesk.dev>",
    to,
    subject: "Reset your ClientDesk password",
    html: `
      <div style="font-family: Arial, sans-serif; padding: 24px;">
        <h2>Reset your password</h2>
        <p>We received a request to reset your ClientDesk password.</p>
        <p>Click below to choose a new password:</p>
        <a href="${url}"
          style="display:inline-block;padding:12px 20px;background:#2563eb;color:white;text-decoration:none;border-radius:6px;">
          Reset Password
        </a>
        <p>If you didn't request this, you can safely ignore this email.</p>
      </div>
    `,
  });

  if (error) {
    console.error("Resend email error:", error);
    throw new Error("Failed to send password reset email.");
  }

  return data;
}
