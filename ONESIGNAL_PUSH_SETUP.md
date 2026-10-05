# OneSignal Push Setup

The app uses the Supabase user ID as OneSignal's External ID. Admin broadcasts are stored in `app_notifications` for the signed-in inbox and sent to opted-in OneSignal subscriptions linked to those users.

## OneSignal configuration

1. Create or select the iBlix app in OneSignal. Enable the Web Push and Android platforms. Configure Android with the Firebase Cloud Messaging credentials for the iBlix Android application.
2. Add the OneSignal App ID as the frontend build variable `VITE_ONESIGNAL_APP_ID`. Set it in local `.env.local` for development and in the hosting provider's build environment for production. The App ID is public; do not put the REST API key in frontend variables.
3. Add the server secrets to Supabase:

   ```powershell
   supabase secrets set ONESIGNAL_APP_ID=<onesignal-app-id> ONESIGNAL_REST_API_KEY=<onesignal-rest-api-key>
   ```

4. In OneSignal Web Push settings, set the service worker directory to `/push/onesignal/`, the filename to `OneSignalSDKWorker.js`, and the scope to `/push/onesignal/`. The separate scope avoids conflict with other site workers.
5. Deploy the `admin-communications` Edge Function after setting its secrets.
6. Rebuild and deploy the web app with `VITE_ONESIGNAL_APP_ID`. For Android, run `npx cap sync android`, then build and install a new app version.

## User flow

Signed-in users can enable or disable push on the Notifications page. A permission prompt appears only after they press Enable. On sign-in or session restore, the device is associated with that Supabase user in OneSignal; sign-out unlinks it. Users who have not opted in still see broadcasts in their in-app Notifications inbox.

Admins send from the Admin Dashboard. The Edge Function validates the admin, creates one global inbox notification, then sends push using batches of OneSignal External IDs. Delivery is limited to users with an active push subscription on at least one device.

For local web push testing, use `localhost` or `127.0.0.1` and enable OneSignal's localhost setting. Production web push requires HTTPS and a OneSignal Web Push site URL matching the deployed origin.