import type { CapacitorConfig } from "@capacitor/cli";

/**
 * Capacitor config for wrapping iBlix as a native Android app (.apk / .aab).
 *
 * Build steps (run on your local machine, NOT in the Lovable editor):
 *   1. npm install                       # install deps including Capacitor
 *   2. npm run build                     # produce production web bundle in /dist
 *   3. npx cap add android               # only the first time
 *   4. npx cap sync android              # copy web build into the native project
 *   5. npx cap open android              # opens Android Studio
 *   6. In Android Studio:
 *        - Build > Generate Signed Bundle / APK
 *        - Pick "Android App Bundle (.aab)" for Play Store
 *          or "APK" for direct install / sideload.
 *
 * See ANDROID_BUILD.md for the full walkthrough.
 */
const config: CapacitorConfig = {
  appId: "com.iblix.app",
  appName: "iBlix",
  webDir: "dist",
  android: {
    allowMixedContent: true,
  },
  server: {
    androidScheme: "https",
    // To run against a live preview during development uncomment and set:
    // url: "https://your-deployed-iblix-url.lovable.app",
    // cleartext: true,
  },
};

export default config;
