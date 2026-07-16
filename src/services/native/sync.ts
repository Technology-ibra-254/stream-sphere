import { Preferences } from "@capacitor/preferences";

const LAST_SYNC = "iblix_last_sync";
const USER_TOKEN = "iblix_user_token";

export async function saveUserToken(token: string) {
  await Preferences.set({
    key: USER_TOKEN,
    value: token,
  });
}

export async function getUserToken() {
  const { value } = await Preferences.get({
    key: USER_TOKEN,
  });

  return value;
}

export async function saveLastSync() {
  await Preferences.set({
    key: LAST_SYNC,
    value: new Date().toISOString(),
  });
}

export async function getLastSync() {
  const { value } = await Preferences.get({
    key: LAST_SYNC,
  });

  return value;
}

export async function clearSync() {
  await Preferences.remove({
    key: USER_TOKEN,
  });

  await Preferences.remove({
    key: LAST_SYNC,
  });
}