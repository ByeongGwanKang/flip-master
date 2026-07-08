import { useCallback, useEffect, useRef, useState, type CSSProperties, type PointerEvent } from 'react';
import { LEADERBOARD_ENABLED } from './config/appTarget';
import { GAME_SECONDS, HANDLE_END, HANDLE_START, PAN_HOME_BOTTOM_OFFSET, PAN_SURFACE_Y } from './game/constants';
import { calculateGestureBonus, calculatePanHomeX, clamp, clampPanX, createRoundOrder, pushGestureSample, resetBodies } from './game/physics';
import { calculateScoreDelta, getLandingShakeLevel, makeRoundResult } from './game/scoring';
import type { DebugInfo as RoundSnapshot, FoodBody, GamePhase, GripState, Judgement, Order, PanBody, RoundResult } from './game/types';
import { closeAppView, disableNativeBackGestures, subscribeNativeExitIntent } from './integrations/appLifecycle';
import { isSoundEnabled, pauseAllSounds, playFeedback, playUiSound, setSoundEnabled, triggerHaptic } from './integrations/feedback';
import {
  getLeaderboardQuota,
  openLeaderboardView,
  readHighScore,
  readLeaderboardEntries,
  submitScore,
  updateHighScore,
  type LeaderboardEntry,
  type LeaderboardQuota,
} from './integrations/leaderboard';
import { readSafeAreaInsets, subscribeSafeAreaInsets } from './integrations/safeArea';

type FeedbackCue = {
  id: number;
  result: Judgement;
  scoreDelta: number;
  nextCombo: number;
  reason: string;
  shakeLevel: number;
};

type ParticleCue = {
  id: number;
  result: Exclude<Judgement, '-' | 'Landed' | 'Fail'> | 'Combo';
  x: number;
  y: number;
  size: number;
  delay: number;
  duration: number;
};

function createParticles(result: Judgement, nextCombo: number) {
  const particles: ParticleCue[] = [];
  const now = Date.now();
  const judgementCount = result === 'Perfect' ? 18 : result === 'Great' ? 10 : result === 'Good' ? 6 : 0;
  const particleResult = result === 'Perfect' || result === 'Great' || result === 'Good' ? result : null;
  const comboCount = nextCombo > 1 ? Math.min(10, 3 + nextCombo) : 0;

  for (let index = 0; particleResult && index < judgementCount; index += 1) {
    const angle = (Math.PI * 2 * index) / judgementCount;
    particles.push({
      id: now + index,
      result: particleResult,
      x: Math.cos(angle) * (46 + (index % 3) * 14),
      y: Math.sin(angle) * (30 + (index % 4) * 10) - 18,
      size: 5 + (index % 4),
      delay: index * 14,
      duration: 700 + (index % 4) * 70,
    });
  }

  for (let index = 0; index < comboCount; index += 1) {
    particles.push({
      id: now + 100 + index,
      result: 'Combo',
      x: -48 + index * (96 / Math.max(1, comboCount - 1)),
      y: -36 - (index % 2) * 14,
      size: 4 + (index % 3),
      delay: 90 + index * 20,
      duration: 650,
    });
  }

  return particles;
}

function drawFood(
  context: CanvasRenderingContext2D,
  order: Order,
  x: number,
  y: number,
  rotation: number,
  scale = 1,
) {
  context.save();
  context.translate(x, y);
  context.rotate((rotation * Math.PI) / 180);
  context.scale(scale, scale);
  context.shadowColor = 'rgba(0, 0, 0, 0.24)';
  context.shadowBlur = 16;
  context.shadowOffsetY = 8;

  if (order.food.id === 'egg') {
    context.fillStyle = order.food.color;
    context.beginPath();
    context.ellipse(0, 0, 44, 32, -0.18, 0, Math.PI * 2);
    context.fill();
    context.fillStyle = order.food.accent;
    context.beginPath();
    context.arc(6, 1, 14, 0, Math.PI * 2);
    context.fill();
  } else if (order.food.id === 'pancake') {
    context.fillStyle = order.food.color;
    context.beginPath();
    context.ellipse(0, 0, 48, 34, 0.08, 0, Math.PI * 2);
    context.fill();
    context.fillStyle = order.food.accent;
    context.fillRect(-17, -10, 22, 12);
  } else {
    context.fillStyle = order.food.color;
    context.beginPath();
    context.ellipse(0, 0, 50, 31, 0.2, 0, Math.PI * 2);
    context.fill();
    context.fillStyle = order.food.accent;
    for (let index = 0; index < 5; index += 1) {
      context.beginPath();
      context.arc(-30 + index * 15, index % 2 === 0 ? -7 : 8, 4, 0, Math.PI * 2);
      context.fill();
    }
  }

  context.restore();
}

