export type EmailResetConfig = {
  configured: boolean;
  from?: string;
  missing: string[];
};

export function emailResetConfig(): EmailResetConfig {
  const apiKey = process.env.RESEND_API_KEY?.trim() ?? "";
  const from = process.env.MANDARA_EMAIL_FROM?.trim() ?? "";
  const missing: string[] = [];
  if (!apiKey) missing.push("RESEND_API_KEY");
  if (!from) missing.push("MANDARA_EMAIL_FROM");
  return { configured: Boolean(apiKey && from), from: from || undefined, missing };
}

export async function sendPasswordResetEmail(params: {
  to: string;
  username: string;
  resetUrl: string;
}): Promise<{ ok: true } | { ok: false; error: string }> {
  const cfg = emailResetConfig();
  if (!cfg.configured || !cfg.from) {
    return { ok: false, error: "Email reset is not configured on this host." };
  }
  try {
    const response = await fetch("https://api.resend.com/emails", {
      method: "POST",
      headers: {
        Authorization: `Bearer ${process.env.RESEND_API_KEY}`,
        "Content-Type": "application/json",
      },
      body: JSON.stringify({
        from: cfg.from,
        to: [params.to],
        subject: "Reset your Mandara journey card password",
        html: `<p>Hi,</p>
<p>Use this one-time link to reset the password for <strong>${params.username}</strong>:</p>
<p><a href="${params.resetUrl}">${params.resetUrl}</a></p>
<p>This link expires in one hour. If you did not ask for a reset, you can ignore this email.</p>`,
      }),
    });
    if (!response.ok) {
      const text = await response.text();
      return { ok: false, error: text.slice(0, 200) || "Could not send email." };
    }
    return { ok: true };
  } catch (error) {
    return { ok: false, error: error instanceof Error ? error.message : "Could not send email." };
  }
}