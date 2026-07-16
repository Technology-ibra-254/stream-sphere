-- Public read for the app-updates bucket so installed APKs can fetch
-- version.json + the latest APK without authentication.
CREATE POLICY "Public can read app updates"
ON storage.objects
FOR SELECT
TO anon, authenticated
USING (bucket_id = 'app-updates');