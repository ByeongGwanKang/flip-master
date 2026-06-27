# Flip Master

Flip Master is a mobile-first flip timing game prepared for Apps in Toss. The player scores by landing close to the target rotation within a short round.

## Development

```bash
npm install
npm run dev
```

For mobile device testing on the local network:

```powershell
.\scripts\start-dev.ps1
```

Open `http://127.0.0.1:5173/` on the development machine. On a phone, use the PC IPv4 address with port `5173`.

## Verification

```bash
npm test
npm run build
npm run ait:build
```

Before release, complete the mobile QA checklist in [docs/qa-checklist.md](docs/qa-checklist.md).

## Leaderboard

- The ready screen and game-over screen both expose the in-game leaderboard.
- Scores are submitted only when the player taps the game-over `리더보드 등록` button.
- Each player gets 3 leaderboard submissions per day by default.
- Ads are intentionally not included.
- Leaderboard integration is kept behind a platform adapter, not an Apps in Toss-only code path.

## Apps in Toss Release

The Apps in Toss app name is fixed as `flip-master`. WebView packaging is configured in [granite.config.ts](granite.config.ts).

```bash
npm run ait:build
npm run ait:deploy
```

`npm run ait:build` creates `flip-master.ait` for upload in the Apps in Toss console. After upload, run at least one QR or sandbox console test so the review request button is enabled.

The current dependency tree has no critical audit vulnerabilities. Remaining high audit findings come from the Apps in Toss/React Native CLI compatibility chain and should be tracked until an upstream platform package update is available.

## ONE store Pre-Review

The game has a Capacitor 6 Android wrapper for ONE store review before the Apps in Toss submission.

- Package ID: `com.flipmaster.game`
- App name: `Flip Master`
- Web asset directory: `dist`
- Android project: `android`
- Release target: signed AAB or APK

```bash
npm run android:sync
npm run android:build:debug
npm run android:build:release
```

Android package builds require JDK 17, Android SDK, and release signing configuration. See [docs/onestore-release-checklist.md](docs/onestore-release-checklist.md) for the ONE store submission checklist and remaining blockers.

## Integration Points

Score submission is centralized in [src/integrations/leaderboard.ts](src/integrations/leaderboard.ts). Haptic and audio feedback are centralized in [src/integrations/feedback.ts](src/integrations/feedback.ts).

High score persistence uses a fallback path so blocked `localStorage` access does not break gameplay.
