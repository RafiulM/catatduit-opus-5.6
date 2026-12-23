# Mobile standard (Expo app)

The app is local first. Screens read and write data on the phone; when someone is signed in, a sync engine exchanges changes with the API in the background. Nothing on a screen waits for the network, and no screen needs an account.

```text
screen / component
  → hooks to read         features/ledger/hooks.ts      useTransactions, useCategories, …
  → functions to write    features/ledger/store.ts      addTransaction, saveBudget, …
      → on disk           features/ledger/storage.ts    SQLite, before the screen says "tercatat"
      → later             features/ledger/sync.ts       push pending rows, pull changes
          → apiFetch      lib/api/client.ts             API URL, stored cookie, expo-origin, ApiError
              → Express API  /api/sync
```

## Stack

Expo SDK 58 (React Native 0.88, React 19, React Compiler on), Expo Router with screens in `src/app/`, NativeWind 4 (Tailwind CSS 3) with React Native Reusables components in `src/components/ui/`, Lucide icons, expo-sqlite, Zustand, react-native-svg, and Better Auth's Expo client. The app runs in **Expo Go**: no Xcode or Android Studio project is committed (`ios/` and `android/` are generated when needed and ignored). It targets iOS and Android only.

Install native libraries with `npx expo install <package>` from `apps/mobile`, which picks the version that matches the SDK. A library with native code that Expo Go does not bundle needs a development build. Check Expo's versioned docs for SDK 58 before using an API.

## Where the app finds the API

`src/lib/api-url.ts` resolves `API_URL`:

- `EXPO_PUBLIC_API_URL` wins. Release builds must set it to the API's HTTPS origin (`eas.json`). It is inlined into the bundle, so it is public.
- In development, the API runs on the computer that serves the bundle, so the app reuses the host it loaded Metro from (your LAN IP on a phone, `localhost`/`127.0.0.1` on the iOS simulator, the LAN IP or `10.0.2.2` on the Android emulator) with the API's port. `app.config.ts` reads that port from `BETTER_AUTH_URL` (shell, then the root `.env.local` / `.env`) and exposes only the port.

## Data on the phone

- **Rows** are the API's own shapes (`@starter/shared/validators/sync`) plus `pending` (the server has not confirmed this version) and `edits` (grows with every local change). A change made while an older version is on its way therefore stays pending.
- **Totals** come from `selectors.ts`, pure functions over the entries. Add a number there, not in a screen, so screens cannot disagree.
- **Dates** of transactions are calendar days (`"2026-12-22"`), never moments. Use `lib/dates.ts`; `useToday()` follows midnight.
- **Sync** runs after a change (debounced), when a session appears, on reconnect, on returning to the app, and every 30 seconds after a failure. It pushes first, then pulls from the saved cursor.
- **Accounts**: entries made before signing in go to the new account. Signing out empties the phone. Data of two accounts is never mixed (`linkAccount`, `clearLedger`).

## Authentication

- `lib/auth-client.ts` creates the Better Auth client. `expoClient` stores the session cookie in SecureStore and sends `expo-origin`. Its `cookiePrefix` must equal the API's `advanced.cookiePrefix`; both are `starter.config.json` `id`.
- `daftar`, `masuk`, and `lupa` call it directly; `features/account/messages.ts` turns errors into text. After success, `FirstSync` shows the real first sync.
- A 401 while syncing sets the status `signed-out`: entries stay on the phone and Pengaturan asks to sign in again.
- `pnpm role:set` roles still exist in the API; the app has no screen that uses them.

## Screens and UI

- Tabs are in `src/app/(tabs)/`, with a stack under Pengaturan. Register other screens in the root `_layout.tsx`. Keep components, hooks, and helpers outside `src/app/`.
- The design is light only (`userInterfaceStyle: "light"`). Colors, font sizes, and radii come from `src/global.css` and `tailwind.config.js`; list a new size or radius name in `src/lib/utils.ts` too. `src/lib/theme.ts` mirrors the values native code needs.
- Fonts are one family per weight: `font-body`, `font-body-medium`, `font-body-semibold`, `font-display`, `font-display-semibold`. Do not use `font-bold` and friends.
- Category colors are too close for some eyes to tell apart. Always show the icon or the name with them.
- Bottom sheets use `components/sheet.tsx`, dates `components/date-field.tsx`, form fields `components/form-field.tsx`.
- Give icon-only buttons an `aria-label`, keep touch targets at 44 points or more, and add a `testID` where a Maestro flow needs to find an element.

## Tests

- `pnpm test` runs the app's jest suite (jest-expo + React Native Testing Library) with the API tests. Tests live in `apps/mobile/src/test/` and import `describe`/`expect`/`jest` from `@jest/globals`. RNTL 14's `render` is async: `await render(...)`.
- `pnpm test:e2e` runs the Maestro flows in `apps/mobile/.maestro/` in Expo Go on a booted iOS simulator or Android emulator. It creates a disposable PostgreSQL server, starts a test API on port 4101 (development mode, so Expo Go's origin is trusted) and Metro on port 8181, and stops everything afterwards. It needs [Maestro](https://docs.maestro.dev), a Java 17+ runtime (`JAVA_HOME`), and Expo Go on the device (run `pnpm dev:mobile` and press `i` or `a` once to install it).
- Test runs set `EXPO_PUBLIC_E2E=1`: the password field becomes a plain field there, because iOS answers secure fields with strong-password and save-password sheets that Maestro cannot dismiss. Every other build keeps the secure field and its autofill hints.
- To run one flow by hand against `pnpm dev`: `maestro test apps/mobile/.maestro/catat.yaml -e EXPO_URL=exp://127.0.0.1:8081` (use your LAN IP for a phone, `10.0.2.2` for the Android emulator).
- `pnpm build` bundles the JavaScript for iOS and Android (`expo export`) to catch bundling errors. Store builds use EAS (see [deployment](deployment.md)).