function drawPan(context: CanvasRenderingContext2D, pan: PanBody, width: number, height: number) {
  context.save();
  context.translate(pan.x, pan.y);
  context.rotate((pan.tilt * Math.PI) / 180);
  context.lineCap = 'round';
  context.strokeStyle = '#475569';
  context.lineWidth = 18;
  context.beginPath();
  context.moveTo(HANDLE_START.x, HANDLE_START.y);
  context.lineTo(HANDLE_END.x, HANDLE_END.y);
  context.stroke();

  context.fillStyle = pan.grip === 'handle' ? '#fbbf24' : '#cbd5e1';
  context.beginPath();
  context.arc(HANDLE_END.x, HANDLE_END.y, 13, 0, Math.PI * 2);
  context.fill();

  const gradient = context.createRadialGradient(0, -8, 18, 0, 0, 86);
  gradient.addColorStop(0, '#475569');
  gradient.addColorStop(1, '#111827');
  context.fillStyle = gradient;
  context.beginPath();
  context.ellipse(0, 0, 88, 32, 0, 0, Math.PI * 2);
  context.fill();

  context.strokeStyle = '#94a3b8';
  context.lineWidth = 4;
  context.beginPath();
  context.ellipse(0, -2, 74, 22, 0, 0, Math.PI * 2);
  context.stroke();

  context.restore();

  context.fillStyle = 'rgba(15, 23, 42, 0.08)';
  context.beginPath();
  context.ellipse(width / 2, height - 42, 118, 16, 0, 0, Math.PI * 2);
  context.fill();
}

function buildRoundSnapshot(pan: PanBody, food: FoodBody, result: Judgement, reason: string): RoundSnapshot {
  return {
    panVX: pan.vx,
    panVY: pan.vy,
    panAccelY: pan.accelY,
    panTilt: pan.tilt,
    foodVX: food.vx,
    foodVY: food.vy,
    foodOffset: food.offset,
    contactSlip: food.offsetVelocity,
    angularVelocity: food.angularVelocity,
    launchImpulse: Math.max(0, -pan.vy + Math.max(0, -pan.accelY) * 0.018),
    rotation: food.rotation,
    state: food.state,
    grip: pan.grip,
    result,
    reason,
  };
}

function formatSubmittedAt(value: string) {
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) {
    return '';
  }
  return `${date.getMonth() + 1}.${date.getDate()} ${String(date.getHours()).padStart(2, '0')}:${String(
    date.getMinutes(),
  ).padStart(2, '0')}`;
}

