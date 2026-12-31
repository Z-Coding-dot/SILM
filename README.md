# Karaktar

## Run Karaktar in VS Code

Open the project folder containing both **backend** and **mobile**. Start PostgreSQL, then press **Ctrl+Shift+B** to launch Laravel, Reverb, separate workers for live updates and video processing, and Expo. Alternatively, select **Karaktar - Run on phone** in Run and Debug and press **F5**. Use one shortcut at a time. Scan the terminal QR code in Expo Go on the same private Wi-Fi. Stop with **Ctrl+C** in the Expo terminal.

For local email codes, use **Terminal > Run Task > Karaktar - Watch local verification codes** before requesting a code. Keep the code terminal private.

## Phone development on Windows

From the project root with local PostgreSQL running, run `powershell -ExecutionPolicy Bypass -File .\phone.ps1 all`. This starts Laravel, Reverb, the database queue worker and Expo Go. Scan the QR on the same private Wi-Fi. For separate terminals use `backend` and `expo` instead of `all`. If Laravel logs email locally, run `powershell -ExecutionPolicy Bypass -File .\phone.ps1 codes` before requesting a code. Keep the worker running for video posts and stories. PHP needs GD with WebP and PostgreSQL support. FFmpeg and FFprobe must be on PATH or in the local tool directory used by phone.ps1.

### A World at Peace, People Connected.

Karaktar pairs an Expo mobile client with a Laravel API and PostgreSQL. The feed, stories, Reels, search, messages, activity and profiles use the server. A new database starts empty.

## Run the app

Follow the [Windows phone setup](docs/deployment.md) to start PostgreSQL, Laravel, Expo, a queue worker and Reverb. Expo uses the API URL supplied at startup. Restart Metro after changing it. The local mail log receives development verification codes. A production build needs HTTPS and configured services.

Use a separate test database for [automated checks](docs/deployment.md). Never point browser tests at personal accounts.

## Quality checks

Run these from mobile.

```bash
npm run typecheck
npm run lint
npm run format:check
npx expo-doctor
npx expo export --platform web
```

## Branding assets

The supplied `mobile/assets/images/logo/Karaktar-*.png` files are kept intact and used according to their role: `Karaktar-1024.png` for the app icon, smaller Karaktar images for in-app branding and splash, and `Karaktar-48.png` for the web favicon.

## Stack

Expo, React Native, TypeScript, Expo Router, Expo Image, Expo Video, React Native Reanimated, Gesture Handler, Zustand, and AsyncStorage.

## Laravel backend

Start with the [screen inventory](docs/backend-integration-inventory.md), [architecture](docs/backend-architecture.md), [schema](docs/database-schema.md), [API](docs/api-documentation.md) and [setup instructions](docs/deployment.md). See the inventory verification ledger for browser coverage and remaining integrations.
