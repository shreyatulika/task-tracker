# Aurevia — Expo/React Native Six-Requirement Build

**Motto:** Buy with evidence, not guesswork.

The repository contains the Expo/React Native client in `mobile`, the synchronized
Node.js API in `server`, a browser demonstration in `public`, and automated
assessment evidence in `tests`. React Native handles the user interface; the
backend is intentionally separate because cross-device synchronization,
idempotency, audit records, notification delivery and concurrency cannot be
implemented safely in `App.js` alone.

## Run the React Native application on Windows

1. Start Docker Desktop.
2. In the project root run:

   ```powershell
   copy .env.example .env
   docker compose up --build
   ```

3. Open a second VS Code terminal and run:

   ```powershell
   cd mobile
   copy .env.example .env
   npm install
   npx expo start
   ```

4. Press `w` for the browser, or scan the QR code with Expo Go.

For a physical phone, replace `localhost` in `mobile/.env` with the Windows PC
IPv4 address returned by `ipconfig`.

## Enable real Expo push delivery

1. Run `eas init` inside `mobile` and place the resulting project ID in
   `mobile/.env` as `EXPO_PUBLIC_EAS_PROJECT_ID`.
2. Generate strong independent values for `TOKEN_ENCRYPTION_KEY` and
   `WEBHOOK_SECRET` in the root `.env`.
3. Set `EXPO_PUSH_ENABLED=true` in the root `.env`.
4. Use a physical phone or development build. Expo Go notification support
   depends on the current Expo platform limitations.

The backend worker runs automatically, encrypts device tokens at rest, sends
real Expo push requests when enabled, removes unregistered devices, applies
exponential retry and limits each user to five deliveries per hour.

## Verify all six requirements

```powershell
npm run test:all
```

This verifies recent-history merge and limits, AsyncStorage theme logic,
notification delivery controls, audited transactions, optimistic cart locking
and explainable recommendations.

The acceptance suite uses an isolated temporary datastore, so running tests does
not add fake users or orders to `server/data.json`.

## Architecture evidence

- `mobile/src/storage.js`: AsyncStorage-backed theme, identity and recent history.
- `mobile/src/theme.js`: extensible light, dark and contrast tokens with tested
  WCAG text contrast.
- `mobile/src/notifications.js`: foreground, background and terminated-state
  notification handling.
- `server/server.js`: atomic persistence, optimistic cart versioning, automatic
  queue worker, Expo push transport, signed webhooks, audit records, indexed
  transaction lookup, backpressure-aware CSV streaming and bounded
  recommendation selection.
- `tests`: executable acceptance checks for all six requirements.
