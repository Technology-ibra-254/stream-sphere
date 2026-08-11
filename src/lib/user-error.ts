const NETWORK_ERROR_PATTERN =
  /failed to fetch|fetch failed|network|networkerror|internet|offline|timeout|timed out|aborterror|connection/i;

export const NETWORK_ERROR_MESSAGE =
  "Something went wrong. Check your internet connection and try again.";

export const GENERIC_ERROR_MESSAGE = "Something went wrong. Please try again.";

export function userErrorMessage(error: unknown): string {
  if (typeof navigator !== "undefined" && !navigator.onLine) {
    return NETWORK_ERROR_MESSAGE;
  }

  const message = error instanceof Error ? error.message : String(error ?? "");
  return NETWORK_ERROR_PATTERN.test(message) ? NETWORK_ERROR_MESSAGE : GENERIC_ERROR_MESSAGE;
}