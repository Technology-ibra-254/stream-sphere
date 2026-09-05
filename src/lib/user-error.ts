const NETWORK_ERROR_PATTERN =
  /failed to fetch|fetch failed|network|networkerror|internet|offline|timeout|timed out|aborterror|connection/i;

export const NETWORK_ERROR_MESSAGE =
  "Something went wrong. Check your internet connection and try again.";

export const GENERIC_ERROR_MESSAGE = "Something went wrong. Please try again.";

export const SOURCE_UNAVAILABLE_MESSAGE =
  "This title is temporarily unavailable. Please try again in a few minutes.";

export function userErrorMessage(error: unknown): string {
  if (typeof navigator !== "undefined" && !navigator.onLine) {
    return NETWORK_ERROR_MESSAGE;
  }

  const message = error instanceof Error ? error.message : String(error ?? "");
  if (NETWORK_ERROR_PATTERN.test(message)) return NETWORK_ERROR_MESSAGE;
  if (message === SOURCE_UNAVAILABLE_MESSAGE) return message;
  return GENERIC_ERROR_MESSAGE;
}
/**
 * Keeps meaningful auth messages (wrong password, user exists, …) but replaces
 * raw network/service failures with friendly copy.
 */
export function authErrorMessage(error: unknown): string {
  if (typeof navigator !== "undefined" && !navigator.onLine) return NETWORK_ERROR_MESSAGE;
  const message = error instanceof Error ? error.message : String(error ?? "");
  if (!message) return GENERIC_ERROR_MESSAGE;
  if (NETWORK_ERROR_PATTERN.test(message)) return NETWORK_ERROR_MESSAGE;
  if (/(5\d\d|service unavailable|upstream|gateway|unexpected_failure)/i.test(message)) {
    return "Our servers are busy right now. Please try again in a moment.";
  }
  return message;
}
