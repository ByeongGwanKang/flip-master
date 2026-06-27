# ONE store Release Checklist

Flip Master is an Apps in Toss mini app, but game review should be completed through ONE store before the Apps in Toss console submission.

## Current Packaging

- Android wrapper: Capacitor
- Capacitor major version: 6.x, selected for JDK 17 compatibility
- App name: `Flip Master`
- Package ID: `com.flipmaster.game`
- Web assets: `dist`
- Version: `versionCode 1`, `versionName 1.0`
- Orientation: portrait
- Release artifact target: signed AAB or APK from `android`

Confirm the final package ID before uploading to ONE store. Package IDs are painful to change after store registration.

## Build Commands

```powershell
npm run build:onestore
npm run android:sync
npm run android:build:debug
npm run android:build:release
```

The ONE store target uses `VITE_APP_TARGET=onestore`, which removes leaderboard UI and score submission while keeping local high-score storage.

`android:build:release` requires a local JDK, Android SDK, and release signing configuration. The build intentionally fails when `android/key.properties` is missing, so an unsigned release AAB is not uploaded by mistake.

## Local Environment Required

- JDK installed and `JAVA_HOME` configured
- Android SDK installed and `ANDROID_HOME` or `ANDROID_SDK_ROOT` configured
- Android build tools compatible with compile SDK 36
- Release keystore created and stored outside git
- Gradle signing config connected through local-only properties

Never commit keystores, passwords, or `android/key.properties`.

Use [android/key.properties.example](../android/key.properties.example) as the local template:

```powershell
Copy-Item android\key.properties.example android\key.properties
```

Then update `android/key.properties` with the real keystore path, passwords, and alias.

## ONE store Submission Materials

- Signed AAB or APK
- App title: `Flip Master`
- Short description and full description
- App icon and screenshots
- Game category
- Age rating/game review information
- Privacy policy URL, if required by the console
- Customer support email/URL
- Test account information, if the console requires it
- Notes that the game has no payment, login, ads, leaderboard, or external network dependency unless that changes

Use [docs/onestore-submission-fields.md](onestore-submission-fields.md) for the Korean sales-info copy, keyword list, binary status, and required asset filenames.

## QA Before Upload

- Install debug or release package on a physical Android device.
- Verify start, play, game over, restart, and local high-score behavior.
- Verify leaderboard buttons, leaderboard modal, and score submission controls are not visible in the ONE store build.
- Verify touch input does not scroll or zoom the WebView.
- Verify portrait layout and safe area on small and tall screens.
- Verify offline launch works because assets are bundled locally.
- Run:

```powershell
npm test
npm audit --audit-level=critical
npm run build:onestore
npm run android:sync
```

## Known Blockers

- Release signing is not configured until `android/key.properties` is created from the local keystore values.
- Capacitor 6.x is kept for JDK 17 compatibility. `npm audit --audit-level=critical` passes, but high audit findings remain in `@capacitor/cli`/`tar` and the Apps in Toss compatibility chain. The clean upgrade path is JDK 21 plus Capacitor 8.x, followed by Android sync/build verification.
- Actual ONE store upload requires developer console access and account/business metadata.
- Apps in Toss still requires its own `.ait` upload, console test, review request, approval, and release after ONE store review is complete.
