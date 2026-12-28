# SILM

### A World at Peace, People Connected.

SILM is a community social app frontend preview for Uzbek communities in Afghanistan. It brings together a local-first feed, stories, discovery, Reels, messaging, profiles, and settings.

## Preview features

- Home feed with inline comments, likes, saves, follows, and sharing.
- Stories and vertical Reels with local interactions.
- Explore, people profiles, local conversations, and notifications.
- Photo creation and a full screen viewer with pinch, double-tap, pan, and swipe gestures.
- Email sign-in and signup screens with local validation and profile persistence.
- Settings for privacy, notifications, appearance, help, terms, and app details.

Email authentication, profile editing and account preferences use Laravel. Google and Apple sign-in await registered app IDs. Several social screens still use local state.

## Run the app

```bash
cd mobile
npm install
npm start
```

Scan the Expo Go QR code on a device on the same network, or press `w` for web. Other commands: `npm run android`, `npm run ios`, `npm run web`.

## Quality checks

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

## Laravel backend in progress

Start with the [screen inventory](docs/backend-integration-inventory.md), [architecture](docs/backend-architecture.md), [schema](docs/database-schema.md), [API](docs/api-documentation.md) and [setup instructions](docs/deployment.md). See the inventory verification ledger for browser coverage and remaining integrations.
