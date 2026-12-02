import { SITE_NAME, SITE_URL, SUPPORT_EMAIL } from "./site";

function escapeHtml(value: string): string {
  return value
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;");
}

function wrapEmail(opts: { title: string; preheader: string; bodyHtml: string }) {
  return `<!doctype html>
<html lang="en">
  <head>
    <meta charset="utf-8" />
    <meta name="viewport" content="width=device-width,initial-scale=1" />
    <title>${escapeHtml(opts.title)}</title>
  </head>
  <body style="margin:0;padding:32px 16px;background:#f7f8fa;font-family:-apple-system,BlinkMacSystemFont,'Segoe UI',Roboto,sans-serif;color:#0f172a;">
    <div style="display:none;max-height:0;overflow:hidden;opacity:0;">${escapeHtml(opts.preheader)}</div>
    <table role="presentation" width="100%" cellspacing="0" cellpadding="0" style="max-width:540px;margin:0 auto;background:#ffffff;border:1px solid #e2e8f0;border-radius:16px;overflow:hidden;">
      <tr>
        <td style="padding:20px 28px;border-bottom:1px solid #f1f5f9;background:#ffffff;">
          <a href="${SITE_URL}" style="text-decoration:none;font-size:18px;font-weight:700;color:#0f172a;letter-spacing:-0.02em;">
            <span style="display:inline-block;width:10px;height:10px;border-radius:999px;background:#0284c7;margin-right:8px;vertical-align:middle;"></span>${SITE_NAME}
          </a>
        </td>
      </tr>
      <tr>
        <td style="padding:28px;">
          ${opts.bodyHtml}
        </td>
      </tr>
      <tr>
        <td style="padding:18px 28px;background:#f8fafc;border-top:1px solid #f1f5f9;font-size:12px;color:#64748b;line-height:1.5;">
          Need help? Reply to <a href="mailto:${SUPPORT_EMAIL}" style="color:#0284c7;text-decoration:none;font-weight:600;">${SUPPORT_EMAIL}</a>.
        </td>
      </tr>
    </table>
  </body>
</html>`;
}

export function verificationEmail(code: string, ttlMinutes: number) {
  const text =
    `Your ${SITE_NAME} verification code is ${code}.\n\n` +
    `Enter it on the sign-up page to finish creating your account. It expires in ${ttlMinutes} minutes.\n\n` +
    `If you did not sign up for ${SITE_NAME}, you can ignore this email.`;
  const html = wrapEmail({
    title: `Your ${SITE_NAME} verification code`,
    preheader: `Code ${code} — expires in ${ttlMinutes} minutes`,
    bodyHtml: `
      <h1 style="margin:0 0 8px;font-size:20px;font-weight:700;color:#0f172a;">Confirm your email address</h1>
      <p style="margin:0 0 20px;font-size:14px;line-height:1.6;color:#475569;">
        Enter this 6-digit code on the sign-up screen to activate your ${SITE_NAME} account.
      </p>
      <div style="margin:0 0 20px;padding:16px 20px;background:#f0f9ff;border:1px solid #bae6fd;border-radius:12px;text-align:center;">
        <span style="font-family:ui-monospace,SFMono-Regular,Menlo,monospace;font-size:32px;font-weight:700;letter-spacing:8px;color:#0369a1;">${escapeHtml(code)}</span>
      </div>
      <p style="margin:0;font-size:13px;line-height:1.6;color:#64748b;">
        This code expires in ${ttlMinutes} minutes. If you didn&apos;t request an account, no action is needed.
      </p>
    `,
  });
  return { text, html };
}

export function passwordResetEmail(code: string, ttlMinutes: number) {
  const text =
    `Your ${SITE_NAME} password reset code is ${code}.\n\n` +
    `Enter it on the reset page to choose a new password. It expires in ${ttlMinutes} minutes.\n\n` +
    `If you did not request a reset, you can safely ignore this email.`;
  const html = wrapEmail({
    title: `Reset your ${SITE_NAME} password`,
    preheader: `Reset code ${code} — expires in ${ttlMinutes} minutes`,
    bodyHtml: `
      <h1 style="margin:0 0 8px;font-size:20px;font-weight:700;color:#0f172a;">Reset your password</h1>
      <p style="margin:0 0 20px;font-size:14px;line-height:1.6;color:#475569;">
        Enter this 6-digit code along with your new password to regain access to your account.
      </p>
      <div style="margin:0 0 20px;padding:16px 20px;background:#f0f9ff;border:1px solid #bae6fd;border-radius:12px;text-align:center;">
        <span style="font-family:ui-monospace,SFMono-Regular,Menlo,monospace;font-size:32px;font-weight:700;letter-spacing:8px;color:#0369a1;">${escapeHtml(code)}</span>
      </div>
      <p style="margin:0;font-size:13px;line-height:1.6;color:#64748b;">
        Expires in ${ttlMinutes} minutes. If you didn&apos;t ask to reset your password, your current password still works.
      </p>
    `,
  });
  return { text, html };
}