function GameCanvas({
  order,
  phase,
  onRoundEnd,
}: {
  order: Order;
  phase: GamePhase;
  onRoundEnd: (result: RoundResult) => void;
}) {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const panRef = useRef<PanBody | null>(null);
  const foodRef = useRef<FoodBody | null>(null);
  const lastFrameRef = useRef(0);
  const latestOrderRef = useRef(order);
  const latestPhaseRef = useRef(phase);
  const settledRef = useRef(false);

  const resetRoundBodies = useCallback(() => {
    const canvas = canvasRef.current;
    if (!canvas) {
      return;
    }
    const rect = canvas.getBoundingClientRect();
    const { pan, food } = resetBodies(rect.width, rect.height);
    panRef.current = pan;
    foodRef.current = food;
    settledRef.current = false;
  }, []);

  useEffect(() => {
    latestOrderRef.current = order;
    resetRoundBodies();
  }, [order, resetRoundBodies]);

  useEffect(() => {
    latestPhaseRef.current = phase;
    if (phase === 'playing') {
      resetRoundBodies();
    }
  }, [phase, resetRoundBodies]);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) {
      return;
    }

    const context = canvas.getContext('2d');
    if (!context) {
      return;
    }

    const resize = () => {
      const rect = canvas.getBoundingClientRect();
      const ratio = window.devicePixelRatio || 1;
      canvas.width = Math.round(rect.width * ratio);
      canvas.height = Math.round(rect.height * ratio);
      context.setTransform(ratio, 0, 0, ratio, 0, 0);
      if (!panRef.current || !foodRef.current) {
        const { pan, food } = resetBodies(rect.width, rect.height);
        panRef.current = pan;
        foodRef.current = food;
      }
    };

    resize();
    window.addEventListener('resize', resize);

    let frame = 0;

    const settleRound = (result: RoundResult) => {
      if (settledRef.current) {
        return;
      }
      settledRef.current = true;
      window.setTimeout(() => onRoundEnd(result), 280);
    };

    const render = (now: number) => {
      const rect = canvas.getBoundingClientRect();
      const width = rect.width;
      const height = rect.height;
      const pan = panRef.current;
      const food = foodRef.current;
      const orderForFrame = latestOrderRef.current;

      if (!pan || !food) {
        frame = window.requestAnimationFrame(render);
        return;
      }

      const previousTime = lastFrameRef.current || now;
      const dt = clamp((now - previousTime) / 1000, 1 / 120, 1 / 30);
      lastFrameRef.current = now;

      const homeX = calculatePanHomeX(width);
      const homeY = height - PAN_HOME_BOTTOM_OFFSET;
      if (!pan.holding) {
        pan.targetX = homeX;
        pan.targetY = homeY;
      } else {
        const tiltRadians = (pan.tilt * Math.PI) / 180;
        const gripWorldX = pan.gripLocalX * Math.cos(tiltRadians) - pan.gripLocalY * Math.sin(tiltRadians);
        const gripWorldY = pan.gripLocalX * Math.sin(tiltRadians) + pan.gripLocalY * Math.cos(tiltRadians);
        pan.targetX = pan.pointerX - gripWorldX;
        pan.targetY = pan.pointerY - gripWorldY;
      }

      const previousPanX = pan.x;
      const previousPanY = pan.y;

      // The pointer controls the pan as a springy body. The food only receives
      // velocity, acceleration, and tilt transmitted through the pan.
      const follow = pan.holding ? 28 : 12;
      pan.x += (pan.targetX - pan.x) * clamp(follow * dt, 0, 1);
      pan.y += (pan.targetY - pan.y) * clamp(follow * dt, 0, 1);
      pan.x = clampPanX(width, pan.x);
      pan.y = clamp(pan.y, height * 0.48, height - 52);
      pan.vx = (pan.x - previousPanX) / dt;
      pan.vy = (pan.y - previousPanY) / dt;
      pan.accelY = (pan.vy - pan.previousVy) / dt;
      pan.previousVy = pan.vy;
      pan.tilt = clamp(pan.vx * 0.028 + (pan.targetY - pan.y) * 0.06 + food.offset * 0.035, -28, 28);

      if (latestPhaseRef.current === 'playing') {
        if (food.state === 'onPan') {
          const panTiltRadians = (pan.tilt * Math.PI) / 180;
          const downhillSlip = pan.tilt * 24;
          const inertiaSlip = -pan.vx * 0.42;
          const snapSlip = Math.max(0, -pan.accelY) * 0.014;
          const returnForce = -food.offset * 10;
          food.offsetVelocity += (downhillSlip + inertiaSlip + snapSlip + returnForce) * dt;
          food.offsetVelocity *= Math.pow(0.82, dt * 60);
          food.offset = clamp(food.offset + food.offsetVelocity * dt, -62, 78);

          // Contact looseness prevents the food from feeling glued to the pan
          // while still letting weak motions keep it mostly seated.
          const contactLooseness = clamp(Math.abs(food.offsetVelocity) / 280 + Math.max(0, -pan.accelY) / 36000, 0, 1);
          const surfaceX = pan.x + food.offset * Math.cos(panTiltRadians) - PAN_SURFACE_Y * Math.sin(panTiltRadians);
          const surfaceY = pan.y + food.offset * Math.sin(panTiltRadians) + PAN_SURFACE_Y * Math.cos(panTiltRadians);
          const followContact = 18 - contactLooseness * 10;
          food.x += (surfaceX - food.x) * clamp(followContact * dt, 0, 1);
          food.y += (surfaceY - contactLooseness * 12 - food.y) * clamp(followContact * dt, 0, 1);
          food.vx = pan.vx + food.offsetVelocity * Math.cos(panTiltRadians);
          food.vy = pan.vy + food.offsetVelocity * Math.sin(panTiltRadians);
          food.rotation += (pan.tilt * 1.25 + food.offset * 0.18 - food.rotation) * clamp(10 * dt, 0, 1);
          food.angularVelocity = food.offsetVelocity * 0.32 + pan.vx * 0.06;

          const absoluteSlip = Math.abs(food.offsetVelocity);
          const absoluteOffset = Math.abs(food.offset);
          const upwardImpulse =
            -pan.vy + Math.max(0, -pan.accelY) * 0.018 + absoluteSlip * 0.72 + pan.gestureBonus;
          const lipAssist = absoluteOffset > 24 ? 120 : 0;
          const launchReady = pan.holding && upwardImpulse + lipAssist > 460;

          if (launchReady) {
            // Launch velocity is inherited from pan movement. Food multipliers
            // make egg lively, pancake neutral, and kimchi-jeon heavier.
            food.state = 'airborne';
            food.airTime = 0;
            const rimDirection = food.offset >= 0 ? 1 : -1;
            const rimAssistStrength = clamp(absoluteOffset / 78, 0, 1);
            const snapDirection = Math.sign(food.offsetVelocity || pan.vx || rimDirection);
            const assistDirection = rimAssistStrength > 0.2 ? rimDirection : snapDirection || 1;
            food.x += rimDirection * rimAssistStrength * 10;
            food.y = Math.min(food.y, surfaceY - 28 - rimAssistStrength * 12);
            food.vx =
              pan.vx * 0.16 +
              food.offsetVelocity * 0.36 +
              pan.tilt * 2.8 +
              assistDirection * (rimAssistStrength * 86 + pan.gestureBonus * 0.16);
            food.vy =
              (pan.vy * 0.28 - upwardImpulse * 0.38 - 230 - rimAssistStrength * 90) *
              orderForFrame.food.liftMultiplier;
            food.angularVelocity = clamp(
              (upwardImpulse * 0.48 + absoluteSlip * 0.5 + Math.abs(pan.tilt) * 12 + pan.gestureBonus * 0.36) *
                orderForFrame.food.spinMultiplier,
              -980,
              980,
            );
          }
        } else if (food.state === 'airborne') {
          food.airTime += dt;
          food.vy += 1420 * dt;
          food.x += food.vx * dt;
          food.y += food.vy * dt;
          food.rotation += food.angularVelocity * dt;
          food.angularVelocity *= 0.998;

          // A short launch grace keeps the pan lip from clipping the food during
          // the first frames of a satisfying snap.
          const launchGraceActive = food.airTime < 0.18;
          if (launchGraceActive) {
            const clearanceY = pan.y + PAN_SURFACE_Y - 24;
            food.y = Math.min(food.y, clearanceY);
          }

          const landingY = pan.y - 45;
          const closeToPan = Math.abs(food.x - pan.x) < 86 && Math.abs(food.y - landingY) < 34;
          const falling = food.vy > 0;
          const landingGateOpen = food.airTime > 0.22;

          if (landingGateOpen && falling && closeToPan) {
            food.state = 'landed';
            food.x = pan.x;
            food.y = landingY;
            food.vx = 0;
            food.vy = 0;
            food.airTime = 0;
            food.angularVelocity = 0;
            const result = makeRoundResult(orderForFrame, buildRoundSnapshot(pan, food, '-', '착지 성공'), true, '착지 성공');
            settleRound(result);
          } else if (food.y > height + 54 || food.x < -70 || food.x > width + 70) {
            food.state = 'failed';
            food.airTime = 0;
            const result = makeRoundResult(
              orderForFrame,
              buildRoundSnapshot(pan, food, '-', '팬 밖으로 날아갔습니다.'),
              false,
              '팬 밖으로 날아갔습니다.',
            );
            settleRound(result);
          }
        }
      }

      context.clearRect(0, 0, width, height);

      const bgGradient = context.createLinearGradient(0, 0, 0, height);
      bgGradient.addColorStop(0, '#f8fafc');
      bgGradient.addColorStop(1, '#dbeafe');
      context.fillStyle = bgGradient;
      context.fillRect(0, 0, width, height);

      drawPan(context, pan, width, height);
      drawFood(context, orderForFrame, food.x, food.y, food.rotation, 1);

      context.fillStyle = 'rgba(15, 23, 42, 0.62)';
      context.font = '700 13px system-ui, sans-serif';
      context.textAlign = 'center';
      context.fillText('팬 손잡이를 잡고 움직이세요', width / 2, 24);

      if (latestPhaseRef.current !== 'playing') {
        context.fillStyle = 'rgba(15, 23, 42, 0.76)';
        context.fillRect(0, 0, width, height);
        context.fillStyle = '#ffffff';
        context.font = '700 20px system-ui, sans-serif';
        context.textAlign = 'center';
        context.fillText('팬 손잡이를 잡고 움직이세요', width / 2, height * 0.42);
      }

      frame = window.requestAnimationFrame(render);
    };

    frame = window.requestAnimationFrame(render);

    return () => {
      window.removeEventListener('resize', resize);
      window.cancelAnimationFrame(frame);
    };
  }, [onRoundEnd]);

  const readPoint = (event: PointerEvent<HTMLCanvasElement>) => {
    const rect = event.currentTarget.getBoundingClientRect();
    return {
      x: event.clientX - rect.left,
      y: event.clientY - rect.top,
    };
  };

  const toPanLocal = (pan: PanBody, point: { x: number; y: number }) => {
    const radians = (-pan.tilt * Math.PI) / 180;
    const dx = point.x - pan.x;
    const dy = point.y - pan.y;
    return {
      x: dx * Math.cos(radians) - dy * Math.sin(radians),
      y: dx * Math.sin(radians) + dy * Math.cos(radians),
    };
  };

  const detectGrip = (pan: PanBody, point: { x: number; y: number }): { grip: GripState; local: { x: number; y: number } } => {
    const local = toPanLocal(pan, point);
    const handleDx = HANDLE_END.x - HANDLE_START.x;
    const handleDy = HANDLE_END.y - HANDLE_START.y;
    const handleLengthSquared = handleDx * handleDx + handleDy * handleDy;
    const t = clamp(
      ((local.x - HANDLE_START.x) * handleDx + (local.y - HANDLE_START.y) * handleDy) / handleLengthSquared,
      0,
      1,
    );
    const closestX = HANDLE_START.x + handleDx * t;
    const closestY = HANDLE_START.y + handleDy * t;
    const handleDistance = Math.hypot(local.x - closestX, local.y - closestY);
    const bodyHit = (local.x * local.x) / (94 * 94) + (local.y * local.y) / (42 * 42) <= 1.3;

    if (handleDistance <= 34 && t > 0.08) {
      return { grip: 'handle', local };
    }
    if (bodyHit) {
      return { grip: 'body', local };
    }
    return { grip: 'miss', local };
  };

  const handlePointerDown = (event: PointerEvent<HTMLCanvasElement>) => {
    if (phase !== 'playing') {
      return;
    }
    event.preventDefault();
    const pan = panRef.current;
    if (!pan) {
      return;
    }
    const point = readPoint(event);
    const grip = detectGrip(pan, point);
    pan.grip = grip.grip;

    if (grip.grip !== 'handle') {
      return;
    }

    event.currentTarget.setPointerCapture(event.pointerId);
    pan.holding = true;
    pan.pointerX = point.x;
    pan.pointerY = point.y;
    pan.gripLocalX = grip.local.x;
    pan.gripLocalY = grip.local.y;
    pan.samples = [];
    pan.gestureBonus = 0;
    pushGestureSample(pan, point);
  };

  const handlePointerMove = (event: PointerEvent<HTMLCanvasElement>) => {
    const pan = panRef.current;
    if (phase !== 'playing' || !pan?.holding) {
      return;
    }
    event.preventDefault();
    const point = readPoint(event);
    pan.pointerX = point.x;
    pan.pointerY = point.y;
    pushGestureSample(pan, point);
    pan.gestureBonus = calculateGestureBonus(pan.samples);
  };

  const stopHolding = (event: PointerEvent<HTMLCanvasElement>) => {
    const pan = panRef.current;
    if (pan) {
      pan.holding = false;
      pan.grip = 'miss';
      pan.samples = [];
      pan.gestureBonus = 0;
    }
    if (event.currentTarget.hasPointerCapture(event.pointerId)) {
      event.currentTarget.releasePointerCapture(event.pointerId);
    }
  };

  return (
    <canvas
      ref={canvasRef}
      className="game-canvas"
      aria-label="프라이팬 음식 뒤집기 게임 영역"
      onPointerDown={handlePointerDown}
      onPointerMove={handlePointerMove}
      onPointerUp={stopHolding}
      onPointerCancel={stopHolding}
    />
  );
}

