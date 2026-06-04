# Building iBlix as an Android App (APK / AAB)

iBlix runs as a web app inside Lovable, but you can wrap it as a native
Android application using **Capacitor** + **Android Studio** and ship it
to the Play Store (`.aab`) or share it as a sideload (`.apk`).

The web project already ships with everything Capacitor needs:

- `capacitor.config.ts` — app id, app name, web build directory
- `public/icon-512.png`, `public/icon-512-maskable.png` — used as the
  launcher icon source
- `public/manifest.json` — PWA manifest (read by Android when running
  inside the WebView)

The Lovable preview cannot run `gradle`, so all Android build commands
must run on your own machine.

---

## 1. Prerequisites

Install on your computer:

- **Node.js 18+** and `npm` (or `bun`)
- **Java JDK 17**
- **Android Studio** (latest stable) — includes the Android SDK and
  the `gradle` wrapper

Open Android Studio once so it provisions the SDK.

---

## 2. Clone & install

```bash
git clone <your-iblix-repo-url> iblix
cd iblix
npm install
npm install --save @capacitor/core @capacitor/android
npm install --save-dev @capacitor/cli
```

---

## 3. Initialize the Android project

Only the first time:

```bash
npm run build           # produces /dist
npx cap add android     # creates /android with a Gradle project
npx cap sync android    # copies /dist into the native project
```

You'll now have a working `/android` directory.

---

## 4. Set the launcher icon

The Capacitor template uses placeholder icons. To use the iBlix logo:

1. In Android Studio, right-click `app/res` ➜ **New** ➜
   **Image Asset**.
2. Pick **Launcher Icons (Adaptive and Legacy)**.
3. For **Foreground Layer**, choose `public/icon-512-maskable.png`.
4. Background color: `#dc2626` (iBlix red).
5. Finish — Android Studio writes every density (`mdpi` → `xxxhdpi`).

---

## 5. Run on a device / emulator

```bash
npx cap run android
```

Or open in Android Studio:

```bash
npx cap open android
```

Then press the green ▶ Run button.

---

## 6. Build a release APK

In Android Studio:

1. **Build** ➜ **Generate Signed Bundle / APK…**
2. Choose **APK**.
3. Create or pick a keystore (keep the `.jks` file safe — you'll need
   it for every future update).
4. Build type: **release**.
5. The signed `.apk` is written to
   `android/app/release/app-release.apk`.

That's the file you can host or share for sideloading.

---

## 7. Build a Play Store bundle (AAB)

Same wizard, but pick **Android App Bundle**. Output is
`android/app/release/app-release.aab` — upload that to the Play Console.

---

## 8. Updating the app after Lovable changes

Every time you change the web code in Lovable, pull and rebuild:

```bash
git pull
npm install
npm run build
npx cap sync android
```

Then re-run / re-sign in Android Studio.

---

## Notes

- `appId` is `com.iblix.app`. Change it in `capacitor.config.ts` AND
  in `android/app/build.gradle` (`applicationId`) if you want a
  different package name. Picking it carefully matters — the Play
  Store will not let you change it after publishing.
- `allowMixedContent: true` is set so the streaming iframes
  (which load HTTPS/HTTP mix on some providers) play inside the
  WebView.
- The app loads the web bundle from `/dist`. If you want the app to
  always pull the latest Lovable deploy instead, uncomment the
  `server.url` block in `capacitor.config.ts` and point it at your
  deployed URL — but be aware that requires an internet connection
  on first launch.
