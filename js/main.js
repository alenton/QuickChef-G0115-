/**
 * QuickChef(G0115) — Master Entry Point & Game Loop Orchestrator
 * Manages requestAnimationFrame with clamped deltaTime, input bindings,
 * HUD synchronization, and modular subsystem coordination.
 */

import {
  GAME_PHASES,
  calculateServeScore,
  calculateShiftStars,
  gameState,
  getChefDesignation,
  getChefTierLabel,
  hydrateStateFromSave,
  resetForLevel,
  setGamePhase,
  setState,
  subscribe,
  updateBestScoreInState,
  updateBestStarsInState,
} from './state.js';
import {
  loadProgress,
  markMasterChefEarned,
  previewChefProfile,
  recordLevelHighScore,
  recordLevelStars,
  sanitizeChefName,
  saveChefProfile,
  setMutedPreference,
  unlockLevel,
} from './storage.js';
import { TOTAL_LEVELS, formatLevelStory, getLevelConfig } from './level.js';
import { createTimeTaskSession, evaluateWordPairMatch } from './tasks.js';
import {
  combineAndPlateIngredients,
  evaluateIngredientPlacement,
  evaluateMultiIngredientPlacement,
  findMatchingRecipe,
  getIngredientById,
  getRecipeById,
  getRecipesForPool,
  isOrderMatch,
} from './recipes.js';
import {
  STATION_TYPES,
  createCustomerSpawner,
  createDefaultKitchenLayout,
  createPlatedDish,
  createPlayerChef,
  getHeldIngredients,
  updatePlayerChef,
} from './entities.js';
import {
  computeStationApproachPoint,
  findNearestInteractable,
  findShortestPath,
  findStationAtPoint,
  withinProximityRadius,
} from './collision.js';
import { HAZARD_EFFECTS, HAZARD_TYPES, createHazardEngine } from './hazards.js';
import {
  computeLevel1TutorialGuide,
  createHeadChefController,
} from './headchef.js';
import { createRenderer } from './renderer.js';
import { createAudioEngine } from './audio.js';
import { createCutscenePlayer } from './cutscene.js';

export const MAX_DELTA_SECONDS = 0.05;

export function clampDeltaSeconds(nowMs, prevMs, maxDelta = MAX_DELTA_SECONDS) {
  if (!Number.isFinite(nowMs) || !Number.isFinite(prevMs)) return 0;
  const rawDt = (nowMs - prevMs) / 1000;
  if (!Number.isFinite(rawDt) || rawDt <= 0) return 0;
  return Math.min(rawDt, maxDelta);
}

function formatTime(seconds) {
  const safe = Math.max(0, Math.ceil(seconds));
  const mins = Math.floor(safe / 60);
  const secs = safe % 60;
  return `${String(mins).padStart(2, '0')}:${String(secs).padStart(2, '0')}`;
}

function getElements() {
  return {
    canvas: document.getElementById('game-canvas'),
    canvasFrame: document.getElementById('canvas-frame'),
    hudChefName: document.getElementById('hud-chef-name'),
    hudChefTitle: document.getElementById('hud-chef-title'),
    hudChefTier: document.getElementById('hud-chef-tier'),
    hudLevel: document.getElementById('hud-level'),
    hudLevelName: document.getElementById('hud-level-name'),
    hudOrders: document.getElementById('hud-orders'),
    hudWaiting: document.getElementById('hud-waiting'),
    hudTimer: document.getElementById('hud-timer'),
    hudTimerBadge: document.getElementById('hud-timer-badge'),
    hudScore: document.getElementById('hud-score'),
    hudCombo: document.getElementById('hud-combo'),
    hudStreak: document.getElementById('hud-streak'),
    hudComboBadge: document.getElementById('hud-combo-badge'),
    hudPhasePill: document.getElementById('hud-phase-pill'),
    hudCalloutBanner: document.getElementById('hud-callout-banner'),
    hudCalloutTag: document.getElementById('hud-callout-tag'),
    hudCalloutText: document.getElementById('hud-callout-text'),
    hudCustomers: document.getElementById('hud-customers'),
    appShell: document.getElementById('app-shell'),
    btnTimeTask: document.getElementById('btn-time-task'),
    btnLevels: document.getElementById('btn-levels'),
    btnRestart: document.getElementById('btn-restart'),
    btnPause: document.getElementById('btn-pause'),
    btnMute: document.getElementById('btn-mute'),
    btnFullscreen: document.getElementById('btn-fullscreen'),
    welcomeModal: document.getElementById('welcome-modal'),
    welcomeGreeting: document.getElementById('welcome-greeting'),
    welcomeForm: document.getElementById('welcome-form'),
    chefNameInput: document.getElementById('chef-name-input'),
    chefDesignationPreview: document.getElementById('chef-designation-preview'),
    chefTierBadge: document.getElementById('chef-tier-badge'),
    welcomeProgressSummary: document.getElementById('welcome-progress-summary'),
    btnStartGame: document.getElementById('btn-start-game'),
    btnOpenLevels: document.getElementById('btn-open-levels'),
    overlayModal: document.getElementById('overlay-modal'),
    overlayTitle: document.getElementById('overlay-modal-title'),
    overlaySubtitle: document.getElementById('overlay-modal-subtitle'),
    overlayBody: document.getElementById('overlay-modal-body'),
    overlayActions: document.getElementById('overlay-modal-actions'),
    btnCloseOverlay: document.getElementById('btn-close-overlay'),
    storyModal: document.getElementById('story-modal'),
    storyChapterBadge: document.getElementById('story-chapter-badge'),
    storyChapterTitle: document.getElementById('story-chapter-title'),
    storyPrologueBox: document.getElementById('story-prologue-box'),
    storyPrologueTitle: document.getElementById('story-prologue-title'),
    storyPrologueText: document.getElementById('story-prologue-text'),
    storyChapterText: document.getElementById('story-chapter-text'),
    storyObjectiveNote: document.getElementById('story-objective-note'),
    storyCanvas: document.getElementById('story-canvas'),
    btnStoryPlayPause: document.getElementById('btn-story-playpause'),
    btnStoryReplay: document.getElementById('btn-story-replay'),
    storyProgressTrack: document.getElementById('story-progress-track'),
    storyProgressFill: document.getElementById('story-progress-fill'),
    storyTimeLabel: document.getElementById('story-time-label'),
    btnStoryVoice: document.getElementById('btn-story-voice'),
    btnStoryBegin: document.getElementById('btn-story-begin'),
    headchefBubble: document.getElementById('headchef-bubble'),
    headchefSpeaker: document.getElementById('headchef-speaker'),
    headchefText: document.getElementById('headchef-text'),
    headchefTag: document.getElementById('headchef-tag'),
    headchefStep: document.getElementById('headchef-step'),
    headchefNext: document.getElementById('headchef-next'),
    headchefDismiss: document.getElementById('headchef-dismiss'),
  };
}

