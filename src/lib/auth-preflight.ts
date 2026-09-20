/**
 * Runtime preflight for Google sign-in.
 *
 * Before we hand the user off to Google, verify that the iblix.app auth proxy
 * and the callback route are actually wired up. This turns silent 404 / 522 /
 * "Unsupported provider" failures into a clear, actionable message.
 */

const PROXY_ORIGIN = "https://www.iblix.app";

export interface AuthPreflightResult {
  ok: boolean;
  /** Origin that should issue the OAuth authorize request. */
  authOrigin: string;
  /** Same-origin (`/auth/v1/*` rewrite) proxy is live. */
  proxyOk: boolean;
  /** Google provider is enabled on the auth server. */
  googleEnabled: boolean;
  /** The public /auth/callback landing page resolves (not a 404). */
  callbackOk: boolean;
  /** User-facing reason when `ok` is false. */
  reason?: string;
}

const ANON_KEY = import.meta.env.VITE_SUPABASE_PUBLISHABLE_KEY as string | undefined;

const timeoutFetch = async (url: string, ms = 6000, withKey = false) => {
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), ms);
  try {
    return await fetch(url, {
      signal: controller.signal,
      mode: "cors",
      headers: withKey && ANON_KEY ? { apikey: ANON_KEY, Authorization: `Bearer ${ANON_KEY}` } : undefined,
    });
  } finally {
    clearTimeout(timer);
  }
};

/**
 * @param authOrigin origin the OAuth request will be issued from
 * @param callbackOrigin origin that hosts the /auth/callback landing page
 */
export const runAuthPreflight = async (
  authOrigin: string,
  callbackOrigin: string = PROXY_ORIGIN,
): Promise<AuthPreflightResult> => {
  const result: AuthPreflightResult = {
    ok: false,
    authOrigin,
    proxyOk: false,
    googleEnabled: false,
    callbackOk: false,
  };

  // 1. Is the /auth/v1 proxy alive and returning the auth server settings?
  try {
    const res = await timeoutFetch(`${authOrigin}/auth/v1/settings`, 6000, true);
    result.proxyOk = res.ok;
    if (res.ok) {
      const settings = (await res.json()) as {
        external?: Record<string, boolean>;
      };
      result.googleEnabled = settings.external?.google === true;
    }
  } catch {
    result.proxyOk = false;
  }

  if (!result.proxyOk) {
    result.reason =
      "We couldn't reach the sign-in service. Check your internet connection and try again.";
    return result;
  }

  if (!result.googleEnabled) {
    result.reason = "Google sign-in isn't available right now. Please use email instead.";
    return result;
  }

  // 2. Does the public callback landing page exist (not a SPA 404 rewrite miss)?
  try {
    const res = await timeoutFetch(`${callbackOrigin}/auth/callback?native=0`);
    result.callbackOk = res.ok;
  } catch {
    result.callbackOk = false;
  }

  if (!result.callbackOk) {
    result.reason =
      "Sign-in isn't fully set up yet. Please try again shortly or use email.";
    return result;
  }

  result.ok = true;
  return result;
};

export const PROXY_AUTH_ORIGIN = PROXY_ORIGIN;
