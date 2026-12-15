import { betterAuth } from "better-auth";
import { pool } from "./database";
import { sendPasswordResetEmail } from "./email";

export const auth = betterAuth({
  database: pool,

  emailAndPassword: {
    enabled: true,

    // Revoke existing sessions after password reset
    revokeSessionsOnPasswordReset: true,

    // Send password reset email
        sendResetPassword: async ({ user, url }) => {
        await sendPasswordResetEmail({
            to: user.email,
            url,
        });
        },
  },
  trustedOrigins: [
  "https://clientdesk.devs.li",
  "https://clientdesk1.vercel.app",
  "http://localhost:3000",
  ],
});