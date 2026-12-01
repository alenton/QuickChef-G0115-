/**
 * QuickChef(G0115) — Expressive 2D Head Chef Sprite & Interactive Callout Engine
 * Renders an animated 2D Head Chef guide on the canvas and drives interactive
 * onboarding rules, mountain-lodge banter, combo cheers, and hazard alerts.
 */

import { getHeldIngredients } from './entities.js';
import { getIngredientById, getRecipeById } from './recipes.js';

export const HEAD_CHEF_MOODS = Object.freeze({
  CHEERFUL: 'cheerful',
  ALERT: 'alert',
  PROUD: 'proud',
  EXCITED: 'excited',
  WAVING: 'waving',
});

export const TUTORIAL_SCRIPTS = Object.freeze({
  WELCOME: [
    'Welcome to the Grand Alpine Lodge! Enter your chef name and tie on your apron.',
    'Twelve snowy kitchen shifts await — keep the dosa tawa hot and the filter kaapi flowing!',
  ],
  CONTROLS: 'Use WASD or Arrow Keys to move, Space/E to grab, cook, and serve on banana leaves, and Q/R to compost!',
  HAZARD_WARNING: 'Heads up, chef! Step out of yellow floor warnings before steam or frost erupts!',
  COMBO_PRAISE: 'Magnifique! Look at that banana-leaf service combo climbing!',
  TIME_LOW: 'Final rush on the lodge clock — plate fast on banana leaves and ring the service bells!',
  LEVEL_WON: 'Bravo, chef! The lodge guests are raving — next mountain shift unlocked!',
  LEVEL_LOST: 'The blizzard beat the clock this time. Catch your breath and try that shift again!',
});

const HAZARD_LABELS = Object.freeze({
  STEAM_VENT: 'steam vent',
  SLIPPERY_FROST: 'icy frost patch',
  HOT_PAN_FLARE: 'tawa flare',
  GUST_DRAFT: 'alpine gust',
});

export function formatOrderCountCallout({
  chefDesignation = 'Chef Guest',
  ordersServed = 1,
  ordersTarget = 4,
  combo = 1,
  dishName = '',
}) {
  const nameTag = chefDesignation || 'Chef Guest';
  const remaining = Math.max(0, ordersTarget - ordersServed);
  const comboBadge = combo >= 2 ? ` x${combo} Combo` : '';

  if (remaining === 0) {
    return {
      tag: `${ordersServed}/${ordersTarget} COMPLETE!`,
      mood: HEAD_CHEF_MOODS.PROUD,
      text: `Clean sweep, ${nameTag}! All ${ordersTarget} orders served${combo >= 2 ? ` on an x${combo} streak` : ''}!`,
    };
  }

  if (remaining === 1) {
    return {
      tag: combo >= 2 ? `x${combo} • 1 LEFT` : `${ordersServed}/${ordersTarget} SERVED`,
      mood: HEAD_CHEF_MOODS.EXCITED,
      text: `${ordersServed} down, 1 to go, ${nameTag}!${comboBadge ? ` ${comboBadge} — final dish!` : ' Final order ahead!'}`,
    };
  }

  const dishNote = dishName && ordersServed === 1 ? ` Nice ${dishName}!` : '';
  const streakNote = combo >= 2 ? ` (${comboBadge} streak!)` : '';
  return {
    tag: combo >= 2 ? `x${combo} • ${ordersServed}/${ordersTarget}` : `${ordersServed}/${ordersTarget} SERVED`,
    mood: combo >= 2 ? HEAD_CHEF_MOODS.PROUD : HEAD_CHEF_MOODS.EXCITED,
    text: `${ordersServed} down, ${remaining} to go, ${nameTag}!${streakNote}${dishNote}`,
  };
}

export function formatCountdownMilestone({
  secondsLeft,
  chefDesignation = 'Chef Guest',
  ordersServed = 0,
  ordersTarget = 4,
  isHalfway = false,
}) {
  const nameTag = chefDesignation || 'Chef Guest';
  const remaining = Math.max(0, ordersTarget - ordersServed);

  if (isHalfway) {
    return {
      tag: 'HALFWAY',
      mood: HEAD_CHEF_MOODS.CHEERFUL,
      text: `Halfway mark, ${nameTag}! ${ordersServed} served, ${remaining} left on the board!`,
    };
  }
  if (secondsLeft === 30) {
    return {
      tag: '30s LEFT',
      mood: HEAD_CHEF_MOODS.EXCITED,
      text: `30 seconds left, ${nameTag}! ${remaining} more dish${remaining === 1 ? '' : 'es'} to plate!`,
    };
  }
  if (secondsLeft === 15) {
    return {
      tag: '15s RUSH',
      mood: HEAD_CHEF_MOODS.ALERT,
      text: `15 seconds on the clock, ${nameTag}! ${remaining} left — keep the banana leaves flying!`,
    };
  }
  if (secondsLeft === 10) {
    return {
      tag: '10s LEFT!',
      mood: HEAD_CHEF_MOODS.ALERT,
      text: `10 seconds, ${nameTag}! Final alpine sprint — ${remaining} to go!`,
    };
  }
  if (secondsLeft === 5) {
    return {
      tag: '5s COUNTDOWN!',
      mood: HEAD_CHEF_MOODS.ALERT,
      text: `5... 4... 3... Finish strong, ${nameTag}!`,
    };
  }
  return null;
}

