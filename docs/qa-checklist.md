# QA Checklist

## Automated Checks

- [ ] `npm test` passes
- [ ] `npm run build` passes
- [ ] `npm run build:onestore` passes
- [ ] `npm run ait:build` passes and creates `flip-master.ait`
- [ ] `.ait` unpacked size is under the current Apps in Toss limit
- [ ] `.\scripts\start-dev.ps1` serves `http://127.0.0.1:5173/`
- [ ] `git status` works in the expected repository or worktree

## Mobile Gameplay

- [ ] Ready, gameplay, game-over, and leaderboard-enabled views do not overlap in portrait mobile viewport
- [ ] Pinch zoom is disabled
- [ ] 1 o'clock handle snap launches food naturally
- [ ] 11 o'clock handle snap launches food naturally
- [ ] Reversed-J / U-shaped snap does not catch unpleasantly on the pan lip
- [ ] Touching the pan body or empty area does not control the pan
- [ ] Weak input reacts weakly, and strong input can fail by flying out
- [ ] 180 degrees feels easy, 360 degrees feels normal, and 540 degrees feels challenging
- [ ] Perfect, Great, Good, Landed, and Fail feedback colors are visually distinct
- [ ] Perfect and combo particle effects are visible but not distracting
- [ ] Landing shake gets stronger for better judgements
- [ ] Restart resets score, combo, timer, and order

## Leaderboard

- [ ] Ready screen opens the leaderboard
- [ ] Game-over screen opens the leaderboard
- [ ] Game-over screen shows `리더보드 등록`
- [ ] Score is not submitted automatically when the game ends
- [ ] Default daily leaderboard submission limit is 3
- [ ] Submitting 3 times blocks the 4th submission
- [ ] Local fallback leaderboard stores and sorts scores descending
- [ ] SDK-free local environment handles leaderboard submission fallback without breaking gameplay

## ONE Store Target

- [ ] `npm run build:onestore` creates a build with `VITE_APP_TARGET=onestore`
- [ ] Ready screen does not show a leaderboard button
- [ ] Game-over screen does not show leaderboard registration, leaderboard navigation, or submission quota
- [ ] Game-over screen still shows final score, high score, and restart
- [ ] Android sync uses the ONE store web target before packaging

## Platform Readiness

- [ ] `granite.config.ts` app name matches `flip-master`
- [ ] Pull-to-refresh, overscroll, and iOS back/forward gestures do not interfere with gameplay
- [ ] Safe-area devices do not clip the top HUD, playfield, game-over controls, or leaderboard modal
- [ ] Debug panel is not visible
- [ ] Framework default close button does not overlap the top HUD
- [ ] Blocked localStorage still allows the game-over screen to render
- [ ] `src/integrations/leaderboard.ts` remains the score submission adapter boundary
- [ ] `src/integrations/feedback.ts` remains the sound/haptic adapter boundary
- [ ] The app has no ads, payment, login, leaderboard, or unnecessary external network dependency in the ONE store review build
- [ ] ONE store and Apps in Toss integrations can be attached by changing adapters without changing core gameplay
