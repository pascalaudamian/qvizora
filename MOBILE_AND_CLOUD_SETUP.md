# QVIZORA — Native Mobile & Cloud Functions Setup Guide

QVIZORA is structured as a cross-platform TypeScript monorepo combining a **native Expo / React Native mobile app** (Android & iOS, zero WebViews), **Firebase Cloud Functions v2**, a **shared business-logic package**, and the **responsive Web app** sharing the same Firebase backend and user accounts.

## 1. Monorepo Architecture

| Path | Purpose |
| --- | --- |
| `apps/mobile/` | Native Android & iOS app (Expo, React Native, TypeScript, Expo Router, Firebase Auth/Firestore, Expo Notifications, Haptics) |
| `apps/mobile/assets/` | Store-ready RGB PNG icon (`1024×1024`), Android adaptive icon (`1024×1024`), splash emblem (`512×512`), favicon (`48×48`) |
| `packages/shared/` | `@qvizora/shared` — shared types, constants, Elo/league logic, EN/RO i18n, 1,248 bilingual questions, deep-link helpers |
| `functions/` | Firebase Cloud Functions v2 (`redeemMatchReward`, `sendRoomInvitePush`, `onMatchRecorded`) in `europe-west2` |
| `src/` & `server.ts` | Responsive Web app (React + Vite + Express + WebSocket real-time match server on port 3000) |
| `firebase.json` | Maps named Firestore database, `firestore.rules`, `firestore.indexes.json`, and `functions` codebase |
| `firestore.indexes.json` | Composite Firestore indexes for leaderboards, matches, custom trivia packs, and notifications |

### Firebase Target
- **Project ID:** `commanding-coil-k8f9p`
- **Firestore Database ID:** `ai-studio-8b5ad364-2a58-4d20-9f0b-2a91ee880643`
- **App Bundle / Package ID:** `com.qvizora.app`
- **Deep Link Scheme:** `qvizora://room/:code` (and Universal/App Links `https://<your-domain>/room/:code`)

---

## 2. Running the Native Mobile App Locally

1. Install mobile dependencies:
   ```bash
   cd apps/mobile
   npm install
   ```
2. Copy `apps/mobile/.env.example` to `apps/mobile/.env` and configure:
   - `EXPO_PUBLIC_API_BASE_URL` — your live Express/WebSocket backend URL (`https://...`)
   - `EXPO_PUBLIC_WS_URL` — corresponding `wss://...` URL
   - `EXPO_PUBLIC_EAS_PROJECT_ID` — generated via `eas init`
3. Start Metro:
   ```bash
   npx expo start
   ```
   - Use a development build (`eas build --profile development`) to test native push notifications and Universal/App Links.

---

## 3. Environment Variable Matrix

### Web / Express Backend (`.env`)
| Variable | Required | Purpose |
| --- | --- | --- |
| `REWARD_SIGNING_SECRET` | **Yes (Prod)** | Persistent 32+ byte HMAC-SHA256 secret shared with Cloud Functions |
| `REWARD_SIGNING_KEY_VERSION` | Optional | Active key version label (default: `v1`) |
| `REWARD_SIGNING_SECRET_PREVIOUS` | Optional | Previous secret retained during zero-downtime key rotation |
| `REWARD_SIGNING_PREVIOUS_KEY_VERSION` | Optional | Previous key version label (default: `v0`) |
| `ADMIN_EMAILS` | Optional | Comma-separated verified admin emails in addition to bootstrap admin |
| `APPLE_TEAM_ID` | **Yes (iOS)** | 10-character Apple Team ID for `/.well-known/apple-app-site-association` |
| `ANDROID_SHA256_FINGERPRINT` | **Yes (Android)** | Play App Signing SHA-256 fingerprint for `/.well-known/assetlinks.json` |
| `STRIPE_SECRET_KEY` | Optional | Server-side Stripe key for cosmetic Premium subscriptions |
| `STRIPE_WEBHOOK_SECRET` | Optional | HMAC secret for `POST /api/stripe/webhook` |
| `STRIPE_PRICE_ID_MONTHLY` | Optional | Monthly Stripe Price ID for Premium plan |

