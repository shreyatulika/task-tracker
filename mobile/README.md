# Aurevia React Native client

This folder is the Expo/React Native client for the existing Aurevia backend.

## Run on Windows

1. Start Docker Desktop.
2. From the repository root run `docker compose up --build`.
3. Open a second VS Code terminal and run `cd mobile`.
4. Copy `.env.example` to `.env`.
5. For a physical phone, replace `localhost` in `.env` with the PC IPv4 address shown by `ipconfig`.
6. Run `npm install`.
7. Run `npx expo start`.
8. Scan the QR code with Expo Go, or press `w` for the browser demonstration.

Remote Android push notifications require an Expo development build on SDK 53+.
Local notifications work in Expo Go. After configuring EAS, set
`EXPO_PUBLIC_EAS_PROJECT_ID` in `.env` and create a development build.
