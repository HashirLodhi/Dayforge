# DAYFORGE

DAYFORGE is a responsive productivity and habit platform built with React, TypeScript, Vite, Tailwind CSS, Supabase/PostgreSQL, IndexedDB, and Capacitor. The same application runs in a browser and Android WebView.

## Run locally

1. Install Node.js LTS and run `npm install`.
2. Run `npm run dev` for local-only mode. Without Supabase configuration, data persists in IndexedDB on this device; no fake server data is used.
3. Copy `.env.example` to `.env.local`, then set `VITE_SUPABASE_URL` and `VITE_SUPABASE_ANON_KEY` for authenticated cloud mode. The anon key is public by design; never place a service-role key in frontend configuration.
4. Apply `supabase/migrations/202612300001_dayforge_core.sql` to a new Supabase project before enabling cloud mode. Configure the Supabase Auth redirect URLs for the web origin and Android deep link as appropriate.
5. Run `npm run typecheck`, `npm test`, and `npm run build`.

## Architecture

- `src/app` contains authentication, routing, and the error boundary; `src/components` contains reusable layout/UI; `src/features` contains domain screens.
- `src/services/repository.ts` selects local IndexedDB or authenticated Supabase operations. Domain rules are kept in `src/lib` and the local/remote adapters are separate.
- `src/lib/database.ts` defines the local Dexie schema; `supabase/migrations` defines PostgreSQL tables, constraints, RLS, and atomic RPC operations.
- `src/services/notifications.ts` isolates browser and Capacitor notifications. Capacitor Android sources are in `android/`; application ID and plugins are configured in `capacitor.config.ts`.

## Current implementation

Implemented screens and workflows include dashboard, habit scheduling/completion/history, streak and progression calculations, XP/coin ledgers, goals, routines, achievements, reward redemption, record-backed analytics, profile/theme settings, local JSON backup/restore, auth flows, and habit reminders. Local data stays on-device. Authenticated operations use Supabase RLS and idempotent database routines.

The Android project is scaffolded for `com.dayforge.app`; use `npm run cap:sync` to build and sync web assets/plugins. See `docs/android-release.md` for Android Studio and signing steps.

## Production requirements and current boundaries

- No Supabase project credentials are included. Cloud mode and database permission tests must be verified against the owner's Supabase project after applying the migration.
- Offline-first persistence is available in local-only mode. Cloud-authenticated offline mutation queuing and conflict reconciliation are not implemented; cloud writes fail visibly when connectivity is unavailable rather than silently switching data stores.
- Browser reminders require the app to be open; Android uses scheduled local notifications. Android icon/splash assets are generated project defaults and should receive final branded art before Play release.
- A signed APK/AAB requires a developer-owned release keystore, Android SDK/Java toolchain, and Play Console configuration. These are not generated or stored in this repository.
