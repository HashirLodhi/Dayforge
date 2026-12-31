# Android packaging

DAYFORGE uses Capacitor to package the same Vite/React app. The application ID is `com.dayforge.app` in `capacitor.config.ts`; choose the final Play Store ID before the first public release because it cannot be changed for an existing listing.

## Prerequisites

- Node.js LTS and npm.
- Android Studio with Android SDK Platform/Build Tools and a configured Java toolchain.
- A Supabase project and a production `.env.production` containing `VITE_SUPABASE_URL` and `VITE_SUPABASE_ANON_KEY`. Never put a service-role key in the app.
- A release signing key stored outside source control.

## Generate Android project

1. Install dependencies with `npm install`.
2. Build the web app with `npm run build`.
3. Add the platform once with `npx cap add android`.
4. Copy web assets and plugin configuration with `npx cap sync android`.
5. Open it in Android Studio with `npx cap open android`.
6. Set the final application ID/version in the Android Gradle configuration and verify app links, privacy policy, permissions, icons, and notification behavior on physical devices.

## Signed release

1. In Android Studio, choose **Build → Generate Signed Bundle / APK**.
2. Create or select a protected keystore and signing key. Back it up securely; losing it can prevent future updates.
3. Choose **Android App Bundle** for Google Play or **APK** for direct testing. Use the release variant and keep passwords out of the repository.
4. Increase `versionCode` and update `versionName` for each release, then validate the signed artifact on a clean device.
5. Upload the AAB to a Play Console internal testing track first. Complete store listing, data safety, content rating, target API, privacy policy, and permission declarations before production rollout.

Capacitor Android project generation and Play Console validation require Android tooling and a developer-owned signing key; neither artifact is generated in this repository yet.
