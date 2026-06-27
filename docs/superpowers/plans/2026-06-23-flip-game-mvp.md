# Flip Game MVP Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Build a runnable mobile-first React + Vite Canvas MVP for a frying-pan food flip score game.

**Architecture:** Create a fresh Vite app in the current empty workspace. React manages game state and screens, while Canvas 2D handles touch input, simple direct-calculation motion, rendering, and debug telemetry.

**Tech Stack:** React, TypeScript, Vite, Canvas 2D, localStorage.

---

### Task 1: Project Scaffold

**Files:**
- Create: `package.json`
- Create: `index.html`
- Create: `tsconfig.json`
- Create: `tsconfig.node.json`
- Create: `vite.config.ts`
- Create: `.gitignore`

- [ ] Create the Vite React TypeScript project files with only `@vitejs/plugin-react`, `vite`, `typescript`, `react`, and `react-dom`.
- [ ] Add scripts for `npm run dev`, `npm run build`, and `npm run preview`.

### Task 2: Game App

**Files:**
- Create: `src/main.tsx`
- Create: `src/App.tsx`
- Create: `src/App.css`

- [ ] Implement the timer, score, combo, onboarding-biased order generation, game-over screen, high-score localStorage, and `submitScore(score)` stub.
- [ ] Implement Canvas pointer input that grips the pan handle and transmits U-shaped snap force through the pan.
- [ ] Implement simple no-engine trajectory and rotation calculations.
- [ ] Implement landing and angle judgement scoring rules: landing +100, Good +50, Great +100, Perfect +300.
- [ ] Add a development-only debug panel for tuning pan, food, rotation, and judgement values.
- [ ] Add TODO comments for post-MVP polish ideas.

### Task 3: Verification

**Files:**
- Verify: `package.json`
- Verify: `src/App.tsx`

- [ ] Run `npm install` if dependencies are not present.
- [ ] Run `npm run build` and confirm the production build succeeds.
- [ ] Start `npm run dev -- --host 127.0.0.1` and provide the local URL for mobile browser testing.