export function passwordChangedEmail() {
  const text =
    `Your ${SITE_NAME} password was changed.\n\n` +
    `If this was you, nothing else is needed.\n\n` +
    `If it was not you, contact ${SUPPORT_EMAIL} immediately.`;
  const html = wrapEmail({
    title: `Your ${SITE_NAME} password was changed`,
    preheader: "Security alert: password updated",
    bodyHtml: `
      <h1 style="margin:0 0 8px;font-size:20px;font-weight:700;color:#0f172a;">Your password was changed</h1>
      <p style="margin:0 0 14px;font-size:14px;line-height:1.6;color:#475569;">
        Your ${SITE_NAME} password was just updated, and all previous sessions on other devices have been signed out.
      </p>
      <p style="margin:0;font-size:13px;line-height:1.6;color:#64748b;">
        If you did not make this change, reply to <a href="mailto:${SUPPORT_EMAIL}" style="color:#0284c7;">${SUPPORT_EMAIL}</a> straight away.
      </p>
    `,
  });
  return { text, html };
}

export function redeemPaidEmail(opts: {
  methodLabel: string;
  amountUsd: string;
  note?: string;
}) {
  const cleanNote = (opts.note || "").trim();
  const text =
    `Your ${opts.amountUsd} ${opts.methodLabel} reward has been released!\n\n` +
    (cleanNote ? `Details / Voucher note: ${cleanNote}\n\n` : "") +
    `View your redemption status anytime at ${SITE_URL}/rewards.`;
  const html = wrapEmail({
    title: `Your ${opts.amountUsd} reward is ready`,
    preheader: `${opts.methodLabel} (${opts.amountUsd}) released`,
    bodyHtml: `
      <h1 style="margin:0 0 8px;font-size:20px;font-weight:700;color:#0f172a;">Reward released</h1>
      <p style="margin:0 0 16px;font-size:14px;line-height:1.6;color:#475569;">
        Good news — your <strong>${escapeHtml(opts.amountUsd)} ${escapeHtml(opts.methodLabel)}</strong> redemption has been verified and released.
      </p>
      ${
        cleanNote
          ? `<div style="margin:0 0 18px;padding:14px 16px;background:#ecfdf5;border:1px solid #a7f3d0;border-radius:12px;font-size:14px;color:#065f46;line-height:1.5;">
               <strong>Delivery details:</strong><br />
               <span style="font-family:ui-monospace,SFMono-Regular,Menlo,monospace;">${escapeHtml(cleanNote)}</span>
             </div>`
          : ""
      }
      <a href="${SITE_URL}/rewards" style="display:inline-block;padding:11px 18px;background:#0284c7;color:#ffffff;text-decoration:none;border-radius:10px;font-size:14px;font-weight:600;">
        View rewards history
      </a>
    `,
  });
  return { text, html };
}

export function redeemRejectedEmail(opts: {
  coins: number;
  methodLabel: string;
  note?: string;
}) {
  const cleanNote = (opts.note || "").trim();
  const text =
    `Your ${opts.methodLabel} redemption request was rejected and ${opts.coins} coins were refunded to your balance.\n` +
    (cleanNote ? `Reason: ${cleanNote}\n\n` : "\n") +
    `Visit ${SITE_URL}/rewards to check your ledger.`;
  const html = wrapEmail({
    title: "Redemption request refunded",
    preheader: `${opts.coins} coins returned to your balance`,
    bodyHtml: `
      <h1 style="margin:0 0 8px;font-size:20px;font-weight:700;color:#0f172a;">Redemption refunded</h1>
      <p style="margin:0 0 16px;font-size:14px;line-height:1.6;color:#475569;">
        Your <strong>${escapeHtml(opts.methodLabel)}</strong> request was not approved, and <strong>${opts.coins.toLocaleString()} coins</strong> have been returned to your withdrawable balance.
      </p>
      ${
        cleanNote
          ? `<p style="margin:0 0 16px;padding:12px 14px;background:#fef2f2;border:1px solid #fecaca;border-radius:10px;font-size:13px;color:#991b1b;">
               <strong>Reviewer note:</strong> ${escapeHtml(cleanNote)}
             </p>`
          : ""
      }
      <a href="${SITE_URL}/rewards" style="display:inline-block;padding:11px 18px;background:#0f172a;color:#ffffff;text-decoration:none;border-radius:10px;font-size:14px;font-weight:600;">
        Open rewards ledger
      </a>
    `,
  });
  return { text, html };
}