function drawRoundedRect(ctx, x, y, width, height, radius = 6) {
  const r = Math.min(radius, width * 0.5, height * 0.5);
  ctx.beginPath();
  ctx.moveTo(x + r, y);
  ctx.lineTo(x + width - r, y);
  ctx.quadraticCurveTo(x + width, y, x + width, y + r);
  ctx.lineTo(x + width, y + height - r);
  ctx.quadraticCurveTo(x + width, y + height, x + width - r, y + height);
  ctx.lineTo(x + r, y + height);
  ctx.quadraticCurveTo(x, y + height, x, y + height - r);
  ctx.lineTo(x, y + r);
  ctx.quadraticCurveTo(x, y, x + r, y);
  ctx.closePath();
}

/**
 * Builds an energetic, fun mountain-lodge onboarding sequence tailored to
 * the player's current chef designation ("Chef [Name]" or "Sous Chef [Name]").
 */
export function buildIntroSequence(chefDesignation = 'Chef Guest', levelConfig = null) {
  const nameTag = chefDesignation || 'Chef Guest';
  const shiftNum = levelConfig?.level ?? 1;
  const shiftName = levelConfig?.name || 'Fireside Cocoa Nook';
  const shiftIntro = levelConfig?.headChefIntro || TUTORIAL_SCRIPTS.CONTROLS;

  return [
    {
      tag: 'HOWDY!',
      mood: HEAD_CHEF_MOODS.WAVING,
      duration: 6.5,
      text: `Yodel-ay-hee-hoo, ${nameTag}! Welcome to the Grand Alpine Lodge Kitchen — the hearth is blazing and chilly skiers are lining up hungry!`,
    },
    {
      tag: 'COOKING 101',
      mood: HEAD_CHEF_MOODS.EXCITED,
      duration: 7.5,
      text: 'Grab 2 or 3 ingredients at once from the culinary pods using click-to-path or WASD + Space/E! Mix them at the Central Prep Counter!',
    },
    {
      tag: 'BANANA LEAF SERVICE',
      mood: HEAD_CHEF_MOODS.CHEERFUL,
      duration: 7.5,
      text: 'Plate dishes onto fresh Banana Leaves at the Plating Counter and serve guests at the top Service Counter while dodging frost & mist!',
    },
    {
      tag: `SHIFT ${shiftNum}`,
      mood: HEAD_CHEF_MOODS.PROUD,
      duration: 6.5,
      text: `${shiftName}: ${shiftIntro} Grab your ladle, ${nameTag} — let's cook!`,
    },
  ];
}

/**
 * Draws the expressive 2D Head Chef Sprite directly onto a 2D canvas context.
 * Uses primitive canvas calls compatible across all browsers and test stubs.
 */
