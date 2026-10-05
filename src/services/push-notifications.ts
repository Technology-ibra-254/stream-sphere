import { Capacitor } from "@capacitor/core";
import OneSignal from "@onesignal/capacitor-plugin";

const APP_ID = (
  (import.meta.env.VITE_ONESIGNAL_APP_ID as string | undefined) ||
  "8bf2ea63-375a-4736-b96e-e18097d3d058"
).trim();
const WEB_SDK_URL = "https://cdn.onesignal.com/sdks/web/v16/OneSignalSDK.page.js";
const WEB_WORKER_PATH = "/push/onesignal/OneSignalSDKWorker.js";

interface WebOneSignal {
  init: (options: {
    appId: string;
    allowLocalhostAsSecureOrigin?: boolean;
    serviceWorkerPath: string;
    serviceWorkerParam: { scope: string };
  }) => Promise<void>;
  login: (externalId: string) => Promise<void>;
  logout: () => Promise<void>;
  Notifications: {
    requestPermission: () => Promise<void>;
    permission: boolean;
  };
  User: {
    PushSubscription: {
      optedIn: boolean;
      optIn: () => Promise<void>;
      optOut: () => void;
    };
  };
}

declare global {
  interface Window {
    OneSignalDeferred?: Array<(oneSignal: WebOneSignal) => void>;
  }
}

let nativeInitialization: Promise<void> | null = null;
let webInitialization: Promise<WebOneSignal> | null = null;
let identifiedUserId: string | null = null;

export const isPushConfigured = () => !!APP_ID;

const getNativeOneSignal = async () => {
  if (!APP_ID) throw new Error("Push notifications are not configured.");
  nativeInitialization ??= OneSignal.initialize(APP_ID);
  await nativeInitialization;
  return OneSignal;
};

const getWebOneSignal = () => {
  if (!APP_ID) return Promise.reject(new Error("Push notifications are not configured."));
  if (webInitialization) return webInitialization;

  window.OneSignalDeferred ??= [];
  webInitialization = new Promise<WebOneSignal>((resolve, reject) => {
    window.OneSignalDeferred!.push(async (oneSignal) => {
      try {
        await oneSignal.init({
          appId: APP_ID,
          allowLocalhostAsSecureOrigin: ["localhost", "127.0.0.1"].includes(window.location.hostname),
          serviceWorkerPath: WEB_WORKER_PATH,
          serviceWorkerParam: { scope: "/push/onesignal/" },
        });
        resolve(oneSignal);
      } catch (error) {
        webInitialization = null;
        reject(error);
      }
    });

    const script = document.querySelector<HTMLScriptElement>("script[data-onesignal-sdk]");
    if (!script) {
      const sdkScript = document.createElement("script");
      sdkScript.src = WEB_SDK_URL;
      sdkScript.defer = true;
      sdkScript.dataset.onesignalSdk = "true";
      sdkScript.onerror = () => {
        webInitialization = null;
        reject(new Error("Could not load the OneSignal browser SDK."));
      };
      document.head.appendChild(sdkScript);
    }
  });

  return webInitialization;
};

const getOneSignal = () => Capacitor.isNativePlatform() ? getNativeOneSignal() : getWebOneSignal();

export const identifyPushUser = async (userId: string) => {
  if (!APP_ID || !userId || typeof window === "undefined") return;
  if (identifiedUserId === userId) return;
  const oneSignal = await getOneSignal();
  await oneSignal.login(userId);
  identifiedUserId = userId;
};

export const logoutPushUser = async () => {
  if (!APP_ID || typeof window === "undefined") return;
  const oneSignal = Capacitor.isNativePlatform()
    ? nativeInitialization ? await getNativeOneSignal() : null
    : webInitialization ? await getWebOneSignal().catch(() => null) : null;
  if (oneSignal) {
    await oneSignal.logout();
    identifiedUserId = null;
  }
};

export const getPushOptInStatus = async (userId: string) => {
  if (!APP_ID) return false;
  await identifyPushUser(userId);
  if (Capacitor.isNativePlatform()) {
    const result = await OneSignal.User.pushSubscription.getOptedInAsync();
    return result;
  }
  const oneSignal = await getWebOneSignal();
  return oneSignal.User.PushSubscription.optedIn;
};

export const enablePushNotifications = async (userId: string) => {
  if (!APP_ID) throw new Error("Push notifications are not configured yet.");
  await identifyPushUser(userId);
  if (Capacitor.isNativePlatform()) {
    const permission = await OneSignal.Notifications.requestPermission(false);
    if (!permission) return false;
    await OneSignal.User.pushSubscription.optIn();
    return OneSignal.User.pushSubscription.getOptedInAsync();
  }

  const oneSignal = await getWebOneSignal();
  await oneSignal.User.PushSubscription.optIn();
  return oneSignal.User.PushSubscription.optedIn;
};

export const disablePushNotifications = async (userId: string) => {
  if (!APP_ID) return;
  await identifyPushUser(userId);
  if (Capacitor.isNativePlatform()) {
    await OneSignal.User.pushSubscription.optOut();
  } else {
    const oneSignal = await getWebOneSignal();
    oneSignal.User.PushSubscription.optOut();
  }
};