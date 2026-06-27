# Flip Game MVP Design

Build a mobile-first React + Vite H5 casual game for Apps in Toss readiness, without SDK integration yet.

## Architecture

The MVP is a single-screen React app with a Canvas 2D playfield. React owns game state such as score, combo, timer, current order, high score, feedback cues, and game-over flow. Canvas owns pointer input, frame animation, food rendering, pan-transmitted motion, and round-level debug values.

## Gameplay

Each round randomly selects one food and one target rotation from 180, 360, and 540 degrees, with the first rounds biased toward 180 and 360. The player grips the pan handle and makes a U-shaped snap; force is transmitted through the pan to the food. Weak or overpowered snaps can fail. Successful landings award 100 points plus angle accuracy bonuses: Perfect +300, Great +100, Good +50.

## UI

The app targets mobile portrait screens. The top order bar shows food name, target angle, weight, and spin multiplier. Score, combo, and remaining time appear as a translucent floating HUD over the playfield. The lower area shows a frying pan and the animated food object. A debug panel is available in development builds for MVP tuning and hidden from production builds by default.

## Persistence and SDK Stub

High score is stored in localStorage. A `submitScore(score)` function is provided as an Apps in Toss leaderboard integration stub and currently falls back to console logging. `playFeedback(kind)` and `triggerHaptic(kind)` are also provided as SDK-ready feedback stubs.