export function renderHeadChefSprite(ctx, visualState = {}, anchor = {}) {
  if (!ctx || !visualState) return;

  const bobPhase = visualState.bobPhase || 0;
  const bob = Math.sin(bobPhase) * 2.4;
  const talking = Boolean(visualState.visible && visualState.talking);
  const gesturing = Boolean(visualState.gesturing || visualState.mood === HEAD_CHEF_MOODS.WAVING);
  const mood = visualState.mood || HEAD_CHEF_MOODS.CHEERFUL;

  const cx = anchor.x ?? 62;
  const cy = anchor.y ?? 650 + bob;

  ctx.save();

  // Warm timber-and-brass lodge portrait ring behind the Head Chef
  ctx.fillStyle = 'rgba(22, 33, 46, 0.9)';
  ctx.strokeStyle = mood === HEAD_CHEF_MOODS.ALERT ? '#df4e4e' : '#d49b4b';
  ctx.lineWidth = 3;
  ctx.beginPath();
  ctx.arc(cx, cy, 42, 0, Math.PI * 2);
  ctx.fill();
  ctx.stroke();

  // Subtle warm inner hearth glow
  const glow = ctx.createRadialGradient(cx, cy - 6, 4, cx, cy, 38);
  glow.addColorStop(0, 'rgba(245, 194, 107, 0.24)');
  glow.addColorStop(1, 'rgba(245, 194, 107, 0)');
  ctx.fillStyle = glow;
  ctx.beginPath();
  ctx.arc(cx, cy, 38, 0, Math.PI * 2);
  ctx.fill();

  // Chef Jacket & Shoulders
  drawRoundedRect(ctx, cx - 22, cy + 10, 44, 26, 10);
  ctx.fillStyle = '#faf6ef';
  ctx.fill();
  ctx.strokeStyle = '#3b2619';
  ctx.lineWidth = 2;
  ctx.stroke();

  // Alpine crimson neckerchief & brass jacket buttons
  ctx.fillStyle = '#c84b31';
  ctx.beginPath();
  ctx.moveTo(cx - 10, cy + 12);
  ctx.lineTo(cx + 10, cy + 12);
  ctx.lineTo(cx, cy + 23);
  ctx.closePath();
  ctx.fill();

  ctx.fillStyle = '#d49b4b';
  ctx.beginPath();
  ctx.arc(cx - 5, cy + 27, 2, 0, Math.PI * 2);
  ctx.arc(cx + 5, cy + 27, 2, 0, Math.PI * 2);
  ctx.fill();

  // Animated waving wooden spoon hand when speaking or waving
  const waveAngle = gesturing ? Math.sin(bobPhase * 3.1) * 7 : Math.sin(bobPhase) * 1.5;
  const handX = cx + 26;
  const handY = cy + 12 + waveAngle;
  ctx.strokeStyle = '#b47842';
  ctx.lineWidth = 3.5;
  ctx.beginPath();
  ctx.moveTo(handX, handY + 8);
  ctx.lineTo(handX + 6, handY - 12);
  ctx.stroke();

  ctx.fillStyle = '#c98a4f';
  ctx.beginPath();
  ctx.ellipse(handX + 7, handY - 15, 5, 7, 0, 0, Math.PI * 2);
  ctx.fill();

  ctx.fillStyle = '#f2c5a0';
  ctx.beginPath();
  ctx.arc(handX, handY + 6, 5.5, 0, Math.PI * 2);
  ctx.fill();

  // Face / Head
  ctx.fillStyle = '#f2c5a0';
  ctx.beginPath();
  ctx.arc(cx, cy - 4, 17, 0, Math.PI * 2);
  ctx.fill();
  ctx.strokeStyle = '#5c3b28';
  ctx.lineWidth = 1.6;
  ctx.stroke();

  // Rosy alpine cheeks
  ctx.fillStyle = 'rgba(229, 107, 94, 0.36)';
  ctx.beginPath();
  ctx.ellipse(cx - 9, cy - 1, 4.2, 2.8, 0, 0, Math.PI * 2);
  ctx.ellipse(cx + 9, cy - 1, 4.2, 2.8, 0, 0, Math.PI * 2);
  ctx.fill();

  // Expressive Eyes (periodic blink)
  const isBlinking = Boolean(visualState.blinking);
  ctx.strokeStyle = '#2a1b12';
  ctx.fillStyle = '#2a1b12';
  ctx.lineWidth = 2;
  if (isBlinking) {
    ctx.beginPath();
    ctx.moveTo(cx - 9, cy - 6);
    ctx.lineTo(cx - 4, cy - 6);
    ctx.moveTo(cx + 4, cy - 6);
    ctx.lineTo(cx + 9, cy - 6);
    ctx.stroke();
  } else {
    ctx.beginPath();
    ctx.arc(cx - 6.5, cy - 6, 2.2, 0, Math.PI * 2);
    ctx.arc(cx + 6.5, cy - 6, 2.2, 0, Math.PI * 2);
    ctx.fill();

    // Eye glints
    ctx.fillStyle = '#ffffff';
    ctx.beginPath();
    ctx.arc(cx - 5.8, cy - 6.8, 0.8, 0, Math.PI * 2);
    ctx.arc(cx + 7.2, cy - 6.8, 0.8, 0, Math.PI * 2);
    ctx.fill();
  }

  // Mood-reactive Eyebrows
  const browLift = mood === HEAD_CHEF_MOODS.EXCITED || mood === HEAD_CHEF_MOODS.WAVING ? -2.2 : 0;
  const browTilt = mood === HEAD_CHEF_MOODS.ALERT ? 2.2 : -1;
  ctx.strokeStyle = '#4a3121';
  ctx.lineWidth = 2.2;
  ctx.beginPath();
  ctx.moveTo(cx - 10, cy - 11 + browLift);
  ctx.lineTo(cx - 3.5, cy - 11 + browLift + browTilt);
  ctx.moveTo(cx + 3.5, cy - 11 + browLift + browTilt);
  ctx.lineTo(cx + 10, cy - 11 + browLift);
  ctx.stroke();

  // Animated Mouth (talks smoothly during speech bubbles)
  const mouthOpen = talking ? (2 + Math.abs(Math.sin(bobPhase * 4.4)) * 3.8) : 0;
  if (mouthOpen > 0.6) {
    ctx.fillStyle = '#732620';
    ctx.beginPath();
    ctx.ellipse(cx, cy + 4.5, 4.5, mouthOpen, 0, 0, Math.PI * 2);
    ctx.fill();
  } else {
    ctx.strokeStyle = '#683024';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.arc(cx, cy + 2.5, 4.5, 0.15 * Math.PI, 0.85 * Math.PI);
    ctx.stroke();
  }

  // Cheerful Handlebar Mustache (bounces subtly when talking)
  const stacheLift = talking ? Math.sin(bobPhase * 5) * 1.1 : 0;
  ctx.fillStyle = '#f2ede4';
  ctx.strokeStyle = '#998b78';
  ctx.lineWidth = 1;
  ctx.beginPath();
  ctx.moveTo(cx, cy + 0.5 + stacheLift);
  ctx.quadraticCurveTo(cx - 8, cy - 2 + stacheLift, cx - 13, cy + 3.5 + stacheLift);
  ctx.quadraticCurveTo(cx - 6, cy + 5 + stacheLift, cx, cy + 2 + stacheLift);
  ctx.quadraticCurveTo(cx + 6, cy + 5 + stacheLift, cx + 13, cy + 3.5 + stacheLift);
  ctx.quadraticCurveTo(cx + 8, cy - 2 + stacheLift, cx, cy + 0.5 + stacheLift);
  ctx.closePath();
  ctx.fill();
  ctx.stroke();

  // Tall Puffy Head Chef Toque Hat
  const hatBob = Math.sin(bobPhase + 0.4) * 1.4;
  ctx.fillStyle = '#ffffff';
  ctx.strokeStyle = '#cab9a3';
  ctx.lineWidth = 1.5;

  // Puffy crown lobes
  ctx.beginPath();
  ctx.arc(cx - 9, cy - 27 + hatBob, 9, 0, Math.PI * 2);
  ctx.arc(cx, cy - 31 + hatBob, 10.5, 0, Math.PI * 2);
  ctx.arc(cx + 9, cy - 27 + hatBob, 9, 0, Math.PI * 2);
  ctx.fill();

  // Hat band with brass badge stripe
  drawRoundedRect(ctx, cx - 14, cy - 24 + hatBob, 28, 10, 3);
  ctx.fillStyle = '#fffdf9';
  ctx.fill();
  ctx.stroke();

  ctx.fillStyle = '#d49b4b';
  ctx.fillRect(cx - 13, cy - 17 + hatBob, 26, 2.5);

  ctx.restore();
}

