import { LocalNotifications } from "@capacitor/local-notifications";

export async function showDownloadStarted(title: string) {
  await LocalNotifications.schedule({
    notifications: [
      {
        id: Date.now(),
        title: "Downloading",
        body: `${title} download started`,
        smallIcon: "ic_launcher",
      },
    ],
  });
}

export async function showDownloadCompleted(title: string) {
  await LocalNotifications.schedule({
    notifications: [
      {
        id: Date.now() + 1,
        title: "Download Complete",
        body: `${title} is ready to watch offline.`,
        smallIcon: "ic_launcher",
      },
    ],
  });
}

export async function showDownloadFailed(title: string) {
  await LocalNotifications.schedule({
    notifications: [
      {
        id: Date.now() + 2,
        title: "Download Failed",
        body: `${title} couldn't be downloaded.`,
        smallIcon: "ic_launcher",
      },
    ],
  });
}