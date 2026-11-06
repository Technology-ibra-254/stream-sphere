const PENDING_REFERRAL_KEY = "iblix_pending_referral_code";
const UUID_PATTERN = /^[0-9a-f]{8}-[0-9a-f]{4}-[1-8][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i;

export const isValidReferralCode = (code: string) => UUID_PATTERN.test(code);

export const buildInviteUrl = (
  code: string,
  origin = "https://www.iblix.app",
) => {
  if (!isValidReferralCode(code)) return "";
  const url = new URL("/profile", origin);
  url.searchParams.set("view", "signup");
  url.searchParams.set("ref", code);
  return url.toString();
};

export const buildEmailInviteUrl = (
  email: string,
  inviteUrl: string,
) => {
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email) || !inviteUrl) return "";
  const subject = "Join me on iBlix";
  const body = `Hi,\n\nJoin me on iBlix to discover movies and series: ${inviteUrl}\n\nSign up with this link so your invitation can be counted.`;
  const recipient = encodeURIComponent(email).replace(/%40/i, "@");
  return `mailto:${recipient}?subject=${encodeURIComponent(subject)}&body=${encodeURIComponent(body)}`;
};

export const storePendingReferralCode = (code?: string | null) => {
  if (!code || !isValidReferralCode(code)) return;
  try {
    localStorage.setItem(PENDING_REFERRAL_KEY, code.toLowerCase());
  } catch {
    // Storage can be unavailable in restricted browser modes.
  }
};

export const getPendingReferralCode = () => {
  try {
    const code = localStorage.getItem(PENDING_REFERRAL_KEY);
    return code && isValidReferralCode(code) ? code : null;
  } catch {
    return null;
  }
};

export const clearPendingReferralCode = () => {
  try {
    localStorage.removeItem(PENDING_REFERRAL_KEY);
  } catch {
    // Ignore storage errors.
  }
};