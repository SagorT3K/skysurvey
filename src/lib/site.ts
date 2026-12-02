/**
 * Canonical site identity, URLs, and support contact.
 * Single source of truth used across metadata, referral links, transactional emails, and footers.
 */
export const SITE_NAME = "SkySurvey";

export const SITE_URL = (
  process.env.NEXT_PUBLIC_SITE_URL || "https://skysurvey.vercel.app"
).replace(/\/+$/, "");

export const SUPPORT_EMAIL = "skysurvey.support@gmail.com";
