import { createClient } from "@supabase/supabase-js";
import type { Database } from "./types";
import { supabase } from "./client";

const SUPABASE_URL = import.meta.env.VITE_SUPABASE_URL as string;
const SUPABASE_PUBLISHABLE_KEY = import.meta.env.VITE_SUPABASE_PUBLISHABLE_KEY as string;
const PROJECT_ID = import.meta.env.VITE_SUPABASE_PROJECT_ID as string;

/**
 * The Google consent screen shows the host of the OAuth `redirect_uri`, which is
 * normally `<project>.supabase.co`. On iblix.app we proxy `/auth/v1/*` to the
 * backend (see vercel.json), so sign-in flows can be issued against our own
 * origin and Google displays "iblix.app" instead.
 *
 * This client shares the SAME storage key as the generated client, so the
 * session and the PKCE code verifier are visible to both.
 */
const AUTH_PROXY_HOSTS = ["iblix.app", "www.iblix.app"];

export const isAuthProxyHost = () =>
  typeof window !== "undefined" && AUTH_PROXY_HOSTS.includes(window.location.hostname);

const storageKey = `sb-${PROJECT_ID}-auth-token`;

const proxyClient = createClient<Database>(
  typeof window !== "undefined" ? window.location.origin : SUPABASE_URL,
  SUPABASE_PUBLISHABLE_KEY,
  {
    auth: {
      storage: typeof window !== "undefined" ? window.localStorage : undefined,
      storageKey,
      persistSession: true,
      autoRefreshToken: false,
      detectSessionInUrl: false,
    },
  },
);

/**
 * Always issue auth flows through the production `https://www.iblix.app` origin,
 * even when the app is running inside the Capacitor Android WebView (whose origin
 * is not iblix.app). This makes Google show "iblix.app" on the consent screen
 * instead of the Supabase project URL. The web app uses `authClient()` which already
 * proxies on iblix.app hosts.
 */
export const iblixAuthClient = createClient<Database>(
  "https://www.iblix.app",
  SUPABASE_PUBLISHABLE_KEY,
  {
    auth: {
      storage: typeof window !== "undefined" ? window.localStorage : undefined,
      storageKey,
      persistSession: true,
      autoRefreshToken: false,
      detectSessionInUrl: false,
    },
  },
);

/** Client to use for issuing sign-in flows (redirect_uri host = current origin). */
export const authClient = () => (isAuthProxyHost() ? proxyClient : supabase);

/**
 * Runtime-selected client for OAuth (Google) sign-in.
 *
 * - On iblix.app hosts: same-origin proxy client (`/auth/v1/*` -> backend).
 * - Everywhere else (Capacitor WebView, previews, custom hosts): the
 *   `https://www.iblix.app` proxy origin.
 *
 * In both cases the OAuth authorize request is issued from an iblix.app URL,
 * so the Supabase project URL is never shown to the user.
 */
export const oauthClient = () => (isAuthProxyHost() ? proxyClient : iblixAuthClient);

/** Is the iblix.app auth proxy reachable from this runtime? */
export const isAuthProxyReachable = async () => {
  try {
    const res = await fetch("https://www.iblix.app/auth/v1/health", {
      method: "GET",
      mode: "cors",
    });
    return res.ok;
  } catch {
    return false;
  }
};

