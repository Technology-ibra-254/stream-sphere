import { Network } from "@capacitor/network";

export async function isOnline() {
  const status = await Network.getStatus();
  return status.connected;
}

export async function getConnectionType() {
  const status = await Network.getStatus();

  return {
    connected: status.connected,
    type: status.connectionType,
  };
}

export async function watchNetwork(callback: (online: boolean) => void) {
  await Network.addListener("networkStatusChange", (status) => {
    callback(status.connected);
  });
}