export function createHeadChefController(bubbleEls = {}) {
  const state = {
    speaker: 'Head Chef Gusteau-Peak',
    text: '',
    displayedText: '',
    revealedChars: 0,
    tag: 'TIP',
    mood: HEAD_CHEF_MOODS.CHEERFUL,
    visible: false,
    remainingTime: 0,
    bobPhase: 0,
    gestureTimer: 0,
    blinkTimer: 2.6,
    blinking: false,
    queue: [],
    stepIndex: 0,
    totalSteps: 0,
    isBriefing: false,
    elapsed: 0,
    cooldowns: {},
    announcedMilestones: new Set(),
    announcedCombos: new Set(),
    lastTutorialStepKey: null,
  };

  function syncDOM() {
    const {
      root,
      speakerEl,
      textEl,
      tagEl,
      stepEl,
      nextBtnEl,
    } = bubbleEls;

    if (!root) return;
    if (!state.visible || !state.text) {
      root.classList.add('is-hidden');
      return;
    }

    root.classList.remove('is-hidden');
    root.dataset.mood = state.mood;
    if (speakerEl) speakerEl.textContent = state.speaker;
    if (textEl) textEl.textContent = state.displayedText || state.text;
    if (tagEl) tagEl.textContent = state.tag;

    if (stepEl) {
      if (state.totalSteps > 1) {
        stepEl.textContent = `${state.stepIndex + 1} / ${state.totalSteps}`;
        stepEl.classList.remove('is-hidden');
      } else {
        stepEl.classList.add('is-hidden');
      }
    }

    if (nextBtnEl) {
      if (state.totalSteps > 1 || state.isBriefing) {
        const hasMore = state.queue.length > 0;
        nextBtnEl.textContent = hasMore ? 'Next Tip \u2192' : "Let's Cook!";
        nextBtnEl.classList.remove('is-hidden');
      } else {
        nextBtnEl.classList.add('is-hidden');
      }
    }
  }

  function triggerPopAnimation() {
    const root = bubbleEls?.root;
    if (!root || !root.classList) return;
    root.classList.remove('is-popping');
    // Force layout reflow cleanly only in browser DOM contexts
    if (typeof root.offsetWidth === 'number') {
      void root.offsetWidth;
    }
    root.classList.add('is-popping');
  }

  function presentEntry(entry, { isBriefing = false } = {}) {
    state.text = entry.text;
    state.revealedChars = 0;
    state.displayedText = entry.instant ? entry.text : entry.text.slice(0, 1);
    state.tag = entry.tag || 'TIP';
    state.mood = entry.mood || HEAD_CHEF_MOODS.CHEERFUL;
    state.remainingTime = entry.duration ?? 6.0;
    state.gestureTimer = 1.6;
    state.visible = true;
    state.isBriefing = isBriefing;
    syncDOM();
    triggerPopAnimation();
    if (typeof bubbleEls?.onPopIn === 'function') {
      bubbleEls.onPopIn(state.mood, entry);
    }
  }

  function say(text, options = {}) {
    if (!text) return;
    state.queue = [];
    state.stepIndex = 0;
    state.totalSteps = 1;
    presentEntry(
      {
        text,
        tag: options.tag || 'TIP',
        mood: options.mood || HEAD_CHEF_MOODS.CHEERFUL,
        duration: options.duration ?? 5.5,
        instant: Boolean(options.instant),
      },
      { isBriefing: false }
    );
  }

  function sayQueue(entries = [], { isBriefing = true } = {}) {
    if (!Array.isArray(entries) || entries.length === 0) return;
    state.queue = entries.slice(1);
    state.stepIndex = 0;
    state.totalSteps = entries.length;
    presentEntry(entries[0], { isBriefing });
  }

  function startOnboardingBriefing(chefDesignation, levelConfig) {
    const sequence = buildIntroSequence(chefDesignation, levelConfig);
    sayQueue(sequence, { isBriefing: true });
  }

  function nextStep() {
    if (!state.visible) return false;

    // If still typing out current line, reveal full text first on click
    if (state.revealedChars < state.text.length) {
      state.revealedChars = state.text.length;
      state.displayedText = state.text;
      syncDOM();
      return true;
    }

    if (state.queue.length > 0) {
      const next = state.queue.shift();
      state.stepIndex += 1;
      presentEntry(next, { isBriefing: state.isBriefing });
      return true;
    }

    dismiss();
    return false;
  }

  function dismiss() {
    state.visible = false;
    state.remainingTime = 0;
    state.queue = [];
    state.stepIndex = 0;
    state.totalSteps = 0;
    state.isBriefing = false;
    syncDOM();
  }

  function resetShiftTracking() {
    state.cooldowns = {};
    state.announcedMilestones = new Set();
    state.announcedCombos = new Set();
    state.lastTutorialStepKey = null;
    state.queue = [];
    state.stepIndex = 0;
    state.totalSteps = 0;
    state.isBriefing = false;
    state.gestureTimer = 0;
    state.visible = false;
    state.remainingTime = 0;
    syncDOM();
  }

  function syncTutorialStep(guide, chefDesignation = 'Chef Guest') {
    if (!guide || state.isBriefing) return;
    if (state.lastTutorialStepKey === guide.stepKey) return;
    state.lastTutorialStepKey = guide.stepKey;
    say(`${guide.instruction} (${chefDesignation})`, {
      tag: guide.badgeText,
      mood: guide.stepNumber === 4 ? HEAD_CHEF_MOODS.PROUD : HEAD_CHEF_MOODS.EXCITED,
      duration: 5.5,
    });
  }

  function isOnCooldown(channel, cooldownSeconds) {
    const last = state.cooldowns[channel] ?? -Infinity;
    if (state.elapsed - last < cooldownSeconds) {
      return true;
    }
    state.cooldowns[channel] = state.elapsed;
    return false;
  }

  function reportOrderServed({
    chefDesignation,
    ordersServed,
    ordersTarget,
    combo = 1,
    dishName = '',
  }) {
    const msg = formatOrderCountCallout({
      chefDesignation,
      ordersServed,
      ordersTarget,
      combo,
      dishName,
    });
    if (combo >= 2) {
      state.announcedCombos.add(combo);
    }
    state.cooldowns.wave = state.elapsed;
    say(msg.text, { tag: msg.tag, mood: msg.mood, duration: 4.2 });
  }

  function reportCustomerWave({
    chefDesignation = 'Chef Guest',
    guestName = 'A guest',
    dishName = 'an order',
    waitingCount = 1,
  }) {
    if (state.visible && state.isBriefing) return;
    if (isOnCooldown('wave', 6.5)) return;

    const text = waitingCount >= 3
      ? `Busy wave incoming, ${chefDesignation}! ${waitingCount} guests waiting — ${guestName} wants ${dishName}!`
      : `Incoming guest, ${chefDesignation}! ${guestName} just ordered ${dishName}!`;

    say(text, {
      tag: waitingCount >= 3 ? 'WAVE RUSH!' : 'NEW GUEST',
      mood: waitingCount >= 3 ? HEAD_CHEF_MOODS.EXCITED : HEAD_CHEF_MOODS.CHEERFUL,
      duration: 4.0,
    });
  }

  function reportHazardAlert(
    hazardType,
    isImpact = false,
    chefDesignation = 'Chef Guest',
    customLabel = ''
  ) {
    const label = customLabel
      ? customLabel.toLowerCase()
      : HAZARD_LABELS[hazardType] || 'kitchen hazard';
    if (isImpact) {
      say(`Watch that ${label}, ${chefDesignation}! Catch your balance and keep cooking!`, {
        tag: 'HAZARD HIT!',
        mood: HEAD_CHEF_MOODS.ALERT,
        duration: 4.0,
      });
      return;
    }

    if (state.visible && state.isBriefing) return;
    if (isOnCooldown('hazard_telegraph', 7.0)) return;
    say(`Heads up, ${chefDesignation}! ${label[0].toUpperCase()}${label.slice(1)} warning on the floor — step clear!`, {
      tag: 'HAZARD ALERT',
      mood: HEAD_CHEF_MOODS.ALERT,
      duration: 3.8,
    });
  }

  function observeCountdownMilestones({
    timer,
    maxTimer,
    chefDesignation = 'Chef Guest',
    ordersServed = 0,
    ordersTarget = 4,
  }) {
    if (ordersServed >= ordersTarget) return;
    const whole = Math.ceil(timer);
    const halfwayMark = Math.floor(maxTimer * 0.5);

    if (
      maxTimer >= 70 &&
      whole === halfwayMark &&
      !state.announcedMilestones.has('halfway')
    ) {
      state.announcedMilestones.add('halfway');
      if (!state.isBriefing) {
        const msg = formatCountdownMilestone({
          secondsLeft: whole,
          chefDesignation,
          ordersServed,
          ordersTarget,
          isHalfway: true,
        });
        if (msg) say(msg.text, { tag: msg.tag, mood: msg.mood, duration: 4.2 });
      }
      return;
    }

    const milestones = [30, 15, 10, 5];
    for (const mark of milestones) {
      if (whole === mark && !state.announcedMilestones.has(mark)) {
        state.announcedMilestones.add(mark);
        if (mark > 10 && state.isBriefing) return;
        const msg = formatCountdownMilestone({
          secondsLeft: mark,
          chefDesignation,
          ordersServed,
          ordersTarget,
        });
        if (msg) say(msg.text, { tag: msg.tag, mood: msg.mood, duration: 4.0 });
        break;
      }
    }
  }

  function triggerEvent(eventType, context = {}) {
    const nameTag = context.chefDesignation || 'Chef Guest';
    switch (eventType) {
      case 'WELCOME':
        say(TUTORIAL_SCRIPTS.WELCOME[0], { tag: 'GUIDE', mood: HEAD_CHEF_MOODS.WAVING, duration: 7 });
        break;
      case 'ONBOARDING':
        resetShiftTracking();
        startOnboardingBriefing(context.chefDesignation, context.levelConfig);
        break;
      case 'LEVEL_INTRO':
        resetShiftTracking();
        say(
          context.introText || TUTORIAL_SCRIPTS.CONTROLS,
          { tag: `SHIFT ${context.level || 1}`, mood: HEAD_CHEF_MOODS.EXCITED, duration: 6.5 }
        );
        break;
      case 'ORDER_SERVED':
        reportOrderServed({
          chefDesignation: nameTag,
          ordersServed: context.ordersServed ?? 1,
          ordersTarget: context.ordersTarget ?? 4,
          combo: context.combo ?? 1,
          dishName: context.dishName || '',
        });
        break;
      case 'CUSTOMER_WAVE':
        reportCustomerWave({
          chefDesignation: nameTag,
          guestName: context.guestName,
          dishName: context.dishName,
          waitingCount: context.waitingCount ?? 1,
        });
        break;
      case 'HAZARD':
        reportHazardAlert(context.hazardType, Boolean(context.isImpact ?? true), nameTag);
        break;
      case 'HAZARD_TELEGRAPH':
        reportHazardAlert(context.hazardType, false, nameTag);
        break;
      case 'COMBO':
        if (!state.announcedCombos.has(context.combo)) {
          state.announcedCombos.add(context.combo);
          say(
            `${TUTORIAL_SCRIPTS.COMBO_PRAISE} (x${context.combo || 2}, ${nameTag}!)`,
            { tag: `COMBO x${context.combo || 2}`, mood: HEAD_CHEF_MOODS.PROUD, duration: 3.8 }
          );
        }
        break;
      case 'LOW_TIME':
        say(TUTORIAL_SCRIPTS.TIME_LOW, { tag: 'HURRY', mood: HEAD_CHEF_MOODS.ALERT, duration: 4.5 });
        break;
      case 'WIN':
        if (context.isMasterFinale) {
          say(
            `Historic summit victory, ${nameTag}! You conquered the Grand Banana-Leaf Sadya and earned the Master Mountain Chef crown!`,
            {
              tag: 'MASTER CHEF!',
              mood: HEAD_CHEF_MOODS.EXCITED,
              duration: 7.5,
            }
          );
        } else {
          say(`Bravo, ${nameTag}! The lodge guests are raving — next mountain shift unlocked!`, {
            tag: 'BRAVO',
            mood: HEAD_CHEF_MOODS.PROUD,
            duration: 6,
          });
        }
        break;
      case 'LOSE':
        say(`The blizzard beat the clock this time, ${nameTag}. Catch your breath and try again!`, {
          tag: 'SHIFT END',
          mood: HEAD_CHEF_MOODS.ALERT,
          duration: 6,
        });
        break;
      default:
        break;
    }
  }

  function update(dt) {
    state.elapsed += dt;
    state.bobPhase += dt * 3.4;
    if (state.gestureTimer > 0) {
      state.gestureTimer = Math.max(0, state.gestureTimer - dt);
    }

    // Periodic friendly eye blink
    state.blinkTimer -= dt;
    if (state.blinkTimer <= 0) {
      if (state.blinking) {
        state.blinking = false;
        state.blinkTimer = 2.4 + Math.random() * 2.2;
      } else {
        state.blinking = true;
        state.blinkTimer = 0.14;
      }
    }

    if (state.visible && state.text) {
      const typingSpeed = 75;
      let holdDt = dt;

      // Smooth typewriter reveal (75 chars/sec), carrying leftover dt into hold timer
      if (state.revealedChars < state.text.length) {
        const timeToFinishType = (state.text.length - state.revealedChars) / typingSpeed;
        state.revealedChars = Math.min(state.text.length, state.revealedChars + dt * typingSpeed);
        const count = Math.max(1, Math.floor(state.revealedChars));
        const nextSlice = state.text.slice(0, count);
        if (nextSlice !== state.displayedText) {
          state.displayedText = nextSlice;
          syncDOM();
        }
        holdDt = Math.max(0, dt - timeToFinishType);
      }

      if (holdDt > 0 && state.revealedChars >= state.text.length && state.remainingTime > 0) {
        state.remainingTime -= holdDt;
        if (state.remainingTime <= 0) {
          if (state.queue.length > 0) {
            const next = state.queue.shift();
            state.stepIndex += 1;
            presentEntry(next, { isBriefing: state.isBriefing });
          } else {
            dismiss();
          }
        }
      }
    }
  }

  return {
    say,
    sayQueue,
    startOnboardingBriefing,
    nextStep,
    dismiss,
    resetShiftTracking,
    syncTutorialStep,
    reportOrderServed,
    reportCustomerWave,
    reportHazardAlert,
    observeCountdownMilestones,
    triggerEvent,
    update,
    isBriefingActive: () => state.visible && state.isBriefing,
    getCurrentCallout: () => ({ ...state }),
    getVisualState: () => ({
      bobPhase: state.bobPhase,
      mood: state.mood,
      gesturing: state.gestureTimer > 0,
      talking: state.visible && state.revealedChars < state.text.length,
      blinking: state.blinking,
      visible: state.visible,
    }),
  };
}

