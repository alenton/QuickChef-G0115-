/**
 * QuickChef(G0115) — Centralized Game State Store
 * Holds authoritative HUD, chef designation, progression, entity references, and phase state.
 */

import {
  MASTER_CHEF_TITLE,
  SOUS_CHEF_LEVEL_THRESHOLD,
  clampLevel,
  formatChefDesignation,
  sanitizeChefName,
} from './storage.js';

export const GAME_PHASES = Object.freeze({
  WELCOME: 'WELCOME',
  LEVEL_SELECT: 'LEVEL_SELECT',
  INTRO: 'INTRO',
  PLAYING: 'PLAYING',
  PAUSED: 'PAUSED',
  LEVEL_COMPLETE: 'LEVEL_COMPLETE',
  GAME_OVER: 'GAME_OVER',
});

export function getChefDesignation(chefName, level = 1, masterChefEarned = false) {
  return formatChefDesignation(chefName, level, masterChefEarned);
}

export function getChefTierLabel(level = 1, masterChefEarned = false) {
  if (masterChefEarned) return MASTER_CHEF_TITLE;
  const lvl = clampLevel(level);
  return lvl >= SOUS_CHEF_LEVEL_THRESHOLD ? 'Levels 7-12' : 'Levels 1-6';
}

export const MAX_COMBO_MULTIPLIER = 5;

/**
 * Calculates base dish points, remaining-time speed bonus (patience + shift clock),
 * and consecutive combo multiplier for a matching order delivery.
 */
export function calculateServeScore({
  recipe,
  combo = 1,
  customer = null,
  levelTimer = 0,
  maxTimer = 90,
}) {
  const basePoints = Math.max(0, Math.round(recipe?.baseScore ?? 120));
  const patienceRatio = customer && customer.maxPatience > 0
    ? Math.max(0, Math.min(1, customer.patience / customer.maxPatience))
    : 0.5;
  const timerRatio = maxTimer > 0
    ? Math.max(0, Math.min(1, levelTimer / maxTimer))
    : 0;

  const speedBonus = Math.round(patienceRatio * 80 + timerRatio * 40);
  const multiplier = Math.max(1, Math.min(MAX_COMBO_MULTIPLIER, Math.floor(combo || 1)));
  const totalPoints = (basePoints + speedBonus) * multiplier;
  const nextCombo = Math.min(MAX_COMBO_MULTIPLIER, multiplier + 1);

  return {
    basePoints,
    speedBonus,
    multiplier,
    totalPoints,
    nextCombo,
  };
}

/**
 * Computes 1–3 star mastery rating for a completed shift based on
 * target score and remaining countdown margin.
 */
export function calculateShiftStars({
  score = 0,
  targetScore = 500,
  remainingTimer = 0,
  maxTimer = 90,
}) {
  const target = Math.max(1, targetScore || 500);
  const timeRatio = maxTimer > 0 ? Math.max(0, remainingTimer / maxTimer) : 0;
  if (score >= target || (score >= Math.round(target * 0.9) && timeRatio >= 0.15)) {
    return 3;
  }
  if (score >= Math.round(target * 0.72) || timeRatio >= 0.2) {
    return 2;
  }
  return 1;
}

export function createInitialState(savedProgress = {}) {
  const chefName = sanitizeChefName(savedProgress.chefName || '');
  const unlockedLevel = clampLevel(savedProgress.unlockedLevel || 1);
  const masterChefEarned = Boolean(savedProgress.masterChefEarned);
  const currentLevel = 1;

  return {
    // Core player & progression state
    chefName,
    chefTitle: getChefDesignation(chefName, unlockedLevel, masterChefEarned),
    currentLevel,
    unlockedLevel,
    masterChefEarned,
    highScores: { ...(savedProgress.highScores || {}) },
    bestStars: { ...(savedProgress.bestStars || {}) },
    muted: Boolean(savedProgress.muted),

    // Active shift / HUD metrics
    timer: 90,
    maxTimer: 90,
    score: 0,
    combo: 1,
    comboStreak: 0,
    maxCombo: 1,
    totalSpeedBonus: 0,
    ordersServed: 0,
    ordersTarget: 4,
    activeCustomers: [],
    gamePhase: GAME_PHASES.WELCOME,

    // Arena runtime entity collections
    player: null,
    stations: [],
    platedDishes: [],
    activeHazards: [],
    fxParticles: [],
    floatingTexts: [],

    // Subtle screen feedback (shake / flash)
    screenShakeTimer: 0,
    screenShakeDuration: 0.2,
    screenShakeMagnitude: 0,
    screenFlashTimer: 0,
    screenFlashDuration: 0.2,
    screenFlashAlpha: 0,
    screenFlashColor: '#ffffff',

    // Meta runtime diagnostics
    elapsedTime: 0,
    lastEndReason: '',
  };
}