export default function App() {
  const scoreSubmittedRef = useRef(false);
  const scoreSubmittingRef = useRef(false);
  const [phase, setPhase] = useState<GamePhase>('ready');
  const [score, setScore] = useState(0);
  const [combo, setCombo] = useState(0);
  const [timeLeft, setTimeLeft] = useState(GAME_SECONDS);
  const [roundCount, setRoundCount] = useState(0);
  const [order, setOrder] = useState<Order>(() => createRoundOrder(0));
  const [feedback, setFeedback] = useState<FeedbackCue | null>(null);
  const [particles, setParticles] = useState<ParticleCue[]>([]);
  const [highScore, setHighScore] = useState(() => readHighScore());
  const [leaderboardOpen, setLeaderboardOpen] = useState(false);
  const [leaderboardEntries, setLeaderboardEntries] = useState<LeaderboardEntry[]>(() => readLeaderboardEntries());
  const [quota, setQuota] = useState<LeaderboardQuota>(() => getLeaderboardQuota());
  const [submitMessage, setSubmitMessage] = useState('');
  const [isSubmittingScore, setIsSubmittingScore] = useState(false);
  const [scoreSubmittedThisGame, setScoreSubmittedThisGame] = useState(false);
  const [safeAreaInsets, setSafeAreaInsets] = useState(() => readSafeAreaInsets());
  const [soundOn, setSoundOn] = useState(() => isSoundEnabled());
  const [exitConfirmOpen, setExitConfirmOpen] = useState(false);

  const refreshLeaderboard = useCallback(() => {
    setLeaderboardEntries(readLeaderboardEntries());
    setQuota(getLeaderboardQuota());
  }, []);

  const openLeaderboard = useCallback(async () => {
    if (!LEADERBOARD_ENABLED) {
      return;
    }
    playUiSound('button');
    refreshLeaderboard();
    const result = await openLeaderboardView();
    if (result.fallback) {
      setLeaderboardOpen(true);
    }
  }, [refreshLeaderboard]);

  const toggleSound = useCallback(() => {
    const nextSoundOn = !soundOn;
    setSoundEnabled(nextSoundOn);
    setSoundOn(nextSoundOn);

    if (nextSoundOn) {
      playUiSound('button');
    }
  }, [soundOn]);

  const requestExitConfirmation = useCallback(() => {
    pauseAllSounds();
    setLeaderboardOpen(false);
    setExitConfirmOpen(true);
  }, []);

  const cancelExit = useCallback(() => {
    setExitConfirmOpen(false);
    playUiSound('button');
  }, []);

  const confirmExit = useCallback(async () => {
    pauseAllSounds();
    const closed = await closeAppView();

    if (!closed) {
      setExitConfirmOpen(false);
    }
  }, []);

  useEffect(() => subscribeSafeAreaInsets(setSafeAreaInsets), []);

  useEffect(() => {
    void disableNativeBackGestures();
    return subscribeNativeExitIntent(requestExitConfirmation);
  }, [requestExitConfirmation]);

  useEffect(() => {
    const pauseForBackground = () => pauseAllSounds();
    const handleVisibilityChange = () => {
      if (document.visibilityState === 'hidden') {
        pauseAllSounds();
      }
    };

    document.addEventListener('visibilitychange', handleVisibilityChange);
    window.addEventListener('blur', pauseForBackground);
    window.addEventListener('pagehide', pauseForBackground);

    return () => {
      document.removeEventListener('visibilitychange', handleVisibilityChange);
      window.removeEventListener('blur', pauseForBackground);
      window.removeEventListener('pagehide', pauseForBackground);
    };
  }, []);

  const startGame = useCallback(() => {
    playUiSound('start');
    setScore(0);
    setCombo(0);
    setRoundCount(0);
    setTimeLeft(GAME_SECONDS);
    setFeedback(null);
    setParticles([]);
    setSubmitMessage('');
    setScoreSubmittedThisGame(false);
    scoreSubmittedRef.current = false;
    scoreSubmittingRef.current = false;
    setOrder(createRoundOrder(0));
    setPhase('playing');
  }, []);

  const finishGame = useCallback(
    (finalScore: number) => {
      playUiSound('gameOver');
      setPhase('gameOver');
      setHighScore(updateHighScore(finalScore));
      if (LEADERBOARD_ENABLED) {
        refreshLeaderboard();
      }
    },
    [refreshLeaderboard],
  );

  useEffect(() => {
    if (phase !== 'playing') {
      return;
    }

    const timer = window.setInterval(() => {
      setTimeLeft((current) => {
        if (current <= 1) {
          window.clearInterval(timer);
          setScore((latestScore) => {
            finishGame(latestScore);
            return latestScore;
          });
          return 0;
        }
        return current - 1;
      });
    }, 1000);

    return () => window.clearInterval(timer);
  }, [finishGame, phase]);

  useEffect(() => {
    if (!feedback) {
      return;
    }

    const timer = window.setTimeout(() => setFeedback(null), 900);
    return () => window.clearTimeout(timer);
  }, [feedback]);

  useEffect(() => {
    if (particles.length === 0) {
      return;
    }

    const timer = window.setTimeout(() => setParticles([]), 1000);
    return () => window.clearTimeout(timer);
  }, [particles]);

  const handleRoundEnd = useCallback(
    (result: RoundResult) => {
      if (phase !== 'playing') {
        return;
      }

      const scoreOutcome = calculateScoreDelta(result, combo);
      if (result.result !== '-') {
        playFeedback(result.result);
      }
      if (scoreOutcome.nextCombo > 1) {
        playUiSound('combo');
      }
      triggerHaptic(result.success ? 'success' : 'warning');
      setScore((current) => current + scoreOutcome.scoreDelta);
      setCombo(scoreOutcome.nextCombo);
      setFeedback({
        id: Date.now(),
        result: result.result,
        scoreDelta: scoreOutcome.scoreDelta,
        nextCombo: scoreOutcome.nextCombo,
        reason: result.reason,
        shakeLevel: getLandingShakeLevel(result.result),
      });
      setParticles(createParticles(result.result, scoreOutcome.nextCombo));

      setRoundCount((current) => {
        const next = current + 1;
        setOrder(createRoundOrder(next));
        return next;
      });
    },
    [combo, phase],
  );

  const handleSubmitScore = useCallback(async () => {
    if (!LEADERBOARD_ENABLED || scoreSubmittedRef.current || scoreSubmittingRef.current) {
      return;
    }
    scoreSubmittingRef.current = true;
    playUiSound('button');
    setIsSubmittingScore(true);
    setSubmitMessage('');
    try {
      const result = await submitScore(score);
      setLeaderboardEntries(result.entries);
      setQuota(result.quota);
      setSubmitMessage(result.ok ? '리더보드에 등록했어요.' : result.reason ?? '리더보드에 등록하지 못했어요.');
      if (result.ok) {
        scoreSubmittedRef.current = true;
        setScoreSubmittedThisGame(true);
      }
    } finally {
      scoreSubmittingRef.current = false;
      setIsSubmittingScore(false);
    }
  }, [score]);

  return (
    <main className="app-shell">
      <section
        className="phone-frame"
        style={
          {
            '--ait-safe-area-top': `${safeAreaInsets.top}px`,
            '--ait-safe-area-right': `${safeAreaInsets.right}px`,
            '--ait-safe-area-bottom': `${safeAreaInsets.bottom}px`,
            '--ait-safe-area-left': `${safeAreaInsets.left}px`,
          } as CSSProperties
        }
      >
        <header className="hud">
          <div className="order-main">
            <strong>{order.food.label}</strong>
            <span className="order-angle">{order.targetAngle}°</span>
          </div>
          <div className="order-meta" aria-label="주문 상세">
            <span>{order.food.weight}</span>
            <span>회전 배율 {order.food.spinMultiplier}</span>
          </div>
        </header>

        <section className={`playfield ${feedback?.shakeLevel ? `shake-level-${feedback.shakeLevel}` : ''}`}>
          <div className="floating-hud" aria-label="게임 상태">
            <div className="floating-score">
              <span>점수</span>
              <strong>{score.toLocaleString()}</strong>
            </div>
            <div className={combo > 1 ? 'floating-chip combo-hot' : 'floating-chip'}>
              <span>콤보</span>
              <strong>{combo}</strong>
            </div>
            <div className="floating-chip">
              <span>시간</span>
              <strong>{timeLeft}s</strong>
            </div>
          </div>
          <GameCanvas order={order} phase={phase} onRoundEnd={handleRoundEnd} />
          {phase === 'ready' && (
            <div className="start-overlay">
              <button className="primary-action" onClick={startGame}>
                시작하기
              </button>
              {LEADERBOARD_ENABLED && (
                <button className="secondary-action" onClick={openLeaderboard}>
                  리더보드
                </button>
              )}
              <button className="sound-setting-action" type="button" aria-pressed={!soundOn} onClick={toggleSound}>
                {soundOn ? '사운드 ON' : '사운드 OFF'}
              </button>
            </div>
          )}
          {particles.length > 0 && (
            <div className="particle-layer" aria-hidden="true">
              {particles.map((particle) => (
                <span
                  key={particle.id}
                  className={`particle particle-${particle.result.toLowerCase()}`}
                  style={
                    {
                      '--particle-x': `${particle.x}px`,
                      '--particle-y': `${particle.y}px`,
                      '--particle-size': `${particle.size}px`,
                      '--particle-delay': `${particle.delay}ms`,
                      '--particle-duration': `${particle.duration}ms`,
                    } as CSSProperties
                  }
                />
              ))}
            </div>
          )}
          {feedback && phase === 'playing' && (
            <div key={feedback.id} className={`feedback-pop feedback-${feedback.result.toLowerCase()}`}>
              <strong>{feedback.result}</strong>
              <span>{feedback.scoreDelta > 0 ? `+${feedback.scoreDelta}` : feedback.reason}</span>
              {feedback.nextCombo > 1 && <em>{feedback.nextCombo} combo</em>}
            </div>
          )}
          {phase === 'gameOver' && (
            <div className="result-overlay">
              <span>게임 종료</span>
              <strong>{score.toLocaleString()}점</strong>
              <p>최고 점수 {highScore.toLocaleString()}점</p>
              {LEADERBOARD_ENABLED && <div className="quota-pill">오늘 등록 {quota.remaining}/{quota.limit}회</div>}
              {submitMessage && <small>{submitMessage}</small>}
              <div className="result-actions">
                {LEADERBOARD_ENABLED && (
                  <>
                    <button
                      className="primary-action"
                      onClick={handleSubmitScore}
                      disabled={isSubmittingScore || scoreSubmittedThisGame || quota.remaining <= 0}
                    >
                      {isSubmittingScore ? '등록 중' : scoreSubmittedThisGame ? '등록 완료' : '리더보드 등록'}
                    </button>
                    <button className="secondary-action" onClick={openLeaderboard}>
                      리더보드
                    </button>
                  </>
                )}
                <button className="ghost-action" onClick={startGame}>
                  다시 하기
                </button>
                <button className="sound-setting-action" type="button" aria-pressed={!soundOn} onClick={toggleSound}>
                  {soundOn ? '사운드 ON' : '사운드 OFF'}
                </button>
              </div>
            </div>
          )}
        </section>

        {LEADERBOARD_ENABLED && leaderboardOpen && (
          <section className="modal-backdrop" aria-label="리더보드 창">
            <div className="leaderboard-modal">
              <div className="modal-header">
                <div>
                  <span>Leaderboard</span>
                  <strong>리더보드</strong>
                </div>
                <button className="icon-button" aria-label="리더보드 닫기" onClick={() => setLeaderboardOpen(false)}>
                  ×
                </button>
              </div>
              <div className="quota-row">
                <span>오늘 등록 가능</span>
                <strong>
                  {quota.remaining}/{quota.limit}회
                </strong>
              </div>
              <div className="leaderboard-list">
                {leaderboardEntries.length === 0 ? (
                  <p className="empty-leaderboard">아직 등록된 점수가 없어요.</p>
                ) : (
                  leaderboardEntries.map((entry, index) => (
                    <div className="leaderboard-item" key={entry.id}>
                      <span className="rank">{index + 1}</span>
                      <strong>{entry.score.toLocaleString()}점</strong>
                      <em>{formatSubmittedAt(entry.submittedAt)}</em>
                    </div>
                  ))
                )}
              </div>
              <button className="secondary-action wide-action" onClick={() => setLeaderboardOpen(false)}>
                닫기
              </button>
            </div>
          </section>
        )}

        {exitConfirmOpen && (
          <section className="modal-backdrop" aria-label="종료 확인">
            <div className="confirm-modal" role="dialog" aria-modal="true" aria-labelledby="exit-confirm-title">
              <strong id="exit-confirm-title">Flip Master를 종료할까요?</strong>
              <p>진행 중인 게임은 저장되지 않아요.</p>
              <div className="confirm-actions">
                <button className="secondary-action" type="button" onClick={cancelExit}>
                  닫기
                </button>
                <button className="danger-action" type="button" onClick={confirmExit}>
                  종료하기
                </button>
              </div>
            </div>
          </section>
        )}
      </section>
    </main>
  );
}

// TODO: Tune pan spring, launch thresholds, and food multipliers with real mobile playtests.