export function bootstrap() {
  if (typeof window !== 'undefined') {
    if (window.__QUICKCHEF_BOOTED__) return;
    window.__QUICKCHEF_BOOTED__ = true;
  }
  const els = getElements();
  const saved = loadProgress();
  hydrateStateFromSave(saved);

  const renderer = createRenderer(els.canvas);
  const audio = createAudioEngine(gameState.muted);

  const cutsceneUiCache = {
    playText: null,
    voiceText: null,
    timeText: null,
    beginText: null,
    finished: null,
    pctWidth: null,
    pctVal: null,
  };

  function syncCutsceneControls(pbState) {
    if (!pbState) return;
    const playText = pbState.finished
      ? '▶ Watch Again'
      : pbState.playing
        ? '❚❚ Pause'
        : '▶ Play';
    if (els.btnStoryPlayPause && cutsceneUiCache.playText !== playText) {
      cutsceneUiCache.playText = playText;
      els.btnStoryPlayPause.textContent = playText;
    }

    const voiceText = pbState.voiceEnabled ? 'Voice: On' : 'Voice: Off';
    if (els.btnStoryVoice && cutsceneUiCache.voiceText !== voiceText) {
      cutsceneUiCache.voiceText = voiceText;
      els.btnStoryVoice.textContent = voiceText;
    }

    const rawPct = Math.max(0, Math.min(100, (pbState.progress || 0) * 100));
    const pctWidth = rawPct === 0 ? '0%' : `${rawPct.toFixed(1)}%`;
    if (els.storyProgressFill?.style && cutsceneUiCache.pctWidth !== pctWidth) {
      cutsceneUiCache.pctWidth = pctWidth;
      els.storyProgressFill.style.width = pctWidth;
    }

    const pctRounded = String(Math.round(rawPct));
    if (els.storyProgressTrack && cutsceneUiCache.pctVal !== pctRounded) {
      cutsceneUiCache.pctVal = pctRounded;
      els.storyProgressTrack.setAttribute?.('aria-valuenow', pctRounded);
    }

    const timeText = `${formatTime(Math.floor(pbState.currentTime || 0))} / ${formatTime(Math.ceil(pbState.totalDuration || 0))}`;
    if (els.storyTimeLabel && cutsceneUiCache.timeText !== timeText) {
      cutsceneUiCache.timeText = timeText;
      els.storyTimeLabel.textContent = timeText;
    }

    const beginText = pbState.finished
      ? `Begin Shift ${gameState.currentLevel || 1} →`
      : 'Skip Story →';
    if (els.btnStoryBegin) {
      if (cutsceneUiCache.finished !== Boolean(pbState.finished)) {
        cutsceneUiCache.finished = Boolean(pbState.finished);
        els.btnStoryBegin.classList?.toggle?.('is-ready', cutsceneUiCache.finished);
      }
      if (cutsceneUiCache.beginText !== beginText) {
        cutsceneUiCache.beginText = beginText;
        els.btnStoryBegin.textContent = beginText;
      }
    }
  }

  const cutscene = createCutscenePlayer({
    canvas: els.storyCanvas,
    audio,
    onStateChange: syncCutsceneControls,
  });

  const headChef = createHeadChefController({
    root: els.headchefBubble,
    speakerEl: els.headchefSpeaker,
    textEl: els.headchefText,
    tagEl: els.headchefTag,
    stepEl: els.headchefStep,
    nextBtnEl: els.headchefNext,
    onPopIn: (mood) => {
      if (gameState.gamePhase !== GAME_PHASES.WELCOME) {
        audio.playHeadChefBlip(mood);
      }
    },
  });

  const inputState = {
    keys: new Set(),
  };

  let layout = createDefaultKitchenLayout(getLevelConfig(1));
  let hazardEngine = createHazardEngine([], layout.floorBounds);
  let customerSpawner = createCustomerSpawner(getLevelConfig(1), layout.customerSlots);
  let highlightedStationId = null;
  let tutorialGuide = null;
  let lastWholeSecond = Math.ceil(gameState.timer);
  let lastEarnedStars = 0;
  let lastFrameTime = typeof performance !== 'undefined' ? performance.now() : Date.now();
  let storyFreezeActive = false;
  let pendingOnboardingBriefing = false;
  let timeTaskSession = null;
  let timeTaskUsedCount = 0;

  function resolveChefName(rawInput) {
    const cleaned = sanitizeChefName(rawInput || '');
    return cleaned || 'Guest';
  }

  function focusWelcomeInput(selectText = false) {
    if (!els.chefNameInput) return;
    if (els.welcomeModal?.classList.contains('is-hidden')) return;
    els.chefNameInput.focus({ preventScroll: true });
    if (selectText && els.chefNameInput.value) {
      els.chefNameInput.select();
    }
  }

  function formatProfileSummaryText(profile) {
    const unlocked = profile?.unlockedLevel || 1;
    const bestValues = Object.values(profile?.highScores || {});
    const topScore = bestValues.length > 0 ? Math.max(...bestValues) : 0;
    const totalStars = Object.values(profile?.bestStars || {}).reduce((acc, s) => acc + (Number(s) || 0), 0);
    const starSummary = totalStars > 0 ? ` • Stars: ${totalStars}/${TOTAL_LEVELS * 3}` : '';
    return topScore > 0
      ? `Unlocked Shifts: ${unlocked} / ${TOTAL_LEVELS}${starSummary} • Top Score: ${topScore}`
      : `Unlocked Shifts: ${unlocked} / ${TOTAL_LEVELS}${starSummary}`;
  }

  function syncDesignationPreview(rawName) {
    const profile = previewChefProfile(rawName || '');
    const startShift = profile.unlockedLevel || 1;
    const tierLevel = gameState.gamePhase === GAME_PHASES.WELCOME
      ? startShift
      : gameState.currentLevel;
    const designation = getChefDesignation(rawName, tierLevel, profile.masterChefEarned);
    if (els.chefDesignationPreview) {
      els.chefDesignationPreview.textContent = designation;
    }
    if (els.chefTierBadge) {
      els.chefTierBadge.textContent = getChefTierLabel(tierLevel, profile.masterChefEarned);
    }
    if (els.btnStartGame) {
      els.btnStartGame.textContent = startShift > 1
        ? `Continue Shift ${startShift}`
        : 'Start Shift 1';
    }
    if (els.welcomeGreeting) {
      const cleaned = sanitizeChefName(rawName || '');
      els.welcomeGreeting.textContent = cleaned
        ? startShift > 1
          ? `Welcome back to the Grand Alpine Lodge, ${designation}! Ready to continue from Shift ${startShift}.`
          : `Welcome to the Grand Alpine Lodge, ${designation}! Starting fresh from Shift 1.`
        : 'Welcome to the Grand Alpine Lodge! Fresh snow is falling outside, the hearth is lit, and hungry mountain guests are gathering at the counter.';
    }
    if (els.welcomeProgressSummary) {
      setTextIfChanged(els.welcomeProgressSummary, 'progressSummary', formatProfileSummaryText(profile));
    }
  }

  const hudSnapshot = {
    chefName: null,
    chefTitle: null,
    chefTier: null,
    level: null,
    levelName: null,
    orders: null,
    waiting: null,
    timer: null,
    score: null,
    combo: null,
    streak: null,
    phase: null,
    urgent: null,
    hotCombo: null,
    muted: null,
    paused: null,
    canControlShift: null,
    progressSummary: null,
    calloutTag: null,
    calloutText: null,
    calloutMood: null,
    customersKey: null,
  };

  function setTextIfChanged(el, key, value) {
    if (!el || hudSnapshot[key] === value) return;
    hudSnapshot[key] = value;
    el.textContent = value;
  }

  function resolveLiveBannerCallout(state, waitingCount) {
    const active = headChef.getCurrentCallout();
    if (active.visible && active.text) {
      return {
        tag: active.tag || 'HEAD CHEF',
        text: active.text,
        mood: active.mood || 'cheerful',
      };
    }

    if (state.gamePhase === GAME_PHASES.WELCOME) {
      return {
        tag: 'HEAD CHEF',
        text: 'Welcome to the Grand Alpine Lodge Kitchen! Enter your name to start.',
        mood: 'cheerful',
      };
    }

    if (state.gamePhase === GAME_PHASES.PAUSED) {
      return {
        tag: 'PAUSED',
        text: 'Kitchen service paused — press P or Resume when ready!',
        mood: 'cheerful',
      };
    }

    if (state.timer > 0 && state.timer < 10) {
      return {
        tag: 'FINAL 10s!',
        text: 'Hurry! Final seconds on the clock — serve those banana-leaf dishes!',
        mood: 'alert',
      };
    }

    if (state.combo >= 2) {
      return {
        tag: `COMBO x${state.combo}`,
        text: `Sizzling streak (${state.comboStreak} served)! Keep delivering before patience runs low!`,
        mood: 'proud',
      };
    }

    const levelCfg = getLevelConfig(state.currentLevel);
    return {
      tag: `LEVEL ${state.currentLevel}/12`,
      text: waitingCount > 0
        ? `${waitingCount} guest${waitingCount === 1 ? '' : 's'} waiting at the pass — ${levelCfg.name}!`
        : `${levelCfg.name}: ${state.ordersServed}/${state.ordersTarget} orders served!`,
      mood: 'cheerful',
    };
  }

  function syncHUD(state) {
    const levelCfg = getLevelConfig(state.currentLevel);
    const tierLevel = state.gamePhase === GAME_PHASES.WELCOME
      ? state.unlockedLevel
      : state.currentLevel;
    const designation = getChefDesignation(state.chefName, tierLevel, state.masterChefEarned);
    const waitingCustomers = state.activeCustomers.filter((c) => c.state !== 'LEAVING');
    const waitingCount = waitingCustomers.length;
    const isUrgent = state.gamePhase === GAME_PHASES.PLAYING && state.timer > 0 && state.timer < 10;
    const isHotCombo = state.combo >= 2;
    const canControlShift = state.gamePhase !== GAME_PHASES.WELCOME;

    setTextIfChanged(els.hudChefName, 'chefName', state.chefName || 'Guest');
    setTextIfChanged(els.hudChefTitle, 'chefTitle', state.chefTitle || designation);
    setTextIfChanged(els.hudChefTier, 'chefTier', getChefTierLabel(tierLevel, state.masterChefEarned));
    setTextIfChanged(els.hudLevel, 'level', String(state.currentLevel));
    setTextIfChanged(els.hudLevelName, 'levelName', levelCfg.name);
    setTextIfChanged(els.hudOrders, 'orders', `Served: ${state.ordersServed}/${state.ordersTarget}`);
    setTextIfChanged(els.hudWaiting, 'waiting', `Waiting: ${waitingCount}`);
    setTextIfChanged(els.hudTimer, 'timer', formatTime(state.timer));
    setTextIfChanged(els.hudScore, 'score', String(state.score));
    setTextIfChanged(els.hudCombo, 'combo', `x${state.combo}`);
    setTextIfChanged(els.hudStreak, 'streak', `${state.comboStreak || 0} streak`);
    setTextIfChanged(els.hudPhasePill, 'phase', state.gamePhase);

    if (els.hudTimerBadge && hudSnapshot.urgent !== isUrgent) {
      hudSnapshot.urgent = isUrgent;
      els.hudTimerBadge.classList.toggle('is-urgent', isUrgent);
    }
    if (els.hudComboBadge && hudSnapshot.hotCombo !== isHotCombo) {
      hudSnapshot.hotCombo = isHotCombo;
      els.hudComboBadge.classList.toggle('is-hot', isHotCombo);
    }
    if (els.btnMute && hudSnapshot.muted !== state.muted) {
      hudSnapshot.muted = state.muted;
      els.btnMute.setAttribute('aria-pressed', String(state.muted));
      els.btnMute.textContent = state.muted ? 'Sound: Off' : 'Sound: On';
    }
    const isPaused = state.gamePhase === GAME_PHASES.PAUSED;
    if (els.btnPause && hudSnapshot.paused !== isPaused) {
      hudSnapshot.paused = isPaused;
      els.btnPause.textContent = isPaused ? 'Resume' : 'Pause';
    }
    if (hudSnapshot.canControlShift !== canControlShift) {
      hudSnapshot.canControlShift = canControlShift;
      if (els.btnPause) els.btnPause.disabled = !canControlShift;
      if (els.btnRestart) els.btnRestart.disabled = !canControlShift;
    }
    if (els.btnTimeTask) {
      const maxTasks = levelCfg.maxTimeTasks || 0;
      const remainingTasks = Math.max(0, maxTasks - timeTaskUsedCount);
      const showTaskBtn =
        state.gamePhase === GAME_PHASES.PLAYING &&
        Boolean(levelCfg.allowTimeTask) &&
        levelCfg.level > 5;
      const taskKey = `${showTaskBtn}:${remainingTasks}:${levelCfg.timeTaskRewardSeconds || 0}`;
      if (hudSnapshot.timeTaskKey !== taskKey) {
        hudSnapshot.timeTaskKey = taskKey;
        els.btnTimeTask.classList.toggle('is-hidden', !showTaskBtn);
        if (showTaskBtn) {
          els.btnTimeTask.disabled = remainingTasks <= 0;
          els.btnTimeTask.textContent = remainingTasks > 0
            ? `+${levelCfg.timeTaskRewardSeconds || 15}s Task [T] (${remainingTasks})`
            : 'Time Tasks Done';
        }
      }
    }
    if (els.welcomeProgressSummary) {
      const summarySource = state.gamePhase === GAME_PHASES.WELCOME && els.chefNameInput
        ? previewChefProfile(els.chefNameInput.value || '')
        : state;
      setTextIfChanged(els.welcomeProgressSummary, 'progressSummary', formatProfileSummaryText(summarySource));
    }

    const banner = resolveLiveBannerCallout(state, waitingCount);
    setTextIfChanged(els.hudCalloutTag, 'calloutTag', banner.tag);
    setTextIfChanged(els.hudCalloutText, 'calloutText', banner.text);
    if (els.hudCalloutBanner && hudSnapshot.calloutMood !== banner.mood) {
      hudSnapshot.calloutMood = banner.mood;
      els.hudCalloutBanner.dataset.mood = banner.mood;
    }

    if (els.hudCustomers) {
      const customersKey = waitingCustomers
        .map((c) => {
          const pct = c.maxPatience > 0 ? Math.round((c.patience / c.maxPatience) * 25) * 4 : 100;
          return `${c.id}:${c.recipeId}:${pct}`;
        })
        .join('|');

      if (hudSnapshot.customersKey !== customersKey) {
        hudSnapshot.customersKey = customersKey;
        els.hudCustomers.replaceChildren();
        for (const cust of waitingCustomers) {
          const chip = document.createElement('div');
          chip.className = 'customer-chip';
          const nameEl = document.createElement('span');
          nameEl.className = 'customer-chip__name';
          nameEl.textContent = cust.name;
          const dishEl = document.createElement('span');
          dishEl.className = 'customer-chip__dish';
          const recipe = getRecipeById(cust.recipeId);
          dishEl.textContent = recipe ? recipe.name : cust.recipeId.replace(/_/g, ' ');

          const barTrack = document.createElement('div');
          barTrack.className = 'customer-chip__patience';
          const barFill = document.createElement('div');
          barFill.className = 'customer-chip__patience-fill';
          const ratio = cust.maxPatience > 0 ? Math.max(0, Math.min(1, cust.patience / cust.maxPatience)) : 1;
          barFill.style.width = `${Math.round(ratio * 100)}%`;
          barFill.style.backgroundColor = ratio > 0.55 ? '#3ab06d' : ratio > 0.25 ? '#e59d24' : '#df4747';
          barTrack.appendChild(barFill);

          chip.append(nameEl, dishEl, barTrack);
          els.hudCustomers.appendChild(chip);
        }
      }
    }
  }

  function openStoryModal(levelCfg) {
    if (!els.storyModal) return false;
    const story = formatLevelStory(levelCfg, gameState.chefTitle);
    if (els.storyChapterBadge) {
      els.storyChapterBadge.textContent = `${story.badge.toUpperCase()} • STORY CUTSCENE`;
    }
    if (els.storyChapterTitle) {
      els.storyChapterTitle.textContent = story.chapterTitle;
    }
    if (els.storyPrologueBox) {
      els.storyPrologueBox.classList.toggle('is-hidden', !story.showPrologue);
      if (story.showPrologue) {
        if (els.storyPrologueTitle) els.storyPrologueTitle.textContent = story.prologueTitle;
        if (els.storyPrologueText) els.storyPrologueText.textContent = story.prologueText;
      }
    }
    if (els.storyChapterText) {
      els.storyChapterText.textContent = story.storyText;
    }
    if (els.storyObjectiveNote) {
      els.storyObjectiveNote.textContent = story.objectiveNote || levelCfg.headChefIntro || '';
      els.storyObjectiveNote.classList.toggle('is-hidden', !(story.objectiveNote || levelCfg.headChefIntro));
    }
    if (els.btnStoryBegin) {
      els.btnStoryBegin.classList.remove('is-ready');
      els.btnStoryBegin.textContent = 'Skip Story →';
    }
    storyFreezeActive = true;
    lastFrameTime = typeof performance !== 'undefined' ? performance.now() : Date.now();
    syncHUD(gameState);
    renderer.renderFrame(gameState, {
      floorBounds: layout.floorBounds,
      highlightedStationId,
      tutorialGuide,
      headChefVisualState: headChef.getVisualState(),
    });
    els.storyModal.classList.remove('is-hidden');
    cutscene.start(levelCfg, gameState.chefTitle);
    if (els.btnStoryBegin && typeof els.btnStoryBegin.focus === 'function') {
      els.btnStoryBegin.focus();
    }
    return true;
  }

  function dismissStoryModal() {
    if (!storyFreezeActive && (!els.storyModal || els.storyModal.classList.contains('is-hidden'))) {
      return;
    }
    cutscene.stop();
    storyFreezeActive = false;
    els.storyModal?.classList.add('is-hidden');
    lastFrameTime = typeof performance !== 'undefined' ? performance.now() : Date.now();
    const levelCfg = getLevelConfig(gameState.currentLevel || 1);
    audio.playBell();
    if (pendingOnboardingBriefing) {
      pendingOnboardingBriefing = false;
      headChef.startOnboardingBriefing(gameState.chefTitle, levelCfg);
    } else {
      headChef.triggerEvent('LEVEL_INTRO', {
        level: levelCfg.level,
        introText: levelCfg.headChefIntro,
      });
    }
  }

  function closeTimeTaskModal(cancelled = true) {
    if (!timeTaskSession) return;
    timeTaskSession = null;
    els.overlayModal?.classList.add('is-hidden');
    els.overlayBody?.classList.remove('overlay-body--result');
    lastFrameTime = typeof performance !== 'undefined' ? performance.now() : Date.now();
    if (cancelled) {
      syncHUD(gameState);
    }
  }

  function openTimeTaskModal() {
    if (gameState.gamePhase !== GAME_PHASES.PLAYING || storyFreezeActive || timeTaskSession) return false;
    const levelCfg = getLevelConfig(gameState.currentLevel || 1);
    if (levelCfg.level <= 5 || !levelCfg.allowTimeTask) return false;
    if (timeTaskUsedCount >= (levelCfg.maxTimeTasks || 2)) return false;

    const session = createTimeTaskSession(levelCfg, timeTaskUsedCount);
    if (!session || !els.overlayModal || !els.overlayBody) return false;

    timeTaskSession = session;
    inputState.keys.clear();
    els.overlayBody.classList.add('overlay-body--result');
    if (els.overlayTitle) els.overlayTitle.textContent = session.taskTitle;
    if (els.overlaySubtitle) els.overlaySubtitle.textContent = session.subtitle;

    let selectedLeftId = null;
    let wrongFlashKey = null;

    function renderWordTaskBoard(statusMessage = '') {
      if (!els.overlayBody) return;
      els.overlayBody.replaceChildren();

      const wrap = document.createElement('div');
      wrap.className = 'word-task-wrap';

      const statusBar = document.createElement('div');
      statusBar.className = 'word-task-status';
      const defaultMsg = statusMessage || `Matched ${session.matchedIds.size} / ${session.pairCount} pairs`;
      const rewardTag = document.createElement('span');
      rewardTag.textContent = `Reward: +${session.rewardSeconds}s`;
      const statusText = document.createElement('span');
      statusText.textContent = defaultMsg;
      statusBar.append(statusText, rewardTag);
      wrap.appendChild(statusBar);

      const grid = document.createElement('div');
      grid.className = 'word-task-grid';

      const leftCol = document.createElement('div');
      leftCol.className = 'word-task-col';
      const leftHead = document.createElement('div');
      leftHead.className = 'word-task-col__title';
      leftHead.textContent = '1. Pick Ingredient / Dish';
      leftCol.appendChild(leftHead);

      for (const item of session.leftItems) {
        const btn = document.createElement('button');
        btn.type = 'button';
        btn.className = 'word-card';
        btn.dataset.wordId = item.id;
        const isMatched = session.matchedIds.has(item.id);
        if (isMatched) {
          btn.classList.add('is-matched');
          btn.disabled = true;
          btn.textContent = `✓ ${item.label}`;
        } else {
          if (selectedLeftId === item.id) btn.classList.add('is-selected');
          if (wrongFlashKey === `L:${item.id}`) btn.classList.add('is-wrong');
          btn.textContent = item.label;
          btn.addEventListener('click', () => {
            audio.unlock();
            selectedLeftId = selectedLeftId === item.id ? null : item.id;
            wrongFlashKey = null;
            renderWordTaskBoard(selectedLeftId ? 'Now pick its matching word on the right!' : '');
          });
        }
        leftCol.appendChild(btn);
      }

      const rightCol = document.createElement('div');
      rightCol.className = 'word-task-col';
      const rightHead = document.createElement('div');
      rightHead.className = 'word-task-col__title';
      rightHead.textContent = '2. Match Meaning / Blend';
      rightCol.appendChild(rightHead);

      for (const item of session.rightItems) {
        const btn = document.createElement('button');
        btn.type = 'button';
        btn.className = 'word-card';
        btn.dataset.matchId = item.id;
        const isMatched = session.matchedIds.has(item.id);
        if (isMatched) {
          btn.classList.add('is-matched');
          btn.disabled = true;
          btn.textContent = `✓ ${item.label}`;
        } else {
          if (wrongFlashKey === `R:${item.id}`) btn.classList.add('is-wrong');
          btn.textContent = item.label;
          btn.addEventListener('click', () => {
            audio.unlock();
            if (!selectedLeftId) {
              renderWordTaskBoard('Select an ingredient word on the left first!');
              return;
            }
            if (evaluateWordPairMatch(selectedLeftId, item.id)) {
              session.matchedIds.add(item.id);
              selectedLeftId = null;
              wrongFlashKey = null;
              audio.playCombine();
              if (session.matchedIds.size >= session.pairCount) {
                timeTaskUsedCount += 1;
                gameState.timer = Math.max(1, gameState.timer + session.rewardSeconds);
                gameState.maxTimer = Math.max(gameState.maxTimer, gameState.timer);
                closeTimeTaskModal(false);
                audio.playBell();
                if (gameState.player) {
                  spawnFloatingText(
                    `+${session.rewardSeconds}s Time Earned!`,
                    gameState.player.x + 22,
                    gameState.player.y - 18,
                    { duration: 1.4, color: '#fef08a', borderColor: '#4ade80' }
                  );
                }
                headChef.say(
                  `Great ingredient mastery, ${gameState.chefTitle}! +${session.rewardSeconds}s added to the timer!`,
                  { tag: '+EXTRA TIME', mood: 'proud', duration: 3.6 }
                );
                syncHUD(gameState);
                return;
              }
              renderWordTaskBoard(`Matched ${session.matchedIds.size} / ${session.pairCount}! Keep going!`);
            } else {
              session.mistakes += 1;
              wrongFlashKey = `R:${item.id}`;
              audio.playError();
              renderWordTaskBoard('Not a match — check ingredients and try again!');
            }
          });
        }
        rightCol.appendChild(btn);
      }

      grid.append(leftCol, rightCol);
      wrap.appendChild(grid);
      els.overlayBody.appendChild(wrap);
    }

    renderWordTaskBoard();

    if (els.overlayActions) {
      const cancelBtn = document.createElement('button');
      cancelBtn.id = 'btn-cancel-task';
      cancelBtn.type = 'button';
      cancelBtn.className = 'btn-secondary';
      cancelBtn.textContent = 'Back to Kitchen';
      cancelBtn.addEventListener('click', () => closeTimeTaskModal(true));
      els.overlayActions.replaceChildren(cancelBtn);
      els.overlayActions.classList.remove('is-hidden');
    }

    els.overlayModal.classList.remove('is-hidden');
    return true;
  }

  function loadShiftArena(levelNumber, targetPhase = GAME_PHASES.PLAYING, options = {}) {
    const levelCfg = getLevelConfig(levelNumber);
    inputState.keys.clear();
    highlightedStationId = null;
    lastEarnedStars = 0;
    timeTaskSession = null;
    timeTaskUsedCount = 0;
    storyFreezeActive = false;
    pendingOnboardingBriefing = false;
    lastFrameTime = typeof performance !== 'undefined' ? performance.now() : Date.now();
    layout = createDefaultKitchenLayout(levelCfg);
    const designation = getChefDesignation(
      gameState.chefName,
      levelCfg.level,
      gameState.masterChefEarned
    );
    const player = createPlayerChef(618, 480, designation);
    hazardEngine = createHazardEngine(
      levelCfg.hazardPatterns,
      layout.floorBounds,
      layout.stations
    );
    customerSpawner = createCustomerSpawner(levelCfg, layout.customerSlots);
    headChef.resetShiftTracking();

    resetForLevel(levelCfg, targetPhase);

    // Spawn the first arriving guest immediately so the counter feels alive on shift start
    const firstGuest = customerSpawner.spawnInOpenSlot([]);
    if (firstGuest && targetPhase === GAME_PHASES.WELCOME) {
      firstGuest.y = firstGuest.targetY;
      firstGuest.state = 'WAITING';
    }

    setState(
      {
        player,
        stations: layout.stations,
        activeHazards: hazardEngine.getHazards(),
        activeCustomers: firstGuest ? [firstGuest] : [],
      },
      'loadShiftArena'
    );

    lastWholeSecond = Math.ceil(gameState.timer);
    tutorialGuide = computeLevel1TutorialGuide(gameState);

    if (targetPhase === GAME_PHASES.PLAYING) {
      if (!options.skipStory && els.storyModal && els.btnStoryBegin) {
        pendingOnboardingBriefing = Boolean(options.onboarding);
        openStoryModal(levelCfg);
      } else {
        audio.playBell();
        if (options.onboarding) {
          headChef.startOnboardingBriefing(gameState.chefTitle, levelCfg);
        } else {
          headChef.triggerEvent('LEVEL_INTRO', {
            level: levelCfg.level,
            introText: levelCfg.headChefIntro,
          });
        }
      }
    }
  }

  function showShiftResultModal(won) {
    if (!els.overlayModal || !els.overlayBody) return;
    const currentLvl = gameState.currentLevel || 1;
    const cfg = getLevelConfig(currentLvl);
    const isMasterFinale = won && currentLvl === TOTAL_LEVELS;
    const hasNext = won && currentLvl < TOTAL_LEVELS;
    const nextCfg = hasNext ? getLevelConfig(currentLvl + 1) : null;
    const earnedStars = won ? Math.max(1, lastEarnedStars || 1) : 0;

    els.overlayActions?.classList.add('is-hidden');
    els.overlayBody.classList.add('overlay-body--result');
    els.overlayTitle.textContent = isMasterFinale
      ? 'Shift Complete! — Summit Finale'
      : won
        ? `Shift Complete! — Shift ${currentLvl}`
        : `Time's Up! — Shift ${currentLvl}`;
    els.overlaySubtitle.textContent = isMasterFinale
      ? `Bravo, ${gameState.chefTitle}! You conquered the Summit Finale (${gameState.ordersServed}/${gameState.ordersTarget} orders served)!`
      : won
        ? `Bravo, ${gameState.chefTitle}! You cleared ${cfg.name} (${gameState.ordersServed}/${gameState.ordersTarget} orders served).`
        : `${gameState.chefTitle}, time ran out on ${cfg.name} (${gameState.ordersServed}/${gameState.ordersTarget} orders) — catch your breath and try again!`;

    els.overlayBody.replaceChildren();
    const summary = document.createElement('div');
    summary.className = `result-summary ${won ? 'result-summary--win' : 'result-summary--lose'}`;

    // Star rating display row
    const starsRow = document.createElement('div');
    starsRow.className = 'result-stars-row';
    const starsGlyphs = document.createElement('span');
    starsGlyphs.className = `result-stars-glyphs${earnedStars === 0 ? ' is-zero' : ''}`;
    starsGlyphs.textContent = `${'★'.repeat(earnedStars)}${'☆'.repeat(3 - earnedStars)}`;
    const starsLabel = document.createElement('span');
    starsLabel.className = 'result-stars-label';
    starsLabel.textContent = won
      ? `${earnedStars} / 3 Stars Earned (Best: ${gameState.bestStars[currentLvl] || earnedStars} ★)`
      : `Best Rating: ${gameState.bestStars[currentLvl] || 0} / 3 ★`;
    starsRow.append(starsGlyphs, starsLabel);
    summary.appendChild(starsRow);

    if (isMasterFinale) {
      const awardEl = document.createElement('div');
      awardEl.className = 'result-unlock-banner';
      awardEl.textContent = `Title Earned: ${cfg.rewardTitle || 'Master Mountain Chef'} — ${gameState.chefTitle}!`;
      summary.appendChild(awardEl);
    } else if (hasNext && nextCfg) {
      const unlockEl = document.createElement('div');
      unlockEl.className = 'result-unlock-banner';
      const promotionNote = currentLvl === 6
        ? ` • Promoted for Shift 7+: ${getChefDesignation(gameState.chefName, 7, gameState.masterChefEarned)}`
        : '';
      unlockEl.textContent = `Unlocked Next Shift: Shift ${currentLvl + 1} — ${nextCfg.name}${promotionNote}`;
      summary.appendChild(unlockEl);
    }

    // Structured 2x2 shift performance breakdown
    const statsGrid = document.createElement('div');
    statsGrid.className = 'result-stats-grid';
    const statItems = [
      { label: 'Final Score', val: String(gameState.score) },
      { label: 'Best Shift Score', val: String(gameState.highScores[currentLvl] || gameState.score) },
      { label: 'Orders Served', val: `${gameState.ordersServed} / ${gameState.ordersTarget}` },
      { label: 'Combo & Speed Bonus', val: `x${gameState.maxCombo} • +${gameState.totalSpeedBonus}` },
    ];
    for (const item of statItems) {
      const pill = document.createElement('div');
      pill.className = 'result-stat-pill';
      const lbl = document.createElement('span');
      lbl.className = 'result-stat-pill__label';
      lbl.textContent = item.label;
      const val = document.createElement('span');
      val.className = 'result-stat-pill__val';
      val.textContent = item.val;
      pill.append(lbl, val);
      statsGrid.appendChild(pill);
    }
    summary.appendChild(statsGrid);

    const btnRow = document.createElement('div');
    btnRow.className = 'modal-actions';

    const levelSelectBtn = document.createElement('button');
    levelSelectBtn.id = 'btn-level-select';
    levelSelectBtn.type = 'button';
    levelSelectBtn.className = 'btn-secondary';
    levelSelectBtn.textContent = 'Level Select';
    levelSelectBtn.addEventListener('click', () => {
      audio.unlock();
      openLevelSelectModal();
    });
    btnRow.appendChild(levelSelectBtn);

    const retryBtn = document.createElement('button');
    retryBtn.id = 'btn-retry-level';
    retryBtn.type = 'button';
    retryBtn.className = hasNext ? 'btn-secondary' : 'btn-primary';
    retryBtn.textContent = 'Retry Level';
    retryBtn.addEventListener('click', () => {
      audio.unlock();
      els.overlayModal.classList.add('is-hidden');
      loadShiftArena(currentLvl, GAME_PHASES.PLAYING);
    });
    btnRow.appendChild(retryBtn);

    let nextBtn = null;
    if (hasNext) {
      nextBtn = document.createElement('button');
      nextBtn.id = 'btn-next-level';
      nextBtn.type = 'button';
      nextBtn.className = 'btn-primary';
      nextBtn.textContent = 'Next Level';
      nextBtn.addEventListener('click', () => {
        audio.unlock();
        els.overlayModal.classList.add('is-hidden');
        loadShiftArena(currentLvl + 1, GAME_PHASES.PLAYING);
      });
      btnRow.appendChild(nextBtn);
    }

    summary.appendChild(btnRow);
    els.overlayBody.appendChild(summary);
    els.overlayModal.classList.remove('is-hidden');
    if (nextBtn && typeof nextBtn.focus === 'function') {
      nextBtn.focus();
    }
  }

  function finishShift(won) {
    if (
      gameState.gamePhase === GAME_PHASES.LEVEL_COMPLETE ||
      gameState.gamePhase === GAME_PHASES.GAME_OVER
    ) {
      return;
    }
    const currentLvl = gameState.currentLevel || 1;
    const cfg = getLevelConfig(currentLvl);
    tutorialGuide = null;
    if (won) {
      const timeBonus = Math.round(gameState.timer * 5);
      if (timeBonus > 0) {
        gameState.score += timeBonus;
      }
      lastEarnedStars = calculateShiftStars({
        score: gameState.score,
        targetScore: cfg.targetScore,
        remainingTimer: gameState.timer,
        maxTimer: gameState.maxTimer,
      });

      recordLevelHighScore(currentLvl, gameState.score);
      updateBestScoreInState(currentLvl, gameState.score);
      recordLevelStars(currentLvl, lastEarnedStars);
      updateBestStarsInState(currentLvl, lastEarnedStars);

      if (currentLvl < TOTAL_LEVELS) {
        const savedAfterUnlock = unlockLevel(currentLvl + 1);
        hydrateStateFromSave(savedAfterUnlock);
      } else if (currentLvl === TOTAL_LEVELS) {
        const savedMaster = markMasterChefEarned();
        hydrateStateFromSave(savedMaster);
        if (gameState.player) {
          gameState.player.designation = gameState.chefTitle;
        }
      }
      setGamePhase(GAME_PHASES.LEVEL_COMPLETE, 'levelComplete');
      audio.playLevelComplete();
      headChef.triggerEvent('WIN', {
        chefDesignation: gameState.chefTitle,
        isMasterFinale: currentLvl === TOTAL_LEVELS,
      });
    } else {
      lastEarnedStars = 0;
      setGamePhase(GAME_PHASES.GAME_OVER, 'gameOver');
      audio.playError();
      headChef.triggerEvent('LOSE', { chefDesignation: gameState.chefTitle });
    }
    showShiftResultModal(won);
  }

  function openLevelSelectModal() {
    if (!els.overlayModal || !els.overlayBody) return;
    els.overlayBody.classList.remove('overlay-body--result');
    if (els.overlayActions) {
      if (els.btnCloseOverlay) {
        els.overlayActions.replaceChildren(els.btnCloseOverlay);
      }
      els.overlayActions.classList.remove('is-hidden');
    }

    const totalEarnedStars = Array.from(
      { length: TOTAL_LEVELS },
      (_, idx) => gameState.bestStars[idx + 1] || 0
    ).reduce((sum, val) => sum + val, 0);
    const activeDesignation = gameState.chefTitle
      || getChefDesignation(gameState.chefName, gameState.unlockedLevel, gameState.masterChefEarned);

    els.overlayTitle.textContent = 'Select Alpine Kitchen Shift (1–12)';
    els.overlaySubtitle.textContent = `${activeDesignation} • Unlocked: ${gameState.unlockedLevel}/${TOTAL_LEVELS} • Stars: ${totalEarnedStars}/${TOTAL_LEVELS * 3}`;
    els.overlayBody.replaceChildren();

    for (let lvl = 1; lvl <= TOTAL_LEVELS; lvl += 1) {
      const cfg = getLevelConfig(lvl);
      const unlocked = lvl <= gameState.unlockedLevel;
      const bestScore = gameState.highScores[lvl] || 0;
      const bestStars = gameState.bestStars[lvl] || 0;
      const cleared = bestStars > 0 || bestScore > 0 || lvl < gameState.unlockedLevel;

      const tile = document.createElement('button');
      tile.type = 'button';
      tile.className = 'level-tile';
      tile.dataset.level = String(lvl);
      if (!unlocked) tile.classList.add('is-locked');
      if (unlocked && cleared) tile.classList.add('is-cleared');
      if (lvl === gameState.currentLevel) tile.classList.add('is-current');
      tile.disabled = !unlocked;

      const headRow = document.createElement('div');
      headRow.className = 'level-tile__head';
      const numEl = document.createElement('span');
      numEl.className = 'level-tile__num';
      numEl.textContent = `SHIFT ${lvl}`;
      const statusEl = document.createElement('span');
      statusEl.className = 'level-tile__status';
      statusEl.textContent = !unlocked
        ? 'LOCKED'
        : cleared
          ? 'CLEARED'
          : 'UNLOCKED';
      headRow.append(numEl, statusEl);

      const nameEl = document.createElement('span');
      nameEl.className = 'level-tile__name';
      nameEl.textContent = cfg.name;

      const starsRow = document.createElement('div');
      starsRow.className = 'level-tile__stars';
      starsRow.setAttribute('aria-label', `${bestStars} of 3 stars`);
      for (let s = 1; s <= 3; s += 1) {
        const starSpan = document.createElement('span');
        const lit = unlocked && s <= bestStars;
        starSpan.className = lit ? 'level-tile__star--lit' : 'level-tile__star--dim';
        starSpan.textContent = lit ? '★' : '☆';
        starsRow.appendChild(starSpan);
      }

      const metaEl = document.createElement('span');
      metaEl.className = 'level-tile__meta';
      metaEl.textContent = unlocked
        ? `Best: ${bestScore} • Orders: ${cfg.customerCount}`
        : `Clear Shift ${lvl - 1} to unlock`;

      tile.append(headRow, nameEl, starsRow, metaEl);
      if (unlocked) {
        tile.addEventListener('click', () => {
          audio.unlock();
          let fromWelcome = false;
          if (els.welcomeModal && !els.welcomeModal.classList.contains('is-hidden')) {
            fromWelcome = true;
            const name = resolveChefName(els.chefNameInput?.value);
            const updated = saveChefProfile(name, lvl);
            hydrateStateFromSave(updated);
            els.welcomeModal.classList.add('is-hidden');
            els.chefNameInput?.blur();
          }
          els.overlayModal.classList.add('is-hidden');
          loadShiftArena(lvl, GAME_PHASES.PLAYING, { onboarding: fromWelcome });
        });
      }
      els.overlayBody.appendChild(tile);
    }

    els.overlayModal.classList.remove('is-hidden');
  }

  function spawnFloatingText(text, x, y, options = {}) {
    gameState.floatingTexts.push({
      text,
      x,
      y,
      vy: options.vy ?? -26,
      life: options.duration ?? 1.25,
      maxLife: options.duration ?? 1.25,
      color: options.color || '#fff8ea',
      bgColor: options.bgColor || 'rgba(20, 30, 42, 0.92)',
      borderColor: options.borderColor || '#d49b4b',
    });
  }

  function spawnSparkParticles(x, y, color = '#ffd56b', count = 10, options = {}) {
    const shape = options.shape || 'circle';
    const minSpeed = options.minSpeed ?? 42;
    const speedSpan = options.speedSpan ?? 58;
    const baseRadius = options.radius ?? 3.2;
    const duration = options.duration ?? 0.65;
    const gravity = options.gravity ?? 0;

    for (let i = 0; i < count; i += 1) {
      const angle = (Math.PI * 2 * i) / count + Math.random() * 0.35;
      const speed = minSpeed + Math.random() * speedSpan;
      gameState.fxParticles.push({
        x,
        y,
        vx: Math.cos(angle) * speed,
        vy: Math.sin(angle) * speed + (options.vyOffset ?? 0),
        gravity,
        shape,
        radius: baseRadius + Math.random() * 2.2,
        color,
        life: duration * 0.72 + Math.random() * (duration * 0.35),
        maxLife: duration,
      });
    }
  }

  function spawnSatisfactionBurst(x, y, multiplier = 1) {
    const heartCount = multiplier >= 2 ? 5 : 3;
    const starCount = multiplier >= 2 ? 7 : 5;
    for (let i = 0; i < heartCount; i += 1) {
      const spreadX = (i - (heartCount - 1) * 0.5) * 18;
      gameState.fxParticles.push({
        x: x + spreadX,
        y: y + (Math.random() - 0.5) * 8,
        vx: spreadX * 0.65,
        vy: -36 - Math.random() * 24,
        gravity: -6,
        shape: 'heart',
        radius: 6 + Math.random() * 1.8,
        color: i % 2 === 0 ? '#ff6f94' : '#ff9cb5',
        life: 0.95 + Math.random() * 0.35,
        maxLife: 1.25,
      });
    }
    spawnSparkParticles(x, y - 6, '#ffd56b', starCount, {
      shape: 'star',
      radius: 5.5,
      minSpeed: 38,
      speedSpan: 48,
      vyOffset: -22,
      gravity: 18,
      duration: 0.9,
    });
  }

  function triggerScreenFeedback({
    shakeDuration = 0.16,
    shakeMagnitude = 3.2,
    flashDuration = 0.2,
    flashColor = '#ffffff',
    flashAlpha = 0.14,
  } = {}) {
    if (shakeMagnitude > 0 && shakeDuration > 0) {
      gameState.screenShakeDuration = shakeDuration;
      gameState.screenShakeTimer = Math.max(gameState.screenShakeTimer || 0, shakeDuration);
      gameState.screenShakeMagnitude = Math.max(gameState.screenShakeMagnitude || 0, shakeMagnitude);
    }
    if (flashAlpha > 0 && flashDuration > 0) {
      gameState.screenFlashDuration = flashDuration;
      gameState.screenFlashTimer = flashDuration;
      gameState.screenFlashAlpha = flashAlpha;
      gameState.screenFlashColor = flashColor;
    }
  }

  function syncPlayerHeldIngredients(player, nextList) {
    const cleaned = Array.isArray(nextList) ? nextList.filter(Boolean).slice(0, 3) : [];
    player.heldIngredients = cleaned;
    player.heldIngredientId = cleaned.length > 0 ? cleaned[cleaned.length - 1] : null;
    if (!player.heldDish) {
      player.heldType = cleaned.length > 0 ? 'INGREDIENT' : null;
    }
    return cleaned;
  }

  function interactWithStation(station) {
    const player = gameState.player;
    if (!player || !station) return false;

    const levelCfg = getLevelConfig(gameState.currentLevel);
    const stCenterX = station.x + station.width * 0.5;
    const stTopY = station.y - 12;

    if (gameState.currentLevel === 1 && headChef.isBriefingActive()) {
      headChef.dismiss();
    }

    if (station.chilledTimer > 0) {
      station.invalidFlashTimer = 0.35;
      audio.playError();
      spawnFloatingText(
        `Station chilled (${station.chilledTimer.toFixed(1)}s)!`,
        stCenterX,
        stTopY,
        {
          duration: 0.9,
          color: '#dcf5ff',
          borderColor: '#6ad1f8',
        }
      );
      return false;
    }

    if (station.type === STATION_TYPES.INGREDIENT_BIN) {
      if (!player.heldDish) {
        const held = getHeldIngredients(player);
        const maxCarry = player.maxHeldIngredients || 3;
        const ing = getIngredientById(station.ingredientId);

        if (held.includes(station.ingredientId)) {
          audio.playChime();
          spawnFloatingText(
            `Carrying ${ing?.shortLabel || station.ingredientId} (${held.length}/${maxCarry})`,
            stCenterX,
            stTopY,
            { duration: 0.8, borderColor: '#38bdf8' }
          );
          return false;
        }

        if (held.length === 0) {
          syncPlayerHeldIngredients(player, [station.ingredientId]);
          audio.playPickup();
          spawnFloatingText(
            `Picked ${ing?.shortLabel || station.ingredientId} (1/${maxCarry})`,
            stCenterX,
            stTopY,
            { duration: 0.9, borderColor: '#38bdf8' }
          );
          return true;
        }

        const candidate = [...held, station.ingredientId];
        const multiEval = evaluateMultiIngredientPlacement([], candidate, levelCfg.recipePool);

        if (multiEval.ok && held.length < maxCarry) {
          const updated = syncPlayerHeldIngredients(player, candidate);
          audio.playPickup();
          const readyTag =
            multiEval.matchedRecipe && multiEval.canAutoComplete
              ? ` • Ready!`
              : '';
          spawnFloatingText(
            `+${ing?.shortLabel || station.ingredientId} (${updated.length}/${maxCarry})${readyTag}`,
            stCenterX,
            stTopY,
            {
              duration: 0.95,
              borderColor: multiEval.matchedRecipe ? '#34d399' : '#38bdf8',
            }
          );
          return true;
        }

        if (held.length === 1) {
          syncPlayerHeldIngredients(player, [station.ingredientId]);
          audio.playPickup();
          spawnFloatingText(
            `Swapped: ${ing?.shortLabel || station.ingredientId} (1/${maxCarry})`,
            stCenterX,
            stTopY,
            { duration: 0.9, borderColor: '#f59e0b' }
          );
          return true;
        }

        audio.playError();
        const errText =
          held.length >= maxCarry
            ? `Tray full (${maxCarry}/${maxCarry})! Head to Prep`
            : `${multiEval.message || 'Pair mismatch!'} [Q] Clear`;
        spawnFloatingText(errText, stCenterX, stTopY, {
          duration: 1.15,
          color: '#ffe0d4',
          bgColor: 'rgba(15, 23, 42, 0.94)',
          borderColor: '#f87171',
        });
        return false;
      }

      audio.playError();
      spawnFloatingText('Serve or plate dish first!', stCenterX, stTopY, {
        duration: 1.0,
        color: '#ffd8cc',
        borderColor: '#f07154',
      });
      return false;
    }

    if (
      station.type === STATION_TYPES.PREP_COUNTER ||
      station.type === STATION_TYPES.PLATING_COUNTER
    ) {
      const held = getHeldIngredients(player);

      if (station.type === STATION_TYPES.PLATING_COUNTER && player.heldDish && !station.platedDish) {
        station.platedDish = player.heldDish;
        player.heldDish = null;
        player.heldType = null;
        audio.playChime();
        spawnFloatingText('Staged on Banana Leaf', stCenterX, stTopY, { duration: 0.9 });
        return true;
      }

      if (station.platedDish && held.length === 0 && !player.heldDish) {
        const recipe = getRecipeById(station.platedDish.recipeId);
        player.heldDish = station.platedDish;
        player.heldType = 'DISH';
        station.platedDish = null;
        station.ingredients = [];
        station.matchedRecipeId = null;
        station.status = 'IDLE';
        audio.playChime();
        spawnFloatingText(
          `Plated ${recipe?.name || 'Dish'}`,
          stCenterX,
          stTopY,
          { duration: 1.0, color: '#d4f5bd', borderColor: '#34d399' }
        );
        return true;
      }

      if (held.length > 0 && !station.platedDish) {
        const poolIds = levelCfg.recipePool;
        const evaluation = evaluateMultiIngredientPlacement(
          station.ingredients,
          held,
          poolIds
        );

        if (!evaluation.ok) {
          station.invalidFlashTimer = 0.7;
          audio.playError();
          spawnFloatingText(evaluation.message, stCenterX, stTopY, {
            duration: 1.45,
            color: '#ffe0d4',
            bgColor: 'rgba(15, 23, 42, 0.94)',
            borderColor: '#f87171',
          });
          return false;
        }

        const addedLabels = held
          .map((id) => getIngredientById(id)?.shortLabel || id)
          .join(' + ');
        station.ingredients = evaluation.nextIngredients;
        syncPlayerHeldIngredients(player, []);

        if (evaluation.matchedRecipe) {
          station.matchedRecipeId = evaluation.matchedRecipe.id;
          const waitingWantExtension = gameState.activeCustomers.some((cust) => {
            if (cust.state === 'LEAVING' || cust.recipeId === evaluation.matchedRecipe.id) {
              return false;
            }
            const r = getRecipeById(cust.recipeId);
            return Boolean(
              r &&
                r.ingredients.length > evaluation.nextIngredients.length &&
                evaluation.nextIngredients.every((id) => r.ingredients.includes(id))
            );
          });
          const shouldAutoPlate =
            evaluation.canAutoComplete || (held.length >= 2 && !waitingWantExtension);

          if (shouldAutoPlate) {
            station.platedDish = createPlatedDish(evaluation.matchedRecipe.id, station.x, station.y);
            station.status = 'READY';
            audio.playCombine();
            spawnSparkParticles(stCenterX, station.y + station.height * 0.5, '#ffe875', 14, {
              shape: 'sparkle',
              radius: 5.2,
              duration: 0.8,
            });
            spawnFloatingText(
              `${evaluation.matchedRecipe.name} Ready!`,
              stCenterX,
              stTopY,
              { duration: 1.25, color: '#d4f5bd', borderColor: '#34d399' }
            );
          } else {
            audio.playChime();
            station.status = 'MIXING';
            spawnFloatingText(
              `${evaluation.matchedRecipe.name} Ready (or +1)`,
              stCenterX,
              stTopY,
              { duration: 1.2, color: '#ffeaa8', borderColor: '#fbbf24' }
            );
          }
        } else {
          audio.playChime();
          station.status = 'MIXING';
          spawnFloatingText(`+ ${addedLabels}`, stCenterX, stTopY, {
            duration: 0.9,
          });
        }
        return true;
      }

      // Empty hands while a valid recipe is ready to combine & plate manually
      if (held.length === 0 && !player.heldDish && station.ingredients.length >= 2) {
        const combined = combineAndPlateIngredients(station.ingredients, levelCfg.recipePool);
        if (combined.ok) {
          player.heldDish = createPlatedDish(combined.recipe.id, player.x, player.y);
          player.heldType = 'DISH';
          station.ingredients = [];
          station.matchedRecipeId = null;
          station.status = 'IDLE';
          audio.playCombine();
          spawnSparkParticles(stCenterX, station.y + station.height * 0.5, '#ffe875', 12, {
            shape: 'sparkle',
            radius: 5.0,
            duration: 0.78,
          });
          spawnFloatingText(`Plated ${combined.dishName}!`, stCenterX, stTopY, {
            duration: 1.1,
            color: '#d4f5bd',
            borderColor: '#34d399',
          });
          return true;
        }
      }

      // Holding dish or ingredients when station already holds a finished dish
      if (player.heldDish || (held.length > 0 && station.platedDish)) {
        station.invalidFlashTimer = 0.5;
        audio.playError();
        spawnFloatingText('Take plated dish first!', stCenterX, stTopY, {
          duration: 1.0,
          color: '#ffe0d4',
          borderColor: '#f87171',
        });
      }

      return false;
    }

    if (station.type === STATION_TYPES.SERVING_COUNTER) {
      if (!player.heldDish) {
        const bayGuest = gameState.activeCustomers.find(
          (c) => c.slotIndex === station.slotIndex && c.state !== 'LEAVING'
        );
        if (bayGuest) {
          const wanted = getRecipeById(bayGuest.recipeId);
          spawnFloatingText(
            `${bayGuest.name} wants ${wanted?.name || 'an order'}`,
            stCenterX,
            stTopY,
            { duration: 1.05 }
          );
        }
        return false;
      }

      const dish = player.heldDish;
      const bayCustomer = gameState.activeCustomers.find(
        (c) => c.slotIndex === station.slotIndex && c.state !== 'LEAVING'
      );

      let servedCustomer = null;
      if (bayCustomer) {
        if (isOrderMatch(dish.recipeId, bayCustomer.recipeId)) {
          servedCustomer = bayCustomer;
        } else {
          const wanted = getRecipeById(bayCustomer.recipeId);
          station.invalidFlashTimer = 0.55;
          audio.playError();
          spawnFloatingText(
            `${bayCustomer.name} wants ${wanted?.name || 'another dish'}!`,
            stCenterX,
            stTopY,
            { duration: 1.2, color: '#ffe0d4', borderColor: '#f07154' }
          );
          return false;
        }
      } else {
        servedCustomer = gameState.activeCustomers.find(
          (c) => c.state !== 'LEAVING' && isOrderMatch(dish.recipeId, c.recipeId)
        );
      }

      if (!servedCustomer) {
        station.invalidFlashTimer = 0.55;
        audio.playError();
        spawnFloatingText('No guest ordered that dish!', stCenterX, stTopY, {
          duration: 1.15,
          color: '#ffe0d4',
          borderColor: '#f07154',
        });
        return false;
      }

      const recipe = getRecipeById(dish.recipeId);
      const scoreInfo = calculateServeScore({
        recipe,
        combo: gameState.combo,
        customer: servedCustomer,
        levelTimer: gameState.timer,
        maxTimer: gameState.maxTimer,
      });

      station.servedDish = dish;
      station.servedFlashTimer = 1.8;
      player.heldDish = null;
      player.heldType = null;

      gameState.ordersServed += 1;
      gameState.score += scoreInfo.totalPoints;
      gameState.comboStreak += 1;
      gameState.maxCombo = Math.max(gameState.maxCombo, scoreInfo.multiplier);
      gameState.totalSpeedBonus += scoreInfo.speedBonus;
      gameState.combo = scoreInfo.nextCombo;
      gameState.activeCustomers = gameState.activeCustomers.filter(
        (c) => c.id !== servedCustomer.id
      );

      audio.playOrderServed(scoreInfo.multiplier);
      headChef.reportOrderServed({
        chefDesignation: gameState.chefTitle,
        ordersServed: gameState.ordersServed,
        ordersTarget: gameState.ordersTarget,
        combo: scoreInfo.multiplier,
        dishName: recipe?.name || '',
      });

      spawnSatisfactionBurst(stCenterX, station.y - 16, scoreInfo.multiplier);
      triggerScreenFeedback({
        shakeDuration: 0.14,
        shakeMagnitude: scoreInfo.multiplier >= 2 ? 3.2 : 2.0,
        flashDuration: 0.22,
        flashColor: scoreInfo.multiplier >= 2 ? '#ffd56b' : '#7de09c',
        flashAlpha: scoreInfo.multiplier >= 2 ? 0.15 : 0.11,
      });
      const pointsLabel = scoreInfo.multiplier >= 2
        ? `+${scoreInfo.totalPoints} pts (x${scoreInfo.multiplier}!)`
        : `+${scoreInfo.totalPoints} pts!`;
      spawnFloatingText(pointsLabel, stCenterX, stTopY - 8, {
        duration: 1.25,
        color: '#ffe999',
        borderColor: '#f5c26b',
      });

      if (scoreInfo.speedBonus > 0) {
        spawnFloatingText(`+${scoreInfo.speedBonus} Speed Bonus`, stCenterX, stTopY + 18, {
          duration: 1.05,
          vy: -20,
          color: '#bce8ff',
          borderColor: '#5eb8e8',
        });
      }

      syncHUD(gameState);
      if (gameState.ordersServed >= gameState.ordersTarget) {
        finishShift(true);
      }
      return true;
    }

    return false;
  }

  function setChefNavigationPath(player, goalPoint, pendingStationId = null) {
    if (!player || !goalPoint) return;
    const startCenter = {
      x: player.x + player.width * 0.5,
      y: player.y + player.height * 0.5,
    };
    const path = findShortestPath(
      startCenter,
      goalPoint,
      gameState.stations,
      layout.floorBounds,
      player.width,
      player.height
    );
    if (path.length > 0) {
      player.moveTarget = path[0];
      player.pathQueue = path.slice(1);
    } else {
      player.moveTarget = { x: goalPoint.x, y: goalPoint.y };
      player.pathQueue = [];
    }
    player.pendingStationId = pendingStationId;
    player.stallTimer = 0;
  }

  function handleCanvasClick(event) {
    if (event.button !== 0) return;
    if (gameState.gamePhase !== GAME_PHASES.PLAYING) return;
    if (storyFreezeActive || timeTaskSession) return;
    const player = gameState.player;
    if (!player) return;

    audio.unlock();
    const world = renderer.screenToWorld(event.clientX, event.clientY);
    let clickedStation = findStationAtPoint(world.x, world.y, gameState.stations, 12);

    // Allow clicking directly on a waiting customer at the top pass to serve their bay
    if (!clickedStation && Array.isArray(gameState.activeCustomers)) {
      const clickedCust = gameState.activeCustomers.find(
        (c) =>
          c.state !== 'LEAVING' &&
          world.x >= c.x - 18 &&
          world.x <= c.x + (c.width || 46) + 18 &&
          world.y >= c.y - 22 &&
          world.y <= c.y + (c.height || 52) + 20
      );
      if (clickedCust) {
        clickedStation = gameState.stations.find(
          (s) => s.type === STATION_TYPES.SERVING_COUNTER && s.slotIndex === clickedCust.slotIndex
        );
      }
    }

    if (clickedStation) {
      if (withinProximityRadius(player, clickedStation, clickedStation.interactionRadius)) {
        player.moveTarget = null;
        player.pathQueue = [];
        player.pendingStationId = null;
        interactWithStation(clickedStation);
      } else {
        const approach = computeStationApproachPoint(
          player,
          clickedStation,
          gameState.stations,
          layout.floorBounds
        );
        if (approach) {
          setChefNavigationPath(player, approach, clickedStation.id);
        }
      }
      return;
    }

    // Open-floor click/touch: shortest obstacle-free A* path within arena bounds
    const fb = layout.floorBounds;
    const halfW = player.width * 0.5;
    const halfH = player.height * 0.5;
    const clampedGoal = {
      x: Math.max(fb.x + halfW, Math.min(fb.x + fb.width - halfW, world.x)),
      y: Math.max(fb.y + halfH, Math.min(fb.y + fb.height - halfH, world.y)),
    };
    setChefNavigationPath(player, clampedGoal, null);
  }

  function toggleMute() {
    const nextMuted = audio.toggleMute();
    setMutedPreference(nextMuted);
    setState({ muted: nextMuted }, 'muteToggle');
    cutscene.setVoiceEnabled(!nextMuted);
  }

  function togglePause() {
    if (gameState.gamePhase === GAME_PHASES.PLAYING) {
      inputState.keys.clear();
      setGamePhase(GAME_PHASES.PAUSED, 'pause');
    } else if (gameState.gamePhase === GAME_PHASES.PAUSED) {
      lastFrameTime = typeof performance !== 'undefined' ? performance.now() : Date.now();
      setGamePhase(GAME_PHASES.PLAYING, 'resume');
    }
  }

  function syncFullscreenButton() {
    if (!els.btnFullscreen) return;
    const isFs = typeof document !== 'undefined' && Boolean(document.fullscreenElement);
    els.btnFullscreen.setAttribute('aria-pressed', String(isFs));
    els.btnFullscreen.textContent = isFs ? 'Exit Full' : 'Fullscreen';
  }

  function toggleFullscreen() {
    if (typeof document === 'undefined') return;
    try {
      if (!document.fullscreenElement) {
        const target = els.appShell || document.documentElement;
        if (target && typeof target.requestFullscreen === 'function') {
          const maybePromise = target.requestFullscreen();
          if (maybePromise && typeof maybePromise.catch === 'function') {
            maybePromise.catch(() => {});
          }
        }
      } else if (typeof document.exitFullscreen === 'function') {
        const maybePromise = document.exitFullscreen();
        if (maybePromise && typeof maybePromise.catch === 'function') {
          maybePromise.catch(() => {});
        }
      }
    } catch (_err) {
      // Safe fallback when fullscreen API is restricted
    }
  }

  function restartCurrentShift() {
    if (gameState.gamePhase === GAME_PHASES.WELCOME) return;
    audio.unlock();
    els.overlayModal?.classList.add('is-hidden');
    loadShiftArena(gameState.currentLevel || 1, GAME_PHASES.PLAYING, { skipStory: true });
    headChef.say('Fresh counter, fresh start! Let us ace this shift!', {
      tag: 'RESTART',
      mood: 'excited',
      duration: 4,
    });
  }

  function registerListeners() {
    window.addEventListener('keydown', (event) => {
      const tag = event.target?.tagName;
      if (tag === 'INPUT' || tag === 'SELECT' || tag === 'TEXTAREA') return;

      const code = event.code;
      inputState.keys.add(code);

      if (storyFreezeActive) {
        if (code === 'Space' && tag !== 'BUTTON' && !event.repeat) {
          event.preventDefault();
          audio.unlock();
          cutscene.togglePlayPause();
        } else if (code === 'KeyP' && !event.repeat) {
          event.preventDefault();
          cutscene.togglePlayPause();
        } else if (code === 'KeyM' && !event.repeat) {
          toggleMute();
        } else if ((code === 'Enter' || code === 'NumpadEnter' || code === 'Escape') && !event.repeat) {
          event.preventDefault();
          audio.unlock();
          dismissStoryModal();
        }
        return;
      }

      if (timeTaskSession) {
        if ((code === 'Escape' || code === 'KeyP') && !event.repeat) {
          event.preventDefault();
          closeTimeTaskModal(true);
        }
        return;
      }

      if (
        (code === 'Enter' || code === 'NumpadEnter' || code === 'Space') &&
        tag !== 'BUTTON' &&
        !event.repeat &&
        els.overlayModal &&
        !els.overlayModal.classList.contains('is-hidden')
      ) {
        if (
          gameState.gamePhase === GAME_PHASES.LEVEL_COMPLETE &&
          (gameState.currentLevel || 1) < TOTAL_LEVELS
        ) {
          event.preventDefault();
          audio.unlock();
          els.overlayModal.classList.add('is-hidden');
          loadShiftArena((gameState.currentLevel || 1) + 1, GAME_PHASES.PLAYING);
          return;
        }
        if (gameState.gamePhase === GAME_PHASES.GAME_OVER) {
          event.preventDefault();
          audio.unlock();
          els.overlayModal.classList.add('is-hidden');
          loadShiftArena(gameState.currentLevel || 1, GAME_PHASES.PLAYING);
          return;
        }
      }

      if (code === 'KeyP' || code === 'Escape') {
        if (els.overlayModal && !els.overlayModal.classList.contains('is-hidden')) {
          const isEndModal =
            gameState.gamePhase === GAME_PHASES.LEVEL_COMPLETE ||
            gameState.gamePhase === GAME_PHASES.GAME_OVER;
          if (!isEndModal) {
            els.overlayModal.classList.add('is-hidden');
            focusWelcomeInput(false);
          }
        } else {
          togglePause();
        }
      } else if (code === 'KeyM') {
        toggleMute();
      } else if (code === 'KeyF') {
        toggleFullscreen();
      } else if (code === 'KeyT' && gameState.gamePhase === GAME_PHASES.PLAYING) {
        if (!event.repeat) {
          event.preventDefault();
          openTimeTaskModal();
        }
      } else if (
        (code === 'Space' || code === 'KeyE') &&
        gameState.gamePhase === GAME_PHASES.PLAYING
      ) {
        event.preventDefault();
        audio.unlock();
        if (!event.repeat) {
          const target = findNearestInteractable(
            gameState.player,
            gameState.stations,
            gameState.player?.interactRange
          );
          if (target) {
            interactWithStation(target);
          }
        }
      } else if (
        (code === 'KeyQ' || code === 'KeyR') &&
        gameState.gamePhase === GAME_PHASES.PLAYING
      ) {
        if (!event.repeat && gameState.player) {
          if (getHeldIngredients(gameState.player).length > 0 || gameState.player.heldDish) {
            syncPlayerHeldIngredients(gameState.player, []);
            gameState.player.heldDish = null;
            gameState.player.heldType = null;
            audio.playChime();
            spawnFloatingText('Cleared hands', gameState.player.x + 22, gameState.player.y - 10, {
              duration: 0.8,
            });
          } else {
            const nearby = findNearestInteractable(
              gameState.player,
              gameState.stations,
              gameState.player?.interactRange
            );
            if (nearby && nearby.ingredients?.length > 0 && !nearby.platedDish) {
              nearby.ingredients = [];
              nearby.matchedRecipeId = null;
              nearby.status = 'IDLE';
              audio.playChime();
              spawnFloatingText('Cleared mix', nearby.x + nearby.width * 0.5, nearby.y - 12, {
                duration: 0.85,
              });
            }
          }
        }
      }
    });

    els.canvas?.addEventListener('pointerdown', handleCanvasClick);

    window.addEventListener('keyup', (event) => {
      inputState.keys.delete(event.code);
    });

    window.addEventListener('blur', () => {
      inputState.keys.clear();
    });

    window.addEventListener('focus', () => {
      lastFrameTime = typeof performance !== 'undefined' ? performance.now() : Date.now();
    });

    document.addEventListener('visibilitychange', () => {
      inputState.keys.clear();
      lastFrameTime = typeof performance !== 'undefined' ? performance.now() : Date.now();
      if (document.hidden && gameState.gamePhase === GAME_PHASES.PLAYING) {
        setGamePhase(GAME_PHASES.PAUSED, 'tabHidden');
      }
    });

    els.chefNameInput?.addEventListener('input', (event) => {
      syncDesignationPreview(event.target.value);
    });
    els.chefNameInput?.addEventListener('keyup', (event) => {
      syncDesignationPreview(event.target.value);
    });
    els.chefNameInput?.addEventListener('change', (event) => {
      syncDesignationPreview(event.target.value);
    });

    function handleWelcomeStart(event) {
      if (event) event.preventDefault();
      if (!els.welcomeModal || els.welcomeModal.classList.contains('is-hidden')) return;
      audio.unlock();
      const name = resolveChefName(els.chefNameInput?.value);
      const updated = saveChefProfile(name);
      hydrateStateFromSave(updated);
      const startShift = updated.unlockedLevel || 1;
      els.chefNameInput?.blur();
      els.welcomeModal.classList.add('is-hidden');
      loadShiftArena(startShift, GAME_PHASES.PLAYING, { onboarding: startShift === 1 });
    }

    els.welcomeForm?.addEventListener('submit', handleWelcomeStart);
    els.btnStartGame?.addEventListener('click', handleWelcomeStart);
    els.chefNameInput?.addEventListener('keydown', (event) => {
      if (event.key === 'Enter' || event.code === 'Enter' || event.code === 'NumpadEnter') {
        handleWelcomeStart(event);
      }
    });

    els.btnOpenLevels?.addEventListener('click', () => {
      audio.unlock();
      if (els.welcomeModal && !els.welcomeModal.classList.contains('is-hidden')) {
        const name = resolveChefName(els.chefNameInput?.value);
        const updated = saveChefProfile(name);
        hydrateStateFromSave(updated);
        syncDesignationPreview(els.chefNameInput?.value || '');
      }
      openLevelSelectModal();
    });

    els.btnLevels?.addEventListener('click', () => {
      audio.unlock();
      openLevelSelectModal();
    });

    els.btnCloseOverlay?.addEventListener('click', () => {
      if (timeTaskSession) {
        closeTimeTaskModal(true);
        return;
      }
      els.overlayModal?.classList.add('is-hidden');
      focusWelcomeInput(false);
    });

    els.btnStoryBegin?.addEventListener('click', dismissStoryModal);
    els.btnStoryPlayPause?.addEventListener('click', () => {
      audio.unlock();
      cutscene.togglePlayPause();
    });
    els.storyCanvas?.addEventListener('click', () => {
      audio.unlock();
      cutscene.togglePlayPause();
    });
    els.btnStoryReplay?.addEventListener('click', () => {
      audio.unlock();
      cutscene.replay();
    });
    els.btnStoryVoice?.addEventListener('click', () => {
      audio.unlock();
      cutscene.setVoiceEnabled(!cutscene.isVoiceEnabled());
    });
    els.storyProgressTrack?.addEventListener('click', (event) => {
      audio.unlock();
      const rect = els.storyProgressTrack.getBoundingClientRect?.();
      if (!rect || !rect.width) return;
      const ratio = Math.max(0, Math.min(1, (event.clientX - rect.left) / rect.width));
      cutscene.seekRatio(ratio);
    });
    els.btnTimeTask?.addEventListener('click', openTimeTaskModal);
    els.btnRestart?.addEventListener('click', restartCurrentShift);
    els.btnPause?.addEventListener('click', togglePause);
    els.btnMute?.addEventListener('click', toggleMute);
    els.btnFullscreen?.addEventListener('click', toggleFullscreen);
    document.addEventListener('fullscreenchange', syncFullscreenButton);
    els.headchefNext?.addEventListener('click', () => {
      audio.unlock();
      const hasMore = headChef.nextStep();
      if (hasMore) {
        audio.playChime();
      } else {
        audio.playBell();
      }
    });
    els.headchefDismiss?.addEventListener('click', () => headChef.dismiss());
  }

  function updatePlaying(dt) {
    if (storyFreezeActive || timeTaskSession) return;
    const player = gameState.player;
    if (!player) return;

    let moveX = 0;
    let moveY = 0;
    if (inputState.keys.has('KeyA') || inputState.keys.has('ArrowLeft')) moveX -= 1;
    if (inputState.keys.has('KeyD') || inputState.keys.has('ArrowRight')) moveX += 1;
    if (inputState.keys.has('KeyW') || inputState.keys.has('ArrowUp')) moveY -= 1;
    if (inputState.keys.has('KeyS') || inputState.keys.has('ArrowDown')) moveY += 1;

    const moveResult = updatePlayerChef(
      player,
      { x: moveX, y: moveY },
      gameState.stations,
      layout.floorBounds,
      dt
    );

    // Update station feedback timers
    for (const st of gameState.stations) {
      if (st.servedFlashTimer > 0) {
        st.servedFlashTimer = Math.max(0, st.servedFlashTimer - dt);
        if (st.servedFlashTimer === 0) {
          st.servedDish = null;
        }
      }
      if (st.invalidFlashTimer > 0) {
        st.invalidFlashTimer = Math.max(0, st.invalidFlashTimer - dt);
      }
      if (st.chilledTimer > 0) {
        st.chilledTimer = Math.max(0, st.chilledTimer - dt);
      }
    }

    // Update spark particles, floating feedback callouts, and subtle screen shake/flash
    if (gameState.screenShakeTimer > 0) {
      gameState.screenShakeTimer = Math.max(0, gameState.screenShakeTimer - dt);
      if (gameState.screenShakeTimer === 0) {
        gameState.screenShakeMagnitude = 0;
      }
    }
    if (gameState.screenFlashTimer > 0) {
      gameState.screenFlashTimer = Math.max(0, gameState.screenFlashTimer - dt);
    }

    if (gameState.fxParticles.length > 0) {
      for (const p of gameState.fxParticles) {
        if (p.gravity) {
          p.vy += p.gravity * dt;
        }
        p.x += p.vx * dt;
        p.y += p.vy * dt;
        p.life -= dt;
      }
      gameState.fxParticles = gameState.fxParticles.filter((p) => p.life > 0);
    }

    if (gameState.floatingTexts.length > 0) {
      for (const ft of gameState.floatingTexts) {
        ft.y += ft.vy * dt;
        ft.life -= dt;
      }
      gameState.floatingTexts = gameState.floatingTexts.filter((ft) => ft.life > 0);
    }

    // Auto-interact when click-to-station navigation reaches the target station
    if (player.pendingStationId) {
      const targetStation = gameState.stations.find((s) => s.id === player.pendingStationId);
      if (
        targetStation &&
        (moveResult.arrivedAtTarget ||
          withinProximityRadius(player, targetStation, targetStation.interactionRadius))
      ) {
        player.moveTarget = null;
        player.pathQueue = [];
        player.pendingStationId = null;
        interactWithStation(targetStation);
      }
    }

    const nearest = findNearestInteractable(player, gameState.stations, player.interactRange);
    highlightedStationId = nearest ? nearest.id : null;

    // Seamless bump-to-serve when pushing directly into a matching customer's service bay
    if (
      player.heldDish &&
      nearest &&
      nearest.type === STATION_TYPES.SERVING_COUNTER &&
      moveY < 0
    ) {
      const playerCenterX = player.x + player.width * 0.5;
      const touchingFrontFace =
        player.y <= nearest.y + nearest.height + 3 &&
        playerCenterX >= nearest.x &&
        playerCenterX <= nearest.x + nearest.width;
      if (touchingFrontFace) {
        const bayGuest = gameState.activeCustomers.find(
          (c) => c.slotIndex === nearest.slotIndex && c.state !== 'LEAVING'
        );
        if (bayGuest && isOrderMatch(player.heldDish.recipeId, bayGuest.recipeId)) {
          interactWithStation(nearest);
        }
      }
    }

    const hazardEvents = hazardEngine.update(dt, player);
    for (const evt of hazardEvents) {
      const hz = evt.hazard;
      if (evt.kind === 'TELEGRAPH_START') {
        audio.playHazardWarning(hz?.type);
        headChef.reportHazardAlert(hz?.type, false, gameState.chefTitle, hz?.label);
      } else if (evt.kind === 'ACTIVE_START') {
        if (hz?.effect === HAZARD_EFFECTS.CHILL_STATION && hz.targetStationId) {
          const frozenStation = gameState.stations.find((s) => s.id === hz.targetStationId);
          if (frozenStation) {
            frozenStation.chilledTimer = Math.max(
              frozenStation.chilledTimer || 0,
              hz.activeDuration || 2.8
            );
            spawnFloatingText(
              'Station Chilled!',
              frozenStation.x + frozenStation.width * 0.5,
              frozenStation.y - 14,
              {
                duration: 1.0,
                color: '#dff6ff',
                borderColor: '#76d6ff',
              }
            );
          }
        }
      } else if (evt.kind === 'ACTIVE_END') {
        if (hz?.targetStationId) {
          const frozenStation = gameState.stations.find((s) => s.id === hz.targetStationId);
          if (frozenStation) {
            frozenStation.chilledTimer = 0;
          }
        }
      } else if (evt.kind === 'PLAYER_IMPACT') {
        audio.playHazardImpact();
        headChef.reportHazardAlert(hz?.type, true, gameState.chefTitle, hz?.label);
        const px = player.x + player.width * 0.5;
        const py = player.y - 18;
        const isFrostOrGust =
          hz?.type === HAZARD_TYPES.GUST_DRAFT || hz?.type === HAZARD_TYPES.SLIPPERY_FROST;
        spawnSparkParticles(
          px,
          player.y + player.height * 0.5,
          isFrostOrGust ? '#9be8ff' : '#ff985c',
          10,
          { shape: 'sparkle', radius: 4.0, duration: 0.55 }
        );
        triggerScreenFeedback({
          shakeDuration: 0.24,
          shakeMagnitude: 4.8,
          flashDuration: 0.22,
          flashColor: isFrostOrGust ? '#7de0ff' : '#ff6f4c',
          flashAlpha: 0.16,
        });
        if (hz?.type === HAZARD_TYPES.GUST_DRAFT) {
          spawnFloatingText('Mist Gust!', px, py, {
            duration: 0.95,
            color: '#e1f6ff',
            borderColor: '#8ad4ff',
          });
        } else if (hz?.type === HAZARD_TYPES.SLIPPERY_FROST) {
          spawnFloatingText('Frost Chill!', px, py, {
            duration: 0.95,
            color: '#dcf5ff',
            borderColor: '#6ad1f8',
          });
        } else if (hz?.type === HAZARD_TYPES.HOT_PAN_FLARE) {
          spawnFloatingText(hz?.shape === 'TILE' ? 'Hot Tile!' : 'Thermal Flare!', px, py, {
            duration: 0.95,
            color: '#ffe2c2',
            borderColor: '#ff8a47',
          });
        } else {
          spawnFloatingText('Steam Slow!', px, py, {
            duration: 0.95,
            color: '#ffffff',
            borderColor: '#c8dfee',
          });
        }
      } else if (evt.kind === 'ACTIVE_OVERLAP' && hz) {
        if (hz.slowMultiplier < 1 && hz.slowDuration > 0) {
          player.slowTimer = Math.max(player.slowTimer || 0, hz.slowDuration);
          player.slowFactor = Math.min(player.slowFactor || 1, hz.slowMultiplier);
          player.hazardLabel =
            hz.type === HAZARD_TYPES.SLIPPERY_FROST ? 'CHILLED' : 'SLOWED';
        }
        if (hz.pushForce > 0) {
          player.pushVx = (player.pushVx || 0) + (hz.pushX || 0) * hz.pushForce;
          player.pushVy = (player.pushVy || 0) + (hz.pushY || 0) * hz.pushForce;
        }
      }
    }

    const nextTimer = Math.max(0, gameState.timer - dt);
    gameState.timer = nextTimer;

    // Update customer arrivals, patience countdowns, and leaving guests
    const customerUpdate = customerSpawner.update(
      gameState.activeCustomers,
      dt,
      gameState.ordersServed
    );
    gameState.activeCustomers = customerUpdate.customers;
    for (const evt of customerUpdate.events) {
      if (evt.kind === 'CUSTOMER_ARRIVED') {
        audio.playChime();
        const dishName = getRecipeById(evt.customer.recipeId)?.name || 'an order';
        const waitingCount = gameState.activeCustomers.filter((c) => c.state !== 'LEAVING').length;
        headChef.reportCustomerWave({
          chefDesignation: gameState.chefTitle,
          guestName: evt.customer.name,
          dishName,
          waitingCount,
        });
      } else if (evt.kind === 'CUSTOMER_LOST') {
        audio.playError();
        gameState.combo = 1;
        gameState.comboStreak = 0;
        headChef.say(
          `${evt.customer.name} left! Stay sharp on the pass, ${gameState.chefTitle}!`,
          { tag: 'PATIENCE LOST', mood: 'alert', duration: 3.6 }
        );
        spawnFloatingText(
          `${evt.customer.name} left!`,
          evt.customer.x + 23,
          evt.customer.y + 52,
          { duration: 1.2, color: '#ffd6d6', borderColor: '#ef5d5d' }
        );
      }
    }

    headChef.observeCountdownMilestones({
      timer: nextTimer,
      maxTimer: gameState.maxTimer,
      chefDesignation: gameState.chefTitle,
      ordersServed: gameState.ordersServed,
      ordersTarget: gameState.ordersTarget,
    });

    const currentWhole = Math.ceil(nextTimer);
    if (currentWhole !== lastWholeSecond) {
      lastWholeSecond = currentWhole;
      if (currentWhole > 0 && currentWhole <= 5) {
        audio.playCountdownTick(currentWhole);
      } else if (currentWhole > 5 && currentWhole < 10) {
        audio.playTick(false);
      }
    }

    tutorialGuide = computeLevel1TutorialGuide(gameState);
    if (tutorialGuide && !headChef.isBriefingActive()) {
      headChef.syncTutorialStep(tutorialGuide, gameState.chefTitle);
    }

    if (gameState.ordersServed >= gameState.ordersTarget) {
      finishShift(true);
    } else if (nextTimer <= 0) {
      finishShift(false);
    }
  }

  // Subscribe HUD updates to state mutations
  subscribe((state) => syncHUD(state));

  // Pre-fill saved profile in Welcome modal
  if (els.chefNameInput && gameState.chefName) {
    els.chefNameInput.value = gameState.chefName;
  }
  syncDesignationPreview(gameState.chefName);

  // Keep canvas crisp & framed cleanly on desktop viewport resizes without ResizeObserver loops
  let resizeQueued = false;
  const handleViewportResize = () => {
    if (resizeQueued) return;
    resizeQueued = true;
    const execResize = () => {
      resizeQueued = false;
      renderer.resizeCanvas();
    };
    if (typeof window.requestAnimationFrame === 'function') {
      window.requestAnimationFrame(execResize);
    } else {
      execResize();
    }
  };
  window.addEventListener('resize', handleViewportResize);
  if (typeof ResizeObserver === 'function' && els.canvasFrame) {
    const frameObserver = new ResizeObserver(handleViewportResize);
    frameObserver.observe(els.canvasFrame);
  }

  registerListeners();
  renderer.resizeCanvas();
  loadShiftArena(1, GAME_PHASES.WELCOME);
  headChef.triggerEvent('WELCOME');
  focusWelcomeInput(true);
  if (typeof window.requestAnimationFrame === 'function') {
    window.requestAnimationFrame(() => focusWelcomeInput(true));
  }

  // Master requestAnimationFrame loop with clamped deltaTime (max 0.05s)
  lastFrameTime = typeof performance !== 'undefined' ? performance.now() : Date.now();

  function gameLoop(now) {
    const dt = clampDeltaSeconds(now, lastFrameTime, MAX_DELTA_SECONDS);
    lastFrameTime = now;

    if (storyFreezeActive) {
      cutscene.update(dt);
      window.requestAnimationFrame(gameLoop);
      return;
    }

    gameState.elapsedTime += dt;
    headChef.update(dt);

    if (gameState.gamePhase === GAME_PHASES.PLAYING) {
      updatePlaying(dt);
    }

    syncHUD(gameState);

    renderer.renderFrame(gameState, {
      floorBounds: layout.floorBounds,
      highlightedStationId,
      tutorialGuide,
      headChefVisualState: headChef.getVisualState(),
    });

    window.requestAnimationFrame(gameLoop);
  }

  window.requestAnimationFrame(gameLoop);
}

if (typeof document !== 'undefined') {
  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', bootstrap);
  } else {
    bootstrap();
  }
}
