# SILM

### A World at Peace, People Connected.

SILM pairs an Expo mobile client with a Laravel API and PostgreSQL. The feed, stories, Reels, search, messages, activity and profiles use the server. A new database starts empty.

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

The supplied `mobile/assets/images/logo/Silm-*.png` files are kept intact and used according to their role: `Silm-1024.png` for the app icon, smaller SILM images for in-app branding and splash, and `Silm-48.png` for the web favicon.

## Stack

Expo, React Native, TypeScript, Expo Router, Expo Image, Expo Video, React Native Reanimated, Gesture Handler, Zustand, and AsyncStorage.

## Laravel backend

Start with the [screen inventory](docs/backend-integration-inventory.md), [architecture](docs/backend-architecture.md), [schema](docs/database-schema.md), [API](docs/api-documentation.md) and [setup instructions](docs/deployment.md). See the inventory verification ledger for browser coverage and remaining integrations.