export const gameState = createInitialState();

const listeners = new Set();

export function getState() {
  return gameState;
}

export function subscribe(listener) {
  if (typeof listener !== 'function') return () => {};
  listeners.add(listener);
  return () => listeners.delete(listener);
}

export function notifyStateChange(reason = 'update') {
  for (const listener of listeners) {
    listener(gameState, reason);
  }
}

export function setState(patch = {}, reason = 'patch') {
  Object.assign(gameState, patch);
  if (Object.prototype.hasOwnProperty.call(patch, 'chefName') && !patch.chefTitle) {
    gameState.chefName = sanitizeChefName(gameState.chefName);
    const tierLevel = gameState.gamePhase === GAME_PHASES.WELCOME
      ? gameState.unlockedLevel
      : gameState.currentLevel;
    gameState.chefTitle = getChefDesignation(
      gameState.chefName,
      tierLevel,
      gameState.masterChefEarned
    );
  }
  notifyStateChange(reason);
  return gameState;
}

export function setGamePhase(nextPhase, reason = 'phase') {
  if (!Object.values(GAME_PHASES).includes(nextPhase)) {
    throw new Error(`Invalid gamePhase: ${nextPhase}`);
  }
  gameState.gamePhase = nextPhase;
  notifyStateChange(reason);
  return gameState.gamePhase;
}

export function hydrateStateFromSave(savedProgress = {}) {
  gameState.chefName = sanitizeChefName(savedProgress.chefName || '');
  gameState.unlockedLevel = clampLevel(savedProgress.unlockedLevel || 1);
  gameState.masterChefEarned = Boolean(savedProgress.masterChefEarned);
  gameState.highScores = { ...(savedProgress.highScores || {}) };
  gameState.bestStars = { ...(savedProgress.bestStars || {}) };
  gameState.muted = Boolean(savedProgress.muted);

  const designationLevel = gameState.gamePhase === GAME_PHASES.WELCOME
    ? gameState.unlockedLevel
    : gameState.currentLevel;
  gameState.chefTitle = getChefDesignation(
    gameState.chefName,
    designationLevel,
    gameState.masterChefEarned
  );

  notifyStateChange('hydrate');
  return gameState;
}

export function updateBestScoreInState(levelNumber, score) {
  const lvl = clampLevel(levelNumber);
  const cleanScore = Math.max(0, Math.floor(Number(score) || 0));
  const prev = gameState.highScores[lvl] || 0;
  if (cleanScore > prev) {
    gameState.highScores = {
      ...gameState.highScores,
      [lvl]: cleanScore,
    };
    notifyStateChange('bestScore');
  }
  return gameState.highScores[lvl] || 0;
}

export function updateBestStarsInState(levelNumber, stars) {
  const lvl = clampLevel(levelNumber);
  const cleanStars = Math.max(1, Math.min(3, Math.floor(Number(stars) || 1)));
  const prev = gameState.bestStars[lvl] || 0;
  if (cleanStars > prev) {
    gameState.bestStars = {
      ...gameState.bestStars,
      [lvl]: cleanStars,
    };
    notifyStateChange('bestStars');
  }
  return gameState.bestStars[lvl] || 0;
}

export function resetForLevel(levelConfig, nextPhase = GAME_PHASES.PLAYING) {
  const timerSeconds = levelConfig?.timerSeconds ?? 90;
  const ordersTarget = levelConfig?.customerCount ?? 4;
  const levelNum = clampLevel(levelConfig?.level ?? 1);

  gameState.currentLevel = levelNum;
  const designationLevel = nextPhase === GAME_PHASES.WELCOME
    ? gameState.unlockedLevel
    : levelNum;
  gameState.chefTitle = getChefDesignation(
    gameState.chefName,
    designationLevel,
    gameState.masterChefEarned
  );

  gameState.timer = timerSeconds;
  gameState.maxTimer = timerSeconds;
  gameState.score = 0;
  gameState.combo = 1;
  gameState.comboStreak = 0;
  gameState.maxCombo = 1;
  gameState.totalSpeedBonus = 0;
  gameState.ordersServed = 0;
  gameState.ordersTarget = ordersTarget;
  gameState.activeCustomers = [];
  gameState.platedDishes = [];
  gameState.activeHazards = [];
  gameState.fxParticles = [];
  gameState.floatingTexts = [];
  gameState.screenShakeTimer = 0;
  gameState.screenShakeMagnitude = 0;
  gameState.screenFlashTimer = 0;
  gameState.screenFlashAlpha = 0;
  gameState.lastEndReason = '';
  gameState.gamePhase = nextPhase;

  notifyStateChange('resetForLevel');
  return gameState;
}