### Mobile App (`apps/mobile/.env`)
- `EXPO_PUBLIC_API_BASE_URL`
- `EXPO_PUBLIC_WS_URL`
- `EXPO_PUBLIC_EAS_PROJECT_ID`

### Cloud Functions Secrets (`firebase functions:secrets:set`)
- `REWARD_SIGNING_SECRET` (must match backend `REWARD_SIGNING_SECRET`)
- `REWARD_SIGNING_SECRET_PREVIOUS` (optional during secret rotation)

---

## 4. Firebase Cloud Functions Deployment

> **Plan Requirement:** Deploying Cloud Functions requires upgrading Firebase project `commanding-coil-k8f9p` to the **Blaze (pay-as-you-go)** plan.

```bash
cd functions
npm install
npm run build
cd ..

firebase functions:secrets:set REWARD_SIGNING_SECRET
# Optional during key rotation:
firebase functions:secrets:set REWARD_SIGNING_SECRET_PREVIOUS

firebase deploy --only firestore:indexes,firestore:rules,functions --project commanding-coil-k8f9p
```

### Security Cutover After Cloud Functions Deploy
Currently, `firestore.rules` permits bounded client-side progression writes on `users_public` so the live app works before Cloud Functions are deployed. Once `redeemMatchReward` is live and both web and mobile clients redeem signed receipts through it, tighten `firestore.rules` to remove direct client-side updates to `qCoins`, `xp`, `level`, `mmr`, `peakMmr`, `league`, `victories`, `gamesPlayed`, and daily reward timestamps (`lastCheckInDate`, `lastSpinDate`, `lastSeasonClaimed`).

---

## 5. Google Play Store Release Checklist

- [ ] Register Android app `com.qvizora.app` in Firebase Console and upload `google-services.json` if adding native Google Sign-In SDK.
- [ ] Run `eas init` inside `apps/mobile` and confirm `EXPO_PUBLIC_EAS_PROJECT_ID`.
- [ ] Upload FCM v1 service account key via `eas credentials` for Android push notifications.
- [ ] Build production AAB: `eas build --platform android --profile production`.
- [ ] Copy Play App Signing SHA-256 fingerprint into server env `ANDROID_SHA256_FINGERPRINT` and verify `GET /.well-known/assetlinks.json`.
- [ ] Add Google Play store listing: title (`QVIZORA`), short & full description, feature graphic (`1024×500`), phone screenshots (min 2), tablet screenshots (optional), privacy policy URL, and account-deletion URL.
- [ ] Complete Data Safety form (declare email/display name for Firebase Auth, push token for notifications, gameplay stats; no advertising ID or precise location).
- [ ] Complete Content Rating questionnaire (IARC) — mild competitive trivia.
- [ ] Upload AAB to Internal Testing track first (`eas submit --platform android --profile production`) and verify sign-in, 10-question match, deep link `https://<host>/room/TEST12`, and push notification on physical devices.

---

## 6. Apple App Store Release Checklist

- [ ] Register iOS app `com.qvizora.app` in Apple Developer Portal with **Associated Domains** and **Push Notifications** capabilities enabled.
- [ ] Register iOS app `com.qvizora.app` in Firebase Console (download `GoogleService-Info.plist` if adding native Firebase SDK plugins).
- [ ] Set `APPLE_TEAM_ID` on backend server and verify `GET /.well-known/apple-app-site-association`.
- [ ] Configure APNs key via `eas credentials` for Expo push delivery.
- [ ] Build production IPA: `eas build --platform ios --profile production`.
- [ ] Complete App Store Connect listing: subtitle, description, keywords, Support URL, Privacy Policy URL, screenshots (6.7" and 6.5" iPhone + 12.9" iPad since `supportsTablet: true`), and Age Rating (4+).
- [ ] Complete App Privacy Nutrition Labels (Email/User ID linked to user for accounts, Push Token for app functionality, Gameplay data for leaderboards).
- [ ] Add in-app **Account Deletion** flow before final public submission (Apple Guideline 5.1.1(v)).
- [ ] Submit to TestFlight (`eas submit --platform ios --profile production`) and verify Universal Links, push notifications, background/foreground WS reconnect, and iPad/SE layouts.