/**
 * Computes the current step-by-step Level 1 Tutorial target station & prompt
 * so glowing highlights guide Chef [Name] through:
 *  (1) Pick Ingredient A -> Place at Prep -> (2) Pick Ingredient B -> (3) Combine at Prep -> (4) Serve!
 */
export function computeLevel1TutorialGuide(state) {
  if (!state || state.currentLevel !== 1) return null;
  if (state.gamePhase !== 'PLAYING') return null;
  if ((state.ordersServed || 0) >= (state.ordersTarget || 2)) return null;

  const stations = Array.isArray(state.stations) ? state.stations : [];
  const customers = (state.activeCustomers || []).filter((c) => c.state !== 'LEAVING');
  const player = state.player;
  if (!player || stations.length === 0) return null;

  const prepCenter = stations.find((s) => s.id === 'prep_center')
    || stations.find((s) => s.type === 'PREP_COUNTER');

  // Step 4: Chef is holding a finished dish -> guide to matching customer Service Counter bay
  if (player.heldDish) {
    const recipe = getRecipeById(player.heldDish.recipeId);
    const matchingCustomer = customers.find((c) => c.recipeId === player.heldDish.recipeId) || customers[0];
    const serveBay = matchingCustomer
      ? stations.find((s) => s.type === 'SERVING_COUNTER' && s.slotIndex === matchingCustomer.slotIndex)
      : stations.find((s) => s.type === 'SERVING_COUNTER');

    if (serveBay) {
      return {
        stepNumber: 4,
        stepKey: `4_serve_${serveBay.id}_${player.heldDish.recipeId}`,
        targetStationId: serveBay.id,
        badgeText: 'STEP 4: SERVE!',
        recipeName: recipe?.name || 'Dish',
        instruction: matchingCustomer
          ? `Serve ${recipe?.name || 'the dish'} to ${matchingCustomer.name} at the Banana-Leaf Service Counter!`
          : `Serve ${recipe?.name || 'the dish'} at the Banana-Leaf Service Counter!`,
      };
    }
  }

  // Step 3b: Finished dish sitting on Prep/Stove/Plating -> pick it up
  const stationWithDish = stations.find((s) => s.platedDish);
  if (stationWithDish) {
    const recipe = getRecipeById(stationWithDish.platedDish.recipeId);
    return {
      stepNumber: 3,
      stepKey: `3_pickup_${stationWithDish.id}_${stationWithDish.platedDish.recipeId}`,
      targetStationId: stationWithDish.id,
      badgeText: 'TAKE DISH!',
      recipeName: recipe?.name || 'Dish',
      instruction: `Awesome! Pick up your plated ${recipe?.name || 'dish'} with Space / E or Click!`,
    };
  }

  // Step 2 / Step 3: A prep or plating station already holds 1+ ingredient(s)
  const held = getHeldIngredients(player);
  const partialStation = stations.find(
    (s) => (s.type === 'PREP_COUNTER' || s.type === 'PLATING_COUNTER') && s.ingredients?.length >= 1
  );
  if (partialStation) {
    const ingAId = partialStation.ingredients[0];
    const matchingRecipe = customers
      .map((c) => getRecipeById(c.recipeId))
      .find((r) => r && r.ingredients.includes(ingAId))
      || ['filter_kaapi', 'coconut_dosa']
        .map((id) => getRecipeById(id))
        .find((r) => r && r.ingredients.includes(ingAId));

    const ingBId = matchingRecipe?.ingredients.find(
      (id) => !partialStation.ingredients.includes(id)
    );
    const ingB = getIngredientById(ingBId);

    if (ingB && held.includes(ingB.id)) {
      return {
        stepNumber: 3,
        stepKey: `3_combine_${partialStation.id}_${ingB.id}`,
        targetStationId: partialStation.id,
        badgeText: 'STEP 3: COMBINE!',
        recipeName: matchingRecipe?.name || 'Dish',
        instruction: `Combine ${ingB.shortLabel} at the ${partialStation.label} to plate ${matchingRecipe?.name || 'the dish'}!`,
      };
    }

    if (ingB) {
      return {
        stepNumber: 2,
        stepKey: `2_pick_${ingB.id}`,
        targetStationId: `bin_${ingB.id}`,
        badgeText: `STEP 2: PICK ${ingB.shortLabel.toUpperCase()}`,
        recipeName: matchingRecipe?.name || 'Dish',
        instruction: `Step 2: Pick ${ingB.name} from the ${ingB.vesselType} station!`,
      };
    }
  }

  // Step 3a / Multi-ingredient carry: Chef holds 2+ ingredients -> combine at Prep Counter!
  if (held.length >= 2 && prepCenter) {
    const labelSummary = held
      .map((id) => getIngredientById(id)?.shortLabel || id)
      .join(' + ');
    return {
      stepNumber: 3,
      stepKey: `3_combine_${prepCenter.id}_${held.join('_')}`,
      targetStationId: prepCenter.id,
      badgeText: 'STEP 3: COMBINE!',
      recipeName: '',
      instruction: `Bring ${labelSummary} to the Central Prep Counter and press Space / E or Click!`,
    };
  }

  // Step 3a: Chef already picked 1 ingredient -> guide to Central Prep Counter (or grab 2nd!)
  if (held.length === 1 && prepCenter) {
    const heldIng = getIngredientById(held[0]);
    return {
      stepNumber: 3,
      stepKey: `1_place_${prepCenter.id}_${held[0]}`,
      targetStationId: prepCenter.id,
      badgeText: 'PLACE AT PREP!',
      recipeName: '',
      instruction: `Grab another ingredient (up to 3!) or bring ${heldIng?.shortLabel || 'ingredient'} to the Prep Counter!`,
    };
  }

  // Step 1: Guide Chef to pick Ingredient A for the active customer's recipe
  const nextGuest = customers[0];
  const targetRecipe = nextGuest
    ? getRecipeById(nextGuest.recipeId)
    : getRecipeById('filter_kaapi');
  const firstIngId = targetRecipe?.ingredients?.[0] || 'coffee';
  const firstIng = getIngredientById(firstIngId);

  if (firstIng) {
    return {
      stepNumber: 1,
      stepKey: `1_pick_${firstIng.id}_${state.ordersServed || 0}`,
      targetStationId: `bin_${firstIng.id}`,
      badgeText: `STEP 1: PICK ${firstIng.shortLabel.toUpperCase()}`,
      recipeName: targetRecipe?.name || 'Dish',
      instruction: nextGuest
        ? `Order ${(state.ordersServed || 0) + 1}/2 (${nextGuest.name}): Grab ${firstIng.name} from the ${firstIng.vesselType} station!`
        : `Step 1: Grab ${firstIng.name} from the ${firstIng.vesselType} station!`,
    };
  }

  return null;
}
