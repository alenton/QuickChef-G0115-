/**
 * QuickChef(G0115) — Auto-generated file:// fallback bundle of ES modules.
 * Used only when index.html is opened directly from local filesystem where browsers block ES modules.
 */
(function () {
  'use strict';
  if (typeof window !== 'undefined' && window.__QUICKCHEF_BOOTED__) return;

  const __mod_storage = (() => {
/**
 * QuickChef(G0115) — Safe Persistent LocalStorage Wrapper
 * Stores and loads per-chef progression profiles (unlocked levels 1-12,
 * high scores, stars, designations) plus audio preference cleanly across sessions.
 */

const STORAGE_KEY = 'quickchef_g0115_progress_v1';
const MIN_LEVEL = 1;
const MAX_LEVEL = 12;
const SOUS_CHEF_LEVEL_THRESHOLD = 7;
const MASTER_CHEF_TITLE = 'Master Mountain Chef';

const DEFAULT_SAVE_DATA = Object.freeze({
  chefName: '',
  chefTitle: 'Chef Guest',
  unlockedLevel: 1,
  masterChefEarned: false,
  highScores: {},
  bestStars: {},
  muted: false,
  profiles: {},
});

let memoryFallback = cloneDefaults();

function cloneDefaults() {
  return {
    chefName: DEFAULT_SAVE_DATA.chefName,
    chefTitle: DEFAULT_SAVE_DATA.chefTitle,
    unlockedLevel: DEFAULT_SAVE_DATA.unlockedLevel,
    masterChefEarned: DEFAULT_SAVE_DATA.masterChefEarned,
    highScores: {},
    bestStars: {},
    muted: DEFAULT_SAVE_DATA.muted,
    profiles: {},
  };
}

function clampLevel(level) {
  const numeric = Number.parseInt(level, 10);
  if (Number.isNaN(numeric)) return MIN_LEVEL;
  return Math.max(MIN_LEVEL, Math.min(MAX_LEVEL, numeric));
}

function sanitizeChefName(rawName) {
  if (typeof rawName !== 'string') return '';
  return rawName.replace(/\s+/g, ' ').trim().slice(0, 18);
}

function getChefProfileKey(rawName) {
  const clean = sanitizeChefName(rawName || '');
  return (clean || 'Guest').toLowerCase();
}

/**
 * Computes the chef designation for a level:
 *  - After clearing Level 12: "Master Mountain Chef [Name]"
 *  - Levels 1..6:  "Chef [Name]"
 *  - Levels 7..12: "Sous Chef [Name]"
 */
function formatChefDesignation(chefName, level = MIN_LEVEL, masterEarned = false) {
  const normalized = typeof chefName === 'string'
    ? chefName.replace(/\s+/g, ' ').trim()
    : '';
  const stripped = normalized
    .replace(/^(?:master\s+mountain\s+chef|sous\s+chef|chef)\s+/i, '')
    .trim();
  const displayName = sanitizeChefName(stripped || normalized) || 'Guest';
  if (masterEarned) {
    return `${MASTER_CHEF_TITLE} ${displayName}`;
  }
  const lvl = clampLevel(level);
  return lvl >= SOUS_CHEF_LEVEL_THRESHOLD
    ? `Sous Chef ${displayName}`
    : `Chef ${displayName}`;
}

function getSafeStorage() {
  try {
    if (typeof window === 'undefined') return null;
    const store = window.localStorage;
    if (!store || typeof store.getItem !== 'function' || typeof store.setItem !== 'function') {
      return null;
    }
    return store;
  } catch (_err) {
    return null;
  }
}

function isStorageAvailable() {
  try {
    const store = getSafeStorage();
    if (!store) return false;
    const probeKey = `${STORAGE_KEY}_probe`;
    store.setItem(probeKey, '1');
    if (typeof store.removeItem === 'function') {
      store.removeItem(probeKey);
    }
    return true;
  } catch (_err) {
    return false;
  }
}

function sanitizeLevelMapScores(rawScores) {
  const clean = {};
  if (rawScores && typeof rawScores === 'object' && !Array.isArray(rawScores)) {
    for (let lvl = MIN_LEVEL; lvl <= MAX_LEVEL; lvl += 1) {
      const val = Number(rawScores[lvl]);
      if (Number.isFinite(val) && val > 0) {
        clean[lvl] = Math.floor(val);
      }
    }
  }
  return clean;
}

function sanitizeLevelMapStars(rawStars) {
  const clean = {};
  if (rawStars && typeof rawStars === 'object' && !Array.isArray(rawStars)) {
    for (let lvl = MIN_LEVEL; lvl <= MAX_LEVEL; lvl += 1) {
      const starsVal = Number(rawStars[lvl]);
      if (Number.isFinite(starsVal) && starsVal > 0) {
        clean[lvl] = Math.max(1, Math.min(3, Math.floor(starsVal)));
      }
    }
  }
  return clean;
}

function sanitizeProfileRecord(rawRecord, fallbackName = '') {
  const name = sanitizeChefName(rawRecord?.chefName ?? fallbackName);
  const unlocked = clampLevel(rawRecord?.unlockedLevel ?? MIN_LEVEL);
  const masterEarned = Boolean(rawRecord?.masterChefEarned);
  const scores = sanitizeLevelMapScores(rawRecord?.highScores || rawRecord?.bestScores);
  const stars = sanitizeLevelMapStars(rawRecord?.bestStars);
  return {
    chefName: name,
    unlockedLevel: unlocked,
    masterChefEarned: masterEarned,
    highScores: scores,
    bestStars: stars,
    chefTitle: formatChefDesignation(name, unlocked, masterEarned),
  };
}

function sanitizeSaveData(raw) {
  const safe = cloneDefaults();
  if (!raw || typeof raw !== 'object' || Array.isArray(raw)) {
    safe.chefTitle = formatChefDesignation(safe.chefName, safe.unlockedLevel, safe.masterChefEarned);
    return safe;
  }

  safe.chefName = sanitizeChefName(raw.chefName);
  safe.unlockedLevel = clampLevel(raw.unlockedLevel ?? MIN_LEVEL);
  safe.masterChefEarned = Boolean(raw.masterChefEarned);
  safe.muted = Boolean(raw.muted);
  safe.highScores = sanitizeLevelMapScores(raw.highScores || raw.bestScores);
  safe.bestStars = sanitizeLevelMapStars(raw.bestStars);

  if (raw.profiles && typeof raw.profiles === 'object' && !Array.isArray(raw.profiles)) {
    for (const [k, rec] of Object.entries(raw.profiles)) {
      if (!rec || typeof rec !== 'object') continue;
      const cleanRec = sanitizeProfileRecord(rec, k === 'guest' ? '' : k);
      safe.profiles[getChefProfileKey(cleanRec.chefName || k)] = cleanRec;
    }
  }

  // Keep active chef's own profile entry in sync inside `profiles`
  const activeKey = getChefProfileKey(safe.chefName);
  if (
    safe.chefName ||
    safe.unlockedLevel > MIN_LEVEL ||
    safe.masterChefEarned ||
    Object.keys(safe.highScores).length > 0 ||
    Object.keys(safe.bestStars).length > 0
  ) {
    safe.profiles[activeKey] = sanitizeProfileRecord(safe, safe.chefName);
  }

  safe.chefTitle = formatChefDesignation(safe.chefName, safe.unlockedLevel, safe.masterChefEarned);
  return safe;
}

function writeStorage(data) {
  const sanitized = sanitizeSaveData(data);
  memoryFallback = sanitized;
  try {
    const store = getSafeStorage();
    if (!store) return false;
    store.setItem(STORAGE_KEY, JSON.stringify(sanitized));
    return true;
  } catch (_err) {
    return false;
  }
}

function loadProgress() {
  try {
    const store = getSafeStorage();
    if (store) {
      const raw = store.getItem(STORAGE_KEY);
      if (raw) {
        const parsed = JSON.parse(raw);
        memoryFallback = sanitizeSaveData(parsed);
        return sanitizeSaveData(memoryFallback);
      }
    }
  } catch (_err) {
    return sanitizeSaveData(memoryFallback);
  }
  return sanitizeSaveData(memoryFallback);
}

function saveProgress(partial = {}) {
  const current = loadProgress();
  const mergedProfiles = { ...(current.profiles || {}) };
  if (partial.profiles && typeof partial.profiles === 'object' && !Array.isArray(partial.profiles)) {
    for (const [k, rec] of Object.entries(partial.profiles)) {
      mergedProfiles[k] = sanitizeProfileRecord(rec, k === 'guest' ? '' : k);
    }
  }

  let mergedScores;
  let mergedStars;
  if (partial.replaceLevelData) {
    mergedScores = sanitizeLevelMapScores(partial.highScores);
    mergedStars = sanitizeLevelMapStars(partial.bestStars);
  } else {
    mergedScores = { ...current.highScores };
    const incomingScores = partial.highScores || partial.bestScores;
    if (incomingScores && typeof incomingScores === 'object' && !Array.isArray(incomingScores)) {
      for (let lvl = MIN_LEVEL; lvl <= MAX_LEVEL; lvl += 1) {
        if (Object.prototype.hasOwnProperty.call(incomingScores, lvl)) {
          mergedScores[lvl] = incomingScores[lvl];
        }
      }
    }

    mergedStars = { ...current.bestStars };
    if (partial.bestStars && typeof partial.bestStars === 'object' && !Array.isArray(partial.bestStars)) {
      for (let lvl = MIN_LEVEL; lvl <= MAX_LEVEL; lvl += 1) {
        if (Object.prototype.hasOwnProperty.call(partial.bestStars, lvl)) {
          mergedStars[lvl] = partial.bestStars[lvl];
        }
      }
    }
  }

  const next = sanitizeSaveData({
    ...current,
    ...partial,
    highScores: mergedScores,
    bestStars: mergedStars,
    profiles: mergedProfiles,
  });
  writeStorage(next);
  return next;
}

/**
 * Read-only lookup of a chef name's saved progression (or fresh Level 1 defaults for a new chef).
 */
function previewChefProfile(chefName) {
  const current = loadProgress();
  const cleanName = sanitizeChefName(chefName || '');
  const targetKey = getChefProfileKey(cleanName);
  const currentKey = getChefProfileKey(current.chefName);

  if (targetKey === currentKey) {
    return sanitizeProfileRecord({ ...current, chefName: cleanName }, cleanName);
  }

  const stored = current.profiles?.[targetKey];
  if (stored) {
    return sanitizeProfileRecord({ ...stored, chefName: cleanName }, cleanName);
  }

  return sanitizeProfileRecord({ chefName: cleanName, unlockedLevel: MIN_LEVEL }, cleanName);
}

/**
 * Switches to or updates the chef profile for `chefName`.
 * - Same chef name: continues from that chef's saved level, scores, and stars.
 * - Different chef name: saves the previous chef's progress and loads the new chef
 *   (starting from Level 1 if that chef name has not played before).
 */
function saveChefProfile(chefName, levelForTitle = null) {
  const current = loadProgress();
  const cleanName = sanitizeChefName(chefName || '');
  const targetKey = getChefProfileKey(cleanName);
  const prevKey = getChefProfileKey(current.chefName);
  const updatedProfiles = { ...(current.profiles || {}) };

  // Snapshot previous chef's progress cleanly before switching
  if (
    current.chefName ||
    current.unlockedLevel > MIN_LEVEL ||
    current.masterChefEarned ||
    Object.keys(current.highScores).length > 0 ||
    Object.keys(current.bestStars).length > 0
  ) {
    updatedProfiles[prevKey] = sanitizeProfileRecord(current, current.chefName);
  }

  const existingTarget = targetKey === prevKey ? updatedProfiles[prevKey] : updatedProfiles[targetKey];
  const nextUnlocked = existingTarget ? existingTarget.unlockedLevel : MIN_LEVEL;
  const nextMaster = existingTarget ? existingTarget.masterChefEarned : false;
  const nextScores = existingTarget ? existingTarget.highScores : {};
  const nextStars = existingTarget ? existingTarget.bestStars : {};
  const titleLevel = levelForTitle !== null ? clampLevel(levelForTitle) : nextUnlocked;

  return saveProgress({
    chefName: cleanName,
    unlockedLevel: nextUnlocked,
    masterChefEarned: nextMaster,
    highScores: nextScores,
    bestStars: nextStars,
    replaceLevelData: true,
    profiles: updatedProfiles,
    chefTitle: formatChefDesignation(cleanName, titleLevel, nextMaster),
  });
}

function unlockLevel(levelNumber) {
  const current = loadProgress();
  const target = clampLevel(levelNumber);
  if (target > current.unlockedLevel) {
    return saveProgress({
      unlockedLevel: target,
      chefTitle: formatChefDesignation(current.chefName, target, current.masterChefEarned),
    });
  }
  return current;
}

function markMasterChefEarned() {
  const current = loadProgress();
  return saveProgress({
    unlockedLevel: MAX_LEVEL,
    masterChefEarned: true,
    chefTitle: formatChefDesignation(current.chefName, MAX_LEVEL, true),
  });
}

function recordLevelHighScore(levelNumber, score) {
  const lvl = clampLevel(levelNumber);
  const cleanScore = Math.max(0, Math.floor(Number(score) || 0));
  const current = loadProgress();
  const prevBest = current.highScores[lvl] || 0;
  if (cleanScore > prevBest) {
    return saveProgress({
      highScores: {
        ...current.highScores,
        [lvl]: cleanScore,
      },
    });
  }
  return current;
}

function getBestScore(levelNumber) {
  const lvl = clampLevel(levelNumber);
  const current = loadProgress();
  return current.highScores[lvl] || 0;
}

function recordLevelStars(levelNumber, stars) {
  const lvl = clampLevel(levelNumber);
  const cleanStars = Math.max(1, Math.min(3, Math.floor(Number(stars) || 1)));
  const current = loadProgress();
  const prevBest = current.bestStars[lvl] || 0;
  if (cleanStars > prevBest) {
    return saveProgress({
      bestStars: {
        ...current.bestStars,
        [lvl]: cleanStars,
      },
    });
  }
  return current;
}

function getBestStars(levelNumber) {
  const lvl = clampLevel(levelNumber);
  const current = loadProgress();
  return current.bestStars[lvl] || 0;
}

const recordBestScore = recordLevelHighScore;

function setMutedPreference(muted) {
  return saveProgress({ muted: Boolean(muted) });
}

function resetProgress() {
  const fresh = cloneDefaults();
  writeStorage(fresh);
  return fresh;
}

    return { STORAGE_KEY, MIN_LEVEL, MAX_LEVEL, SOUS_CHEF_LEVEL_THRESHOLD, MASTER_CHEF_TITLE, DEFAULT_SAVE_DATA, recordBestScore, clampLevel, sanitizeChefName, getChefProfileKey, formatChefDesignation, isStorageAvailable, loadProgress, saveProgress, previewChefProfile, saveChefProfile, unlockLevel, markMasterChefEarned, recordLevelHighScore, getBestScore, recordLevelStars, getBestStars, setMutedPreference, resetProgress };
  })();

  const __mod_level = (() => {
/**
 * QuickChef(G0115) — 12-Chapter Story Mode & Distinct Kitchen Shifts
 * Tells the journey of an apprentice cook rising out of severe poverty
 * to become Master Mountain Chef across 12 unique, escalating shifts.
 */

const TOTAL_LEVELS = 12;

const PROLOGUE_STORY = Object.freeze({
  title: 'Prologue: Empty Pots & Unbroken Resolve',
  text:
    'In the narrow lower alley beneath the snowline, {chef} grew up in a tin-roofed room where rain leaked beside a single dented brass pot. On cold nights with nothing on the stove, {chef} gathered fallen cardamom husks, scrubbed dawn tea stalls for leftover dosa batter, and practiced flipping golden crescents on a borrowed pan — determined to trade hunger forever for a life of mastery.',
});

const LEVELS = Object.freeze([
  {
    level: 1,
    name: 'Misty Morning Kaapi Bar',
    isTutorial: true,
    customerCount: 2,
    maxConcurrentCustomers: 2,
    timerSeconds: 120,
    customerPatienceSeconds: 75,
    recipePool: ['filter_kaapi', 'coconut_dosa'],
    hazardPatterns: [],
    targetScore: 350,
    allowTimeTask: false,
    timeTaskRewardSeconds: 0,
    maxTimeTasks: 0,
    levelTheme: {
      badge: 'Chapter 1 • Dawn Shack',
      skyTop: '#92400e',
      skyMid: '#d97706',
      skyHorizon: '#fef9c3',
      tileA: '#f2e29c',
      tileB: '#e8d58a',
      tileC: '#f6e8a6',
      islandA: '#fef9c3',
      islandB: '#fef3c7',
      accent: '#facc15',
    },
    storyChapter: {
      chapterTitle: 'Chapter 1: Empty Pots & First Fire',
      storyText:
        'Holding nothing but patched shoes and a letter from a sympathetic innkeeper, {chef} steps onto the Grand Alpine Lodge floor before sunrise. At home, younger siblings still wait by an empty table. Tonight’s simple Filter Kaapi and Coconut Dosa orders buy the family’s first sack of rice.',
      objectiveNote: 'Pick 2 matching ingredients at once, prep on any side, and serve both morning guests.',
    },
    headChefIntro: 'Tutorial Shift! Follow my glowing highlights: pick two ingredients, combine at the Prep Counter, and serve both guests on banana leaves!',
  },
  {
    level: 2,
    name: 'Misty Pass & Hot-Stone Rush',
    customerCount: 5,
    maxConcurrentCustomers: 2,
    timerSeconds: 102,
    customerPatienceSeconds: 38,
    recipePool: ['coconut_dosa', 'idli_sambar', 'filter_kaapi'],
    hazardPatterns: [
      {
        type: 'GUST_DRAFT',
        shape: 'CORRIDOR',
        label: 'Alpine Mist Gust',
        interval: 8.2,
        telegraph: 1.7,
        active: 2.4,
        cooldown: 1.2,
        initialDelay: 2.0,
        pushForce: 175,
        count: 1,
        sequence: [
          { cx: 640, cy: 310, width: 520, height: 82, pushX: 1, pushY: 0, dirLabel: 'EAST', laneName: 'Upper Aisle' },
          { cx: 640, cy: 506, width: 520, height: 82, pushX: -1, pushY: 0, dirLabel: 'WEST', laneName: 'Lower Aisle' },
          { cx: 640, cy: 310, width: 520, height: 82, pushX: -1, pushY: 0, dirLabel: 'WEST', laneName: 'Upper Aisle' },
          { cx: 640, cy: 506, width: 520, height: 82, pushX: 1, pushY: 0, dirLabel: 'EAST', laneName: 'Lower Aisle' },
        ],
      },
      {
        type: 'HOT_PAN_FLARE',
        shape: 'TILE',
        label: 'Hot-Stone Tile',
        interval: 8.2,
        telegraph: 1.8,
        active: 2.3,
        cooldown: 1.2,
        initialDelay: 6.1,
        slowMultiplier: 0.48,
        slowDuration: 1.3,
        pushForce: 90,
        count: 1,
        sequence: [
          { cx: 297, cy: 310, width: 88, height: 88, laneName: 'West Upper Tile' },
          { cx: 983, cy: 506, width: 88, height: 88, laneName: 'East Lower Tile' },
          { cx: 297, cy: 506, width: 88, height: 88, laneName: 'West Lower Tile' },
          { cx: 983, cy: 310, width: 88, height: 88, laneName: 'East Upper Tile' },
        ],
      },
    ],
    targetScore: 700,
    allowTimeTask: false,
    timeTaskRewardSeconds: 0,
    maxTimeTasks: 0,
    levelTheme: {
      badge: 'Chapter 2 • Marigold Pass',
      skyTop: '#a16207',
      skyMid: '#eab308',
      skyHorizon: '#fef08a',
      tileA: '#edd77e',
      tileB: '#e1c96e',
      tileC: '#f5e18e',
      islandA: '#fef08a',
      islandB: '#fde68a',
      accent: '#eab308',
    },
    storyChapter: {
      chapterTitle: 'Chapter 2: Cold Feet, Borrowed Apron',
      storyText:
        'A winter draft whips through the mountain pass while {chef} cooks in a threadbare borrowed apron. Yesterday’s coins patched half the leaking alley roof — tonight five steaming Idli Sambar and Dosa plates must go out faster than the cold gusts can push you back.',
      objectiveNote: 'Unique Menu: Idli Sambar & Dosa trio • Hazards: Alternating Mist Gusts & Hot-Stone Tiles.',
    },
    headChefIntro: 'Read the rhythm, Chef! Alpine Mist Gusts sweep alternating aisles while timed Hot-Stone Tiles heat the crossroads — adapt your lane while plating Coconut Dosa & Idli Sambar!',
  },
  {
    level: 3,
    name: 'Pine Ridge Tiffin Hour',
    customerCount: 4,
    maxConcurrentCustomers: 2,
    timerSeconds: 76,
    customerPatienceSeconds: 33,
    recipePool: ['masala_dosa', 'ghee_rava_upma', 'idli_sambar'],
    hazardPatterns: [
      {
        type: 'STEAM_VENT',
        label: 'Pine Steam Vent',
        interval: 7.4,
        telegraph: 1.5,
        active: 2.4,
        cooldown: 1.1,
        initialDelay: 1.4,
        slowMultiplier: 0.45,
        count: 1,
        sequence: [
          { cx: 470, cy: 310, radius: 44, laneName: 'Upper West Lane' },
          { cx: 810, cy: 506, radius: 44, laneName: 'Lower East Lane' },
          { cx: 810, cy: 310, radius: 44, laneName: 'Upper East Lane' },
          { cx: 470, cy: 506, radius: 44, laneName: 'Lower West Lane' },
        ],
      },
      {
        type: 'HOT_PAN_FLARE',
        shape: 'TILE',
        label: 'Ridge Hot-Stone Tile',
        interval: 7.4,
        telegraph: 1.5,
        active: 2.3,
        cooldown: 1.1,
        initialDelay: 5.0,
        slowMultiplier: 0.48,
        pushForce: 95,
        count: 1,
        sequence: [
          { cx: 297, cy: 395, width: 88, height: 88, laneName: 'West Crossroad Tile' },
          { cx: 983, cy: 395, width: 88, height: 88, laneName: 'East Crossroad Tile' },
          { cx: 297, cy: 310, width: 88, height: 88, laneName: 'West Upper Tile' },
          { cx: 983, cy: 506, width: 88, height: 88, laneName: 'East Lower Tile' },
        ],
      },
    ],
    targetScore: 850,
    allowTimeTask: false,
    timeTaskRewardSeconds: 0,
    maxTimeTasks: 0,
    levelTheme: {
      badge: 'Chapter 3 • Honey Bazaar',
      skyTop: '#854d0e',
      skyMid: '#ca8a04',
      skyHorizon: '#fde047',
      tileA: '#f5dc78',
      tileB: '#ebd068',
      tileC: '#fae58e',
      islandA: '#fef3c7',
      islandB: '#fde68a',
      accent: '#f59e0b',
    },
    storyChapter: {
      chapterTitle: 'Chapter 3: Amma’s Frugal Masala Secret',
      storyText:
        'Back in the days of famine, {chef}’s mother stretched three small potatoes with turmeric and mustard seeds so everyone slept full. Now {chef} turns that cherished alley recipe into Crispy 3-Ingredient Masala Dosa and warm Ghee Rava Upma under tight 76-second pressure.',
      objectiveNote: 'Unique Menu: First 3-Ingredient Masala Dosa & Ghee Rava Upma • Hazards: Pine Steam Vents.',
    },
    headChefIntro: 'First 3-ingredient specialty arrives: Crispy Masala Dosa! Grab Batter, Masala, and Chutney together while dodging Pine Steam & Ridge Hot-Stones!',
  },
  {
    level: 4,
    name: 'Masala Dosa Frost Hearth',
    customerCount: 5,
    maxConcurrentCustomers: 3,
    timerSeconds: 72,
    customerPatienceSeconds: 30,
    recipePool: ['masala_dosa', 'coconut_dosa', 'rava_masala_dosa', 'filter_kaapi'],
    hazardPatterns: [
      {
        type: 'HOT_PAN_FLARE',
        shape: 'TILE',
        label: 'Hearth Stone Tile',
        interval: 6.9,
        telegraph: 1.4,
        active: 2.3,
        cooldown: 1.0,
        initialDelay: 1.4,
        slowMultiplier: 0.45,
        pushForce: 110,
        count: 1,
        sequence: [
          { cx: 470, cy: 310, width: 88, height: 88, laneName: 'North-West Tile' },
          { cx: 810, cy: 506, width: 88, height: 88, laneName: 'South-East Tile' },
          { cx: 810, cy: 310, width: 88, height: 88, laneName: 'North-East Tile' },
          { cx: 470, cy: 506, width: 88, height: 88, laneName: 'South-West Tile' },
        ],
      },
      {
        type: 'SLIPPERY_FROST',
        label: 'Wing Frost Chill',
        interval: 6.9,
        telegraph: 1.4,
        active: 2.6,
        cooldown: 1.0,
        initialDelay: 4.8,
        slowMultiplier: 0.48,
        count: 1,
        sequence: [
          { stationId: 'bin_batter', cx: 165, cy: 267, laneName: 'West Pantry Wing' },
          { stationId: 'bin_chutney', cx: 1115, cy: 345, laneName: 'East Pantry Wing' },
          { stationId: 'bin_masala', cx: 165, cy: 345, laneName: 'West Masala Wing' },
          { stationId: 'plate_1', cx: 640, cy: 586, laneName: 'Plating Counter' },
        ],
      },
    ],
    targetScore: 1100,
    allowTimeTask: false,
    timeTaskRewardSeconds: 0,
    maxTimeTasks: 0,
    levelTheme: {
      badge: 'Chapter 4 • Frost Citron',
      skyTop: '#713f12',
      skyMid: '#eab308',
      skyHorizon: '#fef9c3',
      tileA: '#f6ea9c',
      tileB: '#eae088',
      tileC: '#fbf2b2',
      islandA: '#fefce8',
      islandB: '#fef08a',
      accent: '#fde047',
    },
    storyChapter: {
      chapterTitle: 'Chapter 4: Scorned Hands & Frozen Bins',
      storyText:
        'Wealthy kitchen apprentices mock {chef}’s patched coat when mountain frost freezes the ingredient pods shut. Having once cooked over wet firewood in monsoon hunger, {chef} calmly plans routes around frozen stations to serve crisp Rava Masala Dosa before patience runs dry.',
      objectiveNote: 'Unique Menu: Rava Masala Dosa + Idli Sambar + Kaapi • Hazards: Frost freezes counters & bins!',
    },
    headChefIntro: 'Five guests across three bays! Watch out — Frost locks ingredient wings while Hearth Tiles ignite across crossroads!',
  },
  {
    level: 5,
    name: 'Gondola Last-Coin Rush',
    customerCount: 6,
    maxConcurrentCustomers: 3,
    timerSeconds: 68,
    customerPatienceSeconds: 27,
    recipePool: ['ghee_roast_thali', 'masala_dosa', 'idli_sambar'],
    hazardPatterns: [
      {
        type: 'GUST_DRAFT',
        shape: 'CORRIDOR',
        label: 'Gondola Crosswind',
        interval: 6.4,
        telegraph: 1.35,
        active: 2.35,
        cooldown: 0.95,
        initialDelay: 1.2,
        pushForce: 205,
        count: 1,
        sequence: [
          { cx: 640, cy: 310, width: 520, height: 82, pushX: 1, pushY: 0, dirLabel: 'EAST', laneName: 'Upper Aisle' },
          { cx: 983, cy: 405, width: 88, height: 215, pushX: 0, pushY: -1, dirLabel: 'NORTH', laneName: 'East Pass' },
          { cx: 640, cy: 506, width: 520, height: 82, pushX: -1, pushY: 0, dirLabel: 'WEST', laneName: 'Lower Aisle' },
          { cx: 297, cy: 405, width: 88, height: 215, pushX: 0, pushY: 1, dirLabel: 'SOUTH', laneName: 'West Pass' },
        ],
      },
      {
        type: 'STEAM_VENT',
        label: 'Alpine Steam Plume',
        interval: 6.4,
        telegraph: 1.35,
        active: 2.3,
        cooldown: 0.95,
        initialDelay: 4.3,
        slowMultiplier: 0.42,
        count: 1,
        sequence: [
          { cx: 810, cy: 506, radius: 44, laneName: 'Lower East Pocket' },
          { cx: 297, cy: 310, radius: 44, laneName: 'Upper West Pocket' },
          { cx: 470, cy: 310, radius: 44, laneName: 'Upper Center Pocket' },
          { cx: 983, cy: 506, radius: 44, laneName: 'Lower East Corner' },
        ],
      },
    ],
    targetScore: 1380,
    allowTimeTask: false,
    timeTaskRewardSeconds: 0,
    maxTimeTasks: 0,
    levelTheme: {
      badge: 'Chapter 5 • Debt-Breaker Gold',
      skyTop: '#b45309',
      skyMid: '#f59e0b',
      skyHorizon: '#fde68a',
      tileA: '#f2ce6b',
      tileB: '#e6c05a',
      tileC: '#f9d97d',
      islandA: '#fef3c7',
      islandB: '#fde047',
      accent: '#f59e0b',
    },
    storyChapter: {
      chapterTitle: 'Chapter 5: The Final Grain Debt',
      storyText:
        'A letter from home warns that tonight’s wages are {chef}’s last chance to erase the family’s crushing village grain debt before winter closes the valley road. Six hungry gondola passengers arrive under howling crosswinds — every Ghee Roast Sambar plate breaks the chains of poverty.',
      objectiveNote: 'Unique Menu: Ghee Roast Sambar + Masala Dosa • Clear this to unlock Post-Shift Bonus Time Tasks!',
    },
    headChefIntro: '68-second debt-breaker rush! Craft Ghee Roast Sambar & Masala Dosa across rotating Gondola Crosswinds!',
  },
  {
    level: 6,
    name: 'Snowstorm Ghee Roast',
    customerCount: 7,
    maxConcurrentCustomers: 3,
    timerSeconds: 64,
    customerPatienceSeconds: 24,
    recipePool: ['ghee_roast_thali', 'rava_masala_dosa', 'masala_dosa'],
    hazardPatterns: [
      {
        type: 'GUST_DRAFT',
        shape: 'CORRIDOR',
        label: 'Blizzard Gale',
        interval: 6.1,
        telegraph: 1.3,
        active: 2.35,
        cooldown: 0.9,
        initialDelay: 1.0,
        pushForce: 215,
        count: 1,
        sequence: [
          { cx: 640, cy: 310, width: 520, height: 82, pushX: -1, pushY: 0, dirLabel: 'WEST', laneName: 'Upper Aisle' },
          { cx: 640, cy: 506, width: 520, height: 82, pushX: 1, pushY: 0, dirLabel: 'EAST', laneName: 'Lower Aisle' },
          { cx: 297, cy: 405, width: 88, height: 215, pushX: 0, pushY: 1, dirLabel: 'SOUTH', laneName: 'West Pass' },
          { cx: 983, cy: 405, width: 88, height: 215, pushX: 0, pushY: -1, dirLabel: 'NORTH', laneName: 'East Pass' },
        ],
      },
      {
        type: 'SLIPPERY_FROST',
        label: 'Glacier Frost Zone',
        interval: 6.1,
        telegraph: 1.3,
        active: 2.4,
        cooldown: 0.9,
        initialDelay: 4.1,
        slowMultiplier: 0.42,
        count: 1,
        sequence: [
          { stationId: 'bin_ghee', cx: 1115, cy: 267, laneName: 'East Ghee Vessel' },
          { stationId: 'bin_sambar', cx: 165, cy: 423, laneName: 'West Sambar Vessel' },
          { stationId: 'bin_rava', cx: 1115, cy: 423, laneName: 'East Rava Vessel' },
          { stationId: 'bin_masala', cx: 165, cy: 345, laneName: 'West Masala Vessel' },
        ],
      },
    ],
    targetScore: 1650,
    allowTimeTask: true,
    timeTaskRewardSeconds: 18,
    maxTimeTasks: 2,
    levelTheme: {
      badge: 'Chapter 6 • Storm Sunlit Gold',
      skyTop: '#854d0e',
      skyMid: '#ca8a04',
      skyHorizon: '#fef08a',
      tileA: '#f7e9a3',
      tileB: '#ecdc90',
      tileC: '#fbf1b8',
      islandA: '#fefce8',
      islandB: '#fef08a',
      accent: '#facc15',
    },
    storyChapter: {
      chapterTitle: 'Chapter 6: Word Mastery in the Blizzard',
      storyText:
        'The family debt is gone, yet an icy gale now hammers the lodge! Seven demanding 3-ingredient feasts stand between {chef} and Sous Chef rank. Whenever seconds run thin from Shift 6 onward, prove your ingredient mastery in the "+ Time Task" word-match challenge to earn +18 extra seconds!',
      objectiveNote: 'All 3-Ingredient Specialties • NEW: Click "+ Time Task" [T] anytime to match ingredient words for +18s!',
    },
    headChefIntro: 'Pure 3-ingredient blizzard gauntlet! Need more seconds? Press [T] or click "+ Time Task" to match ingredient words for +18s!',
  },
  {
    level: 7,
    name: 'Sous Chef Sweet Kesari',
    customerCount: 8,
    maxConcurrentCustomers: 3,
    timerSeconds: 60,
    customerPatienceSeconds: 22,
    recipePool: ['rava_kesari', 'masala_dosa', 'ghee_rava_upma'],
    hazardPatterns: [
      {
        type: 'GUST_DRAFT',
        shape: 'CORRIDOR',
        label: 'Moving Mist Wave',
        interval: 5.8,
        telegraph: 1.25,
        active: 2.3,
        cooldown: 0.85,
        initialDelay: 1.0,
        pushForce: 215,
        count: 1,
        sequence: [
          { startCx: 380, endCx: 900, cy: 310, width: 170, height: 80, pushX: 1, pushY: 0, dirLabel: 'EAST', laneName: 'Upper Aisle Sweep' },
          { startCx: 900, endCx: 380, cy: 506, width: 170, height: 80, pushX: -1, pushY: 0, dirLabel: 'WEST', laneName: 'Lower Aisle Sweep' },
        ],
      },
      {
        type: 'HOT_PAN_FLARE',
        shape: 'TILE',
        label: 'Kesari Hearth Tile',
        interval: 5.8,
        telegraph: 1.25,
        active: 2.2,
        cooldown: 0.85,
        initialDelay: 3.9,
        slowMultiplier: 0.42,
        pushForce: 115,
        count: 1,
        sequence: [
          { cx: 297, cy: 395, width: 88, height: 88, laneName: 'West Crossroad Tile' },
          { cx: 983, cy: 395, width: 88, height: 88, laneName: 'East Crossroad Tile' },
          { cx: 470, cy: 506, width: 88, height: 88, laneName: 'Lower West Tile' },
          { cx: 810, cy: 310, width: 88, height: 88, laneName: 'Upper East Tile' },
        ],
      },
    ],
    targetScore: 1850,
    allowTimeTask: true,
    timeTaskRewardSeconds: 18,
    maxTimeTasks: 2,
    levelTheme: {
      badge: 'Chapter 7 • Saffron Sous-Chef',
      skyTop: '#a16207',
      skyMid: '#f59e0b',
      skyHorizon: '#fde047',
      tileA: '#f5cb5c',
      tileB: '#ebc04d',
      tileC: '#fad776',
      islandA: '#fef3c7',
      islandB: '#fde68a',
      accent: '#f59e0b',
    },
    storyChapter: {
      chapterTitle: 'Chapter 7: Saffron Beyond Survival',
      storyText:
        'Promoted to Sous Chef! Holding golden saffron and steaming ghee for Sweet Rava Kesari, {chef} remembers childhood festival evenings spent peeking through bakery glass just to smell warm sweets. Moving mist waves now sweep across aisles on a brutal 60s clock — match ingredient words for +18s when needed!',
      objectiveNote: 'Unique Menu: New Saffron Rava Kesari! • Moving Mist Waves + +18s Ingredient Word Task available.',
    },
    headChefIntro: 'Sous Chef rush! Moving Mist Waves sweep horizontally across the lanes while 8 guests order Saffron Rava Kesari — press [T] for Time Tasks!',
  },
  {
    level: 8,
    name: 'Alpine Udupi Express',
    customerCount: 9,
    maxConcurrentCustomers: 4,
    timerSeconds: 57,
    customerPatienceSeconds: 21,
    recipePool: ['rava_kesari', 'ghee_roast_thali', 'coconut_dosa'],
    hazardPatterns: [
      {
        type: 'GUST_DRAFT',
        shape: 'CORRIDOR',
        label: 'Udupi Gale Corridor',
        interval: 5.4,
        telegraph: 1.2,
        active: 2.25,
        cooldown: 0.8,
        initialDelay: 1.0,
        pushForce: 222,
        count: 1,
        sequence: [
          { startCx: 380, endCx: 900, cy: 310, width: 170, height: 80, pushX: 1, pushY: 0, dirLabel: 'EAST', laneName: 'Upper Sweep East' },
          { cx: 983, startCy: 495, endCy: 310, width: 88, height: 100, pushX: 0, pushY: -1, dirLabel: 'NORTH', laneName: 'East Pass North' },
          { startCx: 900, endCx: 380, cy: 506, width: 170, height: 80, pushX: -1, pushY: 0, dirLabel: 'WEST', laneName: 'Lower Sweep West' },
          { cx: 297, startCy: 310, endCy: 495, width: 88, height: 100, pushX: 0, pushY: 1, dirLabel: 'SOUTH', laneName: 'West Pass South' },
        ],
      },
      {
        type: 'STEAM_VENT',
        label: 'Rush Steam Plume',
        interval: 5.4,
        telegraph: 1.2,
        active: 2.15,
        cooldown: 0.8,
        initialDelay: 3.7,
        slowMultiplier: 0.4,
        count: 1,
        sequence: [
          { cx: 470, cy: 310, radius: 44, laneName: 'Upper West Lane' },
          { cx: 810, cy: 506, radius: 44, laneName: 'Lower East Lane' },
          { cx: 810, cy: 310, radius: 44, laneName: 'Upper East Lane' },
          { cx: 470, cy: 506, radius: 44, laneName: 'Lower West Lane' },
        ],
      },
      {
        type: 'SLIPPERY_FROST',
        label: 'Pantry Chill',
        interval: 6.6,
        telegraph: 1.2,
        active: 2.15,
        cooldown: 0.85,
        initialDelay: 2.4,
        slowMultiplier: 0.44,
        count: 1,
        sequence: [
          { stationId: 'bin_rava', cx: 1115, cy: 423, laneName: 'East Rava Vessel' },
          { stationId: 'bin_masala', cx: 165, cy: 345, laneName: 'West Masala Vessel' },
          { stationId: 'bin_ghee', cx: 1115, cy: 267, laneName: 'East Ghee' },
          { stationId: 'bin_batter', cx: 165, cy: 267, laneName: 'West Batter' },
        ],
      },
    ],
    targetScore: 2150,
    allowTimeTask: true,
    timeTaskRewardSeconds: 16,
    maxTimeTasks: 2,
    levelTheme: {
      badge: 'Chapter 8 • Lantern Glow Gold',
      skyTop: '#78350f',
      skyMid: '#d97706',
      skyHorizon: '#fde68a',
      tileA: '#ebd684',
      tileB: '#dfc870',
      tileC: '#f4e095',
      islandA: '#fef9c3',
      islandB: '#fef08a',
      accent: '#facc15',
    },
    storyChapter: {
      chapterTitle: 'Chapter 8: Lanterns & Schoolbooks Home',
      storyText:
        'A letter arrives inked by young hands back home: thanks to {chef}’s hard-won wages, new schoolbooks and brass oil lamps now brighten the old shack every night. Tonight all 4 guest bays surge nonstop in a clockwise storm — stay razor sharp and solve Time Tasks (+16s) if the clock bites!',
      objectiveNote: 'All 4 Bays Active • Unique Menu + 3 Simultaneous Hazard Systems + +16s Spice Word Tasks.',
    },
    headChefIntro: 'All 4 bays open! Clockwise Udupi Gale Sweeps, Steam Vents, & Pantry Chill fire fast — press [T] for +16s Time Task!',
  },
  {
    level: 9,
    name: 'Aurora Terrace Darshini',
    customerCount: 10,
    maxConcurrentCustomers: 4,
    timerSeconds: 54,
    customerPatienceSeconds: 20,
    recipePool: ['rava_masala_dosa', 'ghee_roast_thali', 'rava_kesari', 'idli_sambar'],
    hazardPatterns: [
      {
        type: 'GUST_DRAFT',
        shape: 'CORRIDOR',
        label: 'Aurora Sweep Gust',
        interval: 5.0,
        telegraph: 1.15,
        active: 2.2,
        cooldown: 0.75,
        initialDelay: 0.9,
        pushForce: 228,
        count: 1,
        sequence: [
          { startCx: 900, endCx: 380, cy: 310, width: 175, height: 80, pushX: -1, pushY: 0, dirLabel: 'WEST', laneName: 'Upper Sweep West' },
          { cx: 297, startCy: 495, endCy: 310, width: 88, height: 100, pushX: 0, pushY: -1, dirLabel: 'NORTH', laneName: 'West Pass Up' },
          { startCx: 380, endCx: 900, cy: 506, width: 175, height: 80, pushX: 1, pushY: 0, dirLabel: 'EAST', laneName: 'Lower Sweep East' },
          { cx: 983, startCy: 310, endCy: 495, width: 88, height: 100, pushX: 0, pushY: 1, dirLabel: 'SOUTH', laneName: 'East Pass Down' },
        ],
      },
      {
        type: 'HOT_PAN_FLARE',
        shape: 'TILE',
        label: 'Aurora Stone Tile',
        interval: 5.0,
        telegraph: 1.15,
        active: 2.05,
        cooldown: 0.75,
        initialDelay: 3.4,
        slowMultiplier: 0.4,
        pushForce: 120,
        count: 1,
        sequence: [
          { cx: 470, cy: 310, width: 88, height: 88, laneName: 'Upper West Tile' },
          { cx: 810, cy: 506, width: 88, height: 88, laneName: 'Lower East Tile' },
          { cx: 810, cy: 310, width: 88, height: 88, laneName: 'Upper East Tile' },
          { cx: 470, cy: 506, width: 88, height: 88, laneName: 'Lower West Tile' },
        ],
      },
      {
        type: 'SLIPPERY_FROST',
        label: 'Terrace Frost',
        interval: 6.0,
        telegraph: 1.15,
        active: 2.15,
        cooldown: 0.8,
        initialDelay: 2.0,
        slowMultiplier: 0.42,
        count: 1,
        sequence: [
          { stationId: 'plate_1', cx: 640, cy: 586, laneName: 'Plating Chill' },
          { stationId: 'bin_ghee', cx: 1115, cy: 267, laneName: 'East Ghee Chill' },
          { stationId: 'bin_sambar', cx: 165, cy: 423, laneName: 'West Sambar Chill' },
          { stationId: 'bin_rava', cx: 1115, cy: 423, laneName: 'East Rava Chill' },
        ],
      },
    ],
    targetScore: 2450,
    allowTimeTask: true,
    timeTaskRewardSeconds: 16,
    maxTimeTasks: 2,
    levelTheme: {
      badge: 'Chapter 9 • Aurora Gold',
      skyTop: '#713f12',
      skyMid: '#ca8a04',
      skyHorizon: '#fde047',
      tileA: '#f5e193',
      tileB: '#e6d07e',
      tileC: '#f9eaab',
      islandA: '#fefce8',
      islandB: '#fde68a',
      accent: '#eab308',
    },
    storyChapter: {
      chapterTitle: 'Chapter 9: The Critic Under the Aurora',
      storyText:
        'Renowned food critics dine at Aurora Terrace tonight, skeptical whether a self-taught cook from the slums can handle high-altitude South Indian haute cuisine under 20-second patience timers. Let speed and spotless plating silence every doubt — use "+ Time Task" (+16s) if pressure climbs!',
      objectiveNote: 'Counter-Clockwise Sweeps + 10 Guests in 54s • Hard Mode + +16s Dish Word Link Task!',
    },
    headChefIntro: 'Ten alpine guests in 54 seconds! Counter-clockwise Aurora Gusts & Stone Tiles test precision — press [T] for +16s Time Task!',
  },
  {
    level: 10,
    name: 'Summit Chettinad Inferno',
    customerCount: 11,
    maxConcurrentCustomers: 4,
    timerSeconds: 52,
    customerPatienceSeconds: 19,
    recipePool: ['ghee_roast_thali', 'masala_dosa', 'rava_masala_dosa', 'rava_kesari'],
    hazardPatterns: [
      {
        type: 'GUST_DRAFT',
        shape: 'CORRIDOR',
        label: 'Summit Jetstream',
        interval: 4.6,
        telegraph: 1.1,
        active: 2.15,
        cooldown: 0.7,
        initialDelay: 0.8,
        pushForce: 235,
        count: 2,
        sequence: [
          { startCx: 380, endCx: 900, cy: 310, width: 175, height: 80, pushX: 1, pushY: 0, dirLabel: 'EAST', laneName: 'Upper Jetstream' },
          { startCx: 900, endCx: 380, cy: 506, width: 175, height: 80, pushX: -1, pushY: 0, dirLabel: 'WEST', laneName: 'Lower Jetstream' },
          { cx: 983, startCy: 495, endCy: 310, width: 88, height: 100, pushX: 0, pushY: -1, dirLabel: 'NORTH', laneName: 'East Jetstream' },
          { cx: 297, startCy: 310, endCy: 495, width: 88, height: 100, pushX: 0, pushY: 1, dirLabel: 'SOUTH', laneName: 'West Jetstream' },
        ],
      },
      {
        type: 'STEAM_VENT',
        label: 'Summit Steam Burst',
        interval: 4.6,
        telegraph: 1.1,
        active: 2.05,
        cooldown: 0.7,
        initialDelay: 3.1,
        slowMultiplier: 0.38,
        count: 1,
        sequence: [
          { cx: 297, cy: 395, radius: 44, laneName: 'West Crossroads' },
          { cx: 983, cy: 395, radius: 44, laneName: 'East Crossroads' },
          { cx: 640, cy: 310, radius: 44, laneName: 'Upper Center' },
          { cx: 470, cy: 506, radius: 44, laneName: 'Lower West' },
        ],
      },
      {
        type: 'HOT_PAN_FLARE',
        shape: 'TILE',
        label: 'Summit Ember Tile',
        interval: 5.4,
        telegraph: 1.1,
        active: 2.0,
        cooldown: 0.7,
        initialDelay: 1.9,
        slowMultiplier: 0.4,
        pushForce: 125,
        count: 1,
        sequence: [
          { cx: 810, cy: 310, width: 88, height: 88, laneName: 'Upper East Tile' },
          { cx: 470, cy: 506, width: 88, height: 88, laneName: 'Lower West Tile' },
          { cx: 470, cy: 310, width: 88, height: 88, laneName: 'Upper West Tile' },
          { cx: 810, cy: 506, width: 88, height: 88, laneName: 'Lower East Tile' },
        ],
      },
    ],
    targetScore: 2750,
    allowTimeTask: true,
    timeTaskRewardSeconds: 15,
    maxTimeTasks: 2,
    levelTheme: {
      badge: 'Chapter 10 • Molten Amber',
      skyTop: '#9a3412',
      skyMid: '#ea580c',
      skyHorizon: '#fde047',
      tileA: '#f8d46b',
      tileB: '#e8c158',
      tileC: '#fae088',
      islandA: '#fef3c7',
      islandB: '#fde047',
      accent: '#f59e0b',
    },
    storyChapter: {
      chapterTitle: 'Chapter 10: Fire Forged in Hardship',
      storyText:
        'Only 52 seconds on the shift clock for 11 guests ordering ALL FOUR 3-ingredient royal specialties! Someone born into comfort might fold here, yet {chef} remembers staring at empty bowls in childhood and refuses to flinch. Solve Recipe Word Match tasks (+15s) to conquer the storm!',
      objectiveNote: 'All 4 3-Ingredient Dishes • Twin Moving Jetstreams • High Difficulty + +15s Recipe Word Match!',
    },
    headChefIntro: '52-second Summit Inferno! Twin Moving Jetstreams sweep all lanes — grab 3 ingredients cleanly & press [T] for +15s Time Task!',
  },
  {
    level: 11,
    name: 'Glacier Dakshin Gala',
    customerCount: 12,
    maxConcurrentCustomers: 4,
    timerSeconds: 54,
    customerPatienceSeconds: 18,
    recipePool: [
      'masala_dosa',
      'rava_masala_dosa',
      'ghee_roast_thali',
      'rava_kesari',
      'ghee_rava_upma',
      'idli_sambar',
    ],
    hazardPatterns: [
      {
        type: 'GUST_DRAFT',
        shape: 'CORRIDOR',
        label: 'Glacier Twin Gale',
        interval: 4.5,
        telegraph: 1.05,
        active: 2.1,
        cooldown: 0.65,
        initialDelay: 0.75,
        pushForce: 240,
        count: 2,
        syncGroup: true,
        sequence: [
          { startCx: 380, endCx: 900, cy: 310, width: 175, height: 80, pushX: 1, pushY: 0, dirLabel: 'EAST', laneName: 'Upper Twin Sweep' },
          { startCx: 900, endCx: 380, cy: 506, width: 175, height: 80, pushX: -1, pushY: 0, dirLabel: 'WEST', laneName: 'Lower Twin Sweep' },
          { cx: 983, startCy: 495, endCy: 310, width: 88, height: 100, pushX: 0, pushY: -1, dirLabel: 'NORTH', laneName: 'East Pass Sweep' },
          { cx: 297, startCy: 310, endCy: 495, width: 88, height: 100, pushX: 0, pushY: 1, dirLabel: 'SOUTH', laneName: 'West Pass Sweep' },
        ],
      },
      {
        type: 'HOT_PAN_FLARE',
        shape: 'TILE',
        label: 'Gala Ember Slabs',
        interval: 4.5,
        telegraph: 1.05,
        active: 2.0,
        cooldown: 0.65,
        initialDelay: 1.9,
        slowMultiplier: 0.38,
        pushForce: 128,
        count: 2,
        syncGroup: true,
        sequence: [
          { cx: 297, cy: 395, width: 88, height: 88, laneName: 'West Crossroad Tile' },
          { cx: 983, cy: 395, width: 88, height: 88, laneName: 'East Crossroad Tile' },
          { cx: 470, cy: 310, width: 88, height: 88, laneName: 'Upper West Tile' },
          { cx: 810, cy: 506, width: 88, height: 88, laneName: 'Lower East Tile' },
        ],
      },
      {
        type: 'SLIPPERY_FROST',
        label: 'Summit Deep Freeze',
        interval: 4.5,
        telegraph: 1.05,
        active: 2.2,
        cooldown: 0.65,
        initialDelay: 3.1,
        slowMultiplier: 0.42,
        count: 1,
        sequence: [
          { stationId: 'bin_sambar', cx: 165, cy: 423, laneName: 'West Sambar Chill' },
          { stationId: 'bin_ghee', cx: 1115, cy: 267, laneName: 'East Ghee Chill' },
          { stationId: 'bin_batter', cx: 165, cy: 267, laneName: 'West Batter Chill' },
          { stationId: 'plate_1', cx: 640, cy: 586, laneName: 'Plating Bay Chill' },
        ],
      },
    ],
    targetScore: 3150,
    allowTimeTask: true,
    timeTaskRewardSeconds: 15,
    maxTimeTasks: 2,
    levelTheme: {
      badge: 'Chapter 11 • Champagne Gala',
      skyTop: '#78350f',
      skyMid: '#eab308',
      skyHorizon: '#fef9c3',
      tileA: '#f7ebb2',
      tileB: '#eee09b',
      tileC: '#fbf3c4',
      islandA: '#fefce8',
      islandB: '#fef08a',
      accent: '#fde047',
    },
    storyChapter: {
      chapterTitle: 'Chapter 11: From Tin Shack to Gala Eve',
      storyText:
        'Dignitaries fill the banquet hall while snow piles high outside. The alley kid who once counted every grain of rice now commands the entire Dakshin Gala — 12 synchronized orders in 54 furious seconds with twin gales and ember slabs closing lanes. Earn +15s via Ingredient Word Match when pushed to the brink!',
      objectiveNote: '6 Gala Dishes • Synchronized Twin Hazards + Deep Freeze • Press [T] for +15s Bonus Time.',
    },
    headChefIntro: 'Gala Eve Rush — 12 guests in 54s! Synchronized Twin Gales & Slabs test everything — press [T] for +15s Word Match!',
  },
  {
    level: 12,
    name: 'Grand Banana-Leaf Sadya',
    customerCount: 14,
    maxConcurrentCustomers: 4,
    timerSeconds: 60,
    customerPatienceSeconds: 17,
    rewardTitle: 'Master Mountain Chef',
    recipePool: [
      'masala_dosa',
      'rava_masala_dosa',
      'ghee_roast_thali',
      'rava_kesari',
      'idli_sambar',
      'ghee_rava_upma',
      'coconut_dosa',
      'filter_kaapi',
    ],
    hazardPatterns: [
      {
        type: 'GUST_DRAFT',
        shape: 'CORRIDOR',
        label: 'Summit Apex Jets',
        interval: 4.3,
        telegraph: 1.05,
        active: 2.05,
        cooldown: 0.6,
        initialDelay: 0.6,
        pushForce: 250,
        count: 2,
        syncGroup: true,
        sequence: [
          { startCx: 380, endCx: 900, cy: 310, width: 175, height: 80, pushX: 1, pushY: 0, dirLabel: 'EAST', laneName: 'Upper Apex Jet' },
          { startCx: 900, endCx: 380, cy: 506, width: 175, height: 80, pushX: -1, pushY: 0, dirLabel: 'WEST', laneName: 'Lower Apex Jet' },
          { cx: 983, startCy: 495, endCy: 310, width: 88, height: 100, pushX: 0, pushY: -1, dirLabel: 'NORTH', laneName: 'East Apex Jet' },
          { cx: 297, startCy: 310, endCy: 495, width: 88, height: 100, pushX: 0, pushY: 1, dirLabel: 'SOUTH', laneName: 'West Apex Jet' },
        ],
      },
      {
        type: 'HOT_PAN_FLARE',
        shape: 'TILE',
        label: 'Volcanic Hearth Slabs',
        interval: 4.3,
        telegraph: 1.05,
        active: 1.95,
        cooldown: 0.6,
        initialDelay: 1.7,
        slowMultiplier: 0.38,
        pushForce: 135,
        count: 2,
        syncGroup: true,
        sequence: [
          { cx: 297, cy: 395, width: 88, height: 88, laneName: 'West Slab' },
          { cx: 983, cy: 395, width: 88, height: 88, laneName: 'East Slab' },
          { cx: 297, cy: 310, width: 88, height: 88, laneName: 'North-West Slab' },
          { cx: 983, cy: 506, width: 88, height: 88, laneName: 'South-East Slab' },
        ],
      },
      {
        type: 'STEAM_VENT',
        label: 'Sadya Steam Choir',
        interval: 4.3,
        telegraph: 1.05,
        active: 2.0,
        cooldown: 0.6,
        initialDelay: 2.8,
        slowMultiplier: 0.36,
        count: 2,
        syncGroup: true,
        sequence: [
          { cx: 470, cy: 310, radius: 44, laneName: 'Upper West Steam' },
          { cx: 810, cy: 506, radius: 44, laneName: 'Lower East Steam' },
          { cx: 810, cy: 310, radius: 44, laneName: 'Upper East Steam' },
          { cx: 470, cy: 506, radius: 44, laneName: 'Lower West Steam' },
        ],
      },
      {
        type: 'SLIPPERY_FROST',
        label: 'Crown Frost Shift',
        interval: 5.4,
        telegraph: 1.05,
        active: 2.1,
        cooldown: 0.65,
        initialDelay: 2.2,
        slowMultiplier: 0.4,
        count: 1,
        sequence: [
          { stationId: 'bin_ghee', cx: 1115, cy: 267, laneName: 'East Ghee Crown' },
          { stationId: 'bin_masala', cx: 165, cy: 345, laneName: 'West Masala Crown' },
          { stationId: 'bin_chutney', cx: 1115, cy: 345, laneName: 'East Chutney Crown' },
          { stationId: 'bin_sambar', cx: 165, cy: 423, laneName: 'West Sambar Crown' },
        ],
      },
    ],
    targetScore: 3750,
    allowTimeTask: true,
    timeTaskRewardSeconds: 15,
    maxTimeTasks: 2,
    levelTheme: {
      badge: 'Chapter 12 • Royal Crown Gold',
      skyTop: '#713f12',
      skyMid: '#f59e0b',
      skyHorizon: '#fef08a',
      tileA: '#facc15',
      tileB: '#eab308',
      tileC: '#fde047',
      islandA: '#fefce8',
      islandB: '#fef08a',
      accent: '#fef08a',
    },
    storyChapter: {
      chapterTitle: 'Chapter 12: Finale — The Kitchen That Fed a Village',
      storyText:
        'Victory tonight wins the Master Mountain Chef crown AND the lodge’s endowment to build a free warm community kitchen back in {chef}’s childhood village so no child there ever sleeps hungry again. Serve ALL 8 dishes to 14 guests across all 4 Summit Hazards — use [T] for +15s Word Match anytime!',
      objectiveNote: 'Grand Finale: All 8 Recipes • All 4 Hazard Systems • Claim Master Mountain Chef!',
    },
    headChefIntro: 'Grand Summit Finale! Serve all 8 dishes to 14 guests across all 4 Summit Hazards — press [T] for +15s Time Task to claim Master Mountain Chef!',
  },
]);

function isValidLevel(levelNumber) {
  const num = Number(levelNumber);
  return Number.isInteger(num) && num >= 1 && num <= TOTAL_LEVELS;
}

function getLevelConfig(levelNumber) {
  const num = Number.parseInt(levelNumber, 10);
  if (!Number.isFinite(num)) return LEVELS[0];
  const clamped = Math.max(1, Math.min(TOTAL_LEVELS, num));
  return LEVELS[clamped - 1];
}

function formatLevelStory(levelConfig, chefDesignation = 'Chef Guest') {
  const cfg = levelConfig || LEVELS[0];
  const who = chefDesignation || 'Chef Guest';
  const prologue = PROLOGUE_STORY.text.replace(/\{chef\}/g, who);
  const rawChapter = cfg.storyChapter || {};
  const storyText = (rawChapter.storyText || cfg.headChefIntro || '').replace(/\{chef\}/g, who);
  return {
    level: cfg.level,
    shiftName: cfg.name,
    chapterTitle: rawChapter.chapterTitle || `Chapter ${cfg.level}: ${cfg.name}`,
    prologueTitle: PROLOGUE_STORY.title,
    prologueText: prologue,
    storyText,
    objectiveNote: rawChapter.objectiveNote || '',
    badge: cfg.levelTheme?.badge || `Shift ${cfg.level}`,
    showPrologue: cfg.level === 1,
  };
}

    return { TOTAL_LEVELS, PROLOGUE_STORY, LEVELS, isValidLevel, getLevelConfig, formatLevelStory };
  })();

  const __mod_recipes = (() => {
/**
 * QuickChef(G0115) — South Indian Ingredient Catalog & 2-/3-Ingredient Recipe Engine
 * Handles order-independent South Indian ingredient combinations and banana-leaf dish matching.
 */

const INGREDIENTS = Object.freeze({
  batter: {
    id: 'batter',
    name: 'Dosa & Idli Batter',
    shortLabel: 'Batter',
    color: '#f4edd8',
    accent: '#d6c59c',
    vesselType: 'copper',
    category: 'staple',
  },
  ghee: {
    id: 'ghee',
    name: 'Golden Desi Ghee',
    shortLabel: 'Ghee',
    color: '#f2b830',
    accent: '#ffe588',
    vesselType: 'copper',
    category: 'fat',
  },
  masala: {
    id: 'masala',
    name: 'Spiced Potato Masala',
    shortLabel: 'Masala',
    color: '#e59a24',
    accent: '#ffd166',
    vesselType: 'stone',
    category: 'filling',
  },
  chutney: {
    id: 'chutney',
    name: 'Coconut Chutney',
    shortLabel: 'Chutney',
    color: '#e6f0dc',
    accent: '#6db05e',
    vesselType: 'stone',
    category: 'condiment',
  },
  sambar: {
    id: 'sambar',
    name: 'Tamarind Sambar',
    shortLabel: 'Sambar',
    color: '#c95622',
    accent: '#f29552',
    vesselType: 'copper',
    category: 'curry',
  },
  rava: {
    id: 'rava',
    name: 'Roasted Sooji Rava',
    shortLabel: 'Rava',
    color: '#e8cd9a',
    accent: '#faf0d6',
    vesselType: 'stone',
    category: 'grain',
  },
  coffee: {
    id: 'coffee',
    name: 'Filter Decoction',
    shortLabel: 'Coffee',
    color: '#4e2918',
    accent: '#9f6340',
    vesselType: 'copper',
    category: 'beverage',
  },
  milk: {
    id: 'milk',
    name: 'Frothed Farm Milk',
    shortLabel: 'Milk',
    color: '#faf6ec',
    accent: '#c9dceb',
    vesselType: 'copper',
    category: 'beverage',
  },
});

const RECIPES = Object.freeze([
  // 2-Ingredient South Indian Classics
  {
    id: 'filter_kaapi',
    name: 'Madras Filter Kaapi',
    ingredients: ['coffee', 'milk'],
    tier: 2,
    prepTime: 2.0,
    baseScore: 120,
    color: '#6b3a22',
    badgeColor: '#e9c18f',
    dishStyle: 'kaapi',
  },
  {
    id: 'coconut_dosa',
    name: 'Crisp Dosa & Chutney',
    ingredients: ['batter', 'chutney'],
    tier: 2,
    prepTime: 2.4,
    baseScore: 135,
    color: '#d99b38',
    badgeColor: '#eef5e2',
    dishStyle: 'dosa',
  },
  {
    id: 'idli_sambar',
    name: 'Hot Idli Sambar',
    ingredients: ['batter', 'sambar'],
    tier: 2,
    prepTime: 2.6,
    baseScore: 140,
    color: '#c95622',
    badgeColor: '#f6ebd2',
    dishStyle: 'idli',
  },
  {
    id: 'ghee_rava_upma',
    name: 'Ghee Rava Upma',
    ingredients: ['rava', 'ghee'],
    tier: 2,
    prepTime: 2.6,
    baseScore: 145,
    color: '#e3b450',
    badgeColor: '#fff1b8',
    dishStyle: 'upma',
  },

  // 3-Ingredient South Indian Specialties
  {
    id: 'masala_dosa',
    name: 'Crispy Masala Dosa',
    ingredients: ['batter', 'masala', 'chutney'],
    tier: 3,
    prepTime: 3.1,
    baseScore: 195,
    color: '#d98f28',
    badgeColor: '#ffd878',
    dishStyle: 'masala_dosa',
  },
  {
    id: 'rava_masala_dosa',
    name: 'Rava Masala Dosa',
    ingredients: ['rava', 'masala', 'chutney'],
    tier: 3,
    prepTime: 3.2,
    baseScore: 205,
    color: '#cf872c',
    badgeColor: '#ffe099',
    dishStyle: 'masala_dosa',
  },
  {
    id: 'ghee_roast_thali',
    name: 'Ghee Roast Sambar',
    ingredients: ['batter', 'ghee', 'sambar'],
    tier: 3,
    prepTime: 3.3,
    baseScore: 215,
    color: '#c96224',
    badgeColor: '#ffd480',
    dishStyle: 'thali',
  },
  {
    id: 'rava_kesari',
    name: 'Saffron Rava Kesari',
    ingredients: ['rava', 'ghee', 'milk'],
    tier: 3,
    prepTime: 3.4,
    baseScore: 225,
    color: '#ee8f29',
    badgeColor: '#ffe794',
    dishStyle: 'kesari',
  },
]);

const RECIPE_MAP = new Map(RECIPES.map((recipe) => [recipe.id, recipe]));

function normalizeIngredients(ingredientList = []) {
  return [...ingredientList]
    .filter((id) => typeof id === 'string' && Boolean(INGREDIENTS[id]))
    .sort()
    .join('+');
}

const SIGNATURE_MAP = new Map(
  RECIPES.map((recipe) => [normalizeIngredients(recipe.ingredients), recipe])
);

function getIngredientById(ingredientId) {
  return INGREDIENTS[ingredientId] || null;
}

function getRecipeById(recipeId) {
  return RECIPE_MAP.get(recipeId) || null;
}

function getRecipesForPool(recipePool = []) {
  if (!Array.isArray(recipePool) || recipePool.length === 0) {
    return [...RECIPES];
  }
  return recipePool
    .map((id) => getRecipeById(id))
    .filter(Boolean);
}

/**
 * Returns the exact matching recipe for a given list of ingredients,
 * optionally constrained to an active level's recipePool.
 */
function findMatchingRecipe(ingredientList = [], allowedRecipeIds = null) {
  if (!Array.isArray(ingredientList) || ingredientList.length < 2) return null;
  const key = normalizeIngredients(ingredientList);
  const match = SIGNATURE_MAP.get(key) || null;
  if (!match) return null;
  if (Array.isArray(allowedRecipeIds) && !allowedRecipeIds.includes(match.id)) {
    return null;
  }
  return match;
}

/**
 * Returns all recipes in the active pool that can still be formed by adding
 * more ingredients to `currentIngredients`.
 */
function getPotentialRecipes(currentIngredients = [], allowedRecipeIds = null) {
  const clean = Array.isArray(currentIngredients) ? currentIngredients : [];
  const candidatePool = getRecipesForPool(allowedRecipeIds);
  return candidatePool.filter((recipe) =>
    clean.every((ing) => recipe.ingredients.includes(ing))
  );
}

/**
 * Evaluates placing `nextIngredientId` onto a Prep/Cooking station containing
 * `currentIngredients`. Returns structured feedback for valid additions,
 * auto-completable 2-/3-ingredient matches, or gentle invalid-combination reasons.
 */
function evaluateIngredientPlacement(
  currentIngredients = [],
  nextIngredientId,
  allowedRecipeIds = null
) {
  const ing = getIngredientById(nextIngredientId);
  if (!ing) {
    return {
      ok: false,
      reason: 'UNKNOWN_INGREDIENT',
      message: 'Unknown ingredient!',
    };
  }

  const current = Array.isArray(currentIngredients) ? currentIngredients : [];
  if (current.length >= 3) {
    return {
      ok: false,
      reason: 'FULL',
      message: 'Prep station is full — plate or clear first!',
    };
  }

  if (current.includes(nextIngredientId)) {
    return {
      ok: false,
      reason: 'DUPLICATE_INGREDIENT',
      message: `${ing.shortLabel} is already in this mix!`,
    };
  }

  const candidate = [...current, nextIngredientId];
  const potentialRecipes = getPotentialRecipes(candidate, allowedRecipeIds);
  if (potentialRecipes.length === 0) {
    const validNext = new Set();
    for (const r of getPotentialRecipes(current, allowedRecipeIds)) {
      for (const rIng of r.ingredients) {
        if (!current.includes(rIng)) {
          const opt = getIngredientById(rIng);
          if (opt) validNext.add(opt.shortLabel);
        }
      }
    }
    const hintList = [...validNext].slice(0, 2);
    const hintSuffix = hintList.length > 0 ? ` Try ${hintList.join(' or ')}!` : '';
    return {
      ok: false,
      reason: 'INVALID_COMBO',
      message: `${ing.shortLabel} doesn't pair here.${hintSuffix}`,
    };
  }

  const matchedRecipe = findMatchingRecipe(candidate, allowedRecipeIds);
  const hasLongerExtension = potentialRecipes.some(
    (r) => r.ingredients.length > candidate.length
  );

  return {
    ok: true,
    nextIngredients: candidate,
    matchedRecipe,
    hasLongerExtension,
    canAutoComplete: Boolean(matchedRecipe && !hasLongerExtension),
    potentialRecipes,
  };
}

/**
 * Evaluates placing 1 to 3 carried ingredients simultaneously onto a Prep/Plating
 * station containing `currentIngredients`.
 */
function evaluateMultiIngredientPlacement(
  currentIngredients = [],
  addedIngredients = [],
  allowedRecipeIds = null
) {
  let working = Array.isArray(currentIngredients) ? [...currentIngredients] : [];
  let lastResult = null;
  const toPlace = Array.isArray(addedIngredients) ? addedIngredients : [];

  if (toPlace.length === 0) {
    return {
      ok: false,
      reason: 'EMPTY',
      message: 'Pick an ingredient first!',
    };
  }

  for (let i = 0; i < toPlace.length; i += 1) {
    const res = evaluateIngredientPlacement(working, toPlace[i], allowedRecipeIds);
    if (!res.ok) {
      return { ...res, failedIndex: i, failedIngredientId: toPlace[i] };
    }
    working = res.nextIngredients;
    lastResult = res;
  }

  return lastResult;
}

/**
 * Combines 2-3 ingredients manually or automatically into a finished South Indian dish.
 */
function combineAndPlateIngredients(currentIngredients = [], allowedRecipeIds = null) {
  const current = Array.isArray(currentIngredients) ? currentIngredients : [];
  if (current.length < 2) {
    return {
      ok: false,
      reason: 'TOO_FEW',
      message: 'Add at least 2 matching ingredients to plate!',
    };
  }
  const matched = findMatchingRecipe(current, allowedRecipeIds);
  if (!matched) {
    return {
      ok: false,
      reason: 'NO_MATCH',
      message: 'Those ingredients do not form a dish yet!',
    };
  }
  return {
    ok: true,
    recipe: matched,
    dishName: matched.name,
  };
}

/**
 * Validates whether adding `nextIngredientId` to `currentIngredients`
 * still leads toward at least one valid (and optionally unlocked) recipe.
 */
function canAddIngredient(currentIngredients = [], nextIngredientId, allowedRecipeIds = null) {
  return evaluateIngredientPlacement(currentIngredients, nextIngredientId, allowedRecipeIds).ok;
}

/**
 * Checks whether a plated dish satisfies a customer's requested recipe ID.
 */
function isOrderMatch(platedRecipeId, customerOrderRecipeId) {
  if (!platedRecipeId || !customerOrderRecipeId) return false;
  return platedRecipeId === customerOrderRecipeId;
}

    return { INGREDIENTS, RECIPES, normalizeIngredients, getIngredientById, getRecipeById, getRecipesForPool, findMatchingRecipe, getPotentialRecipes, evaluateIngredientPlacement, evaluateMultiIngredientPlacement, combineAndPlateIngredients, canAddIngredient, isOrderMatch };
  })();

  const __mod_tasks = (() => {
/**
 * QuickChef(G0115) — Post-Level-5 Extra Time Word-Matching Task Engine
 * Unlocks from Level 6 onward: chefs match South Indian ingredient words
 * and dish recipes under pressure to earn bonus shift seconds.
 */

const WORD_MATCH_BANK = Object.freeze([
  // Ingredient <-> Culinary Word Description Pairs
  { id: 'batter', word: 'DOSA BATTER', match: 'Fermented Rice & Lentil', tier: 'ingredient' },
  { id: 'masala', word: 'POTATO MASALA', match: 'Turmeric Spiced Aloo', tier: 'ingredient' },
  { id: 'chutney', word: 'COCONUT CHUTNEY', match: 'Cool Creamy Coconut Dip', tier: 'ingredient' },
  { id: 'sambar', word: 'HOT SAMBAR', match: 'Tamarind Vegetable Stew', tier: 'ingredient' },
  { id: 'rava', word: 'ROASTED RAVA', match: 'Golden Semolina Grain', tier: 'ingredient' },
  { id: 'ghee', word: 'PURE GHEE', match: 'Clarified Golden Butter', tier: 'ingredient' },
  { id: 'coffee', word: 'FILTER COFFEE', match: 'Brass Decoction Roast', tier: 'ingredient' },
  { id: 'milk', word: 'FARM MILK', match: 'Steamed Frothy Dairy', tier: 'ingredient' },

  // Recipe <-> Ingredient Word Formula Pairs (for Rush Levels 9-12)
  { id: 'masala_dosa', word: 'CRISPY MASALA DOSA', match: 'Batter + Masala + Chutney', tier: 'recipe' },
  { id: 'rava_masala_dosa', word: 'RAVA MASALA DOSA', match: 'Rava + Masala + Chutney', tier: 'recipe' },
  { id: 'ghee_roast_thali', word: 'GHEE ROAST SAMBAR', match: 'Batter + Ghee + Sambar', tier: 'recipe' },
  { id: 'rava_kesari', word: 'SAFFRON RAVA KESARI', match: 'Rava + Ghee + Milk', tier: 'recipe' },
]);

function deterministicShuffle(list = [], seed = 1) {
  const copy = [...list];
  let state = (seed * 9301 + 49297) % 233280;
  for (let i = copy.length - 1; i > 0; i -= 1) {
    state = (state * 9301 + 49297) % 233280;
    const j = state % (i + 1);
    const tmp = copy[i];
    copy[i] = copy[j];
    copy[j] = tmp;
  }
  // Ensure right column does not stay identically aligned with left column
  if (copy.length > 1 && copy.every((item, idx) => item.id === list[idx].id)) {
    const first = copy.shift();
    copy.push(first);
  }
  return copy;
}

/**
 * Generates an interactive Ingredient Word Match task for Levels 6–12.
 * Returns null if `levelConfig` has not unlocked Time Tasks (`level <= 5`).
 */
function createTimeTaskSession(levelConfig, attemptIndex = 0) {
  const lvl = levelConfig?.level ?? 1;
  if (lvl <= 5 || !levelConfig?.allowTimeTask) {
    return null;
  }

  const pairCount = lvl >= 10 ? 5 : 4;
  const rewardSeconds = levelConfig.timeTaskRewardSeconds || (lvl >= 9 ? 15 : 18);

  const ingredientPairs = WORD_MATCH_BANK.filter((p) => p.tier === 'ingredient');
  const recipePairs = WORD_MATCH_BANK.filter((p) => p.tier === 'recipe');
  const sourcePool = lvl >= 9
    ? [...ingredientPairs, ...recipePairs]
    : ingredientPairs;

  const offset = (lvl * 3 + attemptIndex * 4) % sourcePool.length;
  const picked = [];
  for (let i = 0; i < pairCount; i += 1) {
    picked.push(sourcePool[(offset + i) % sourcePool.length]);
  }

  const leftItems = picked.map((p) => ({ id: p.id, label: p.word }));
  const rightRaw = picked.map((p) => ({ id: p.id, label: p.match }));
  const rightItems = deterministicShuffle(rightRaw, lvl * 17 + attemptIndex * 31 + 7);

  return {
    level: lvl,
    rewardSeconds,
    pairCount,
    taskTitle: lvl >= 9 ? 'Pantry & Recipe Word Match' : 'Ingredient Word Match',
    subtitle: `Match all ${pairCount} ingredient words to their meanings to earn +${rewardSeconds}s!`,
    leftItems,
    rightItems,
    matchedIds: new Set(),
    mistakes: 0,
  };
}

function evaluateWordPairMatch(leftId, rightId) {
  return Boolean(leftId && rightId && leftId === rightId);
}

    return { WORD_MATCH_BANK, createTimeTaskSession, evaluateWordPairMatch };
  })();

  const __mod_audio = (() => {
/**
 * QuickChef(G0115) — Procedural Web Audio API Sound Synthesizer
 * Synthesizes subtle, pleasant kitchen chimes and cues with zero external audio assets:
 *  - Ingredient pickup plinks
 *  - Recipe combination shimmer chords & stove sizzles
 *  - Order served service bell + combo harmonics
 *  - Head Chef pop-in personality blips
 *  - Filtered hazard warnings & impacts
 *  - Escalating final 5-second countdown ticks
 */

function createAudioEngine(initialMuted = false) {
  let audioCtx = null;
  let masterGain = null;
  let cutsceneGain = null;
  let muted = Boolean(initialMuted);
  let lastBlipAtMs = 0;
  let lastSoundEvent = null;

  function ensureContext() {
    if (muted) return null;
    try {
      if (!audioCtx && typeof window !== 'undefined') {
        const AudioCtor = window.AudioContext || window.webkitAudioContext;
        if (AudioCtor) {
          audioCtx = new AudioCtor();
        }
      }
      if (audioCtx && !masterGain && typeof audioCtx.createGain === 'function') {
        masterGain = audioCtx.createGain();
        masterGain.gain.value = 0.72;
        masterGain.connect(audioCtx.destination);
      }
      if (audioCtx && !cutsceneGain && typeof audioCtx.createGain === 'function') {
        cutsceneGain = audioCtx.createGain();
        cutsceneGain.gain.value = 0.0001;
        cutsceneGain.connect(masterGain || audioCtx.destination);
      }
      if (audioCtx && audioCtx.state === 'suspended' && typeof audioCtx.resume === 'function') {
        const maybePromise = audioCtx.resume();
        if (maybePromise && typeof maybePromise.catch === 'function') {
          maybePromise.catch(() => {});
        }
      }
      return audioCtx;
    } catch (_err) {
      return null;
    }
  }

  function recordEvent(kind, meta = {}) {
    lastSoundEvent = { kind, muted, ...meta };
  }

  function rampCutsceneBus(targetGain, duration = 0.45) {
    const ctx = ensureContext();
    if (!ctx || !cutsceneGain?.gain) return false;
    try {
      const now = ctx.currentTime || 0;
      const g = cutsceneGain.gain;
      const dur = Math.max(0.05, Number(duration) || 0.45);
      const curVal = Number.isFinite(g.value) ? Math.max(0.0001, g.value) : 0.0001;
      g.cancelScheduledValues?.(now);
      g.setValueAtTime?.(curVal, now);
      if (targetGain <= 0.001 && typeof g.exponentialRampToValueAtTime === 'function') {
        g.exponentialRampToValueAtTime(0.0001, now + dur);
      } else {
        g.linearRampToValueAtTime?.(Math.max(0.0001, targetGain), now + dur);
      }
      return true;
    } catch (_err) {
      return false;
    }
  }

  function playTone({
    freq = 440,
    endFreq = null,
    type = 'sine',
    duration = 0.14,
    gain = 0.12,
    delay = 0,
    attack = 0.012,
    release = null,
    filterFreq = null,
    useCutsceneBus = false,
  }) {
    const ctx = ensureContext();
    if (!ctx) return false;
    try {
      const start = (ctx.currentTime || 0) + delay;
      const osc = ctx.createOscillator();
      const env = ctx.createGain();
      const targetOut = (useCutsceneBus && cutsceneGain) || masterGain || ctx.destination;

      osc.type = type;
      osc.frequency.setValueAtTime(freq, start);
      if (endFreq !== null) {
        osc.frequency.exponentialRampToValueAtTime(Math.max(20, endFreq), start + duration);
      }

      const safeAttack = Math.min(attack, duration * 0.45);
      const safeRelease = release !== null ? Math.min(release, duration * 0.5) : Math.max(0.02, duration - safeAttack);
      const releaseStart = Math.max(start + safeAttack, start + duration - safeRelease);

      env.gain.setValueAtTime(0.0001, start);
      env.gain.linearRampToValueAtTime(gain, start + safeAttack);
      if (releaseStart > start + safeAttack) {
        env.gain.setValueAtTime(gain, releaseStart);
      }
      env.gain.exponentialRampToValueAtTime(0.0001, start + duration);

      if (filterFreq && typeof ctx.createBiquadFilter === 'function') {
        const filter = ctx.createBiquadFilter();
        filter.type = 'lowpass';
        filter.frequency.setValueAtTime(filterFreq, start);
        osc.connect(filter);
        filter.connect(env);
      } else {
        osc.connect(env);
      }

      env.connect(targetOut);
      osc.start(start);
      osc.stop(start + duration + 0.025);
      return true;
    } catch (_err) {
      return false;
    }
  }

  function playNoiseBurst(duration = 0.22, gain = 0.08, { filterType = 'highpass', filterFreq = 1800 } = {}) {
    const ctx = ensureContext();
    if (!ctx) return false;
    try {
      const sampleRate = ctx.sampleRate || 44100;
      const length = Math.max(1, Math.floor(sampleRate * duration));
      const buffer = ctx.createBuffer(1, length, sampleRate);
      const data = buffer.getChannelData(0);
      for (let i = 0; i < length; i += 1) {
        data[i] = (Math.random() * 2 - 1) * (1 - i / length);
      }

      const source = ctx.createBufferSource();
      source.buffer = buffer;

      const filter = ctx.createBiquadFilter();
      filter.type = filterType;
      filter.frequency.value = filterFreq;

      const start = ctx.currentTime || 0;
      const env = ctx.createGain();
      env.gain.setValueAtTime(gain, start);
      env.gain.exponentialRampToValueAtTime(0.0001, start + duration);

      source.connect(filter);
      filter.connect(env);
      env.connect(masterGain || ctx.destination);
      source.start(start);
      return true;
    } catch (_err) {
      return false;
    }
  }

  return {
    unlock: () => ensureContext(),
    isMuted: () => muted,
    getLastSoundEvent: () => lastSoundEvent,
    setMuted: (nextMuted) => {
      muted = Boolean(nextMuted);
      if (masterGain && audioCtx) {
        masterGain.gain.value = muted ? 0 : 0.72;
      }
      return muted;
    },
    toggleMute: () => {
      muted = !muted;
      if (masterGain && audioCtx) {
        masterGain.gain.value = muted ? 0 : 0.72;
      }
      return muted;
    },

    // Tactile copper/stone lid plink on ingredient pickup
    playPickup: () => {
      recordEvent('pickup');
      playTone({ freq: 523.25, endFreq: 587.33, type: 'triangle', duration: 0.085, gain: 0.085, delay: 0 });
      playTone({ freq: 783.99, type: 'sine', duration: 0.11, gain: 0.075, delay: 0.045 });
    },

    // Sparkling South Indian chord shimmer when ingredients combine into a dish
    playCombine: () => {
      recordEvent('combine');
      playTone({ freq: 587.33, type: 'triangle', duration: 0.12, gain: 0.095, delay: 0 });
      playTone({ freq: 739.99, type: 'triangle', duration: 0.14, gain: 0.095, delay: 0.055 });
      playTone({ freq: 880.0, type: 'sine', duration: 0.18, gain: 0.1, delay: 0.11 });
      playTone({ freq: 1174.66, type: 'sine', duration: 0.24, gain: 0.085, delay: 0.16 });
    },

    // Warm celebratory brass service bell + combo overtone when serving an order
    playOrderServed: (comboMultiplier = 1) => {
      const mult = Math.max(1, Number(comboMultiplier) || 1);
      recordEvent('orderServed', { comboMultiplier: mult });
      playTone({ freq: 1046.5, type: 'sine', duration: 0.34, gain: 0.13, delay: 0 });
      playTone({ freq: 1567.98, type: 'sine', duration: 0.26, gain: 0.075, delay: 0.025 });
      if (mult >= 2) {
        const boostFreq = Math.min(2093, 1318.51 + (mult - 2) * 140);
        playTone({ freq: boostFreq, type: 'triangle', duration: 0.22, gain: 0.085, delay: 0.1 });
      }
    },

    // Cozy marimba/woodblock pop-in blip for Head Chef speech callouts
    playHeadChefBlip: (mood = 'cheerful') => {
      const now = Date.now();
      if (now - lastBlipAtMs < 110) return;
      lastBlipAtMs = now;
      recordEvent('headChefBlip', { mood });

      if (mood === 'alert') {
        playTone({ freq: 622.25, type: 'triangle', duration: 0.075, gain: 0.075, delay: 0, filterFreq: 1900 });
        playTone({ freq: 554.37, type: 'triangle', duration: 0.095, gain: 0.07, delay: 0.07, filterFreq: 1900 });
      } else if (mood === 'proud' || mood === 'excited' || mood === 'waving') {
        playTone({ freq: 587.33, type: 'sine', duration: 0.07, gain: 0.07, delay: 0 });
        playTone({ freq: 783.99, type: 'triangle', duration: 0.09, gain: 0.08, delay: 0.055 });
      } else {
        playTone({ freq: 493.88, endFreq: 659.25, type: 'sine', duration: 0.085, gain: 0.075, delay: 0 });
      }
    },

    // Gentle hearth/stone countdown ticks, escalating cleanly over the final 5 seconds
    playCountdownTick: (secondsLeft = 5) => {
      const sec = Math.max(1, Math.min(10, Math.round(secondsLeft || 5)));
      const isFinal5 = sec <= 5;
      recordEvent('countdownTick', { secondsLeft: sec, isFinal5 });
      if (isFinal5) {
        const scaleFreqs = { 5: 659.25, 4: 739.99, 3: 830.61, 2: 932.33, 1: 1046.5 };
        const base = scaleFreqs[sec] || 880;
        playTone({ freq: base, type: 'triangle', duration: 0.085, gain: 0.085, delay: 0 });
        playTone({ freq: base * 1.5, type: 'sine', duration: 0.06, gain: 0.04, delay: 0.01 });
      } else {
        playTone({ freq: 520, type: 'sine', duration: 0.045, gain: 0.032, delay: 0 });
      }
    },

    playChime: () => {
      recordEvent('chime');
      playTone({ freq: 587.33, type: 'triangle', duration: 0.13, gain: 0.095, delay: 0 });
      playTone({ freq: 880, type: 'triangle', duration: 0.18, gain: 0.085, delay: 0.07 });
    },

    playSizzle: () => {
      recordEvent('sizzle');
      playNoiseBurst(0.24, 0.07, { filterType: 'highpass', filterFreq: 1900 });
    },

    playTick: (urgent = false) => {
      recordEvent('tick', { urgent });
      if (urgent) {
        playTone({ freq: 880, type: 'triangle', duration: 0.075, gain: 0.075 });
      } else {
        playTone({ freq: 560, type: 'sine', duration: 0.05, gain: 0.035 });
      }
    },

    playBell: () => {
      recordEvent('bell');
      playTone({ freq: 1046.5, type: 'sine', duration: 0.34, gain: 0.13, delay: 0 });
      playTone({ freq: 1567.98, type: 'sine', duration: 0.26, gain: 0.07, delay: 0.03 });
    },

    // Soft filtered alert pulses tailored cleanly per hazard type
    playHazardWarning: (hazardType = '') => {
      recordEvent('hazardWarning', { hazardType });
      if (hazardType === 'GUST_DRAFT') {
        playNoiseBurst(0.18, 0.045, { filterType: 'bandpass', filterFreq: 950 });
        playTone({ freq: 523.25, endFreq: 440, type: 'sine', duration: 0.16, gain: 0.065, delay: 0.02 });
      } else if (hazardType === 'SLIPPERY_FROST') {
        playTone({ freq: 880, type: 'sine', duration: 0.1, gain: 0.06, delay: 0 });
        playTone({ freq: 783.99, type: 'sine', duration: 0.12, gain: 0.06, delay: 0.09 });
      } else {
        playTone({ freq: 587.33, type: 'triangle', duration: 0.09, gain: 0.065, delay: 0, filterFreq: 1600 });
        playTone({ freq: 493.88, type: 'triangle', duration: 0.11, gain: 0.065, delay: 0.09, filterFreq: 1600 });
      }
    },

    playHazardImpact: () => {
      recordEvent('hazardImpact');
      playTone({ freq: 210, endFreq: 92, type: 'triangle', duration: 0.2, gain: 0.11, filterFreq: 1100 });
      playNoiseBurst(0.12, 0.04, { filterType: 'lowpass', filterFreq: 850 });
    },

    playError: () => {
      recordEvent('error');
      playTone({ freq: 260, endFreq: 175, type: 'triangle', duration: 0.16, gain: 0.09, filterFreq: 1400 });
    },

    playLevelComplete: () => {
      recordEvent('levelComplete');
      playTone({ freq: 523.25, type: 'triangle', duration: 0.15, gain: 0.11, delay: 0 });
      playTone({ freq: 659.25, type: 'triangle', duration: 0.15, gain: 0.11, delay: 0.11 });
      playTone({ freq: 783.99, type: 'triangle', duration: 0.22, gain: 0.12, delay: 0.22 });
      playTone({ freq: 1046.5, type: 'sine', duration: 0.36, gain: 0.13, delay: 0.34 });
    },

    fadeCutsceneVoiceIn: (fadeDuration = 0.48) => {
      recordEvent('cutsceneFadeIn', { fadeDuration });
      return rampCutsceneBus(0.86, fadeDuration);
    },

    fadeCutsceneVoiceOut: (fadeDuration = 0.45) => {
      recordEvent('cutsceneFadeOut', { fadeDuration });
      return rampCutsceneBus(0.0001, fadeDuration);
    },

    // Warm, gentle sweet male vocal cadence with smooth fade-in and fade-off envelope
    playVoiceSyllables: (role = 'chef', mood = 'normal', phraseSeconds = 2.0) => {
      recordEvent('voiceSyllables', { role, mood, phraseSeconds, voiceStyle: 'sweet_man' });
      rampCutsceneBus(0.86, 0.42);
      // Warm gentle male baritone-tenor fundamental range (138Hz - 188Hz)
      const baseFreq =
        role === 'headchef' || role === 'critic'
          ? 142
          : role === 'mother' || role === 'sibling' || role === 'villager'
            ? 176
            : 158;
      const contour =
        mood === 'shiver' || mood === 'sad'
          ? [0, -8, -14]
          : mood === 'proud' || mood === 'cheer'
            ? [0, 18, 28]
            : [0, 12, 4];

      const syllableDur = Math.max(0.28, Math.min(0.46, phraseSeconds * 0.22));
      contour.forEach((delta, idx) => {
        const f = Math.max(115, baseFreq + delta);
        const startDelay = 0.08 + idx * (syllableDur * 0.62);
        // Smooth warm sine fundamental fading gently in and out
        playTone({
          freq: f,
          endFreq: f + (mood === 'proud' ? 10 : -4),
          type: 'sine',
          duration: syllableDur,
          gain: 0.055,
          delay: startDelay,
          attack: syllableDur * 0.36,
          release: syllableDur * 0.44,
          filterFreq: 620,
          useCutsceneBus: true,
        });
        // Soft warm upper overtone at 1.5x (velvet hum)
        playTone({
          freq: f * 1.5,
          type: 'sine',
          duration: syllableDur * 0.9,
          gain: 0.018,
          delay: startDelay + 0.02,
          attack: syllableDur * 0.38,
          release: syllableDur * 0.45,
          filterFreq: 720,
          useCutsceneBus: true,
        });
      });
    },

    playSceneTransition: () => {
      recordEvent('sceneTransition');
      rampCutsceneBus(0.86, 0.52);
      playTone({
        freq: 293.66,
        type: 'sine',
        duration: 0.55,
        gain: 0.042,
        delay: 0,
        attack: 0.22,
        release: 0.28,
        useCutsceneBus: true,
      });
      playTone({
        freq: 440.0,
        type: 'sine',
        duration: 0.65,
        gain: 0.046,
        delay: 0.14,
        attack: 0.24,
        release: 0.34,
        useCutsceneBus: true,
      });
    },
  };
}

    return { createAudioEngine };
  })();

  const __mod_cutscene = (() => {
/**
 * QuickChef(G0115) — Animated 2D Story Cutscene Cinema Engine
 * Plays each chapter's visual animated story (moving & talking characters,
 * comic speech bubbles, animated props, and synced voice audio) so the player
 * watches the story unfold instead of reading paragraphs.
 */

const CANVAS_W = 760;
const CANVAS_H = 340;

function clamp(v, min, max) {
  return Math.max(min, Math.min(max, v));
}

function lerp(a, b, t) {
  return a + (b - a) * clamp(t, 0, 1);
}

function smoothstep(t) {
  const x = clamp(t, 0, 1);
  return x * x * (3 - 2 * x);
}

function drawRoundedRect(ctx, x, y, w, h, r) {
  const radius = Math.min(r, w * 0.5, h * 0.5);
  ctx.beginPath();
  ctx.moveTo(x + radius, y);
  ctx.lineTo(x + w - radius, y);
  ctx.quadraticCurveTo(x + w, y, x + w, y + radius);
  ctx.lineTo(x + w, y + h - radius);
  ctx.quadraticCurveTo(x + w, y + h, x + w - radius, y + h);
  ctx.lineTo(x + radius, y + h);
  ctx.quadraticCurveTo(x, y + h, x, y + h - radius);
  ctx.lineTo(x, y + radius);
  ctx.quadraticCurveTo(x, y, x + radius, y);
  ctx.closePath();
}

function drawSpeechBubble(ctx, x, y, text, accent = '#fde047', speakerLabel = '') {
  if (!text) return;
  ctx.save();
  ctx.font = '700 14px "Plus Jakarta Sans", "Segoe UI", sans-serif';
  const metrics = ctx.measureText(text);
  const labelText = speakerLabel ? speakerLabel.toUpperCase() : '';
  ctx.font = '800 10px "Plus Jakarta Sans", "Segoe UI", sans-serif';
  const labelWidth = labelText ? ctx.measureText(labelText).width : 0;

  const padX = 14;
  const bw = Math.max(108, Math.ceil(Math.max(metrics.width, labelWidth)) + padX * 2);
  const bh = labelText ? 48 : 34;
  const bx = clamp(x - bw * 0.5, 16, CANVAS_W - bw - 16);
  const by = clamp(y - bh - 10, 20, CANVAS_H - bh - 50);

  // Subtle drop shadow
  ctx.fillStyle = 'rgba(0, 0, 0, 0.42)';
  drawRoundedRect(ctx, bx + 2, by + 4, bw, bh, 12);
  ctx.fill();

  // Warm parchment-yellow comic bubble
  ctx.fillStyle = '#fefce8';
  ctx.strokeStyle = accent;
  ctx.lineWidth = 2.6;
  drawRoundedRect(ctx, bx, by, bw, bh, 12);
  ctx.fill();
  ctx.stroke();

  // Pointer triangle toward speaker
  const tailX = clamp(x, bx + 18, bx + bw - 18);
  ctx.fillStyle = '#fefce8';
  ctx.beginPath();
  ctx.moveTo(tailX - 8, by + bh - 1);
  ctx.lineTo(tailX + 8, by + bh - 1);
  ctx.lineTo(tailX, by + bh + 10);
  ctx.closePath();
  ctx.fill();
  ctx.strokeStyle = accent;
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.moveTo(tailX - 8, by + bh);
  ctx.lineTo(tailX, by + bh + 10);
  ctx.lineTo(tailX + 8, by + bh);
  ctx.stroke();

  if (labelText) {
    ctx.fillStyle = '#b45309';
    ctx.font = '800 10px "Plus Jakarta Sans", "Segoe UI", sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText(labelText, bx + bw * 0.5, by + 14);
  }

  ctx.fillStyle = '#1c1917';
  ctx.font = '700 14px "Plus Jakarta Sans", "Segoe UI", sans-serif';
  ctx.textAlign = 'center';
  ctx.fillText(text, bx + bw * 0.5, by + (labelText ? 34 : 22));
  ctx.restore();
}

function drawProp(ctx, propKind, px, py, timeSec) {
  ctx.save();
  ctx.translate(px, py);
  switch (propKind) {
    case 'empty_pot': {
      ctx.fillStyle = '#78716c';
      ctx.beginPath();
      ctx.ellipse(0, 4, 15, 10, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = '#292524';
      ctx.beginPath();
      ctx.ellipse(0, -3, 12, 4.5, 0, 0, Math.PI * 2);
      ctx.fill();
      break;
    }
    case 'bundle': {
      ctx.fillStyle = '#b45309';
      ctx.beginPath();
      ctx.arc(0, 2, 11, 0, Math.PI * 2);
      ctx.fill();
      ctx.strokeStyle = '#fde68a';
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.moveTo(-6, -8);
      ctx.lineTo(0, -14);
      ctx.lineTo(6, -8);
      ctx.stroke();
      break;
    }
    case 'coins': {
      for (let i = 0; i < 3; i += 1) {
        const dy = Math.sin(timeSec * 6 + i) * 2;
        ctx.fillStyle = '#facc15';
        ctx.strokeStyle = '#a16207';
        ctx.lineWidth = 1.4;
        ctx.beginPath();
        ctx.arc((i - 1) * 7, -4 + dy, 5.5, 0, Math.PI * 2);
        ctx.fill();
        ctx.stroke();
      }
      break;
    }
    case 'letter': {
      ctx.fillStyle = '#fef3c7';
      ctx.strokeStyle = '#b45309';
      ctx.lineWidth = 1.6;
      drawRoundedRect(ctx, -12, -8, 24, 16, 2);
      ctx.fill();
      ctx.stroke();
      ctx.fillStyle = '#dc2626';
      ctx.beginPath();
      ctx.arc(0, 0, 3.6, 0, Math.PI * 2);
      ctx.fill();
      break;
    }
    case 'toque': {
      ctx.fillStyle = '#ffffff';
      ctx.strokeStyle = '#e5e7eb';
      ctx.lineWidth = 1.5;
      drawRoundedRect(ctx, -10, -10, 20, 14, 3);
      ctx.fill();
      ctx.stroke();
      ctx.beginPath();
      ctx.arc(-5, -12, 7, 0, Math.PI * 2);
      ctx.arc(5, -12, 7, 0, Math.PI * 2);
      ctx.arc(0, -15, 7.5, 0, Math.PI * 2);
      ctx.fill();
      break;
    }
    case 'pan_flame': {
      ctx.fillStyle = '#1f2937';
      drawRoundedRect(ctx, -13, -2, 26, 7, 3);
      ctx.fill();
      ctx.fillRect(10, -1, 13, 3);
      const fh = 8 + Math.sin(timeSec * 16) * 3;
      ctx.fillStyle = '#f97316';
      ctx.beginPath();
      ctx.moveTo(-8, -2);
      ctx.quadraticCurveTo(0, -4 - fh, 8, -2);
      ctx.fill();
      ctx.fillStyle = '#fef08a';
      ctx.beginPath();
      ctx.moveTo(-4, -2);
      ctx.quadraticCurveTo(0, -2 - fh * 0.65, 4, -2);
      ctx.fill();
      break;
    }
    case 'word_card': {
      const bob = Math.sin(timeSec * 5) * 2.5;
      ctx.fillStyle = '#fef08a';
      ctx.strokeStyle = '#ca8a04';
      ctx.lineWidth = 2;
      drawRoundedRect(ctx, -13, -10 + bob, 26, 18, 4);
      ctx.fill();
      ctx.stroke();
      ctx.fillStyle = '#78350f';
      ctx.font = '800 9px "Plus Jakarta Sans", sans-serif';
      ctx.textAlign = 'center';
      ctx.fillText('+18s', 0, 2 + bob);
      break;
    }
    case 'notepad': {
      ctx.fillStyle = '#e5e7eb';
      ctx.strokeStyle = '#4b5563';
      ctx.lineWidth = 1.5;
      drawRoundedRect(ctx, -9, -11, 18, 22, 2);
      ctx.fill();
      ctx.stroke();
      ctx.fillStyle = '#facc15';
      ctx.font = '800 9px "Plus Jakarta Sans", sans-serif';
      ctx.textAlign = 'center';
      ctx.fillText('★', 0, 3);
      break;
    }
    case 'schoolbook': {
      ctx.fillStyle = '#3b82f6';
      ctx.strokeStyle = '#fef08a';
      ctx.lineWidth = 1.5;
      drawRoundedRect(ctx, -12, -8, 24, 16, 2);
      ctx.fill();
      ctx.stroke();
      ctx.fillStyle = '#ffffff';
      ctx.fillRect(-9, -5, 8, 10);
      ctx.fillRect(1, -5, 8, 10);
      break;
    }
    case 'dosa_plate': {
      ctx.fillStyle = '#4ade80';
      ctx.beginPath();
      ctx.ellipse(0, 2, 16, 8, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = '#f59e0b';
      ctx.beginPath();
      ctx.moveTo(-10, 2);
      ctx.lineTo(10, -3);
      ctx.lineTo(10, 5);
      ctx.closePath();
      ctx.fill();
      break;
    }
    default:
      break;
  }
  ctx.restore();
}

const ROLE_STYLES = {
  chef: {
    skin: '#d99b6c',
    hair: '#1c1917',
    coat: '#fefce8',
    apron: '#facc15',
    pants: '#451a03',
    hat: 'toque',
  },
  chef_poor: {
    skin: '#d99b6c',
    hair: '#1c1917',
    coat: '#78716c',
    apron: '#a8a29e',
    pants: '#44403c',
    hat: 'none',
    patched: true,
  },
  mother: {
    skin: '#d18e5e',
    hair: '#292524',
    coat: '#b45309',
    apron: '#f59e0b',
    pants: '#78350f',
    hat: 'shawl',
  },
  sibling: {
    skin: '#e0a579',
    hair: '#1c1917',
    coat: '#78716c',
    apron: '#ca8a04',
    pants: '#44403c',
    hat: 'none',
    scale: 0.7,
  },
  headchef: {
    skin: '#f2be98',
    hair: '#e7e5e4',
    coat: '#ffffff',
    apron: '#d97706',
    pants: '#1c1917',
    hat: 'tall_toque',
    mustache: true,
    scale: 1.08,
  },
  apprentice: {
    skin: '#f5ccb0',
    hair: '#451a03',
    coat: '#e0f2fe',
    apron: '#38bdf8',
    pants: '#1e293b',
    hat: 'toque',
  },
  critic: {
    skin: '#eec3a5',
    hair: '#52525b',
    coat: '#3f3f46',
    apron: '#a16207',
    pants: '#18181b',
    hat: 'bowler',
    monocle: true,
  },
  guest: {
    skin: '#e5b28a',
    hair: '#27272a',
    coat: '#0d9488',
    apron: '#fde047',
    pants: '#1e293b',
    hat: 'beanie',
  },
  courier: {
    skin: '#d99b6c',
    hair: '#292524',
    coat: '#dc2626',
    apron: '#fef08a',
    pants: '#292524',
    hat: 'cap',
  },
  villager: {
    skin: '#e0a579',
    hair: '#1c1917',
    coat: '#f59e0b',
    apron: '#4ade80',
    pants: '#451a03',
    hat: 'none',
    scale: 0.76,
  },
};

function drawActor(ctx, actorState, timeSec) {
  const {
    role = 'chef',
    x = 380,
    y = 250,
    facing = 1,
    walking = false,
    talking = false,
    mood = 'normal',
    prop = null,
    crown = false,
    sousStar = false,
    coatOverride = null,
    label = '',
  } = actorState;

  const style = ROLE_STYLES[role] || ROLE_STYLES.chef;
  const scale = style.scale || 1;
  const shiverX = mood === 'shiver' ? Math.sin(timeSec * 36) * 2.1 : 0;
  const stride = walking ? Math.sin(timeSec * 14) : 0;
  const bobY = walking
    ? -Math.abs(Math.sin(timeSec * 14)) * 4
    : talking
      ? Math.sin(timeSec * 10) * 1.6
      : Math.sin(timeSec * 2.4 + x * 0.02) * 1.1;

  ctx.save();
  ctx.translate(x + shiverX, y + bobY);
  ctx.scale(scale, scale);

  // Soft floor shadow
  ctx.fillStyle = 'rgba(0, 0, 0, 0.34)';
  ctx.beginPath();
  ctx.ellipse(0, 32, 20, 6, 0, 0, Math.PI * 2);
  ctx.fill();

  // Animated legs
  ctx.strokeStyle = style.pants;
  ctx.lineWidth = 7;
  ctx.lineCap = 'round';
  ctx.beginPath();
  ctx.moveTo(-6, 12);
  ctx.lineTo(-7 - stride * 7, 29);
  ctx.moveTo(6, 12);
  ctx.lineTo(7 + stride * 7, 29);
  ctx.stroke();

  // Shoes
  ctx.fillStyle = style.patched ? '#57534e' : '#1c1917';
  ctx.beginPath();
  ctx.ellipse(-7 - stride * 7, 30, 5.5, 3, 0, 0, Math.PI * 2);
  ctx.ellipse(7 + stride * 7, 30, 5.5, 3, 0, 0, Math.PI * 2);
  ctx.fill();

  // Torso / Coat
  ctx.fillStyle = coatOverride || style.coat;
  ctx.strokeStyle = 'rgba(0,0,0,0.22)';
  ctx.lineWidth = 1.5;
  drawRoundedRect(ctx, -14, -18, 28, 32, 8);
  ctx.fill();
  ctx.stroke();

  // Apron or Sari Sash
  ctx.fillStyle = style.apron;
  if (role === 'mother') {
    ctx.beginPath();
    ctx.moveTo(-13, -15);
    ctx.lineTo(13, 10);
    ctx.lineTo(-13, 14);
    ctx.closePath();
    ctx.fill();
  } else {
    drawRoundedRect(ctx, -10, -4, 20, 17, 4);
    ctx.fill();
  }

  // Patch detail for poverty attire
  if (style.patched) {
    ctx.fillStyle = '#d6d3d1';
    ctx.fillRect(3, 1, 7, 6);
    ctx.strokeStyle = '#57534e';
    ctx.lineWidth = 1;
    ctx.strokeRect(3, 1, 7, 6);
  }

  // Sous Chef golden star badge
  if (sousStar) {
    ctx.fillStyle = '#f59e0b';
    ctx.beginPath();
    ctx.arc(-6, -10, 4, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#fefce8';
    ctx.font = '800 7px sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText('★', -6, -7.5);
  }

  // Animated Arms (wave / point / talk gesture / hold prop)
  const armWave =
    mood === 'proud' || mood === 'cheer'
      ? -0.9 + Math.sin(timeSec * 9) * 0.25
      : talking
        ? -0.35 + Math.sin(timeSec * 12) * 0.28
        : mood === 'point_laugh'
          ? -0.6
          : walking
            ? stride * 0.45
            : 0.15;

  // Back arm
  ctx.save();
  ctx.translate(-13 * facing, -12);
  ctx.rotate(-armWave * 0.5 * facing);
  ctx.strokeStyle = coatOverride || style.coat;
  ctx.lineWidth = 6.5;
  ctx.lineCap = 'round';
  ctx.beginPath();
  ctx.moveTo(0, 0);
  ctx.lineTo(-7 * facing, 14);
  ctx.stroke();
  ctx.fillStyle = style.skin;
  ctx.beginPath();
  ctx.arc(-7 * facing, 15, 3.8, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();

  // Front arm (with prop if holding one)
  ctx.save();
  ctx.translate(13 * facing, -12);
  ctx.rotate(armWave * facing);
  ctx.strokeStyle = coatOverride || style.coat;
  ctx.lineWidth = 6.5;
  ctx.lineCap = 'round';
  ctx.beginPath();
  ctx.moveTo(0, 0);
  ctx.lineTo(10 * facing, 11);
  ctx.stroke();
  ctx.fillStyle = style.skin;
  ctx.beginPath();
  ctx.arc(10 * facing, 12, 3.8, 0, Math.PI * 2);
  ctx.fill();
  if (prop) {
    drawProp(ctx, prop, 12 * facing, 10, timeSec);
  }
  ctx.restore();

  // Head
  const headTilt = talking ? Math.sin(timeSec * 8) * 0.06 : mood === 'sad' ? 0.12 * facing : 0;
  ctx.save();
  ctx.translate(0, -30);
  ctx.rotate(headTilt);

  // Hair back
  ctx.fillStyle = style.hair;
  ctx.beginPath();
  ctx.arc(-2 * facing, -2, 14.5, 0, Math.PI * 2);
  ctx.fill();

  // Face
  ctx.fillStyle = style.skin;
  ctx.beginPath();
  ctx.arc(0, 0, 13.5, 0, Math.PI * 2);
  ctx.fill();

  // Blush on happy / shy moods
  if (mood === 'proud' || mood === 'cheer' || mood === 'eat') {
    ctx.fillStyle = 'rgba(244, 63, 94, 0.25)';
    ctx.beginPath();
    ctx.arc(5 * facing, 3, 3.2, 0, Math.PI * 2);
    ctx.fill();
  }

  // Eyes (with blink)
  const blink = (timeSec + x * 0.1) % 3.4 > 3.26;
  ctx.fillStyle = '#1c1917';
  if (blink || mood === 'sad') {
    ctx.strokeStyle = '#1c1917';
    ctx.lineWidth = 1.8;
    ctx.beginPath();
    ctx.moveTo(1 * facing, -2);
    ctx.lineTo(5.5 * facing, -1);
    ctx.moveTo(-4 * facing, -2);
    ctx.lineTo(-1 * facing, -1);
    ctx.stroke();
  } else {
    ctx.beginPath();
    ctx.arc(5 * facing, -2, 2.1, 0, Math.PI * 2);
    ctx.arc(-2 * facing, -2, 2.1, 0, Math.PI * 2);
    ctx.fill();
  }

  // Monocle for food critic
  if (style.monocle) {
    ctx.strokeStyle = '#facc15';
    ctx.lineWidth = 1.6;
    ctx.beginPath();
    ctx.arc(5 * facing, -2, 4.3, 0, Math.PI * 2);
    ctx.stroke();
  }

  // Mustache for Head Chef
  if (style.mustache) {
    ctx.fillStyle = '#f5f5f4';
    ctx.beginPath();
    ctx.ellipse(5 * facing, 3.5, 5, 2.3, 0.15 * facing, 0, Math.PI * 2);
    ctx.ellipse(-1 * facing, 3.5, 4.5, 2.3, -0.15 * facing, 0, Math.PI * 2);
    ctx.fill();
  }

  // Animated Mouth (Lip-sync talking / smile / sad / shocked)
  if (talking) {
    const openAmt = 2 + Math.abs(Math.sin(timeSec * 16)) * 4.2;
    ctx.fillStyle = '#7f1d1d';
    ctx.beginPath();
    ctx.ellipse(2.5 * facing, 5.8, 3.8, openAmt, 0, 0, Math.PI * 2);
    ctx.fill();
  } else if (mood === 'shocked') {
    ctx.fillStyle = '#7f1d1d';
    ctx.beginPath();
    ctx.arc(2.5 * facing, 6, 3.4, 0, Math.PI * 2);
    ctx.fill();
  } else if (mood === 'sad' || mood === 'shiver') {
    ctx.strokeStyle = '#7c2d12';
    ctx.lineWidth = 1.8;
    ctx.beginPath();
    ctx.arc(2.5 * facing, 8.5, 4, Math.PI * 1.15, Math.PI * 1.85);
    ctx.stroke();
  } else {
    ctx.strokeStyle = '#7c2d12';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.arc(2.5 * facing, 4.5, 4.4, 0.15, Math.PI - 0.15);
    ctx.stroke();
  }

  // Hats / Headgear
  if (crown) {
    ctx.fillStyle = '#facc15';
    ctx.strokeStyle = '#a16207';
    ctx.lineWidth = 1.5;
    ctx.beginPath();
    ctx.moveTo(-11, -11);
    ctx.lineTo(-13, -24);
    ctx.lineTo(-5, -17);
    ctx.lineTo(0, -27);
    ctx.lineTo(5, -17);
    ctx.lineTo(13, -24);
    ctx.lineTo(11, -11);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
  } else if (style.hat === 'toque' || style.hat === 'tall_toque') {
    const h = style.hat === 'tall_toque' ? 18 : 11;
    ctx.fillStyle = '#ffffff';
    ctx.strokeStyle = '#d6d3d1';
    ctx.lineWidth = 1.3;
    drawRoundedRect(ctx, -11, -12 - h, 22, h + 3, 3);
    ctx.fill();
    ctx.stroke();
    ctx.beginPath();
    ctx.arc(-6, -13 - h, 7, 0, Math.PI * 2);
    ctx.arc(6, -13 - h, 7, 0, Math.PI * 2);
    ctx.arc(0, -16 - h, 8, 0, Math.PI * 2);
    ctx.fill();
  } else if (style.hat === 'shawl') {
    ctx.fillStyle = '#d97706';
    ctx.beginPath();
    ctx.arc(-2 * facing, -5, 14, Math.PI * 0.9, Math.PI * 2.1);
    ctx.fill();
  } else if (style.hat === 'bowler') {
    ctx.fillStyle = '#18181b';
    ctx.fillRect(-15, -13, 30, 3.5);
    drawRoundedRect(ctx, -10, -24, 20, 12, 6);
    ctx.fill();
  } else if (style.hat === 'beanie') {
    ctx.fillStyle = '#0f766e';
    ctx.beginPath();
    ctx.arc(0, -10, 13, Math.PI, 0);
    ctx.fill();
  } else if (style.hat === 'cap') {
    ctx.fillStyle = '#b91c1c';
    ctx.beginPath();
    ctx.arc(0, -10, 13, Math.PI, 0);
    ctx.fill();
    ctx.fillRect(0, -11, 16 * facing, 3);
  }

  ctx.restore(); // End head

  // Optional tiny floating emotion indicator
  if (mood === 'shocked') {
    ctx.fillStyle = '#facc15';
    ctx.font = '900 16px sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText('!!', 0, -64);
  } else if (mood === 'proud' && crown) {
    const sy = Math.sin(timeSec * 5) * 3;
    ctx.fillStyle = '#fef08a';
    ctx.font = '800 13px sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText('✦', -24, -48 + sy);
    ctx.fillText('✦', 24, -52 - sy);
  }

  // Name tag at feet
  if (label) {
    ctx.fillStyle = 'rgba(20, 16, 6, 0.72)';
    const tw = Math.max(46, label.length * 6.5 + 14);
    drawRoundedRect(ctx, -tw * 0.5, 36, tw, 15, 7);
    ctx.fill();
    ctx.fillStyle = '#fef3c7';
    ctx.font = '700 9.5px "Plus Jakarta Sans", sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText(label, 0, 47);
  }

  ctx.restore();
}

const backdropCache = new Map();

function drawStaticSet(ctx, setKind, theme = {}) {
  const skyTop = theme.skyTop || '#78350f';
  const skyMid = theme.skyMid || '#d97706';
  const accent = theme.accent || '#facc15';

  if (setKind === 'tin_shack') {
    const bg = ctx.createLinearGradient(0, 0, 0, CANVAS_H);
    bg.addColorStop(0, '#0f172a');
    bg.addColorStop(0.65, '#1e293b');
    bg.addColorStop(1, '#292524');
    ctx.fillStyle = bg;
    ctx.fillRect(0, 0, CANVAS_W, CANVAS_H);

    // Rain window on left
    ctx.fillStyle = '#0c4a6e';
    ctx.fillRect(72, 68, 120, 96);
    ctx.strokeStyle = '#57534e';
    ctx.lineWidth = 4;
    ctx.strokeRect(72, 68, 120, 96);
    ctx.beginPath();
    ctx.moveTo(132, 68);
    ctx.lineTo(132, 164);
    ctx.moveTo(72, 116);
    ctx.lineTo(192, 116);
    ctx.stroke();

    // Corrugated tin roof slope
    ctx.fillStyle = '#44403c';
    ctx.beginPath();
    ctx.moveTo(0, 48);
    ctx.lineTo(CANVAS_W, 18);
    ctx.lineTo(CANVAS_W, 44);
    ctx.lineTo(0, 70);
    ctx.closePath();
    ctx.fill();

    // Wooden floor & supper table + tin bucket
    ctx.fillStyle = '#3f2e21';
    ctx.fillRect(0, 268, CANVAS_W, CANVAS_H - 268);
    ctx.fillStyle = '#78350f';
    ctx.fillRect(220, 224, 150, 12);
    ctx.fillRect(236, 236, 10, 40);
    ctx.fillRect(344, 236, 10, 40);
    ctx.fillStyle = '#fef3c7';
    ctx.fillRect(290, 206, 8, 18);
    ctx.fillStyle = '#52525b';
    ctx.fillRect(588, 250, 30, 26);
  } else if (setKind === 'snow_road') {
    const bg = ctx.createLinearGradient(0, 0, 0, CANVAS_H);
    bg.addColorStop(0, '#1e1b4b');
    bg.addColorStop(0.55, '#92400e');
    bg.addColorStop(1, '#fef08a');
    ctx.fillStyle = bg;
    ctx.fillRect(0, 0, CANVAS_W, CANVAS_H);

    // Mountain peaks
    ctx.fillStyle = '#312e81';
    ctx.beginPath();
    ctx.moveTo(0, 240);
    ctx.lineTo(150, 95);
    ctx.lineTo(310, 240);
    ctx.lineTo(470, 75);
    ctx.lineTo(660, 230);
    ctx.lineTo(760, 130);
    ctx.lineTo(760, 270);
    ctx.lineTo(0, 270);
    ctx.closePath();
    ctx.fill();

    // Glowing Grand Alpine Lodge at right summit
    ctx.fillStyle = '#451a03';
    ctx.fillRect(560, 148, 140, 102);
    ctx.fillStyle = '#78350f';
    ctx.beginPath();
    ctx.moveTo(542, 152);
    ctx.lineTo(630, 102);
    ctx.lineTo(718, 152);
    ctx.closePath();
    ctx.fill();
    ctx.fillStyle = '#fef08a';
    ctx.fillRect(584, 174, 32, 34);
    ctx.fillRect(644, 174, 32, 34);
    ctx.fillStyle = '#facc15';
    ctx.font = '800 10px "Plus Jakarta Sans", sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText('ALPINE LODGE', 630, 144);

    ctx.fillStyle = '#fefce8';
    ctx.fillRect(0, 248, CANVAS_W, CANVAS_H - 248);
  } else if (setKind === 'bakery_window') {
    const bg = ctx.createLinearGradient(0, 0, 0, CANVAS_H);
    bg.addColorStop(0, '#1e293b');
    bg.addColorStop(1, '#334155');
    ctx.fillStyle = bg;
    ctx.fillRect(0, 0, CANVAS_W, CANVAS_H);
    const shopGlow = ctx.createRadialGradient(480, 160, 20, 480, 160, 220);
    shopGlow.addColorStop(0, '#fef08a');
    shopGlow.addColorStop(1, '#b45309');
    ctx.fillStyle = shopGlow;
    ctx.fillRect(310, 62, 340, 168);
    ctx.strokeStyle = '#78350f';
    ctx.lineWidth = 8;
    ctx.strokeRect(310, 62, 340, 168);
    for (let i = 0; i < 3; i += 1) {
      ctx.fillStyle = '#f59e0b';
      drawRoundedRect(ctx, 350 + i * 95, 165, 68, 22, 6);
      ctx.fill();
      ctx.fillStyle = '#fef08a';
      ctx.beginPath();
      ctx.arc(384 + i * 95, 158, 12, Math.PI, 0);
      ctx.fill();
    }
    ctx.fillStyle = '#1c1917';
    ctx.fillRect(0, 266, CANVAS_W, CANVAS_H - 266);
  } else if (setKind === 'lantern_home') {
    const bg = ctx.createLinearGradient(0, 0, 0, CANVAS_H);
    bg.addColorStop(0, '#451a03');
    bg.addColorStop(0.55, '#92400e');
    bg.addColorStop(1, '#78350f');
    ctx.fillStyle = bg;
    ctx.fillRect(0, 0, CANVAS_W, CANVAS_H);
    for (let lx = 170; lx <= 590; lx += 210) {
      const glow = ctx.createRadialGradient(lx, 96, 6, lx, 96, 95);
      glow.addColorStop(0, 'rgba(254, 240, 138, 0.78)');
      glow.addColorStop(1, 'rgba(250, 204, 21, 0)');
      ctx.fillStyle = glow;
      ctx.beginPath();
      ctx.arc(lx, 96, 95, 0, Math.PI * 2);
      ctx.fill();
      ctx.strokeStyle = '#facc15';
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.moveTo(lx, 0);
      ctx.lineTo(lx, 78);
      ctx.stroke();
      ctx.fillStyle = '#fef08a';
      drawRoundedRect(ctx, lx - 10, 78, 20, 26, 6);
      ctx.fill();
    }
    ctx.fillStyle = '#78350f';
    ctx.fillRect(0, 268, CANVAS_W, CANVAS_H - 268);
  } else if (setKind === 'village_feast') {
    const bg = ctx.createLinearGradient(0, 0, 0, CANVAS_H);
    bg.addColorStop(0, '#f59e0b');
    bg.addColorStop(0.55, '#fde047');
    bg.addColorStop(1, '#fef9c3');
    ctx.fillStyle = bg;
    ctx.fillRect(0, 0, CANVAS_W, CANVAS_H);
    ctx.fillStyle = '#b45309';
    drawRoundedRect(ctx, 175, 36, 410, 34, 14);
    ctx.fill();
    ctx.fillStyle = '#fefce8';
    ctx.font = '800 14px "Plus Jakarta Sans", sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText('FREE VILLAGE COMMUNITY KITCHEN', 380, 58);
    ctx.fillStyle = '#d97706';
    ctx.fillRect(0, 268, CANVAS_W, CANVAS_H - 268);
    ctx.fillStyle = '#92400e';
    ctx.fillRect(100, 224, 560, 16);
  } else {
    const bg = ctx.createLinearGradient(0, 0, 0, CANVAS_H);
    bg.addColorStop(0, skyTop);
    bg.addColorStop(0.6, skyMid);
    bg.addColorStop(1, theme.tileA || '#fef08a');
    ctx.fillStyle = bg;
    ctx.fillRect(0, 0, CANVAS_W, CANVAS_H);
    for (let wx = 120; wx <= 640; wx += 260) {
      ctx.fillStyle = setKind === 'kitchen_blizzard' ? '#bae6fd' : '#1e293b';
      drawRoundedRect(ctx, wx - 54, 48, 108, 105, 16);
      ctx.fill();
      ctx.strokeStyle = accent;
      ctx.lineWidth = 3;
      ctx.stroke();
      if (setKind === 'kitchen_aurora' || setKind === 'banquet_hall') {
        ctx.fillStyle = 'rgba(74, 222, 128, 0.35)';
        ctx.fillRect(wx - 48, 62, 96, 22);
      }
    }
    ctx.fillStyle = theme.tileB || '#ca8a04';
    ctx.fillRect(0, 258, CANVAS_W, CANVAS_H - 258);
    ctx.fillStyle = '#fef9c3';
    ctx.strokeStyle = '#92400e';
    ctx.lineWidth = 3;
    drawRoundedRect(ctx, 270, 200, 220, 44, 10);
    ctx.fill();
    ctx.stroke();
    ctx.fillStyle = '#78350f';
    ctx.font = '800 11px "Plus Jakarta Sans", sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText('PREP & PLATING HEARTH', 380, 226);
    if (setKind === 'banquet_hall') {
      for (let cx = 200; cx <= 560; cx += 180) {
        ctx.fillStyle = '#fef08a';
        ctx.beginPath();
        ctx.arc(cx, 38, 16, 0, Math.PI * 2);
        ctx.fill();
      }
    }
  }
}

function getCachedBackdrop(setKind, theme = {}) {
  if (typeof document === 'undefined' || typeof document.createElement !== 'function') {
    return null;
  }
  const key = `${setKind}|${theme.skyTop || ''}|${theme.skyMid || ''}|${theme.tileA || ''}|${theme.tileB || ''}|${theme.accent || ''}`;
  if (backdropCache.has(key)) return backdropCache.get(key);
  const c = document.createElement('canvas');
  c.width = CANVAS_W;
  c.height = CANVAS_H;
  const sCtx = typeof c.getContext === 'function' ? c.getContext('2d') : null;
  if (!sCtx || typeof sCtx.createLinearGradient !== 'function') return null;
  drawStaticSet(sCtx, setKind, theme);
  backdropCache.set(key, c);
  return c;
}

function drawSceneBackdrop(ctx, setKind, sceneTime, totalTime, theme = {}) {
  ctx.save();
  const cached = getCachedBackdrop(setKind, theme);
  if (cached && typeof ctx.drawImage === 'function') {
    ctx.drawImage(cached, 0, 0);
  } else {
    drawStaticSet(ctx, setKind, theme);
  }

  // Lightweight per-frame animated atmosphere & props
  if (setKind === 'tin_shack') {
    ctx.strokeStyle = 'rgba(125, 211, 252, 0.55)';
    ctx.lineWidth = 1.5;
    for (let i = 0; i < 16; i += 1) {
      const rx = 78 + ((i * 23 + totalTime * 110) % 108);
      const ry = 72 + ((i * 37 + totalTime * 210) % 86);
      ctx.beginPath();
      ctx.moveTo(rx, ry);
      ctx.lineTo(rx - 4, ry + 11);
      ctx.stroke();
    }
    const flicker = 22 + Math.sin(totalTime * 12) * 4;
    const glow = ctx.createRadialGradient(294, 202, 2, 294, 202, flicker * 2.1);
    glow.addColorStop(0, 'rgba(253, 224, 71, 0.55)');
    glow.addColorStop(1, 'rgba(253, 224, 71, 0)');
    ctx.fillStyle = glow;
    ctx.beginPath();
    ctx.arc(294, 202, flicker * 2.1, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#facc15';
    ctx.beginPath();
    ctx.arc(294, 202, 4.5, 0, Math.PI * 2);
    ctx.fill();
    const dropY = 58 + ((totalTime * 165) % 192);
    ctx.fillStyle = '#7dd3fc';
    ctx.beginPath();
    ctx.arc(603, dropY, 3, 0, Math.PI * 2);
    ctx.fill();
  } else if (setKind === 'snow_road' || setKind === 'kitchen_blizzard' || setKind === 'kitchen_frost') {
    const speedX = setKind === 'kitchen_blizzard' ? 185 : setKind === 'snow_road' ? 52 : 75;
    ctx.fillStyle = 'rgba(255, 255, 255, 0.82)';
    for (let i = 0; i < 32; i += 1) {
      const sx = (i * 59 + totalTime * speedX) % CANVAS_W;
      const sy = (i * 43 + totalTime * 62) % CANVAS_H;
      ctx.beginPath();
      ctx.arc(sx, sy, (i % 2) + 1.6, 0, Math.PI * 2);
      ctx.fill();
    }
  } else if (setKind === 'village_feast') {
    for (let bx = 135; bx <= 595; bx += 115) {
      drawProp(ctx, 'dosa_plate', bx, 216, totalTime);
    }
    for (let i = 0; i < 26; i += 1) {
      ctx.fillStyle = i % 2 === 0 ? '#dc2626' : '#16a34a';
      const cx = (i * 83 + totalTime * 28) % CANVAS_W;
      const cy = (i * 59 + totalTime * 48) % CANVAS_H;
      ctx.fillRect(cx, cy, 6, 4);
    }
  } else if (setKind === 'kitchen_inferno') {
    for (let fx = 80; fx <= 680; fx += 150) {
      const h = 24 + Math.sin(totalTime * 11 + fx) * 8;
      ctx.fillStyle = 'rgba(249, 115, 22, 0.72)';
      ctx.beginPath();
      ctx.moveTo(fx - 18, 258);
      ctx.quadraticCurveTo(fx, 258 - h, fx + 18, 258);
      ctx.fill();
    }
  }
  ctx.restore();
}

function buildChapterCutscene(levelCfg, chefDesignation = 'Chef Guest') {
  const level = levelCfg?.level || 1;
  const chef = chefDesignation || 'Chef Guest';
  const shortName = chef.replace(/^(Chef|Sous Chef|Master Mountain Chef)\s+/i, '').trim() || 'Chef';

  if (level === 1) {
    return {
      level: 1,
      scenes: [
        {
          title: 'Childhood Alley Shack',
          setKind: 'tin_shack',
          duration: 7.4,
          actors: [
            { id: 'mother', role: 'mother', fromX: 188, toX: 222, fromY: 242, toY: 242, facing: 1, label: 'Amma' },
            { id: 'sib1', role: 'sibling', fromX: 256, toX: 274, fromY: 252, toY: 252, facing: 1, label: 'Sister' },
            { id: 'hero', role: 'chef_poor', fromX: 500, toX: 345, fromY: 246, toY: 246, facing: -1, prop: 'empty_pot', label: shortName },
          ],
          beats: [
            { time: 0.35, duration: 3.3, actorId: 'mother', mood: 'shiver', bubble: 'Our pots are empty...', speech: `Rain leaks through our roof, ${shortName}. Our supper pots are empty.` },
            { time: 3.85, duration: 3.2, actorId: 'hero', mood: 'proud', prop: 'bundle', bubble: 'I will win rice for us!', speech: 'I got a letter from the Alpine Lodge. Tonight I earn our supper!' },
          ],
        },
        {
          title: 'Walking Through Winter',
          setKind: 'snow_road',
          duration: 4.5,
          actors: [
            { id: 'hero', role: 'chef_poor', fromX: 85, toX: 540, fromY: 236, toY: 232, facing: 1, prop: 'bundle', label: shortName },
          ],
          beats: [
            { time: 0.35, duration: 3.7, actorId: 'hero', mood: 'shiver', bubble: 'Almost at the Lodge!', speech: 'Through freezing wind and snow, I am marching up to the kitchen.' },
          ],
        },
        {
          title: 'First Fire at the Lodge',
          setKind: 'kitchen_dawn',
          duration: 7.0,
          actors: [
            { id: 'headchef', role: 'headchef', fromX: 575, toX: 460, fromY: 244, toY: 244, facing: -1, prop: 'toque', label: 'Head Chef' },
            { id: 'hero', role: 'chef', fromX: 115, toX: 295, fromY: 246, toY: 246, facing: 1, label: chef },
          ],
          beats: [
            { time: 0.3, duration: 3.1, actorId: 'headchef', mood: 'proud', bubble: `Welcome, ${chef}!`, speech: `Welcome aboard, ${chef}! Take your apron and fire the kettles!` },
            { time: 3.6, duration: 3.1, actorId: 'hero', mood: 'proud', prop: 'pan_flame', bubble: 'Let us cook!', speech: 'Let us brew Filter Kaapi and bring rice home tonight!' },
          ],
        },
      ],
    };
  }

  const chapterScripts = {
    2: [
      {
        title: 'Sending First Coins Home',
        setKind: 'tin_shack',
        duration: 4.2,
        actors: [
          { id: 'hero', role: 'chef', fromX: 450, toX: 295, fromY: 246, toY: 246, facing: -1, prop: 'coins', label: chef },
          { id: 'mother', role: 'mother', fromX: 190, toX: 230, fromY: 242, toY: 242, facing: 1, label: 'Amma' },
        ],
        beats: [
          { time: 0.35, duration: 3.5, actorId: 'hero', mood: 'proud', bubble: 'Coins fixed half the roof!', speech: 'Our first wages fixed half the leaky roof back home.' },
        ],
      },
      {
        title: 'Howling Mountain Draft',
        setKind: 'kitchen_blizzard',
        duration: 6.8,
        actors: [
          { id: 'hero', role: 'chef', fromX: 165, toX: 395, fromY: 246, toY: 246, facing: 1, prop: 'dosa_plate', label: chef },
          { id: 'guest', role: 'guest', fromX: 605, toX: 555, fromY: 244, toY: 244, facing: -1, label: 'Hiker' },
        ],
        beats: [
          { time: 0.35, duration: 3.0, actorId: 'guest', mood: 'shiver', bubble: 'Idli Sambar, quick!', speech: 'It is freezing! Five Idli Sambar and Dosa orders fast!' },
          { time: 3.55, duration: 2.9, actorId: 'hero', mood: 'proud', bubble: 'Faster than the wind!', speech: 'I will outrun every cold mountain gust tonight!' },
        ],
      },
    ],
    3: [
      {
        title: "Amma's Potato Secret",
        setKind: 'tin_shack',
        duration: 4.4,
        actors: [
          { id: 'mother', role: 'mother', fromX: 225, toX: 280, fromY: 242, toY: 242, facing: 1, prop: 'pan_flame', label: 'Amma' },
          { id: 'hero', role: 'chef_poor', fromX: 440, toX: 345, fromY: 246, toY: 246, facing: -1, label: shortName },
        ],
        beats: [
          { time: 0.35, duration: 3.7, actorId: 'mother', mood: 'proud', bubble: 'Turmeric & mustard magic!', speech: 'My mother stretched three potatoes with turmeric so nobody slept hungry.' },
        ],
      },
      {
        title: 'First 3-Ingredient Rush',
        setKind: 'kitchen_dawn',
        duration: 4.5,
        actors: [
          { id: 'headchef', role: 'headchef', fromX: 560, toX: 495, fromY: 244, toY: 244, facing: -1, label: 'Head Chef' },
          { id: 'hero', role: 'chef', fromX: 145, toX: 345, fromY: 246, toY: 246, facing: 1, prop: 'dosa_plate', label: chef },
        ],
        beats: [
          { time: 0.35, duration: 3.8, actorId: 'hero', mood: 'proud', bubble: 'Crisp 3-Part Masala Dosa!', speech: `Watch ${chef} turn Amma's secret into crispy Masala Dosa in seventy-six seconds.` },
        ],
      },
    ],
    4: [
      {
        title: 'Mocked at the Hearth',
        setKind: 'kitchen_frost',
        duration: 4.2,
        actors: [
          { id: 'snob', role: 'apprentice', fromX: 515, toX: 460, fromY: 246, toY: 246, facing: -1, label: 'Apprentice' },
          { id: 'hero', role: 'chef', fromX: 160, toX: 285, fromY: 246, toY: 246, facing: 1, label: chef },
        ],
        beats: [
          { time: 0.35, duration: 3.5, actorId: 'snob', mood: 'point_laugh', bubble: 'Ha! Patched pockets!', speech: 'Look at those old pockets! You cannot beat the frost!' },
        ],
      },
      {
        title: 'Grace Under Frost',
        setKind: 'kitchen_dawn',
        duration: 4.2,
        actors: [
          { id: 'snob', role: 'apprentice', fromX: 500, toX: 525, fromY: 246, toY: 246, facing: -1, mood: 'shocked', label: 'Apprentice' },
          { id: 'hero', role: 'chef', fromX: 185, toX: 365, fromY: 246, toY: 246, facing: 1, prop: 'pan_flame', label: chef },
        ],
        beats: [
          { time: 0.35, duration: 3.5, actorId: 'hero', mood: 'proud', prop: 'pan_flame', bubble: 'Watch my flames fly!', speech: 'I cooked over monsoon firewood. Mountain frost will never stop me.' },
        ],
      },
    ],
    5: [
      {
        title: 'Urgent Debt Letter',
        setKind: 'kitchen_blizzard',
        duration: 4.2,
        actors: [
          { id: 'courier', role: 'courier', fromX: 650, toX: 465, fromY: 246, toY: 246, facing: -1, prop: 'letter', label: 'Courier' },
          { id: 'hero', role: 'chef', fromX: 165, toX: 315, fromY: 246, toY: 246, facing: 1, label: chef },
        ],
        beats: [
          { time: 0.35, duration: 3.5, actorId: 'courier', mood: 'alert', bubble: 'Final village debt due!', speech: `Urgent letter, ${chef}! Pay the final village grain debt tonight.` },
        ],
      },
      {
        title: 'Breaking Poverty Chains',
        setKind: 'kitchen_dawn',
        duration: 4.2,
        actors: [
          { id: 'guest', role: 'guest', fromX: 580, toX: 520, fromY: 244, toY: 244, facing: -1, label: 'Traveler' },
          { id: 'hero', role: 'chef', fromX: 165, toX: 345, fromY: 246, toY: 246, facing: 1, prop: 'pan_flame', label: chef },
        ],
        beats: [
          { time: 0.35, duration: 3.5, actorId: 'hero', mood: 'proud', prop: 'pan_flame', bubble: 'Tonight ends our debt!', speech: 'Six gondola guests! Tonight every Ghee Roast ends our debt forever.' },
        ],
      },
    ],
    6: [
      {
        title: 'Freedom From Debt',
        setKind: 'lantern_home',
        duration: 4.1,
        actors: [
          { id: 'mother', role: 'mother', fromX: 205, toX: 245, fromY: 242, toY: 242, facing: 1, prop: 'letter', label: 'Amma' },
          { id: 'hero', role: 'chef', fromX: 470, toX: 350, fromY: 246, toY: 246, facing: -1, prop: 'coins', label: chef },
        ],
        beats: [
          { time: 0.35, duration: 3.4, actorId: 'mother', mood: 'proud', bubble: 'Our debt is gone!', speech: 'The family debt is completely paid! Only golden dreams remain.' },
        ],
      },
      {
        title: 'Blizzard Word-Match Boost',
        setKind: 'kitchen_blizzard',
        duration: 4.5,
        actors: [
          { id: 'headchef', role: 'headchef', fromX: 570, toX: 465, fromY: 244, toY: 244, facing: -1, prop: 'word_card', label: 'Head Chef' },
          { id: 'hero', role: 'chef', fromX: 135, toX: 320, fromY: 246, toY: 246, facing: 1, prop: 'word_card', label: chef },
        ],
        beats: [
          { time: 0.35, duration: 3.8, actorId: 'headchef', mood: 'cheer', bubble: 'Press [T] for +18s!', speech: 'Match Spice Word Cards anytime in the blizzard to earn eighteen extra seconds.' },
        ],
      },
    ],
    7: [
      {
        title: 'Childhood Bakery Dream',
        setKind: 'bakery_window',
        duration: 4.2,
        actors: [
          { id: 'hero', role: 'chef_poor', fromX: 160, toX: 300, fromY: 248, toY: 248, facing: 1, label: shortName },
        ],
        beats: [
          { time: 0.35, duration: 3.5, actorId: 'hero', mood: 'proud', bubble: 'Someday I will cook Kesari...', speech: 'I used to watch warm saffron sweets through foggy bakery glass.' },
        ],
      },
      {
        title: 'Promoted to Sous Chef!',
        setKind: 'kitchen_dawn',
        duration: 4.4,
        actors: [
          { id: 'headchef', role: 'headchef', fromX: 540, toX: 445, fromY: 244, toY: 244, facing: -1, label: 'Head Chef' },
          { id: 'hero', role: 'chef', fromX: 165, toX: 325, fromY: 246, toY: 246, facing: 1, sousStar: true, prop: 'pan_flame', label: chef },
        ],
        beats: [
          { time: 0.35, duration: 3.7, actorId: 'headchef', mood: 'cheer', bubble: `Promoted: ${chef}!`, speech: `You earned your Sous Chef star, ${chef}. Cook golden Rava Kesari!` },
        ],
      },
    ],
    8: [
      {
        title: 'Lanterns & Schoolbooks Home',
        setKind: 'lantern_home',
        duration: 4.4,
        actors: [
          { id: 'mother', role: 'mother', fromX: 200, toX: 240, fromY: 242, toY: 242, facing: 1, label: 'Amma' },
          { id: 'sib', role: 'sibling', fromX: 485, toX: 365, fromY: 248, toY: 248, facing: -1, prop: 'schoolbook', label: 'Siblings' },
        ],
        beats: [
          { time: 0.35, duration: 3.7, actorId: 'sib', mood: 'cheer', bubble: 'New schoolbooks & lamps!', speech: `Thanks to ${chef}, our home glows with bright oil lamps and schoolbooks!` },
        ],
      },
      {
        title: 'Four Clockwise Bays',
        setKind: 'kitchen_blizzard',
        duration: 4.1,
        actors: [
          { id: 'hero', role: 'chef', fromX: 140, toX: 380, fromY: 246, toY: 246, facing: 1, sousStar: true, prop: 'dosa_plate', label: chef },
          { id: 'guest', role: 'guest', fromX: 600, toX: 545, fromY: 244, toY: 244, facing: -1, label: 'Guests' },
        ],
        beats: [
          { time: 0.35, duration: 3.4, actorId: 'hero', mood: 'proud', bubble: 'Conquer all 4 guest bays!', speech: 'Now serve all four clockwise guest bays and use Word Match when needed.' },
        ],
      },
    ],
    9: [
      {
        title: 'The Aurora Critics',
        setKind: 'kitchen_aurora',
        duration: 4.3,
        actors: [
          { id: 'critic', role: 'critic', fromX: 625, toX: 485, fromY: 244, toY: 244, facing: -1, prop: 'notepad', label: 'Critic' },
          { id: 'hero', role: 'chef', fromX: 150, toX: 320, fromY: 246, toY: 246, facing: 1, sousStar: true, prop: 'dosa_plate', label: chef },
        ],
        beats: [
          { time: 0.35, duration: 3.6, actorId: 'critic', mood: 'normal', bubble: 'Show me twenty-second speed...', speech: 'Critics say a self-taught cook cannot survive twenty-second patience.' },
        ],
      },
      {
        title: 'Five-Star Mastery',
        setKind: 'banquet_hall',
        duration: 4.1,
        actors: [
          { id: 'critic', role: 'critic', fromX: 495, toX: 515, fromY: 244, toY: 244, facing: -1, mood: 'cheer', prop: 'notepad', label: 'Critic' },
          { id: 'hero', role: 'chef', fromX: 200, toX: 350, fromY: 246, toY: 246, facing: 1, sousStar: true, prop: 'dosa_plate', label: chef },
        ],
        beats: [
          { time: 0.35, duration: 3.4, actorId: 'hero', mood: 'proud', bubble: 'Spotless South Indian speed!', speech: 'Watch spotless South Indian speed win every critic under the aurora!' },
        ],
      },
    ],
    10: [
      {
        title: 'Fire Forged in Hardship',
        setKind: 'kitchen_inferno',
        duration: 4.3,
        actors: [
          { id: 'headchef', role: 'headchef', fromX: 565, toX: 490, fromY: 244, toY: 244, facing: -1, mood: 'shocked', label: 'Head Chef' },
          { id: 'hero', role: 'chef', fromX: 160, toX: 335, fromY: 246, toY: 246, facing: 1, sousStar: true, prop: 'pan_flame', label: chef },
        ],
        beats: [
          { time: 0.35, duration: 3.6, actorId: 'headchef', mood: 'shocked', bubble: '11 royal guests in 52s!', speech: 'Only fifty-two seconds for eleven royal three-ingredient feasts tonight!' },
        ],
      },
      {
        title: 'Unshakeable Courage',
        setKind: 'kitchen_inferno',
        duration: 4.1,
        actors: [
          { id: 'hero', role: 'chef', fromX: 185, toX: 395, fromY: 246, toY: 246, facing: 1, sousStar: true, prop: 'pan_flame', label: chef },
          { id: 'guest', role: 'guest', fromX: 580, toX: 535, fromY: 244, toY: 244, facing: -1, label: 'Royal Guest' },
        ],
        beats: [
          { time: 0.35, duration: 3.4, actorId: 'hero', mood: 'proud', bubble: 'Hunger forged my fire!', speech: 'Empty bowls taught me never to flinch. Word Match keeps us unstoppable!' },
        ],
      },
    ],
    11: [
      {
        title: 'Dakshin Gala Command',
        setKind: 'banquet_hall',
        duration: 4.3,
        actors: [
          { id: 'critic', role: 'critic', fromX: 585, toX: 510, fromY: 244, toY: 244, facing: -1, label: 'Dignitary' },
          { id: 'hero', role: 'chef', fromX: 145, toX: 345, fromY: 246, toY: 246, facing: 1, sousStar: true, prop: 'dosa_plate', label: chef },
        ],
        beats: [
          { time: 0.35, duration: 3.6, actorId: 'critic', mood: 'cheer', bubble: 'From Tin Shack to Gala!', speech: 'The child who counted single rice grains now commands the Dakshin Gala!' },
        ],
      },
      {
        title: 'Threshold of the Crown',
        setKind: 'kitchen_aurora',
        duration: 4.1,
        actors: [
          { id: 'headchef', role: 'headchef', fromX: 550, toX: 485, fromY: 244, toY: 244, facing: -1, label: 'Head Chef' },
          { id: 'hero', role: 'chef', fromX: 170, toX: 345, fromY: 246, toY: 246, facing: 1, sousStar: true, prop: 'word_card', label: chef },
        ],
        beats: [
          { time: 0.35, duration: 3.4, actorId: 'hero', mood: 'proud', bubble: 'One shift from Master Crown!', speech: 'Twelve gala orders tonight — one victory away from the Master Crown.' },
        ],
      },
    ],
    12: [
      {
        title: 'Claiming the Golden Crown',
        setKind: 'banquet_hall',
        duration: 4.5,
        actors: [
          { id: 'headchef', role: 'headchef', fromX: 510, toX: 430, fromY: 244, toY: 244, facing: -1, label: 'Head Chef' },
          { id: 'hero', role: 'chef', fromX: 155, toX: 315, fromY: 246, toY: 246, facing: 1, crown: true, prop: 'dosa_plate', label: chef },
        ],
        beats: [
          { time: 0.35, duration: 3.8, actorId: 'headchef', mood: 'cheer', bubble: 'Win the Village Kitchen!', speech: `Take the Master Crown, ${chef}! Tonight builds a free kitchen for every child.` },
        ],
      },
      {
        title: 'A Kitchen That Fed Everyone',
        setKind: 'village_feast',
        duration: 4.6,
        actors: [
          { id: 'hero', role: 'chef', fromX: 135, toX: 255, fromY: 246, toY: 246, facing: 1, crown: true, prop: 'dosa_plate', label: chef },
          { id: 'kid1', role: 'villager', fromX: 375, toX: 395, fromY: 252, toY: 252, facing: -1, mood: 'eat', label: 'Village Kid' },
          { id: 'kid2', role: 'villager', fromX: 535, toX: 495, fromY: 252, toY: 252, facing: -1, mood: 'cheer', label: 'Neighbor' },
        ],
        beats: [
          { time: 0.35, duration: 3.9, actorId: 'hero', mood: 'proud', bubble: 'No child sleeps hungry!', speech: 'Serve all eight summit dishes so no child in our village ever sleeps hungry!' },
        ],
      },
    ],
  };

  const rawScenes = chapterScripts[level] || chapterScripts[2];
  return {
    level,
    scenes: rawScenes.map((s) => ({
      ...s,
      actors: s.actors.map((a) => ({ ...a })),
      beats: s.beats.map((b) => ({ ...b })),
    })),
  };
}

function pickSweetMaleVoice() {
  try {
    if (
      typeof window === 'undefined' ||
      !window.speechSynthesis ||
      typeof window.speechSynthesis.getVoices !== 'function'
    ) {
      return null;
    }
    const voices = window.speechSynthesis.getVoices() || [];
    if (!voices.length) return null;

    const enVoices = voices.filter((v) => /^en/i.test(v.lang || ''));
    const pool = enVoices.length ? enVoices : voices;

    const preferredMale = [
      'ryan',
      'guy',
      'george',
      'oliver',
      'arthur',
      'daniel',
      'mark',
      'david',
      'google uk english male',
      'alex',
      'aaron',
      'thomas',
      'fred',
      'male',
    ];
    for (const token of preferredMale) {
      const hit = pool.find((v) => String(v.name || '').toLowerCase().includes(token));
      if (hit) return hit;
    }

    const femaleHints = /zira|hazel|susan|jenny|aria|samantha|victoria|female|karen|moira|tessa|libby|sonia/i;
    const nonFemale = pool.find((v) => !femaleHints.test(String(v.name || '')));
    return nonFemale || pool[0];
  } catch (_err) {
    return null;
  }
}

function createCutscenePlayer({ canvas, audio = null, onStateChange = null, onComplete = null } = {}) {
  const ctx = canvas && typeof canvas.getContext === 'function' ? canvas.getContext('2d') : null;
  let script = null;
  let theme = {};
  let active = false;
  let playing = false;
  let finished = false;
  let currentTime = 0;
  let totalDuration = 0;
  let voiceEnabled = true;
  let lastBeatKey = null;
  let lastAudioSyllableBeatKey = null;
  let lastRenderedSceneIndex = -1;
  let dissolveTimeLeft = 0;
  let didScheduleEndingFade = false;
  let pendingTimers = [];
  let dissolveCanvas = null;
  let dissolveCtx = null;

  if (typeof window !== 'undefined' && window.speechSynthesis?.addEventListener) {
    try {
      window.speechSynthesis.addEventListener('voiceschanged', () => {
        pickSweetMaleVoice();
      });
    } catch (_err) {
      // Ignore in restricted environments
    }
  }

  function clearSpeechTimers() {
    while (pendingTimers.length > 0) {
      const id = pendingTimers.pop();
      clearTimeout(id);
    }
  }

  function cancelSpeech(gracefulFade = true) {
    clearSpeechTimers();
    if (gracefulFade) {
      audio?.fadeCutsceneVoiceOut?.(0.35);
    }
    try {
      if (typeof window !== 'undefined' && window.speechSynthesis && typeof window.speechSynthesis.cancel === 'function') {
        window.speechSynthesis.cancel();
      }
    } catch (_err) {
      // Ignore speech synthesis errors in restricted contexts
    }
  }

  function speakLine(text, mood = 'normal', beatDuration = 3.2) {
    if (!voiceEnabled || (audio && typeof audio.isMuted === 'function' && audio.isMuted())) return;
    clearSpeechTimers();
    audio?.fadeCutsceneVoiceIn?.(0.45);

    const fadeOutWaitMs = Math.max(450, Math.round((Math.max(1.2, beatDuration) - 0.52) * 1000));
    const fadeOutTimer = setTimeout(() => {
      if (active && playing && voiceEnabled) {
        audio?.fadeCutsceneVoiceOut?.(0.5);
      }
    }, fadeOutWaitMs);
    pendingTimers.push(fadeOutTimer);

    const speakTimer = setTimeout(() => {
      if (!active || !playing || !voiceEnabled) return;
      try {
        if (
          typeof window !== 'undefined' &&
          window.speechSynthesis &&
          typeof window.speechSynthesis.speak === 'function' &&
          typeof window.SpeechSynthesisUtterance === 'function'
        ) {
          const utter = new window.SpeechSynthesisUtterance(text);
          const sweetMale = pickSweetMaleVoice();
          if (sweetMale) utter.voice = sweetMale;
          utter.rate = 0.92;
          utter.pitch =
            mood === 'proud' || mood === 'cheer'
              ? 0.98
              : mood === 'shiver' || mood === 'sad'
                ? 0.91
                : 0.95;
          utter.volume = 0.88;
          utter.onstart = () => {
            audio?.fadeCutsceneVoiceIn?.(0.35);
          };
          utter.onend = () => {
            audio?.fadeCutsceneVoiceOut?.(0.52);
          };
          window.speechSynthesis.speak(utter);
        }
      } catch (_err) {
        // Ignore TTS failures gracefully
      }
    }, 110);
    pendingTimers.push(speakTimer);
  }

  function locateSceneAt(t) {
    if (!script || !script.scenes || script.scenes.length === 0) {
      return { scene: null, sceneIndex: 0, sceneTime: 0 };
    }
    let elapsed = 0;
    for (let i = 0; i < script.scenes.length; i += 1) {
      const s = script.scenes[i];
      if (t <= elapsed + s.duration || i === script.scenes.length - 1) {
        return {
          scene: s,
          sceneIndex: i,
          sceneTime: clamp(t - elapsed, 0, s.duration),
        };
      }
      elapsed += s.duration;
    }
    const last = script.scenes[script.scenes.length - 1];
    return { scene: last, sceneIndex: script.scenes.length - 1, sceneTime: last.duration };
  }

  function getActiveBeat(scene, sceneTime) {
    if (!scene || !Array.isArray(scene.beats)) return null;
    for (let i = 0; i < scene.beats.length; i += 1) {
      const b = scene.beats[i];
      if (sceneTime >= b.time && sceneTime <= b.time + b.duration) {
        return { beat: b, beatIndex: i };
      }
    }
    return null;
  }

  function emitState() {
    if (typeof onStateChange === 'function') {
      onStateChange(getPlaybackState());
    }
  }

  function getPlaybackState() {
    const { scene, sceneIndex, sceneTime } = locateSceneAt(currentTime);
    const activeBeatWrap = getActiveBeat(scene, sceneTime);
    const progress = totalDuration > 0 ? clamp(currentTime / totalDuration, 0, 1) : 1;
    return {
      active,
      playing,
      finished,
      currentTime,
      totalDuration,
      progress,
      sceneIndex,
      totalScenes: script?.scenes?.length || 1,
      sceneTitle: scene?.title || '',
      sceneSet: scene?.setKind || '',
      activeCaption: activeBeatWrap?.beat?.bubble || '',
      activeSpeech: activeBeatWrap?.beat?.speech || '',
      activeSpeaker: activeBeatWrap?.beat?.actorId || '',
      voiceEnabled,
      voiceStyle: 'sweet_man',
    };
  }

  function triggerBeatAudioIfNew(sceneIndex, scene, sceneTime) {
    const activeBeatWrap = getActiveBeat(scene, sceneTime);
    if (!activeBeatWrap) return;
    const key = `${sceneIndex}:${activeBeatWrap.beatIndex}`;
    if (key !== lastBeatKey) {
      lastBeatKey = key;
      const actor = scene.actors.find((a) => a.id === activeBeatWrap.beat.actorId);
      const role = actor?.role || 'chef';
      const beatDur = activeBeatWrap.beat.duration || 3.2;
      if (playing && key !== lastAudioSyllableBeatKey) {
        lastAudioSyllableBeatKey = key;
        audio?.playVoiceSyllables?.(role, activeBeatWrap.beat.mood || 'normal', beatDur);
        speakLine(
          activeBeatWrap.beat.speech || activeBeatWrap.beat.bubble,
          activeBeatWrap.beat.mood || 'normal',
          beatDur
        );
      }
    }
  }

  function captureSnapshotForDissolve() {
    if (
      !canvas ||
      typeof ctx?.drawImage !== 'function' ||
      typeof document === 'undefined' ||
      typeof document.createElement !== 'function'
    ) {
      return;
    }
    try {
      if (!dissolveCanvas) {
        dissolveCanvas = document.createElement('canvas');
        dissolveCanvas.width = CANVAS_W;
        dissolveCanvas.height = CANVAS_H;
        dissolveCtx = dissolveCanvas.getContext('2d');
      }
      if (dissolveCtx && typeof dissolveCtx.drawImage === 'function') {
        dissolveCtx.clearRect(0, 0, CANVAS_W, CANVAS_H);
        dissolveCtx.drawImage(canvas, 0, 0, CANVAS_W, CANVAS_H);
      }
    } catch (_err) {
      // Skip snapshot in non-DOM contexts
    }
  }

  function render() {
    if (
      !ctx ||
      !script ||
      typeof ctx.translate !== 'function' ||
      typeof ctx.measureText !== 'function'
    ) {
      return;
    }
    ctx.save();
    if (canvas && (canvas.width !== CANVAS_W || canvas.height !== CANVAS_H)) {
      canvas.width = CANVAS_W;
      canvas.height = CANVAS_H;
    }

    const { scene, sceneIndex, sceneTime } = locateSceneAt(currentTime);
    if (!scene) {
      ctx.restore();
      return;
    }

    if (lastRenderedSceneIndex !== -1 && sceneIndex !== lastRenderedSceneIndex) {
      captureSnapshotForDissolve();
      dissolveTimeLeft = 0.42;
    }
    lastRenderedSceneIndex = sceneIndex;

    drawSceneBackdrop(ctx, scene.setKind, sceneTime, currentTime, theme);

    const activeBeatWrap = getActiveBeat(scene, sceneTime);
    const activeBeat = activeBeatWrap?.beat || null;
    // Continuous motion across ~96% of every scene so characters never freeze prematurely
    const moveT = smoothstep(sceneTime / Math.max(0.8, scene.duration * 0.96));

    // Render all moving / acting characters continuously
    let speakingActorPos = null;
    for (const actor of scene.actors) {
      const curX = lerp(actor.fromX, actor.toX, moveT);
      const curY = lerp(actor.fromY, actor.toY, moveT);
      const isWalking = Math.abs(actor.toX - actor.fromX) > 6 && moveT < 0.98 && !finished;
      const isSpeakingHere = activeBeat && activeBeat.actorId === actor.id;

      const resolvedState = {
        ...actor,
        x: curX,
        y: curY,
        walking: isWalking,
        talking: Boolean(isSpeakingHere && playing && !finished),
        mood: isSpeakingHere && activeBeat.mood ? activeBeat.mood : actor.mood || 'normal',
        prop: isSpeakingHere && activeBeat.prop ? activeBeat.prop : actor.prop || null,
      };
      drawActor(ctx, resolvedState, currentTime);

      if (isSpeakingHere) {
        speakingActorPos = { x: curX, y: curY - 54, label: actor.label || '' };
      }
    }

    // Draw active comic speech bubble floating above speaker
    if (activeBeat && speakingActorPos) {
      drawSpeechBubble(
        ctx,
        speakingActorPos.x,
        speakingActorPos.y,
        activeBeat.bubble,
        theme.accent || '#facc15',
        speakingActorPos.label
      );
    }

    // Continuous smooth cross-dissolve blend from outgoing scene instead of dark blink
    if (dissolveTimeLeft > 0 && dissolveCanvas && typeof ctx.drawImage === 'function') {
      const blendAlpha = clamp(dissolveTimeLeft / 0.42, 0, 1);
      ctx.save();
      ctx.globalAlpha = blendAlpha * blendAlpha;
      ctx.drawImage(dissolveCanvas, 0, 0);
      ctx.restore();
    } else if (currentTime < 0.28) {
      const openAlpha = 1 - currentTime / 0.28;
      ctx.fillStyle = `rgba(12, 10, 4, ${(openAlpha * 0.6).toFixed(3)})`;
      ctx.fillRect(0, 0, CANVAS_W, CANVAS_H);
    }

    // Subtle cinema letterbox bars & scene badge
    ctx.fillStyle = 'rgba(12, 10, 4, 0.86)';
    ctx.fillRect(0, 0, CANVAS_W, 18);
    ctx.fillRect(0, CANVAS_H - 18, CANVAS_W, 18);

    ctx.fillStyle = 'rgba(20, 16, 6, 0.8)';
    drawRoundedRect(ctx, 14, 24, 198, 22, 11);
    ctx.fill();
    ctx.fillStyle = '#fde047';
    ctx.font = '800 10.5px "Plus Jakarta Sans", sans-serif';
    ctx.textAlign = 'left';
    ctx.fillText(
      `SCENE ${sceneIndex + 1}/${script.scenes.length}: ${scene.title.toUpperCase()}`,
      24,
      39
    );

    ctx.restore();
  }

  return {
    start(levelCfg, chefDesignation = 'Chef Guest') {
      cancelSpeech(false);
      script = buildChapterCutscene(levelCfg, chefDesignation);
      theme = levelCfg?.levelTheme || {};
      totalDuration = script.scenes.reduce((sum, s) => sum + s.duration, 0);
      currentTime = 0;
      active = true;
      playing = true;
      finished = false;
      lastBeatKey = null;
      lastAudioSyllableBeatKey = null;
      lastRenderedSceneIndex = -1;
      dissolveTimeLeft = 0;
      didScheduleEndingFade = false;
      audio?.playSceneTransition?.();
      const loc = locateSceneAt(0);
      triggerBeatAudioIfNew(loc.sceneIndex, loc.scene, 0);
      render();
      emitState();
      return script;
    },

    update(dt) {
      if (!active || !script) return;
      const safeDt = Math.max(0, dt);
      if (dissolveTimeLeft > 0) {
        dissolveTimeLeft = Math.max(0, dissolveTimeLeft - safeDt);
      }
      if (playing && !finished) {
        currentTime = Math.min(totalDuration, currentTime + safeDt);
        const loc = locateSceneAt(currentTime);
        triggerBeatAudioIfNew(loc.sceneIndex, loc.scene, loc.sceneTime);
        if (!didScheduleEndingFade && totalDuration > 0.7 && currentTime >= totalDuration - 0.65) {
          didScheduleEndingFade = true;
          audio?.fadeCutsceneVoiceOut?.(0.6);
        }
        if (currentTime >= totalDuration) {
          playing = false;
          finished = true;
          audio?.fadeCutsceneVoiceOut?.(0.4);
          if (typeof onComplete === 'function') {
            onComplete();
          }
        }
        emitState();
      }
      render();
    },

    render,

    togglePlayPause() {
      if (!active || !script) return false;
      if (finished) {
        this.replay();
        return true;
      }
      playing = !playing;
      if (!playing) {
        cancelSpeech(true);
      } else {
        audio?.fadeCutsceneVoiceIn?.(0.38);
        const loc = locateSceneAt(currentTime);
        lastBeatKey = null;
        triggerBeatAudioIfNew(loc.sceneIndex, loc.scene, loc.sceneTime);
      }
      render();
      emitState();
      return playing;
    },

    replay() {
      if (!active || !script) return;
      cancelSpeech(false);
      currentTime = 0;
      playing = true;
      finished = false;
      lastBeatKey = null;
      lastAudioSyllableBeatKey = null;
      lastRenderedSceneIndex = -1;
      dissolveTimeLeft = 0;
      didScheduleEndingFade = false;
      audio?.playSceneTransition?.();
      const loc = locateSceneAt(0);
      triggerBeatAudioIfNew(loc.sceneIndex, loc.scene, 0);
      render();
      emitState();
    },

    seekRatio(ratio) {
      if (!active || !script || totalDuration <= 0) return;
      cancelSpeech(true);
      currentTime = clamp(ratio, 0, 1) * totalDuration;
      finished = currentTime >= totalDuration;
      if (finished) playing = false;
      didScheduleEndingFade = finished;
      lastBeatKey = null;
      lastRenderedSceneIndex = -1;
      dissolveTimeLeft = 0;
      const loc = locateSceneAt(currentTime);
      triggerBeatAudioIfNew(loc.sceneIndex, loc.scene, loc.sceneTime);
      render();
      emitState();
    },

    setVoiceEnabled(next) {
      voiceEnabled = Boolean(next);
      if (!voiceEnabled) {
        cancelSpeech(true);
      } else if (active && playing) {
        audio?.fadeCutsceneVoiceIn?.(0.38);
      }
      emitState();
      return voiceEnabled;
    },

    isVoiceEnabled: () => voiceEnabled,

    stop() {
      cancelSpeech(true);
      active = false;
      playing = false;
      finished = false;
      lastBeatKey = null;
      lastRenderedSceneIndex = -1;
      dissolveTimeLeft = 0;
      emitState();
    },

    getPlaybackState,
  };
}

    return { buildChapterCutscene, createCutscenePlayer };
  })();

  const __mod_collision = (() => {
/**
 * QuickChef(G0115) — 2D Sprite AABB Collision & Station Interaction Zone Engine
 * Pure spatial geometry helpers with zero rendering side effects.
 */

const DEFAULT_INTERACT_PADDING = 26;
const CORNER_SLIDE_THRESHOLD = 10;

function rectsOverlap(a, b) {
  if (!a || !b) return false;
  return (
    a.x < b.x + b.width &&
    a.x + a.width > b.x &&
    a.y < b.y + b.height &&
    a.y + a.height > b.y
  );
}

function expandRect(rect, padding = 0) {
  if (!rect) return null;
  return {
    x: rect.x - padding,
    y: rect.y - padding,
    width: rect.width + padding * 2,
    height: rect.height + padding * 2,
  };
}

function getEntityCenter(entity) {
  return {
    x: entity.x + (entity.width || 0) * 0.5,
    y: entity.y + (entity.height || 0) * 0.5,
  };
}

function distanceBetweenPoints(x1, y1, x2, y2) {
  return Math.hypot(x2 - x1, y2 - y1);
}

/**
 * Shortest Euclidean distance from point (px, py) to rectangle boundary (0 if inside).
 */
function distancePointToRect(px, py, rect) {
  if (!rect) return Infinity;
  const nearestX = Math.max(rect.x, Math.min(px, rect.x + rect.width));
  const nearestY = Math.max(rect.y, Math.min(py, rect.y + rect.height));
  return Math.hypot(px - nearestX, py - nearestY);
}

function circleRectOverlap(circle, rect) {
  if (!circle || !rect) return false;
  const nearestX = Math.max(rect.x, Math.min(circle.x, rect.x + rect.width));
  const nearestY = Math.max(rect.y, Math.min(circle.y, rect.y + rect.height));
  const dx = circle.x - nearestX;
  const dy = circle.y - nearestY;
  return dx * dx + dy * dy <= circle.radius * circle.radius;
}

/**
 * Builds the 2D proximity/interaction AABB hitbox surrounding a station.
 */
function getStationInteractionZone(station, fallbackPadding = DEFAULT_INTERACT_PADDING) {
  if (!station) return null;
  const pad = station.interactionPadding ?? fallbackPadding;
  return expandRect(station, pad);
}

/**
 * Checks whether an entity overlaps a station's interaction hitbox or radius.
 */
function withinProximityRadius(entityA, entityB, radius = 84) {
  if (!entityA || !entityB) return false;
  if (entityB.width && entityB.height) {
    const zone = getStationInteractionZone(entityB, DEFAULT_INTERACT_PADDING);
    if (rectsOverlap(entityA, zone)) return true;
  }
  const centerA = getEntityCenter(entityA);
  const centerB = getEntityCenter(entityB);
  return distanceBetweenPoints(centerA.x, centerA.y, centerB.x, centerB.y) <= radius;
}

function clampToBounds(rect, bounds) {
  if (!bounds) return;
  rect.x = Math.max(bounds.x, Math.min(bounds.x + bounds.width - rect.width, rect.x));
  rect.y = Math.max(bounds.y, Math.min(bounds.y + bounds.height - rect.height, rect.y));
}

function canOccupy(candidateRect, solidRects, bounds) {
  if (bounds) {
    if (
      candidateRect.x < bounds.x ||
      candidateRect.x + candidateRect.width > bounds.x + bounds.width ||
      candidateRect.y < bounds.y ||
      candidateRect.y + candidateRect.height > bounds.y + bounds.height
    ) {
      return false;
    }
  }
  return !solidRects.some((s) => s && s.solid !== false && rectsOverlap(candidateRect, s));
}

function resolveSingleStepAABB(entity, dx, dy, solidRects = [], bounds = null) {
  let nextX = entity.x + dx;
  let nextY = entity.y;

  const probeX = { x: nextX, y: nextY, width: entity.width, height: entity.height };
  clampToBounds(probeX, bounds);
  nextX = probeX.x;

  let blockedXSolid = null;
  for (const solid of solidRects) {
    if (!solid || solid.solid === false) continue;
    if (rectsOverlap(probeX, solid)) {
      blockedXSolid = solid;
      if (dx > 0) {
        nextX = solid.x - entity.width;
      } else if (dx < 0) {
        nextX = solid.x + solid.width;
      } else {
        const pushLeft = (probeX.x + probeX.width) - solid.x;
        const pushRight = (solid.x + solid.width) - probeX.x;
        nextX = pushLeft < pushRight ? solid.x - entity.width : solid.x + solid.width;
      }
      probeX.x = nextX;
    }
  }

  // Gentle corner slide when grazing <= 10px of a station corner on pure horizontal input
  if (blockedXSolid && dy === 0 && dx !== 0) {
    const overlapTop = (probeX.y + entity.height) - blockedXSolid.y;
    const overlapBottom = (blockedXSolid.y + blockedXSolid.height) - probeX.y;
    const stepMag = Math.abs(dx);
    if (overlapTop > 0 && overlapTop <= CORNER_SLIDE_THRESHOLD) {
      const nudge = Math.min(overlapTop, stepMag);
      const slid = { x: entity.x + dx, y: nextY - nudge, width: entity.width, height: entity.height };
      if (canOccupy(slid, solidRects, bounds)) {
        nextX = slid.x;
        nextY = slid.y;
      }
    } else if (overlapBottom > 0 && overlapBottom <= CORNER_SLIDE_THRESHOLD) {
      const nudge = Math.min(overlapBottom, stepMag);
      const slid = { x: entity.x + dx, y: nextY + nudge, width: entity.width, height: entity.height };
      if (canOccupy(slid, solidRects, bounds)) {
        nextX = slid.x;
        nextY = slid.y;
      }
    }
  }

  nextY += dy;
  const probeY = { x: nextX, y: nextY, width: entity.width, height: entity.height };
  clampToBounds(probeY, bounds);
  nextY = probeY.y;

  let blockedYSolid = null;
  for (const solid of solidRects) {
    if (!solid || solid.solid === false) continue;
    if (rectsOverlap(probeY, solid)) {
      blockedYSolid = solid;
      if (dy > 0) {
        nextY = solid.y - entity.height;
      } else if (dy < 0) {
        nextY = solid.y + solid.height;
      } else {
        const pushUp = (probeY.y + probeY.height) - solid.y;
        const pushDown = (solid.y + solid.height) - probeY.y;
        nextY = pushUp < pushDown ? solid.y - entity.height : solid.y + solid.height;
      }
      probeY.y = nextY;
    }
  }

  // Gentle corner slide when grazing <= 10px of a station corner on pure vertical input
  if (blockedYSolid && dx === 0 && dy !== 0) {
    const overlapLeft = (probeY.x + entity.width) - blockedYSolid.x;
    const overlapRight = (blockedYSolid.x + blockedYSolid.width) - probeY.x;
    const stepMag = Math.abs(dy);
    if (overlapLeft > 0 && overlapLeft <= CORNER_SLIDE_THRESHOLD) {
      const nudge = Math.min(overlapLeft, stepMag);
      const slid = { x: nextX - nudge, y: entity.y + dy, width: entity.width, height: entity.height };
      if (canOccupy(slid, solidRects, bounds)) {
        nextX = slid.x;
        nextY = slid.y;
      }
    } else if (overlapRight > 0 && overlapRight <= CORNER_SLIDE_THRESHOLD) {
      const nudge = Math.min(overlapRight, stepMag);
      const slid = { x: nextX + nudge, y: entity.y + dy, width: entity.width, height: entity.height };
      if (canOccupy(slid, solidRects, bounds)) {
        nextX = slid.x;
        nextY = slid.y;
      }
    }
  }

  const finalBox = { x: nextX, y: nextY, width: entity.width, height: entity.height };
  clampToBounds(finalBox, bounds);
  entity.x = finalBox.x;
  entity.y = finalBox.y;
  return { x: entity.x, y: entity.y };
}

/**
 * Axis-separated AABB movement resolution with sub-stepping so the chef collides
 * cleanly with kitchen counters and arena boundaries without clipping or getting stuck.
 */
function resolveAABBMovement(entity, dx, dy, solidRects = [], bounds = null) {
  if (!entity) return { x: 0, y: 0 };
  const safeDx = Number.isFinite(dx) ? dx : 0;
  const safeDy = Number.isFinite(dy) ? dy : 0;
  const maxStep = Math.max(8, Math.min(entity.width || 44, entity.height || 44) * 0.35);
  const travel = Math.max(Math.abs(safeDx), Math.abs(safeDy));
  const substeps = Math.max(1, Math.ceil(travel / maxStep));
  const stepX = safeDx / substeps;
  const stepY = safeDy / substeps;

  for (let i = 0; i < substeps; i += 1) {
    resolveSingleStepAABB(entity, stepX, stepY, solidRects, bounds);
  }

  return { x: entity.x, y: entity.y };
}

/**
 * Finds a station hit by world coordinates (x, y) within an optional padding margin.
 */
function findStationAtPoint(worldX, worldY, stations = [], padding = 10) {
  if (!Array.isArray(stations)) return null;
  for (const station of stations) {
    if (
      worldX >= station.x - padding &&
      worldX <= station.x + station.width + padding &&
      worldY >= station.y - padding &&
      worldY <= station.y + station.height + padding
    ) {
      return station;
    }
  }
  return null;
}

const _gridCache = {
  cols: 0,
  rows: 0,
  boundsKey: '',
  halfW: 0,
  halfH: 0,
  rectsSig: '',
  walkable: null,
};

function getStationLayoutSignature(solidStations = []) {
  let sig = String(solidStations.length);
  for (let i = 0; i < solidStations.length; i += 1) {
    const s = solidStations[i];
    if (!s || s.solid === false) continue;
    sig += `|${s.x},${s.y},${s.width},${s.height}`;
  }
  return sig;
}

function getWalkableGrid(solidStations, bounds, cellSize, cols, rows, halfW, halfH) {
  const boundsKey = `${bounds.x},${bounds.y},${bounds.width},${bounds.height}`;
  const rectsSig = getStationLayoutSignature(solidStations);
  if (
    _gridCache.walkable &&
    _gridCache.cols === cols &&
    _gridCache.rows === rows &&
    _gridCache.halfW === halfW &&
    _gridCache.halfH === halfH &&
    _gridCache.boundsKey === boundsKey &&
    _gridCache.rectsSig === rectsSig
  ) {
    return _gridCache.walkable;
  }

  const walkable = new Uint8Array(cols * rows);
  for (let r = 0; r < rows; r += 1) {
    const cy = bounds.y + (r + 0.5) * cellSize;
    for (let c = 0; c < cols; c += 1) {
      const cx = bounds.x + (c + 0.5) * cellSize;
      const box = {
        x: cx - halfW,
        y: cy - halfH,
        width: halfW * 2,
        height: halfH * 2,
      };
      walkable[r * cols + c] = canOccupy(box, solidStations, bounds) ? 1 : 0;
    }
  }

  _gridCache.cols = cols;
  _gridCache.rows = rows;
  _gridCache.halfW = halfW;
  _gridCache.halfH = halfH;
  _gridCache.boundsKey = boundsKey;
  _gridCache.rectsSig = rectsSig;
  _gridCache.walkable = walkable;
  return walkable;
}

function computePathLength(startPt, waypoints = []) {
  let len = 0;
  let prev = startPt;
  for (let i = 0; i < waypoints.length; i += 1) {
    const wp = waypoints[i];
    len += Math.hypot(wp.x - prev.x, wp.y - prev.y);
    prev = wp;
  }
  return len;
}

/**
 * Computes the nearest unobstructed standing center point adjacent to a station
 * so click-to-station navigation brings the chef cleanly within interaction range
 * on ALL four unobstructed sides (below, above, left, right).
 */
function computeStationApproachPoint(player, station, solidStations = [], bounds = null) {
  if (!player || !station) return null;
  const pw = player.width;
  const ph = player.height;
  const sx = station.x + station.width * 0.5;
  const sy = station.y + station.height * 0.5;
  const gap = 10;

  const candidates = [
    { x: sx, y: station.y + station.height + ph * 0.5 + gap }, // below
    { x: sx, y: station.y - ph * 0.5 - gap }, // above
    { x: station.x - pw * 0.5 - gap, y: sy }, // left
    { x: station.x + station.width + pw * 0.5 + gap, y: sy }, // right
  ];

  const pCenter = getEntityCenter(player);
  const validCandidates = [];
  for (const pt of candidates) {
    const testRect = {
      x: pt.x - pw * 0.5,
      y: pt.y - ph * 0.5,
      width: pw,
      height: ph,
    };
    if (canOccupy(testRect, solidStations, bounds)) {
      validCandidates.push(pt);
    }
  }

  if (validCandidates.length === 0) return null;
  if (validCandidates.length === 1) return validCandidates[0];

  // Fast path: prefer straight-line unobstructed candidate nearest to chef (avoids unnecessary A* calls)
  let bestDirect = null;
  let bestDirectDist = Infinity;
  for (const pt of validCandidates) {
    const d = distanceBetweenPoints(pCenter.x, pCenter.y, pt.x, pt.y);
    if (d < bestDirectDist && isSegmentUnblocked(pCenter.x, pCenter.y, pt.x, pt.y, solidStations, bounds, pw * 0.5, ph * 0.5)) {
      bestDirectDist = d;
      bestDirect = pt;
    }
  }
  if (bestDirect) return bestDirect;

  // All valid sides are behind obstacles: rank via cached fast A* path length
  let bestPoint = validCandidates[0];
  let bestDist = Infinity;
  for (const pt of validCandidates) {
    const pathPts = findShortestPath(pCenter, pt, solidStations, bounds, pw, ph);
    const pathLen = computePathLength(pCenter, pathPts);
    const score = pathLen > 0 ? pathLen : distanceBetweenPoints(pCenter.x, pCenter.y, pt.x, pt.y);
    if (score < bestDist) {
      bestDist = score;
      bestPoint = pt;
    }
  }

  return bestPoint;
}

function isSegmentUnblocked(ax, ay, bx, by, solidStations = [], bounds = null, halfW = 22, halfH = 22) {
  const dist = Math.hypot(bx - ax, by - ay);
  const steps = Math.max(1, Math.ceil(dist / 12));
  for (let i = 0; i <= steps; i += 1) {
    const t = i / steps;
    const px = ax + (bx - ax) * t;
    const py = ay + (by - ay) * t;
    const box = {
      x: px - halfW,
      y: py - halfH,
      width: halfW * 2,
      height: halfH * 2,
    };
    if (!canOccupy(box, solidStations, bounds)) {
      return false;
    }
  }
  return true;
}

/**
 * Finds the shortest obstacle-free 2D path around kitchen counters using
 * an 8-directional grid A* binary-heap search with string-pulled diagonal smoothing.
 */
function findShortestPath(
  startPt,
  goalPt,
  solidStations = [],
  bounds = null,
  entityWidth = 44,
  entityHeight = 44
) {
  if (!startPt || !goalPt) return [];
  const halfW = (entityWidth || 44) * 0.5;
  const halfH = (entityHeight || 44) * 0.5;

  const clampPt = (pt) => {
    if (!bounds) return { x: pt.x, y: pt.y };
    return {
      x: Math.max(bounds.x + halfW + 1, Math.min(bounds.x + bounds.width - halfW - 1, pt.x)),
      y: Math.max(bounds.y + halfH + 1, Math.min(bounds.y + bounds.height - halfH - 1, pt.y)),
    };
  };

  const start = clampPt(startPt);
  const rawGoal = clampPt(goalPt);

  if (!bounds || bounds.width <= 0 || bounds.height <= 0) {
    return [rawGoal];
  }

  // Fast direct straight-line check when unobstructed
  if (
    canOccupy(
      { x: rawGoal.x - halfW, y: rawGoal.y - halfH, width: halfW * 2, height: halfH * 2 },
      solidStations,
      bounds
    ) &&
    isSegmentUnblocked(start.x, start.y, rawGoal.x, rawGoal.y, solidStations, bounds, halfW, halfH)
  ) {
    return [rawGoal];
  }

  const cellSize = 20;
  const cols = Math.max(4, Math.floor(bounds.width / cellSize));
  const rows = Math.max(4, Math.floor(bounds.height / cellSize));
  const walkable = getWalkableGrid(solidStations, bounds, cellSize, cols, rows, halfW, halfH);

  const cellCenter = (c, r) => ({
    x: bounds.x + (c + 0.5) * cellSize,
    y: bounds.y + (r + 0.5) * cellSize,
  });

  const toCell = (pt) => ({
    c: Math.max(0, Math.min(cols - 1, Math.floor((pt.x - bounds.x) / cellSize))),
    r: Math.max(0, Math.min(rows - 1, Math.floor((pt.y - bounds.y) / cellSize))),
  });

  const findNearestWalkable = (cell, refPt) => {
    if (walkable[cell.r * cols + cell.c]) return cell;
    let best = null;
    let bestD2 = Infinity;
    for (let rad = 1; rad <= 7; rad += 1) {
      for (let dr = -rad; dr <= rad; dr += 1) {
        for (let dc = -rad; dc <= rad; dc += 1) {
          const nc = cell.c + dc;
          const nr = cell.r + dr;
          if (nc < 0 || nc >= cols || nr < 0 || nr >= rows) continue;
          if (!walkable[nr * cols + nc]) continue;
          const ctr = cellCenter(nc, nr);
          const d2 = (ctr.x - refPt.x) ** 2 + (ctr.y - refPt.y) ** 2;
          if (d2 < bestD2) {
            bestD2 = d2;
            best = { c: nc, r: nr };
          }
        }
      }
      if (best) return best;
    }
    return cell;
  };

  const sCell = findNearestWalkable(toCell(start), start);
  const gCell = findNearestWalkable(toCell(rawGoal), rawGoal);
  const startIsExactClear = canOccupy(
    { x: start.x - halfW, y: start.y - halfH, width: halfW * 2, height: halfH * 2 },
    solidStations,
    bounds
  );
  const effectiveStart = startIsExactClear ? start : cellCenter(sCell.c, sCell.r);
  const goalIsExactClear = canOccupy(
    { x: rawGoal.x - halfW, y: rawGoal.y - halfH, width: halfW * 2, height: halfH * 2 },
    solidStations,
    bounds
  );
  const finalGoal = goalIsExactClear ? rawGoal : cellCenter(gCell.c, gCell.r);

  if (sCell.c === gCell.c && sCell.r === gCell.r) {
    return [finalGoal];
  }

  const total = cols * rows;
  const gScore = new Float64Array(total).fill(Infinity);
  const fScore = new Float64Array(total).fill(Infinity);
  const cameFrom = new Int32Array(total).fill(-1);
  const closed = new Uint8Array(total);
  const inOpen = new Uint8Array(total);
  const startIdx = sCell.r * cols + sCell.c;
  const goalIdx = gCell.r * cols + gCell.c;

  const octile = (c1, r1, c2, r2) => {
    const dx = Math.abs(c1 - c2);
    const dy = Math.abs(r1 - r2);
    return dx + dy + (Math.SQRT2 - 2) * Math.min(dx, dy);
  };

  // Binary min-heap priority queue for O(E log V) A* pathfinding
  const heap = [startIdx];
  const heapPush = (nodeIdx) => {
    let i = heap.length;
    heap.push(nodeIdx);
    while (i > 0) {
      const parent = (i - 1) >> 1;
      if (fScore[heap[parent]] <= fScore[nodeIdx]) break;
      heap[i] = heap[parent];
      i = parent;
    }
    heap[i] = nodeIdx;
  };
  const heapPop = () => {
    const top = heap[0];
    const last = heap.pop();
    if (heap.length > 0) {
      let i = 0;
      const n = heap.length;
      while (true) {
        let smallest = i;
        const l = i * 2 + 1;
        const r = l + 1;
        if (l < n && fScore[heap[l]] < fScore[heap[smallest]]) smallest = l;
        if (r < n && fScore[heap[r]] < fScore[heap[smallest]]) smallest = r;
        if (smallest === i) break;
        heap[i] = heap[smallest];
        i = smallest;
      }
      heap[i] = last;
    }
    return top;
  };

  gScore[startIdx] = 0;
  fScore[startIdx] = octile(sCell.c, sCell.r, gCell.c, gCell.r);
  inOpen[startIdx] = 1;

  const dirs = [
    [1, 0, 1],
    [-1, 0, 1],
    [0, 1, 1],
    [0, -1, 1],
    [1, 1, Math.SQRT2],
    [1, -1, Math.SQRT2],
    [-1, 1, Math.SQRT2],
    [-1, -1, Math.SQRT2],
  ];

  let found = false;
  let iterations = 0;
  const maxIterations = total * 4;
  while (heap.length > 0 && iterations < maxIterations) {
    iterations += 1;
    const currIdx = heapPop();
    inOpen[currIdx] = 0;
    if (closed[currIdx]) continue;
    if (currIdx === goalIdx) {
      found = true;
      break;
    }
    closed[currIdx] = 1;
    const cc = currIdx % cols;
    const cr = (currIdx - cc) / cols;

    for (let d = 0; d < dirs.length; d += 1) {
      const dc = dirs[d][0];
      const dr = dirs[d][1];
      const stepCost = dirs[d][2];
      const nc = cc + dc;
      const nr = cr + dr;
      if (nc < 0 || nc >= cols || nr < 0 || nr >= rows) continue;
      const nIdx = nr * cols + nc;
      if (closed[nIdx] || !walkable[nIdx]) continue;
      // Disallow diagonal squeezing across blocked orthogonal corners
      if (dc !== 0 && dr !== 0) {
        if (!walkable[cr * cols + nc] || !walkable[nr * cols + cc]) continue;
      }

      const tentativeG = gScore[currIdx] + stepCost;
      if (tentativeG < gScore[nIdx]) {
        cameFrom[nIdx] = currIdx;
        gScore[nIdx] = tentativeG;
        fScore[nIdx] = tentativeG + octile(nc, nr, gCell.c, gCell.r);
        if (!inOpen[nIdx]) {
          inOpen[nIdx] = 1;
          heapPush(nIdx);
        }
      }
    }
  }

  if (!found) {
    return [finalGoal];
  }

  const rawPoints = [];
  let trace = goalIdx;
  let traceGuard = 0;
  while (trace !== -1 && trace !== startIdx && traceGuard < total) {
    traceGuard += 1;
    const tc = trace % cols;
    const tr = (trace - tc) / cols;
    rawPoints.push(cellCenter(tc, tr));
    trace = cameFrom[trace];
  }
  rawPoints.reverse();
  if (rawPoints.length > 0) {
    rawPoints[rawPoints.length - 1] = finalGoal;
  } else {
    rawPoints.push(finalGoal);
  }

  // Greedy string-pulling smoother for short clean diagonal segments
  const smoothed = [];
  let anchor = effectiveStart;
  let i = 0;
  while (i < rawPoints.length) {
    let farthest = i;
    for (let j = rawPoints.length - 1; j > i; j -= 1) {
      if (isSegmentUnblocked(anchor.x, anchor.y, rawPoints[j].x, rawPoints[j].y, solidStations, bounds, halfW, halfH)) {
        farthest = j;
        break;
      }
    }
    smoothed.push(rawPoints[farthest]);
    anchor = rawPoints[farthest];
    i = farthest + 1;
  }

  return smoothed.length > 0 ? smoothed : [finalGoal];
}

/**
 * Finds the nearest interactable station whose 2D proximity hitbox overlaps the player,
 * ranking by edge distance with a subtle facing-alignment tie-breaker.
 */
function findNearestInteractable(player, stations = [], fallbackPadding = DEFAULT_INTERACT_PADDING) {
  if (!player || !Array.isArray(stations)) return null;
  const playerCenter = getEntityCenter(player);
  const fx = player.facingX ?? 0;
  const fy = player.facingY ?? 1;
  // Support callers passing a large radius (e.g. 80) by mapping to edge padding cleanly
  const effectivePadding = fallbackPadding > 45 ? DEFAULT_INTERACT_PADDING : fallbackPadding;

  let best = null;
  let bestScore = Infinity;

  for (const station of stations) {
    const zone = getStationInteractionZone(station, effectivePadding);
    if (!rectsOverlap(player, zone)) continue;

    const edgeDist = distancePointToRect(playerCenter.x, playerCenter.y, station);
    const center = getEntityCenter(station);
    const toStationX = center.x - playerCenter.x;
    const toStationY = center.y - playerCenter.y;
    const len = Math.hypot(toStationX, toStationY) || 1;
    const facingDot = (toStationX / len) * fx + (toStationY / len) * fy;

    const score = edgeDist - facingDot * 8;
    if (score < bestScore) {
      best = station;
      bestScore = score;
    }
  }

  return best;
}

/**
 * Checks whether the player sprite overlaps any currently ACTIVE arena hazards.
 */
function checkHazardCollisions(player, hazards = []) {
  if (!player || !Array.isArray(hazards)) return [];
  const hits = [];

  for (const hazard of hazards) {
    if (!hazard || hazard.phase !== 'ACTIVE') continue;
    if (typeof hazard.radius === 'number') {
      const circle = { x: hazard.x, y: hazard.y, radius: hazard.radius };
      if (circleRectOverlap(circle, player)) {
        hits.push(hazard);
      }
    } else if (rectsOverlap(player, hazard)) {
      hits.push(hazard);
    }
  }

  return hits;
}

    return { DEFAULT_INTERACT_PADDING, rectsOverlap, expandRect, getEntityCenter, distanceBetweenPoints, distancePointToRect, circleRectOverlap, getStationInteractionZone, withinProximityRadius, resolveAABBMovement, findStationAtPoint, computeStationApproachPoint, isSegmentUnblocked, findShortestPath, findNearestInteractable, checkHazardCollisions };
  })();

  const __mod_entities = (() => {
/**
 * QuickChef(G0115) — South Indian Kitchen Arena Entities & Station Layout
 * Defines player chef, copper/stone ingredient stations, central prep counter,
 * compost/trash bin, banana-leaf plating pass, and customer service bays.
 */

const { INGREDIENTS, getRecipesForPool } = __mod_recipes;
const { distanceBetweenPoints,
  getEntityCenter,
  resolveAABBMovement } = __mod_collision;

const ARENA_CONFIG = Object.freeze({
  canvasWidth: 1280,
  canvasHeight: 720,
  floorBounds: {
    x: 110,
    y: 190,
    width: 1060,
    height: 482,
  },
});

const STATION_TYPES = Object.freeze({
  INGREDIENT_BIN: 'INGREDIENT_BIN',
  PREP_COUNTER: 'PREP_COUNTER',
  STOVE: 'STOVE',
  PLATING_COUNTER: 'PLATING_COUNTER',
  SERVING_COUNTER: 'SERVING_COUNTER',
  TRASH_BIN: 'TRASH_BIN',
});

function createPlayerChef(x = 618, y = 480, designation = 'Chef Guest') {
  return {
    id: 'player_chef',
    designation,
    x,
    y,
    width: 44,
    height: 44,
    vx: 0,
    vy: 0,
    speed: 430,
    facing: 'down',
    facingX: 0,
    facingY: 1,
    heldType: null, // 'INGREDIENT' | 'DISH' | null
    heldIngredientId: null,
    heldIngredients: [], // multi-ingredient carry stack (up to 3 for 2- or 3-ing dishes)
    maxHeldIngredients: 3,
    heldDish: null,
    stunTimer: 0,
    slipTimer: 0,
    slowTimer: 0,
    slowFactor: 1,
    pushVx: 0,
    pushVy: 0,
    hazardLabel: '',
    walkCycle: 0,
    interactRange: 84,
    moveTarget: null, // { x, y } current waypoint world center target
    pathQueue: [], // remaining A* waypoints for obstacle-free tap/click navigation
    pendingStationId: null,
    stallTimer: 0,
  };
}

/**
 * Returns the normalized array of currently carried ingredient IDs (0..3),
 * preserving backward compatibility with direct single heldIngredientId assignments.
 */
function getHeldIngredients(player) {
  if (!player) return [];
  if (Array.isArray(player.heldIngredients) && player.heldIngredients.length > 0) {
    return player.heldIngredients;
  }
  return player.heldIngredientId ? [player.heldIngredientId] : [];
}

function resolveFacingDirection(dx, dy, fallback = 'down') {
  if (Math.abs(dx) < 0.01 && Math.abs(dy) < 0.01) return fallback;
  const horiz = dx > 0.25 ? 'right' : dx < -0.25 ? 'left' : '';
  const vert = dy > 0.25 ? 'down' : dy < -0.25 ? 'up' : '';
  if (vert && horiz) return `${vert}-${horiz}`;
  return vert || horiz || fallback;
}

/**
 * Updates 2D Chef movement cleanly from either 8-directional keyboard input
 * or mouse click-to-move waypoints, resolving solid station collisions.
 */
function updatePlayerChef(player, keyboardVec, stations, floorBounds, dt) {
  if (!player) return { arrivedAtTarget: false };

  if (player.slowTimer > 0) {
    player.slowTimer = Math.max(0, player.slowTimer - dt);
    if (player.slowTimer === 0) {
      player.slowFactor = 1;
      player.hazardLabel = '';
    }
  }

  const pushVx = player.pushVx || 0;
  const pushVy = player.pushVy || 0;

  if (player.stunTimer > 0) {
    player.stunTimer = Math.max(0, player.stunTimer - dt);
    player.vx = 0;
    player.vy = 0;
    if (Math.abs(pushVx) > 0.1 || Math.abs(pushVy) > 0.1) {
      resolveAABBMovement(player, pushVx * dt, pushVy * dt, stations, floorBounds);
    }
    player.pushVx = 0;
    player.pushVy = 0;
    return { arrivedAtTarget: false };
  }

  const slowScale = player.slowTimer > 0 ? Math.max(0.52, Math.min(1, player.slowFactor || 0.6)) : 1;
  const effectiveSpeed = player.speed * slowScale;

  let dirX = keyboardVec?.x || 0;
  let dirY = keyboardVec?.y || 0;
  const hasKeyboardMove = dirX !== 0 || dirY !== 0;
  let arrivedAtTarget = false;

  // Keyboard input immediately takes priority over click-to-move & clears path waypoints
  if (hasKeyboardMove) {
    player.moveTarget = null;
    player.pathQueue = [];
    player.pendingStationId = null;
    player.stallTimer = 0;
    const len = Math.hypot(dirX, dirY) || 1;
    dirX /= len;
    dirY /= len;
  } else {
    if (!player.moveTarget && Array.isArray(player.pathQueue) && player.pathQueue.length > 0) {
      player.moveTarget = player.pathQueue.shift();
    }

    if (player.moveTarget) {
      const center = getEntityCenter(player);
      const hasMoreWaypoints = Array.isArray(player.pathQueue) && player.pathQueue.length > 0;
      const arriveThreshold = hasMoreWaypoints ? 12 : 6;
      let dist = distanceBetweenPoints(center.x, center.y, player.moveTarget.x, player.moveTarget.y);

      while (dist <= arriveThreshold && Array.isArray(player.pathQueue) && player.pathQueue.length > 0) {
        player.moveTarget = player.pathQueue.shift();
        dist = distanceBetweenPoints(center.x, center.y, player.moveTarget.x, player.moveTarget.y);
      }

      const finalThreshold = Array.isArray(player.pathQueue) && player.pathQueue.length > 0 ? 12 : 6;
      if (dist <= finalThreshold) {
        player.moveTarget = null;
        player.pathQueue = [];
        player.stallTimer = 0;
        arrivedAtTarget = true;
        dirX = 0;
        dirY = 0;
      } else {
        const dx = player.moveTarget.x - center.x;
        const dy = player.moveTarget.y - center.y;
        dirX = dx / dist;
        dirY = dy / dist;

        // Prevent snapping past final destination on a single frame
        const hasRemaining = Array.isArray(player.pathQueue) && player.pathQueue.length > 0;
        const maxStep = effectiveSpeed * dt;
        if (!hasRemaining && dist < maxStep && maxStep > 0) {
          const scale = dist / maxStep;
          dirX *= scale;
          dirY *= scale;
        }
      }
    }
  }

  player.vx = dirX * effectiveSpeed;
  player.vy = dirY * effectiveSpeed;

  if (Math.abs(dirX) > 0.01 || Math.abs(dirY) > 0.01) {
    const norm = Math.hypot(dirX, dirY) || 1;
    player.facingX = dirX / norm;
    player.facingY = dirY / norm;
    player.facing = resolveFacingDirection(player.facingX, player.facingY, player.facing);
    player.walkCycle += dt * (16 * slowScale);
  }

  const prevX = player.x;
  const prevY = player.y;
  resolveAABBMovement(
    player,
    (player.vx + pushVx) * dt,
    (player.vy + pushVy) * dt,
    stations,
    floorBounds
  );

  // Clear one-frame external mist-gust impulse cleanly after AABB-resolved motion
  player.pushVx = 0;
  player.pushVy = 0;

  // Stop click-to-move gracefully if blocked against a solid kitchen counter
  if (player.moveTarget && !hasKeyboardMove) {
    const moved = Math.hypot(player.x - prevX, player.y - prevY);
    const minExpectedStep = Math.max(0.05, effectiveSpeed * dt * 0.15);
    if (moved < minExpectedStep) {
      player.stallTimer += dt;
      if (player.stallTimer >= 0.18) {
        player.moveTarget = null;
        player.pathQueue = [];
        player.pendingStationId = null;
        player.stallTimer = 0;
        player.vx = 0;
        player.vy = 0;
      }
    } else {
      player.stallTimer = 0;
    }
  }

  return { arrivedAtTarget };
}

function createStation(config) {
  return {
    id: config.id,
    type: config.type,
    label: config.label || config.type,
    x: config.x,
    y: config.y,
    width: config.width ?? 82,
    height: config.height ?? 62,
    solid: config.solid !== false,
    interactionRadius: config.interactionRadius ?? 90,
    interactionPadding: config.interactionPadding ?? 26,
    vesselType: config.vesselType || null, // 'copper' | 'stone' | null
    activeInLevel: config.activeInLevel !== false,
    slotIndex: config.slotIndex ?? null,
    ingredientId: config.ingredientId || null,
    ingredients: [],
    matchedRecipeId: null,
    cookProgress: 0,
    cookDuration: config.cookDuration ?? 2.5,
    status: 'IDLE', // 'IDLE' | 'MIXING' | 'COOKING' | 'READY'
    platedDish: null,
    servedDish: null,
    servedFlashTimer: 0,
    invalidFlashTimer: 0,
    readyPulseTimer: 0,
    chilledTimer: 0,
  };
}

function createPlatedDish(recipeId, x = 0, y = 0) {
  return {
    id: `dish_${recipeId}_${Math.random().toString(36).slice(2, 7)}`,
    recipeId,
    x,
    y,
    width: 38,
    height: 30,
    servedOn: 'banana_leaf',
    freshness: 1,
  };
}

const CUSTOMER_NAMES = [
  'Skier Priya',
  'Ranger Arjun',
  'Climber Meera',
  'Guide Karthik',
  'Hiker Divya',
  'Captain Vikram',
];

function createCustomer({
  id,
  name,
  recipeId,
  patienceSeconds = 36,
  slotIndex = 0,
  x = 393,
  y = 120,
  startY = null,
}) {
  return {
    id: id || `cust_${Date.now()}_${slotIndex}_${Math.random().toString(36).slice(2, 5)}`,
    name: name || CUSTOMER_NAMES[slotIndex % CUSTOMER_NAMES.length],
    recipeId,
    patience: patienceSeconds,
    maxPatience: patienceSeconds,
    slotIndex,
    x,
    y: startY ?? y - 30,
    targetX: x,
    targetY: y,
    width: 46,
    height: 52,
    state: 'ENTERING', // 'ENTERING' | 'WAITING' | 'SERVED' | 'ANGRY' | 'LEAVING'
    leaveTimer: 0,
    bobOffset: slotIndex * 1.1,
  };
}

/**
 * Manages staggered guest arrivals at open Service Counter slots, smooth entrance motion,
 * patience countdowns, and replacement spawning until shift orders are filled.
 */
function createCustomerSpawner(levelConfig, customerSlots = []) {
  const maxConcurrent = Math.max(1, levelConfig?.maxConcurrentCustomers ?? 2);
  const ordersTarget = Math.max(1, levelConfig?.customerCount ?? 4);
  const patienceSeconds = levelConfig?.customerPatienceSeconds ?? 36;
  const recipePool = Array.isArray(levelConfig?.recipePool) && levelConfig.recipePool.length > 0
    ? levelConfig.recipePool
    : ['filter_kaapi'];

  let spawnTimer = 0.25;
  let spawnCounter = 0;

  function pickNextRecipeId() {
    const idx = spawnCounter % recipePool.length;
    if (spawnCounter < recipePool.length) {
      return recipePool[idx];
    }
    return recipePool[Math.floor(Math.random() * recipePool.length)];
  }

  function spawnInOpenSlot(activeCustomers) {
    const occupiedSlots = new Set(activeCustomers.map((c) => c.slotIndex));
    const openSlot = customerSlots.find((s) => !occupiedSlots.has(s.slotIndex));
    if (!openSlot) return null;

    const recipeId = pickNextRecipeId();
    const guestName = CUSTOMER_NAMES[spawnCounter % CUSTOMER_NAMES.length];
    spawnCounter += 1;

    return createCustomer({
      id: `cust_${spawnCounter}_${openSlot.slotIndex}`,
      name: guestName,
      recipeId,
      patienceSeconds,
      slotIndex: openSlot.slotIndex,
      x: openSlot.x,
      y: openSlot.y,
      startY: openSlot.y - 34,
    });
  }

  function update(activeCustomers = [], dt = 0, ordersServed = 0) {
    const events = [];
    const nextCustomers = [];

    for (const customer of activeCustomers) {
      if (customer.state === 'ENTERING') {
        const dy = customer.targetY - customer.y;
        if (Math.abs(dy) > 1.5) {
          customer.y += Math.sign(dy) * Math.min(Math.abs(dy), 72 * dt);
        }
        if (Math.abs(customer.targetY - customer.y) <= 1.5) {
          customer.y = customer.targetY;
          customer.state = 'WAITING';
        }
        nextCustomers.push(customer);
      } else if (customer.state === 'WAITING') {
        customer.patience = Math.max(0, customer.patience - dt);
        if (customer.patience <= 0) {
          customer.state = 'LEAVING';
          customer.leaveTimer = 1.05;
          events.push({ kind: 'CUSTOMER_LOST', customer });
        }
        nextCustomers.push(customer);
      } else if (customer.state === 'LEAVING') {
        customer.leaveTimer -= dt;
        customer.y -= 28 * dt;
        if (customer.leaveTimer > 0) {
          nextCustomers.push(customer);
        }
      } else {
        nextCustomers.push(customer);
      }
    }

    const activeWaitingOrEntering = nextCustomers.filter((c) => c.state !== 'LEAVING').length;
    const stillNeeded = ordersServed + activeWaitingOrEntering < ordersTarget;

    if (stillNeeded && nextCustomers.length < maxConcurrent) {
      spawnTimer -= dt;
      if (spawnTimer <= 0) {
        const spawned = spawnInOpenSlot(nextCustomers);
        if (spawned) {
          nextCustomers.push(spawned);
          events.push({ kind: 'CUSTOMER_ARRIVED', customer: spawned });
          spawnTimer = nextCustomers.length < Math.min(2, maxConcurrent) ? 1.1 : 2.1;
        }
      }
    }

    return { customers: nextCustomers, events };
  }

  return {
    update,
    spawnInOpenSlot,
    getTotalSpawned: () => spawnCounter,
  };
}

/**
 * Generates the single-screen 2D South Indian kitchen arena layout:
 *  - Top Service Counter with 4 customer slots & fresh banana-leaf mats
 *  - Left & Right Copper/Stone South Indian Ingredient Stations
 *  - Central Prep Counter flanked by Dosa Tawa & Hearth Stove
 *  - Bottom Banana-Leaf Plating Pass & Compost/Trash Bin
 */
function createDefaultKitchenLayout(levelConfig) {
  const poolRecipes = getRecipesForPool(levelConfig?.recipePool);
  const activeIngredients = [];
  for (const recipe of poolRecipes) {
    for (const ing of recipe.ingredients) {
      if (!activeIngredients.includes(ing)) {
        activeIngredients.push(ing);
      }
    }
  }

  const stations = [];

  // 1. Top Service Counter Bays aligned directly opposite the 4 Customer Slots
  const serviceBayPositions = [
    { slotIndex: 0, x: 342, customerX: 393 },
    { slotIndex: 1, x: 494, customerX: 545 },
    { slotIndex: 2, x: 646, customerX: 697 },
    { slotIndex: 3, x: 798, customerX: 849 },
  ];

  const customerSlots = serviceBayPositions.map(({ slotIndex, x, customerX }) => {
    stations.push(
      createStation({
        id: `serve_${slotIndex}`,
        type: STATION_TYPES.SERVING_COUNTER,
        label: `Leaf Bay ${slotIndex + 1}`,
        slotIndex,
        x,
        y: 186,
        width: 146,
        height: 54,
        interactionRadius: 96,
      })
    );
    return { slotIndex, x: customerX, y: 120 };
  });

  // 2. Clean Minimal Kitchen Island: ONLY Central Prep Counter & Banana-Leaf Plating Counter
  //    Full 4-side unobstructed access (Top, Bottom, Left, Right) around BOTH counters.
  stations.push(
    createStation({
      id: 'prep_center',
      type: STATION_TYPES.PREP_COUNTER,
      label: 'Prep Counter',
      x: 560,
      y: 356,
      width: 160,
      height: 70,
      interactionRadius: 104,
      interactionPadding: 30,
    }),
    createStation({
      id: 'plate_1',
      type: STATION_TYPES.PLATING_COUNTER,
      label: 'Plating Counter',
      x: 568,
      y: 552,
      width: 144,
      height: 56,
      interactionRadius: 98,
      interactionPadding: 30,
    })
  );

  // 4. Copper & Stone Ingredient Stations along Left & Right Kitchen Wings
  const allIngredientIds = Object.keys(INGREDIENTS);
  const leftX = 122;
  const rightX = 1072;
  const startY = 236;
  const stepY = 78;

  allIngredientIds.forEach((ingredientId, idx) => {
    const ing = INGREDIENTS[ingredientId];
    const isLeft = idx % 2 === 0;
    const row = Math.floor(idx / 2);
    stations.push(
      createStation({
        id: `bin_${ingredientId}`,
        type: STATION_TYPES.INGREDIENT_BIN,
        label: ing.shortLabel,
        ingredientId,
        vesselType: ing.vesselType || (isLeft ? 'copper' : 'stone'),
        activeInLevel: activeIngredients.includes(ingredientId),
        x: isLeft ? leftX : rightX,
        y: startY + row * stepY,
        width: 86,
        height: 62,
      })
    );
  });

  return {
    floorBounds: { ...ARENA_CONFIG.floorBounds },
    stations,
    customerSlots,
    activeIngredients,
  };
}

    return { ARENA_CONFIG, STATION_TYPES, createPlayerChef, getHeldIngredients, resolveFacingDirection, updatePlayerChef, createStation, createPlatedDish, createCustomer, createCustomerSpawner, createDefaultKitchenLayout };
  })();

  const __mod_headchef = (() => {
/**
 * QuickChef(G0115) — Expressive 2D Head Chef Sprite & Interactive Callout Engine
 * Renders an animated 2D Head Chef guide on the canvas and drives interactive
 * onboarding rules, mountain-lodge banter, combo cheers, and hazard alerts.
 */

const { getHeldIngredients } = __mod_entities;
const { getIngredientById, getRecipeById } = __mod_recipes;

const HEAD_CHEF_MOODS = Object.freeze({
  CHEERFUL: 'cheerful',
  ALERT: 'alert',
  PROUD: 'proud',
  EXCITED: 'excited',
  WAVING: 'waving',
});

const TUTORIAL_SCRIPTS = Object.freeze({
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

function formatOrderCountCallout({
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

function formatCountdownMilestone({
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
function buildIntroSequence(chefDesignation = 'Chef Guest', levelConfig = null) {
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
function renderHeadChefSprite(ctx, visualState = {}, anchor = {}) {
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

function createHeadChefController(bubbleEls = {}) {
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
function computeLevel1TutorialGuide(state) {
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

    return { HEAD_CHEF_MOODS, TUTORIAL_SCRIPTS, formatOrderCountCallout, formatCountdownMilestone, buildIntroSequence, renderHeadChefSprite, createHeadChefController, computeLevel1TutorialGuide };
  })();

  const __mod_state = (() => {
/**
 * QuickChef(G0115) — Centralized Game State Store
 * Holds authoritative HUD, chef designation, progression, entity references, and phase state.
 */

const { MASTER_CHEF_TITLE,
  SOUS_CHEF_LEVEL_THRESHOLD,
  clampLevel,
  formatChefDesignation,
  sanitizeChefName } = __mod_storage;

const GAME_PHASES = Object.freeze({
  WELCOME: 'WELCOME',
  LEVEL_SELECT: 'LEVEL_SELECT',
  INTRO: 'INTRO',
  PLAYING: 'PLAYING',
  PAUSED: 'PAUSED',
  LEVEL_COMPLETE: 'LEVEL_COMPLETE',
  GAME_OVER: 'GAME_OVER',
});

function getChefDesignation(chefName, level = 1, masterChefEarned = false) {
  return formatChefDesignation(chefName, level, masterChefEarned);
}

function getChefTierLabel(level = 1, masterChefEarned = false) {
  if (masterChefEarned) return MASTER_CHEF_TITLE;
  const lvl = clampLevel(level);
  return lvl >= SOUS_CHEF_LEVEL_THRESHOLD ? 'Levels 7-12' : 'Levels 1-6';
}

const MAX_COMBO_MULTIPLIER = 5;

/**
 * Calculates base dish points, remaining-time speed bonus (patience + shift clock),
 * and consecutive combo multiplier for a matching order delivery.
 */
function calculateServeScore({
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
function calculateShiftStars({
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

function createInitialState(savedProgress = {}) {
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

const gameState = createInitialState();

const listeners = new Set();

function getState() {
  return gameState;
}

function subscribe(listener) {
  if (typeof listener !== 'function') return () => {};
  listeners.add(listener);
  return () => listeners.delete(listener);
}

function notifyStateChange(reason = 'update') {
  for (const listener of listeners) {
    listener(gameState, reason);
  }
}

function setState(patch = {}, reason = 'patch') {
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

function setGamePhase(nextPhase, reason = 'phase') {
  if (!Object.values(GAME_PHASES).includes(nextPhase)) {
    throw new Error(`Invalid gamePhase: ${nextPhase}`);
  }
  gameState.gamePhase = nextPhase;
  notifyStateChange(reason);
  return gameState.gamePhase;
}

function hydrateStateFromSave(savedProgress = {}) {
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

function updateBestScoreInState(levelNumber, score) {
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

function updateBestStarsInState(levelNumber, stars) {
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

function resetForLevel(levelConfig, nextPhase = GAME_PHASES.PLAYING) {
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

    return { GAME_PHASES, MAX_COMBO_MULTIPLIER, gameState, getChefDesignation, getChefTierLabel, calculateServeScore, calculateShiftStars, createInitialState, getState, subscribe, notifyStateChange, setState, setGamePhase, hydrateStateFromSave, updateBestScoreInState, updateBestStarsInState, resetForLevel };
  })();

  const __mod_hazards = (() => {
/**
 * QuickChef(G0115) — Structured 2D Arena Hazard Pattern Engine
 * Implements structured, readable spatial hazard patterns with explicit:
 *   1. TELEGRAPH warning (visual outline, countdown ring/timer, wind/station preview)
 *   2. ACTIVE hazard (movement slow, brief station chill/block, or directional mist gust push)
 *   3. COOLDOWN recovery state
 */

const { checkHazardCollisions,
  circleRectOverlap,
  rectsOverlap } = __mod_collision;

const HAZARD_PHASES = Object.freeze({
  IDLE: 'IDLE',
  TELEGRAPH: 'TELEGRAPH',
  ACTIVE: 'ACTIVE',
  COOLDOWN: 'COOLDOWN',
});

const HAZARD_TYPES = Object.freeze({
  STEAM_VENT: 'STEAM_VENT',
  SLIPPERY_FROST: 'SLIPPERY_FROST',
  HOT_PAN_FLARE: 'HOT_PAN_FLARE',
  GUST_DRAFT: 'GUST_DRAFT',
});

const HAZARD_EFFECTS = Object.freeze({
  SLOW: 'SLOW',
  CHILL_STATION: 'CHILL_STATION',
  PUSH: 'PUSH',
});

const HAZARD_DEFAULTS = Object.freeze({
  [HAZARD_TYPES.STEAM_VENT]: {
    label: 'Steam Vent',
    shape: 'CIRCLE',
    radius: 48,
    effect: HAZARD_EFFECTS.SLOW,
    slowMultiplier: 0.44,
    slowDuration: 1.5,
    cooldown: 1.35,
    pushForce: 0,
  },
  [HAZARD_TYPES.SLIPPERY_FROST]: {
    label: 'Frost Chill',
    shape: 'CIRCLE',
    radius: 54,
    effect: HAZARD_EFFECTS.CHILL_STATION,
    slowMultiplier: 0.52,
    slowDuration: 1.25,
    chillDuration: 2.8,
    cooldown: 1.5,
    pushForce: 0,
  },
  [HAZARD_TYPES.HOT_PAN_FLARE]: {
    label: 'Tawa Flare',
    shape: 'CIRCLE',
    radius: 52,
    effect: HAZARD_EFFECTS.SLOW,
    slowMultiplier: 0.48,
    slowDuration: 1.35,
    cooldown: 1.4,
    pushForce: 95,
  },
  [HAZARD_TYPES.GUST_DRAFT]: {
    label: 'Mist Gust',
    shape: 'CORRIDOR',
    radius: null,
    effect: HAZARD_EFFECTS.PUSH,
    slowMultiplier: 1,
    slowDuration: 0,
    cooldown: 1.45,
    pushForce: 195,
  },
});

// Structured walkable lane anchors inside the 1280x720 alpine kitchen arena
const LANE_WAYPOINTS = Object.freeze([
  { x: 297, y: 310, zone: 'UPPER_AISLE', laneName: 'Upper West Pass' },
  { x: 470, y: 310, zone: 'UPPER_AISLE', laneName: 'Upper Aisle' },
  { x: 640, y: 310, zone: 'UPPER_AISLE', laneName: 'Upper Center' },
  { x: 810, y: 310, zone: 'UPPER_AISLE', laneName: 'Upper Aisle' },
  { x: 983, y: 310, zone: 'UPPER_AISLE', laneName: 'Upper East Pass' },
  { x: 297, y: 405, zone: 'MID_AISLE', laneName: 'West Pass' },
  { x: 983, y: 405, zone: 'MID_AISLE', laneName: 'East Pass' },
  { x: 297, y: 506, zone: 'LOWER_AISLE', laneName: 'Lower West Pass' },
  { x: 495, y: 506, zone: 'LOWER_AISLE', laneName: 'Lower Aisle' },
  { x: 640, y: 506, zone: 'LOWER_AISLE', laneName: 'Lower Center' },
  { x: 785, y: 506, zone: 'LOWER_AISLE', laneName: 'Lower Aisle' },
  { x: 983, y: 506, zone: 'LOWER_AISLE', laneName: 'Lower East Pass' },
]);

// Readable horizontal and vertical mist-gust corridors across walkable kitchen aisles
const GUST_CORRIDORS = Object.freeze([
  {
    cx: 640,
    cy: 310,
    width: 520,
    height: 82,
    pushX: 1,
    pushY: 0,
    dirLabel: 'EAST',
    laneName: 'Upper Aisle',
  },
  {
    cx: 640,
    cy: 506,
    width: 520,
    height: 82,
    pushX: -1,
    pushY: 0,
    dirLabel: 'WEST',
    laneName: 'Lower Aisle',
  },
  {
    cx: 640,
    cy: 310,
    width: 520,
    height: 82,
    pushX: -1,
    pushY: 0,
    dirLabel: 'WEST',
    laneName: 'Upper Aisle',
  },
  {
    cx: 640,
    cy: 506,
    width: 520,
    height: 82,
    pushX: 1,
    pushY: 0,
    dirLabel: 'EAST',
    laneName: 'Lower Aisle',
  },
  {
    cx: 297,
    cy: 405,
    width: 88,
    height: 215,
    pushX: 0,
    pushY: 1,
    dirLabel: 'SOUTH',
    laneName: 'West Pass',
  },
  {
    cx: 983,
    cy: 405,
    width: 88,
    height: 215,
    pushX: 0,
    pushY: -1,
    dirLabel: 'NORTH',
    laneName: 'East Pass',
  },
]);

const CHILLABLE_STATION_TYPES = new Set([
  'INGREDIENT_BIN',
  'PREP_COUNTER',
  'PLATING_COUNTER',
]);

function clamp(val, min, max) {
  return Math.max(min, Math.min(max, val));
}

function getHazardCenter(hazard) {
  if (typeof hazard.radius === 'number') {
    return { x: hazard.x, y: hazard.y };
  }
  return {
    x: hazard.cx ?? hazard.x + (hazard.width || 0) * 0.5,
    y: hazard.cy ?? hazard.y + (hazard.height || 0) * 0.5,
  };
}

function isCircleBlockedByStations(cx, cy, radius, stations = []) {
  const paddedRadius = Math.max(12, radius - 8);
  for (const st of stations) {
    if (!st?.solid) continue;
    if (circleRectOverlap({ x: cx, y: cy, radius: paddedRadius }, st)) {
      return true;
    }
  }
  return false;
}

function overlapsOtherSlot(candidate, candidateIsCircle, allSlots, selfId) {
  for (const other of allSlots) {
    if (!other || other.id === selfId) continue;
    if (other.phase === HAZARD_PHASES.IDLE) continue;

    if (candidateIsCircle && typeof other.radius === 'number') {
      const dx = candidate.x - other.x;
      const dy = candidate.y - other.y;
      const minDist = (candidate.radius || 46) + other.radius + 14;
      if (dx * dx + dy * dy < minDist * minDist) return true;
    } else if (!candidateIsCircle && typeof other.radius !== 'number') {
      if (rectsOverlap(candidate, other)) return true;
    }
  }
  return false;
}

function createHazardSlot(pattern, index, subIndex = 0) {
  const defaults = HAZARD_DEFAULTS[pattern.type] || HAZARD_DEFAULTS[HAZARD_TYPES.STEAM_VENT];
  const interval = Math.max(3.5, pattern.interval || 8);
  const telegraphDuration = Math.max(0.8, pattern.telegraph || 1.6);
  const activeDuration = Math.max(1.2, pattern.active || 2.8);
  const cooldownDuration = Math.max(0.6, pattern.cooldown || defaults.cooldown || 1.4);
  const shape = pattern.shape || defaults.shape;
  const subStagger = pattern.syncGroup ? 0 : (pattern.stagger ?? 1.45);
  const count = Math.max(1, pattern.count || 1);
  const initialDelay =
    typeof pattern.initialDelay === 'number'
      ? Math.max(0.4, pattern.initialDelay + subIndex * subStagger)
      : Math.max(1.4, interval * 0.38 + index * 1.45);

  return {
    id: `hazard_${index}_${pattern.type}`,
    slotIndex: index,
    type: pattern.type,
    label: pattern.label || defaults.label,
    shape,
    effect: defaults.effect,
    radius: shape === 'CORRIDOR' || shape === 'TILE' ? null : defaults.radius,
    x: 0,
    y: 0,
    cx: 0,
    cy: 0,
    width: shape === 'CORRIDOR' ? 280 : shape === 'TILE' ? 88 : 0,
    height: shape === 'CORRIDOR' ? 84 : shape === 'TILE' ? 88 : 0,
    pushX: 0,
    pushY: 0,
    dirLabel: '',
    laneName: '',
    isMoving: false,
    startCx: 0,
    startCy: 0,
    endCx: 0,
    endCy: 0,
    pushForce: pattern.pushForce ?? defaults.pushForce ?? 0,
    slowMultiplier: pattern.slowMultiplier ?? defaults.slowMultiplier ?? 0.5,
    slowDuration: pattern.slowDuration ?? defaults.slowDuration ?? 1.4,
    chillDuration: defaults.chillDuration ?? activeDuration,
    targetStationId: null,
    targetStationLabel: '',
    sequence: Array.isArray(pattern.sequence) ? pattern.sequence : null,
    sequenceStride: pattern.syncGroup && count > 1 ? count : 1,
    initialSequenceIdx: subIndex,
    sequenceIdx: subIndex,
    phase: HAZARD_PHASES.IDLE,
    interval,
    initialDelay,
    telegraphDuration,
    activeDuration,
    cooldownDuration,
    phaseDuration: telegraphDuration,
    phaseTimer: 0,
    progress: 0,
    remaining: 0,
    idleTimer: initialDelay,
    cursor: index * 3,
    impactTriggeredThisCycle: false,
  };
}

function assignStructuredPlacement(slot, floorBounds, stations = [], allSlots = [], player = null) {
  slot.targetStationId = null;
  slot.targetStationLabel = '';
  slot.pushX = 0;
  slot.pushY = 0;
  slot.dirLabel = '';
  slot.laneName = '';
  slot.isMoving = false;
  slot.startCx = 0;
  slot.startCy = 0;
  slot.endCx = 0;
  slot.endCy = 0;

  const minX = floorBounds.x + 56;
  const maxX = floorBounds.x + floorBounds.width - 56;
  const minY = floorBounds.y + 48;
  const maxY = floorBounds.y + floorBounds.height - 48;

  // 0. Deterministic alternating sequence when pattern supplies explicit lane/tile/station steps
  if (Array.isArray(slot.sequence) && slot.sequence.length > 0) {
    const step = slot.sequence[slot.sequenceIdx % slot.sequence.length];
    slot.sequenceIdx = (slot.sequenceIdx + (slot.sequenceStride || 1)) % slot.sequence.length;
    slot.laneName = step.laneName || '';

    if (step.stationId && Array.isArray(stations) && stations.length > 0) {
      const targetSt = stations.find((candidate) => candidate.id === step.stationId);
      if (targetSt) {
        slot.targetStationId = targetSt.id;
        slot.targetStationLabel = targetSt.label || targetSt.id;
        slot.x = targetSt.x + targetSt.width * 0.5;
        slot.y = targetSt.y + targetSt.height * 0.5;
        slot.cx = slot.x;
        slot.cy = slot.y;
        slot.radius = Math.round(Math.max(targetSt.width, targetSt.height) * 0.62);
        slot.laneName = step.laneName || targetSt.label || targetSt.id;
        return;
      }
    }

    if (slot.shape === 'CORRIDOR' || step.pushX !== undefined || step.pushY !== undefined) {
      const w = step.width || 500;
      const h = step.height || 82;
      const minCorridorX = floorBounds.x + w * 0.5 + 10;
      const maxCorridorX = floorBounds.x + floorBounds.width - w * 0.5 - 10;
      const minCorridorY = floorBounds.y + h * 0.5 + 10;
      const maxCorridorY = floorBounds.y + floorBounds.height - h * 0.5 - 10;

      const startCx = clamp(step.startCx ?? step.cx ?? step.x ?? 640, minCorridorX, maxCorridorX);
      const startCy = clamp(step.startCy ?? step.cy ?? step.y ?? 310, minCorridorY, maxCorridorY);
      const endCx = clamp(step.endCx ?? step.cx ?? startCx, minCorridorX, maxCorridorX);
      const endCy = clamp(step.endCy ?? step.cy ?? startCy, minCorridorY, maxCorridorY);

      slot.radius = null;
      slot.width = w;
      slot.height = h;
      slot.isMoving = Math.abs(endCx - startCx) > 1 || Math.abs(endCy - startCy) > 1;
      slot.startCx = startCx;
      slot.startCy = startCy;
      slot.endCx = endCx;
      slot.endCy = endCy;
      slot.cx = startCx;
      slot.cy = startCy;
      slot.x = startCx - w * 0.5;
      slot.y = startCy - h * 0.5;
      slot.pushX = step.pushX ?? 1;
      slot.pushY = step.pushY ?? 0;
      slot.dirLabel = step.dirLabel || '';
      return;
    }

    if (slot.shape === 'TILE' || (step.width && step.height)) {
      const w = step.width || 88;
      const h = step.height || 88;
      const cx = clamp(step.cx ?? step.x ?? 640, floorBounds.x + w * 0.5 + 8, floorBounds.x + floorBounds.width - w * 0.5 - 8);
      const cy = clamp(step.cy ?? step.y ?? 310, floorBounds.y + h * 0.5 + 8, floorBounds.y + floorBounds.height - h * 0.5 - 8);
      slot.radius = null;
      slot.width = w;
      slot.height = h;
      slot.cx = cx;
      slot.cy = cy;
      slot.x = cx - w * 0.5;
      slot.y = cy - h * 0.5;
      return;
    }

    const cx = clamp(step.cx ?? step.x ?? 640, minX, maxX);
    const cy = clamp(step.cy ?? step.y ?? 310, minY, maxY);
    slot.radius = step.radius ?? slot.radius ?? 48;
    slot.x = cx;
    slot.y = cy;
    slot.cx = cx;
    slot.cy = cy;
    return;
  }

  // 1. Directional Mist Gust Corridor (PUSH)
  if (slot.type === HAZARD_TYPES.GUST_DRAFT) {
    for (let attempt = 0; attempt < GUST_CORRIDORS.length; attempt += 1) {
      const idx = (slot.cursor + attempt) % GUST_CORRIDORS.length;
      const corridor = GUST_CORRIDORS[idx];
      const clampedCx = clamp(corridor.cx, floorBounds.x + corridor.width * 0.5 + 14, floorBounds.x + floorBounds.width - corridor.width * 0.5 - 14);
      const clampedCy = clamp(corridor.cy, floorBounds.y + corridor.height * 0.5 + 14, floorBounds.y + floorBounds.height - corridor.height * 0.5 - 14);
      const rect = {
        x: clampedCx - corridor.width * 0.5,
        y: clampedCy - corridor.height * 0.5,
        width: corridor.width,
        height: corridor.height,
      };
      if (!overlapsOtherSlot(rect, false, allSlots, slot.id)) {
        slot.x = rect.x;
        slot.y = rect.y;
        slot.cx = clampedCx;
        slot.cy = clampedCy;
        slot.width = corridor.width;
        slot.height = corridor.height;
        slot.pushX = corridor.pushX;
        slot.pushY = corridor.pushY;
        slot.dirLabel = corridor.dirLabel;
        slot.cursor = idx + 1;
        return;
      }
    }

    const fallback = GUST_CORRIDORS[slot.cursor % GUST_CORRIDORS.length];
    slot.cx = clamp(fallback.cx, minX + 90, maxX - 90);
    slot.cy = clamp(fallback.cy, minY + 40, maxY - 40);
    slot.width = fallback.width;
    slot.height = fallback.height;
    slot.x = slot.cx - slot.width * 0.5;
    slot.y = slot.cy - slot.height * 0.5;
    slot.pushX = fallback.pushX;
    slot.pushY = fallback.pushY;
    slot.dirLabel = fallback.dirLabel;
    slot.cursor += 1;
    return;
  }

  // 2. Frost Chill Station Hazard (CHILL_STATION)
  if (slot.type === HAZARD_TYPES.SLIPPERY_FROST && Array.isArray(stations) && stations.length > 0) {
    const busyTargets = new Set(
      allSlots
        .filter((other) => other.id !== slot.id && other.targetStationId && other.phase !== HAZARD_PHASES.IDLE)
        .map((other) => other.targetStationId)
    );
    const chillables = stations.filter((st) => CHILLABLE_STATION_TYPES.has(st.type));
    if (chillables.length > 0) {
      for (let attempt = 0; attempt < chillables.length; attempt += 1) {
        const idx = (slot.cursor + attempt) % chillables.length;
        const candidateStation = chillables[idx];
        if (busyTargets.has(candidateStation.id)) continue;

        slot.targetStationId = candidateStation.id;
        slot.targetStationLabel = candidateStation.label || candidateStation.id;
        slot.x = candidateStation.x + candidateStation.width * 0.5;
        slot.y = candidateStation.y + candidateStation.height * 0.5;
        slot.cx = slot.x;
        slot.cy = slot.y;
        slot.radius = Math.round(Math.max(candidateStation.width, candidateStation.height) * 0.62);
        slot.cursor = idx + 1;
        return;
      }
    }
  }

  // 3. Hot Pan Flare (near Stoves / center aisles) or Steam Vent (walkable kitchen lanes)
  let preferredAnchors = LANE_WAYPOINTS;
  if (slot.type === HAZARD_TYPES.HOT_PAN_FLARE && Array.isArray(stations) && stations.length > 0) {
    const stoveWaypoints = [];
    for (const st of stations) {
      if (st.type === 'STOVE') {
        const scx = st.x + st.width * 0.5;
        const aboveY = st.y - 46;
        const belowY = st.y + st.height + 46;
        if (aboveY >= minY && aboveY <= maxY) {
          stoveWaypoints.push({ x: scx, y: aboveY, zone: 'STOVE_AISLE' });
        }
        if (belowY >= minY && belowY <= maxY) {
          stoveWaypoints.push({ x: scx, y: belowY, zone: 'STOVE_AISLE' });
        }
      }
    }
    if (stoveWaypoints.length > 0) {
      preferredAnchors = [...stoveWaypoints, ...LANE_WAYPOINTS];
    }
  }

  const playerCx = player ? player.x + player.width * 0.5 : null;
  const playerCy = player ? player.y + player.height * 0.5 : null;

  for (let attempt = 0; attempt < preferredAnchors.length; attempt += 1) {
    const idx = (slot.cursor + attempt) % preferredAnchors.length;
    const anchor = preferredAnchors[idx];
    const cx = clamp(anchor.x, minX, maxX);
    const cy = clamp(anchor.y, minY, maxY);

    if (isCircleBlockedByStations(cx, cy, slot.radius || 48, stations)) {
      continue;
    }
    if (overlapsOtherSlot({ x: cx, y: cy, radius: slot.radius || 48 }, true, allSlots, slot.id)) {
      continue;
    }
    // Slight preference not to spawn directly on top of a stationary chef if alternatives exist
    if (playerCx !== null && attempt < preferredAnchors.length - 1) {
      const distSq = (cx - playerCx) ** 2 + (cy - playerCy) ** 2;
      if (distSq < 42 * 42) continue;
    }

    slot.x = cx;
    slot.y = cy;
    slot.cx = cx;
    slot.cy = cy;
    slot.cursor = idx + 1;
    return;
  }

  // Fallback safe center-aisle point inside floorBounds
  const fallbackAnchor = LANE_WAYPOINTS[slot.cursor % LANE_WAYPOINTS.length];
  slot.x = clamp(fallbackAnchor.x, minX, maxX);
  slot.y = clamp(fallbackAnchor.y, minY, maxY);
  slot.cx = slot.x;
  slot.cy = slot.y;
  slot.cursor += 1;
}

function createHazardEngine(hazardPatterns = [], floorBounds, stations = []) {
  const slots = [];
  let patternIdx = 0;

  for (const pattern of hazardPatterns) {
    const count = Math.max(1, pattern.count || 1);
    for (let i = 0; i < count; i += 1) {
      slots.push(createHazardSlot(pattern, patternIdx, i));
      patternIdx += 1;
    }
  }

  function reset() {
    for (let i = 0; i < slots.length; i += 1) {
      const s = slots[i];
      s.phase = HAZARD_PHASES.IDLE;
      s.phaseTimer = 0;
      s.progress = 0;
      s.remaining = 0;
      s.targetStationId = null;
      s.targetStationLabel = '';
      s.laneName = '';
      s.isMoving = false;
      s.sequenceIdx = s.initialSequenceIdx || 0;
      s.idleTimer = s.initialDelay;
      s.impactTriggeredThisCycle = false;
    }
  }

  function stepSingleSlot(slot, stepDt, player, events) {
    if (slot.phase === HAZARD_PHASES.IDLE) {
      slot.idleTimer -= stepDt;
      if (slot.idleTimer <= 0) {
        assignStructuredPlacement(slot, floorBounds, stations, slots, player);
        slot.phase = HAZARD_PHASES.TELEGRAPH;
        slot.phaseDuration = slot.telegraphDuration;
        slot.phaseTimer = slot.telegraphDuration;
        slot.remaining = slot.telegraphDuration;
        slot.progress = 0;
        slot.impactTriggeredThisCycle = false;
        events.push({ kind: 'TELEGRAPH_START', hazard: slot });
      }
      return;
    }

    if (slot.phase === HAZARD_PHASES.TELEGRAPH) {
      slot.phaseTimer -= stepDt;
      slot.remaining = Math.max(0, slot.phaseTimer);
      slot.progress = clamp(1 - slot.remaining / slot.telegraphDuration, 0, 1);

      if (slot.phaseTimer <= 0) {
        slot.phase = HAZARD_PHASES.ACTIVE;
        slot.phaseDuration = slot.activeDuration;
        slot.phaseTimer = slot.activeDuration;
        slot.remaining = slot.activeDuration;
        slot.progress = 0;
        events.push({ kind: 'ACTIVE_START', hazard: slot });
      }
      return;
    }

    if (slot.phase === HAZARD_PHASES.ACTIVE) {
      slot.phaseTimer -= stepDt;
      slot.remaining = Math.max(0, slot.phaseTimer);
      slot.progress = clamp(1 - slot.remaining / slot.activeDuration, 0, 1);

      if (slot.isMoving) {
        slot.cx = slot.startCx + (slot.endCx - slot.startCx) * slot.progress;
        slot.cy = slot.startCy + (slot.endCy - slot.startCy) * slot.progress;
        if (typeof slot.radius === 'number') {
          slot.x = slot.cx;
          slot.y = slot.cy;
        } else {
          slot.x = slot.cx - slot.width * 0.5;
          slot.y = slot.cy - slot.height * 0.5;
        }
      }

      if (slot.phaseTimer <= 0) {
        slot.phase = HAZARD_PHASES.COOLDOWN;
        slot.phaseDuration = slot.cooldownDuration;
        slot.phaseTimer = slot.cooldownDuration;
        slot.remaining = slot.cooldownDuration;
        slot.progress = 0;
        events.push({ kind: 'ACTIVE_END', hazard: slot });
        events.push({ kind: 'COOLDOWN_START', hazard: slot });
      }
      return;
    }

    if (slot.phase === HAZARD_PHASES.COOLDOWN) {
      slot.phaseTimer -= stepDt;
      slot.remaining = Math.max(0, slot.phaseTimer);
      slot.progress = clamp(1 - slot.remaining / slot.cooldownDuration, 0, 1);

      if (slot.phaseTimer <= 0) {
        slot.phase = HAZARD_PHASES.IDLE;
        slot.phaseTimer = 0;
        slot.remaining = 0;
        slot.progress = 0;
        slot.isMoving = false;
        slot.targetStationId = null;
        slot.targetStationLabel = '';
        const quietWait =
          slot.interval - slot.telegraphDuration - slot.activeDuration - slot.cooldownDuration;
        slot.idleTimer = Math.max(0.45, quietWait);
        events.push({ kind: 'COOLDOWN_END', hazard: slot });
      }
    }
  }

  function update(dt, player) {
    const events = [];
    // Sub-step large test deltas cleanly so state transitions fire in order
    const maxStep = 0.25;
    let remainingDt = Math.max(0, dt);

    while (remainingDt > 0.0001) {
      const stepDt = Math.min(maxStep, remainingDt);
      remainingDt -= stepDt;

      for (const slot of slots) {
        stepSingleSlot(slot, stepDt, player, events);
      }

      if (player) {
        const activeHits = checkHazardCollisions(player, slots);
        for (const slot of activeHits) {
          if (slot.type === HAZARD_TYPES.HOT_PAN_FLARE) {
            const pCenter = {
              x: player.x + player.width * 0.5,
              y: player.y + player.height * 0.5,
            };
            const hCenter = getHazardCenter(slot);
            const dx = pCenter.x - hCenter.x;
            const dy = pCenter.y - hCenter.y;
            const len = Math.hypot(dx, dy) || 1;
            slot.pushX = dx / len;
            slot.pushY = dy / len;
          }

          if (!slot.impactTriggeredThisCycle) {
            slot.impactTriggeredThisCycle = true;
            events.push({
              kind: 'PLAYER_IMPACT',
              hazard: slot,
              effect: slot.effect,
            });
          }

          events.push({
            kind: 'ACTIVE_OVERLAP',
            hazard: slot,
            effect: slot.effect,
          });
        }
      }
    }

    return events;
  }

  function getHazards() {
    return slots;
  }

  function getActiveHazards() {
    return slots.filter((s) => s.phase === HAZARD_PHASES.ACTIVE);
  }

  function getTelegraphingHazards() {
    return slots.filter((s) => s.phase === HAZARD_PHASES.TELEGRAPH);
  }

  function getCooldownHazards() {
    return slots.filter((s) => s.phase === HAZARD_PHASES.COOLDOWN);
  }

  return {
    reset,
    update,
    getHazards,
    getActiveHazards,
    getTelegraphingHazards,
    getCooldownHazards,
  };
}

    return { HAZARD_PHASES, HAZARD_TYPES, HAZARD_EFFECTS, HAZARD_DEFAULTS, createHazardEngine };
  })();

  const __mod_renderer = (() => {
/**
 * QuickChef(G0115) — Multi-Layer 2D HTML5 Canvas Renderer
 * Layers:
 *  1. Alpine mountain backdrop & chalet timber frame
 *  2. Drifting mountain mist & soft snow particles
 *  3. Kitchen arena floor, counters, and stations
 *  4. Competing hazard telegraphs & active hazard visuals
 *  5. Customer queue, plated dishes, player chef sprite, and Head Chef badge
 *  6. Foreground FX & phase banners
 */

const { ARENA_CONFIG, STATION_TYPES, getHeldIngredients } = __mod_entities;
const { getStationInteractionZone } = __mod_collision;
const { HAZARD_PHASES, HAZARD_TYPES } = __mod_hazards;
const { renderHeadChefSprite } = __mod_headchef;
const { getLevelConfig } = __mod_level;
const { getIngredientById, getRecipeById } = __mod_recipes;

function drawRoundedRect(ctx, x, y, width, height, radius = 8) {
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

const PANORAMIC_WINDOWS = Object.freeze([
  { x: 30, y: 12, width: 268, height: 148, mullions: [164] },
  { x: 324, y: 12, width: 632, height: 148, mullions: [534, 746] },
  { x: 982, y: 12, width: 268, height: 148, mullions: [1116] },
]);

const VISTA_TREES = Object.freeze([
  { x: 56, y: 158, h: 68, w: 28, kind: 'pine', phase: 0.2, shade: '#1b4738' },
  { x: 92, y: 158, h: 86, w: 34, kind: 'cedar', phase: 0.9, shade: '#245842' },
  { x: 138, y: 160, h: 58, w: 24, kind: 'pine', phase: 1.7, shade: '#173e31' },
  { x: 192, y: 158, h: 78, w: 31, kind: 'pine', phase: 2.3, shade: '#21503c' },
  { x: 242, y: 159, h: 64, w: 26, kind: 'cedar', phase: 3.1, shade: '#2a6248' },
  { x: 282, y: 160, h: 52, w: 22, kind: 'pine', phase: 0.6, shade: '#1b4738' },

  { x: 354, y: 159, h: 66, w: 28, kind: 'cedar', phase: 1.2, shade: '#21523d' },
  { x: 404, y: 158, h: 82, w: 33, kind: 'pine', phase: 2.1, shade: '#184032' },
  { x: 452, y: 160, h: 56, w: 24, kind: 'pine', phase: 2.9, shade: '#286047' },
  { x: 510, y: 159, h: 72, w: 29, kind: 'cedar', phase: 0.4, shade: '#1d4a39' },
  { x: 588, y: 160, h: 60, w: 25, kind: 'pine', phase: 1.5, shade: '#245842' },
  { x: 646, y: 158, h: 76, w: 32, kind: 'cedar', phase: 2.7, shade: '#1a4335' },
  { x: 716, y: 159, h: 62, w: 26, kind: 'pine', phase: 3.6, shade: '#2b664b' },
  { x: 784, y: 158, h: 80, w: 32, kind: 'pine', phase: 0.8, shade: '#1d4a39' },
  { x: 846, y: 160, h: 58, w: 24, kind: 'cedar', phase: 1.9, shade: '#265c45' },
  { x: 912, y: 158, h: 72, w: 30, kind: 'pine', phase: 2.5, shade: '#173e31' },

  { x: 1006, y: 159, h: 74, w: 30, kind: 'pine', phase: 0.5, shade: '#1f4f3c' },
  { x: 1054, y: 158, h: 88, w: 35, kind: 'cedar', phase: 1.6, shade: '#275d45' },
  { x: 1106, y: 160, h: 62, w: 26, kind: 'pine', phase: 2.4, shade: '#184032' },
  { x: 1158, y: 158, h: 78, w: 32, kind: 'cedar', phase: 3.3, shade: '#2b664b' },
  { x: 1212, y: 159, h: 68, w: 28, kind: 'pine', phase: 1.1, shade: '#1d4a39' },
]);

const MIST_BANDS = Object.freeze([
  { y: 74, rx: 230, ry: 22, speed: 12, offset: 0, fadeFreq: 0.24, fadePhase: 0.3, maxAlpha: 0.19 },
  { y: 100, rx: 270, ry: 26, speed: 18, offset: 410, fadeFreq: 0.31, fadePhase: 1.7, maxAlpha: 0.24 },
  { y: 126, rx: 250, ry: 24, speed: -14, offset: 820, fadeFreq: 0.21, fadePhase: 2.9, maxAlpha: 0.21 },
  { y: 146, rx: 310, ry: 22, speed: 22, offset: 220, fadeFreq: 0.28, fadePhase: 4.1, maxAlpha: 0.26 },
  { y: 112, rx: 210, ry: 20, speed: -19, offset: 1080, fadeFreq: 0.35, fadePhase: 0.9, maxAlpha: 0.17 },
]);

const MIST_MOTES = Object.freeze(
  Array.from({ length: 24 }, (_, idx) => ({
    x: (idx * 137) % 1280,
    y: idx < 10 ? 22 + (idx * 29) % 130 : 196 + ((idx - 10) * 67) % 440,
    radius: idx < 10 ? 1.8 + (idx % 3) * 0.7 : 2.2 + (idx % 4) * 0.9,
    driftX: (idx % 2 === 0 ? 1 : -1) * (8 + (idx % 5) * 3.2),
    riseY: 5 + (idx % 4) * 2.4,
    phase: idx * 0.78,
    alpha: idx < 10 ? 0.38 : 0.14 + (idx % 3) * 0.04,
    warm: idx >= 10 && idx % 3 === 0,
  }))
);

function createRenderer(canvas) {
  const mainCtx = canvas.getContext('2d');
  let ctx = mainCtx;
  const width = ARENA_CONFIG.canvasWidth;
  const height = ARENA_CONFIG.canvasHeight;
  let scaleX = 1;
  let scaleY = 1;

  // Offscreen static-layer caches (created lazily in real browsers for fast 60fps blits)
  let skyCacheCanvas = null;
  let cachedSkyLevel = -1;
  let arenaFloorCacheCanvas = null;
  let cachedFloorKey = '';

  function canUseOffscreenCache() {
    return (
      typeof document !== 'undefined' &&
      typeof document.createElement === 'function' &&
      mainCtx &&
      typeof mainCtx.drawImage === 'function'
    );
  }

  function ensureStaticCaches(fb, levelNum = 1, levelTheme = null) {
    if (!canUseOffscreenCache()) return false;
    const safeFb = fb || ARENA_CONFIG.floorBounds;
    const safeLevel = levelNum || 1;
    const floorKey = `${safeFb.x},${safeFb.y},${safeFb.width},${safeFb.height},L${safeLevel}`;

    if (!skyCacheCanvas || cachedSkyLevel !== safeLevel) {
      const skyOff = document.createElement('canvas');
      skyOff.width = width;
      skyOff.height = height;
      const offCtx = skyOff.getContext('2d');
      if (!offCtx) return false;
      ctx = offCtx;
      try {
        renderMountainBackdrop(0, levelTheme);
      } finally {
        ctx = mainCtx;
      }
      skyCacheCanvas = skyOff;
      cachedSkyLevel = safeLevel;
    }

    if (!arenaFloorCacheCanvas || cachedFloorKey !== floorKey) {
      const floorOff = document.createElement('canvas');
      floorOff.width = width;
      floorOff.height = height;
      const offCtx = floorOff.getContext('2d');
      if (!offCtx) return false;
      ctx = offCtx;
      try {
        renderLodgeArchitecture(0);
        renderTimberAndStoneFloor(safeFb, levelTheme);
      } finally {
        ctx = mainCtx;
      }
      arenaFloorCacheCanvas = floorOff;
      cachedFloorKey = floorKey;
    }

    return true;
  }

  /**
   * Keeps the physical canvas buffer sharp across desktop DPIs while capping fill load
   * so rendering stays consistently lightweight and lag-free.
   */
  function resizeCanvas() {
    if (!canvas || typeof canvas.getBoundingClientRect !== 'function') {
      scaleX = 1;
      scaleY = 1;
      return { width, height, dpr: 1 };
    }

    const rect = canvas.getBoundingClientRect();
    if (!rect || rect.width <= 0 || rect.height <= 0) {
      return { width: canvas.width || width, height: canvas.height || height, dpr: 1 };
    }

    const rawDpr = typeof window !== 'undefined' ? (window.devicePixelRatio || 1) : 1;
    const dpr = Math.max(1, Math.min(rawDpr, 1.5));
    const targetW = Math.min(1920, Math.max(width, Math.round(rect.width * dpr)));
    const targetH = Math.min(1080, Math.max(height, Math.round(rect.height * dpr)));

    if (canvas.width !== targetW || canvas.height !== targetH) {
      canvas.width = targetW;
      canvas.height = targetH;
    }

    scaleX = canvas.width / width;
    scaleY = canvas.height / height;
    return { width: canvas.width, height: canvas.height, dpr };
  }

  /**
   * Maps browser client coordinates (e.g. pointer clicks) into logical 1280x720 arena space.
   */
  function screenToWorld(clientX, clientY) {
    if (!canvas || typeof canvas.getBoundingClientRect !== 'function') {
      return { x: clientX, y: clientY };
    }
    const rect = canvas.getBoundingClientRect();
    if (!rect || rect.width <= 0 || rect.height <= 0) {
      return { x: 0, y: 0 };
    }
    return {
      x: ((clientX - rect.left) / rect.width) * width,
      y: ((clientY - rect.top) / rect.height) * height,
    };
  }

  function drawSwayingEvergreen(tree, elapsed) {
    const swayTop = Math.sin(elapsed * 1.45 + tree.phase) * 3.4;
    const swayMid = swayTop * 0.55;
    const swayLow = swayTop * 0.25;
    const baseY = tree.y;
    const x = tree.x;
    const h = tree.h;
    const w = tree.w;

    // Trunk
    ctx.fillStyle = '#2d1c14';
    ctx.fillRect(x - 2.5, baseY - h * 0.22, 5, h * 0.24);

    ctx.fillStyle = tree.shade;
    if (tree.kind === 'cedar') {
      // Broad, feathered alpine cedar tiers
      const tiers = [
        { yBot: baseY - h * 0.14, yTop: baseY - h * 0.48, halfW: w * 0.62, sway: swayLow },
        { yBot: baseY - h * 0.36, yTop: baseY - h * 0.72, halfW: w * 0.48, sway: swayMid },
        { yBot: baseY - h * 0.58, yTop: baseY - h, halfW: w * 0.34, sway: swayTop },
      ];
      for (const tier of tiers) {
        ctx.beginPath();
        ctx.moveTo(x + tier.sway, tier.yTop);
        ctx.quadraticCurveTo(x + tier.halfW * 0.65 + tier.sway * 0.5, tier.yBot - 6, x + tier.halfW, tier.yBot);
        ctx.quadraticCurveTo(x, tier.yBot + 4, x - tier.halfW, tier.yBot);
        ctx.quadraticCurveTo(x - tier.halfW * 0.65 + tier.sway * 0.5, tier.yBot - 6, x + tier.sway, tier.yTop);
        ctx.closePath();
        ctx.fill();
      }
    } else {
      // Crisp layered alpine pine silhouette
      const tiers = [
        { yBot: baseY - h * 0.12, yTop: baseY - h * 0.46, halfW: w * 0.54, sway: swayLow },
        { yBot: baseY - h * 0.35, yTop: baseY - h * 0.73, halfW: w * 0.42, sway: swayMid },
        { yBot: baseY - h * 0.6, yTop: baseY - h, halfW: w * 0.3, sway: swayTop },
      ];
      for (const tier of tiers) {
        ctx.beginPath();
        ctx.moveTo(x + tier.sway, tier.yTop);
        ctx.lineTo(x + tier.halfW + tier.sway * 0.2, tier.yBot);
        ctx.lineTo(x - tier.halfW + tier.sway * 0.2, tier.yBot);
        ctx.closePath();
        ctx.fill();
      }
    }
  }

  function renderExteriorGreenery(elapsed) {
    // Lush mountain shrubbery & fern bank outside the panoramic windows
    const mounds = [
      [58, 160, 44, 20, '#23593a'], [118, 161, 56, 22, '#2f7249'], [196, 160, 48, 19, '#3d8654'],
      [268, 161, 46, 18, '#286441'], [360, 160, 52, 22, '#2d6e46'], [438, 161, 56, 20, '#3a8252'],
      [518, 160, 48, 21, '#255d3c'], [604, 161, 60, 22, '#34784d'], [688, 160, 52, 19, '#438d59'],
      [768, 161, 54, 21, '#2b6a44'], [852, 160, 58, 20, '#387e50'], [928, 161, 44, 18, '#23593a'],
      [1018, 160, 50, 21, '#2e7047'], [1092, 161, 54, 22, '#3c8554'], [1174, 160, 52, 20, '#27613f'],
      [1238, 161, 44, 19, '#35794d'],
    ];

    for (const [mx, my, rx, ry, color] of mounds) {
      ctx.fillStyle = color;
      ctx.beginPath();
      ctx.ellipse(mx, my, rx, ry, 0, Math.PI, 0);
      ctx.fill();
    }

    // Swaying alpine fern tufts & wildflower accents along exterior window ledge
    for (let i = 0; i < 18; i += 1) {
      const fx = 48 + i * 68;
      const sway = Math.sin(elapsed * 1.9 + i * 0.7) * 2.4;
      ctx.strokeStyle = i % 2 === 0 ? '#58a869' : '#439157';
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.moveTo(fx, 160);
      ctx.quadraticCurveTo(fx - 6 + sway, 146, fx - 10 + sway, 140);
      ctx.moveTo(fx, 160);
      ctx.quadraticCurveTo(fx + 5 + sway, 145, fx + 9 + sway, 139);
      ctx.stroke();

      if (i % 3 === 0) {
        ctx.fillStyle = i % 2 === 0 ? '#f6d678' : '#ec8f7b';
        ctx.beginPath();
        ctx.arc(fx + sway * 0.5, 147, 2.3, 0, Math.PI * 2);
        ctx.fill();
      }
    }
  }

  function renderMountainBackdrop(elapsed, theme = null) {
    // Crisp modern sunlit golden-yellow morning sky warming toward alpine horizon (unique shade per level!)
    const skyGrad = ctx.createLinearGradient(0, 0, 0, 178);
    skyGrad.addColorStop(0, theme?.skyTop || '#92400e');
    skyGrad.addColorStop(0.38, theme?.skyMid || '#d97706');
    skyGrad.addColorStop(0.75, theme?.accent || '#facc15');
    skyGrad.addColorStop(1, theme?.skyHorizon || '#fef9c3');
    ctx.fillStyle = skyGrad;
    ctx.fillRect(0, 0, width, 182);

    // Lower interior warm dark-graphite studio wall backing
    ctx.fillStyle = '#181409';
    ctx.fillRect(0, 174, width, height - 174);

    // Soft morning sun & alpine atmospheric glow
    const sunGrad = ctx.createRadialGradient(1018, 56, 8, 1018, 56, 125);
    sunGrad.addColorStop(0, 'rgba(255, 246, 214, 0.92)');
    sunGrad.addColorStop(0.3, 'rgba(255, 224, 166, 0.45)');
    sunGrad.addColorStop(1, 'rgba(255, 224, 166, 0)');
    ctx.fillStyle = sunGrad;
    ctx.beginPath();
    ctx.arc(1018, 56, 125, 0, Math.PI * 2);
    ctx.fill();

    // Layer 1: Far alpine mountain ridge
    ctx.fillStyle = '#557b98';
    ctx.beginPath();
    ctx.moveTo(0, 168);
    ctx.lineTo(120, 62);
    ctx.lineTo(240, 118);
    ctx.lineTo(395, 38);
    ctx.lineTo(548, 112);
    ctx.lineTo(710, 44);
    ctx.lineTo(860, 114);
    ctx.lineTo(1045, 36);
    ctx.lineTo(1185, 105);
    ctx.lineTo(1280, 58);
    ctx.lineTo(1280, 175);
    ctx.lineTo(0, 175);
    ctx.closePath();
    ctx.fill();

    // Far snow caps
    ctx.fillStyle = '#e7f1f8';
    const farCaps = [
      [120, 62, 92, 87, 152, 90],
      [395, 38, 356, 72, 434, 75],
      [710, 44, 672, 76, 748, 78],
      [1045, 36, 1004, 70, 1084, 73],
    ];
    for (const [px, py, lx, ly, rx, ry] of farCaps) {
      ctx.beginPath();
      ctx.moveTo(px, py);
      ctx.lineTo(lx, ly);
      ctx.lineTo(px, py + 19);
      ctx.lineTo(rx, ry);
      ctx.closePath();
      ctx.fill();
    }

    // Layer 2: Mid alpine mountain ridge
    ctx.fillStyle = '#335870';
    ctx.beginPath();
    ctx.moveTo(0, 172);
    ctx.lineTo(85, 108);
    ctx.lineTo(210, 74);
    ctx.lineTo(340, 134);
    ctx.lineTo(500, 70);
    ctx.lineTo(638, 132);
    ctx.lineTo(805, 68);
    ctx.lineTo(955, 128);
    ctx.lineTo(1120, 78);
    ctx.lineTo(1280, 122);
    ctx.lineTo(1280, 176);
    ctx.lineTo(0, 176);
    ctx.closePath();
    ctx.fill();

    // Mid ridge snow highlights
    ctx.fillStyle = 'rgba(235, 244, 252, 0.72)';
    const midCaps = [
      [210, 74, 178, 96, 236, 100],
      [500, 70, 466, 95, 530, 98],
      [805, 68, 772, 94, 836, 97],
      [1120, 78, 1088, 101, 1148, 104],
    ];
    for (const [px, py, lx, ly, rx, ry] of midCaps) {
      ctx.beginPath();
      ctx.moveTo(px, py);
      ctx.lineTo(lx, ly);
      ctx.lineTo(px + 2, py + 15);
      ctx.lineTo(rx, ry);
      ctx.closePath();
      ctx.fill();
    }

    // Layer 3: Near forested foothills
    ctx.fillStyle = '#204248';
    ctx.beginPath();
    ctx.moveTo(0, 175);
    ctx.quadraticCurveTo(160, 120, 320, 146);
    ctx.quadraticCurveTo(490, 118, 650, 145);
    ctx.quadraticCurveTo(840, 116, 1020, 146);
    ctx.quadraticCurveTo(1160, 124, 1280, 148);
    ctx.lineTo(1280, 176);
    ctx.lineTo(0, 176);
    ctx.closePath();
    ctx.fill();

    // Swaying pine & cedar tree silhouettes along the vista slopes
    for (const tree of VISTA_TREES) {
      drawSwayingEvergreen(tree, elapsed);
    }

    // Lush alpine greenery along the window terrace
    renderExteriorGreenery(elapsed);
  }

  function renderMistLayer(elapsed) {
    ctx.save();
    // Clip drifting morning mist bands to the mountain vista outside the lodge windows
    ctx.beginPath();
    ctx.rect(0, 10, width, 152);
    ctx.clip();

    for (const band of MIST_BANDS) {
      const span = width + band.rx * 2;
      let driftX = (band.offset + elapsed * band.speed) % span;
      if (driftX < 0) driftX += span;
      driftX -= band.rx;

      // Smoothly fade mist bands in and out over time
      const fadeWave = 0.5 + 0.5 * Math.sin(elapsed * band.fadeFreq + band.fadePhase);
      const alpha = band.maxAlpha * (0.22 + 0.78 * fadeWave);

      const grad = ctx.createRadialGradient(driftX, band.y, 10, driftX, band.y, band.rx);
      grad.addColorStop(0, `rgba(238, 246, 252, ${alpha.toFixed(3)})`);
      grad.addColorStop(0.55, `rgba(222, 236, 246, ${(alpha * 0.55).toFixed(3)})`);
      grad.addColorStop(1, 'rgba(222, 236, 246, 0)');

      ctx.fillStyle = grad;
      ctx.beginPath();
      ctx.ellipse(driftX, band.y, band.rx, band.ry, 0, 0, Math.PI * 2);
      ctx.fill();
    }

    // Subtle soft horizon mist veil pulsing gently at valley base
    const veilAlpha = 0.09 + 0.08 * (0.5 + 0.5 * Math.sin(elapsed * 0.32));
    const veilGrad = ctx.createLinearGradient(0, 114, 0, 162);
    veilGrad.addColorStop(0, 'rgba(232, 243, 250, 0)');
    veilGrad.addColorStop(0.55, `rgba(232, 243, 250, ${veilAlpha.toFixed(3)})`);
    veilGrad.addColorStop(1, 'rgba(232, 243, 250, 0)');
    ctx.fillStyle = veilGrad;
    ctx.fillRect(0, 114, width, 48);

    ctx.restore();
  }

  function renderFloatingMistMotes(elapsed = 0) {
    ctx.save();
    for (const mote of MIST_MOTES) {
      let mx = (mote.x + elapsed * mote.driftX) % width;
      if (mx < 0) mx += width;
      const shimmer = 0.55 + 0.45 * Math.sin(elapsed * 1.4 + mote.phase);
      const bobY = mote.y + Math.sin(elapsed * (0.45 + mote.riseY * 0.04) + mote.phase) * 9;
      ctx.globalAlpha = mote.alpha * shimmer;
      ctx.fillStyle = mote.warm ? '#ffe5b0' : '#e6f5ff';
      ctx.beginPath();
      ctx.arc(mx, bobY, mote.radius * (0.85 + 0.2 * shimmer), 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.restore();
  }

  function drawRisingDishSteam(cx, cy, elapsed = 0, scale = 1) {
    ctx.save();
    ctx.lineCap = 'round';
    for (let i = 0; i < 3; i += 1) {
      const cycle = ((elapsed * 0.85 + i * 0.33) % 1);
      const baseX = cx + (i - 1) * 9 * scale;
      const startY = cy - 6 * scale - cycle * 12 * scale;
      const sway = Math.sin(elapsed * 4.2 + i * 1.7) * 4 * scale;
      const alpha = 0.44 * Math.sin(cycle * Math.PI);
      if (alpha <= 0.02) continue;

      ctx.strokeStyle = `rgba(246, 251, 255, ${alpha.toFixed(3)})`;
      ctx.lineWidth = Math.max(1.2, 2.0 * scale);
      ctx.beginPath();
      ctx.moveTo(baseX, startY);
      ctx.quadraticCurveTo(
        baseX + sway,
        startY - 7 * scale,
        baseX - sway * 0.6,
        startY - 14 * scale
      );
      ctx.stroke();
    }
    ctx.restore();
  }

  function renderLodgeArchitecture(elapsed) {
    // Sleek charcoal-gold architectural header & window sill trim
    ctx.fillStyle = '#141108';
    ctx.fillRect(0, 0, width, 14);
    ctx.fillRect(0, 158, width, 20);

    // Matte dark-bronze structural pillars with warm metallic highlight
    const pillars = [
      [0, 30],
      [298, 26],
      [956, 26],
      [1250, 30],
    ];
    for (const [px, pw] of pillars) {
      ctx.fillStyle = '#1b170b';
      ctx.fillRect(px, 0, pw, 174);
      ctx.fillStyle = '#473d1c';
      ctx.fillRect(px + 3, 0, 3, 174);
    }

    // Panoramic window frames, anodized mullions & warm sunlight glass glint
    for (const win of PANORAMIC_WINDOWS) {
      ctx.save();
      const glassGrad = ctx.createLinearGradient(win.x, win.y, win.x + win.width * 0.6, win.y + win.height);
      glassGrad.addColorStop(0, 'rgba(254, 249, 195, 0.14)');
      glassGrad.addColorStop(0.45, 'rgba(255, 255, 255, 0.03)');
      glassGrad.addColorStop(1, 'rgba(255, 255, 255, 0)');
      ctx.fillStyle = glassGrad;
      ctx.fillRect(win.x, win.y, win.width, win.height);

      ctx.fillStyle = '#241f0f';
      for (const mx of win.mullions) {
        ctx.fillRect(mx - 3, win.y, 6, win.height);
        ctx.fillStyle = '#5c4e24';
        ctx.fillRect(mx - 1, win.y, 2, win.height);
        ctx.fillStyle = '#241f0f';
      }

      ctx.strokeStyle = '#4a3f1e';
      ctx.lineWidth = 3;
      ctx.beginPath();
      ctx.rect(win.x, win.y, win.width, win.height);
      ctx.stroke();
      ctx.restore();
    }

    // Architectural sill + luminous golden-yellow cove light strip
    ctx.fillStyle = '#26200f';
    ctx.fillRect(0, 158, width, 13);
    ctx.fillStyle = '#facc15';
    ctx.fillRect(0, 171, width, 2.5);

    // Side architectural stone planters with swaying botanical greenery
    const sideGreenery = [
      { x: 46, y: 215, phase: 0.4 },
      { x: 46, y: 560, phase: 1.8 },
      { x: 1234, y: 215, phase: 1.1 },
      { x: 1234, y: 560, phase: 2.6 },
    ];
    for (const planter of sideGreenery) {
      drawRoundedRect(ctx, planter.x - 22, planter.y + 8, 44, 24, 7);
      ctx.fillStyle = '#241f0f';
      ctx.fill();
      ctx.strokeStyle = 'rgba(250, 204, 21, 0.55)';
      ctx.lineWidth = 1.4;
      ctx.stroke();

      const sway = Math.sin(elapsed * 1.7 + planter.phase) * 2.2;
      ctx.fillStyle = '#15803d';
      ctx.beginPath();
      ctx.ellipse(planter.x - 9 + sway, planter.y + 2, 13, 10, 0, 0, Math.PI * 2);
      ctx.ellipse(planter.x + 9 + sway, planter.y + 3, 13, 10, 0, 0, Math.PI * 2);
      ctx.fill();

      ctx.fillStyle = '#4ade80';
      ctx.beginPath();
      ctx.ellipse(planter.x + sway, planter.y - 4, 14, 11, 0, 0, Math.PI * 2);
      ctx.fill();
    }
  }

  function renderTimberAndStoneFloor(fb, theme = null) {
    // Sleek dark-bronze studio frame & bright golden-yellow perimeter accent
    drawRoundedRect(ctx, fb.x - 16, fb.y - 16, fb.width + 32, fb.height + 32, 20);
    ctx.fillStyle = '#171308';
    ctx.fill();
    ctx.strokeStyle = theme?.accent || 'rgba(250, 204, 21, 0.55)';
    ctx.lineWidth = 2.5;
    ctx.stroke();

    // Illuminated golden corner brackets
    const corners = [
      [fb.x - 12, fb.y - 12],
      [fb.x + fb.width + 2, fb.y - 12],
      [fb.x - 12, fb.y + fb.height + 2],
      [fb.x + fb.width + 2, fb.y + fb.height + 2],
    ];
    ctx.fillStyle = theme?.accent || '#fde047';
    for (const [cx, cy] of corners) {
      drawRoundedRect(ctx, cx, cy, 10, 10, 3);
      ctx.fill();
    }

    // Clip all porcelain yellow-butter & sunlit cream tiles inside floor bounds
    ctx.save();
    drawRoundedRect(ctx, fb.x, fb.y, fb.width, fb.height, 12);
    ctx.clip();

    // Warm sunlit honey-butter outer ceramic tiles
    ctx.fillStyle = theme?.tileB || '#dec97c';
    ctx.fillRect(fb.x, fb.y, fb.width, fb.height);

    const tileOuterW = 92;
    const tileOuterH = 52;
    const outerA = theme?.tileA || '#e9d68e';
    const outerB = theme?.tileB || '#dfcb80';
    const outerC = theme?.tileC || '#f1df9a';
    for (let row = 0; row * tileOuterH < fb.height; row += 1) {
      const py = fb.y + row * tileOuterH;
      const rowOffset = (row % 2) * (tileOuterW * 0.5);
      for (let col = -1; col * tileOuterW < fb.width + tileOuterW; col += 1) {
        const px = fb.x + col * tileOuterW + rowOffset;
        const tone = Math.abs(row + col) % 3;
        ctx.fillStyle = tone === 0 ? outerA : tone === 1 ? outerB : outerC;
        ctx.fillRect(px + 1, py + 1, tileOuterW - 2, tileOuterH - 2);

        // Crisp subtle porcelain specular hairline
        ctx.strokeStyle = 'rgba(255, 253, 232, 0.36)';
        ctx.lineWidth = 1;
        ctx.beginPath();
        ctx.moveTo(px + 8, py + 4);
        ctx.lineTo(px + tileOuterW - 10, py + 4);
        ctx.stroke();
      }
    }

    // Center sunlit lemon-cream terrazzo kitchen island zone
    const stoneInsetX = 88;
    const stoneInsetY = 58;
    const stoneX = fb.x + stoneInsetX;
    const stoneY = fb.y + stoneInsetY;
    const stoneW = fb.width - stoneInsetX * 2;
    const stoneH = fb.height - stoneInsetY * 2;

    drawRoundedRect(ctx, stoneX - 4, stoneY - 4, stoneW + 8, stoneH + 8, 14);
    ctx.fillStyle = '#ca8a04';
    ctx.fill();

    drawRoundedRect(ctx, stoneX, stoneY, stoneW, stoneH, 10);
    ctx.fillStyle = theme?.islandB || '#fef3c7';
    ctx.fill();

    ctx.save();
    drawRoundedRect(ctx, stoneX, stoneY, stoneW, stoneH, 10);
    ctx.clip();

    const tileW = 68;
    const tileH = 56;
    const quartzPalette = [
      theme?.islandA || '#fef9c3',
      theme?.islandB || '#fef3c7',
      '#fde68a',
      '#fefce8',
    ];
    for (let r = 0; r * tileH < stoneH; r += 1) {
      const ty = stoneY + r * tileH;
      const stagger = (r % 2) * (tileW * 0.5);
      for (let c = -1; c * tileW < stoneW + tileW; c += 1) {
        const tx = stoneX + c * tileW + stagger;
        const idx = Math.abs(r * 5 + c * 3) % quartzPalette.length;
        drawRoundedRect(ctx, tx + 2, ty + 2, tileW - 4, tileH - 4, 6);
        ctx.fillStyle = quartzPalette[idx];
        ctx.fill();

        ctx.strokeStyle = 'rgba(255, 255, 255, 0.65)';
        ctx.lineWidth = 1;
        ctx.beginPath();
        ctx.moveTo(tx + 8, ty + 4);
        ctx.lineTo(tx + tileW - 10, ty + 4);
        ctx.stroke();
      }
    }

    // Warm sunlit golden overhead studio glow above the Prep & Plating islands
    const hearthGlow = ctx.createRadialGradient(
      fb.x + fb.width * 0.5,
      fb.y + fb.height * 0.48,
      20,
      fb.x + fb.width * 0.5,
      fb.y + fb.height * 0.48,
      260
    );
    hearthGlow.addColorStop(0, 'rgba(250, 204, 21, 0.2)');
    hearthGlow.addColorStop(1, 'rgba(250, 204, 21, 0)');
    ctx.fillStyle = hearthGlow;
    ctx.fillRect(stoneX, stoneY, stoneW, stoneH);

    ctx.restore();
    ctx.restore();
  }

  function renderKitchenArena(floorBounds, stations = [], highlightedStationId = null, elapsed = 0, state = null, skipStaticLayers = false) {
    const fb = floorBounds || ARENA_CONFIG.floorBounds;

    if (!skipStaticLayers) {
      renderLodgeArchitecture(elapsed);
      renderTimberAndStoneFloor(fb);
    }

    const heldRecipeId = state?.player?.heldDish?.recipeId || null;
    const customers = state?.activeCustomers || [];

    // Render kitchen stations
    for (const station of stations) {
      let canServeHere = false;
      if (heldRecipeId && station.type === STATION_TYPES.SERVING_COUNTER) {
        const bayGuest = customers.find(
          (c) => c.slotIndex === station.slotIndex && c.state !== 'LEAVING'
        );
        canServeHere = Boolean(bayGuest && bayGuest.recipeId === heldRecipeId);
      }
      renderStation(station, station.id === highlightedStationId, canServeHere, elapsed);
    }
  }

  function drawBananaLeaf(cx, cy, leafW = 48, leafH = 26) {
    const hw = leafW * 0.5;
    const hh = leafH * 0.5;

    ctx.save();
    // Main banana leaf blade
    ctx.fillStyle = '#2d843f';
    ctx.beginPath();
    ctx.moveTo(cx - hw, cy);
    ctx.quadraticCurveTo(cx - hw * 0.35, cy - hh * 1.15, cx + hw * 0.85, cy - hh * 0.45);
    ctx.quadraticCurveTo(cx + hw * 1.05, cy, cx + hw * 0.85, cy + hh * 0.45);
    ctx.quadraticCurveTo(cx - hw * 0.35, cy + hh * 1.15, cx - hw, cy);
    ctx.closePath();
    ctx.fill();

    // Sunlit upper leaf half
    ctx.fillStyle = '#4cb35b';
    ctx.beginPath();
    ctx.moveTo(cx - hw + 2, cy);
    ctx.quadraticCurveTo(cx - hw * 0.3, cy - hh * 1.02, cx + hw * 0.82, cy - hh * 0.36);
    ctx.lineTo(cx + hw * 0.9, cy);
    ctx.closePath();
    ctx.fill();

    // Central leaf midrib & delicate veins
    ctx.strokeStyle = '#9fe37d';
    ctx.lineWidth = 1.6;
    ctx.beginPath();
    ctx.moveTo(cx - hw + 2, cy);
    ctx.lineTo(cx + hw * 0.9, cy);
    ctx.stroke();

    ctx.strokeStyle = 'rgba(180, 240, 142, 0.55)';
    ctx.lineWidth = 1;
    for (let v = -2; v <= 2; v += 1) {
      const vx = cx + v * (hw * 0.3);
      ctx.beginPath();
      ctx.moveTo(vx, cy);
      ctx.lineTo(vx + 5, cy - hh * 0.58);
      ctx.moveTo(vx, cy);
      ctx.lineTo(vx + 5, cy + hh * 0.58);
      ctx.stroke();
    }
    ctx.restore();
  }

  function drawBananaLeafDish(recipeId, cx, cy, scale = 1) {
    const recipe = getRecipeById(recipeId);
    const style = recipe?.dishStyle || 'dosa';

    ctx.save();
    drawBananaLeaf(cx, cy, 42 * scale, 24 * scale);

    if (style === 'kaapi') {
      // Brass Davara & Tumbler with frothy Madras Filter Kaapi
      ctx.fillStyle = '#d49535';
      ctx.beginPath();
      ctx.ellipse(cx, cy + 3 * scale, 10 * scale, 5 * scale, 0, 0, Math.PI * 2);
      ctx.fill();

      drawRoundedRect(ctx, cx - 6 * scale, cy - 9 * scale, 12 * scale, 12 * scale, 3 * scale);
      ctx.fillStyle = '#eab24b';
      ctx.fill();

      ctx.fillStyle = '#5c3119';
      ctx.beginPath();
      ctx.ellipse(cx, cy - 8 * scale, 5 * scale, 2.5 * scale, 0, 0, Math.PI * 2);
      ctx.fill();

      ctx.fillStyle = '#f8f0dc';
      ctx.beginPath();
      ctx.ellipse(cx, cy - 8.5 * scale, 3.3 * scale, 1.5 * scale, 0, 0, Math.PI * 2);
      ctx.fill();
    } else if (style === 'idli' || style === 'thali') {
      // Fluffy Idlis + copper sambar katori + chutney dollop
      ctx.fillStyle = '#faf6ea';
      ctx.beginPath();
      ctx.arc(cx - 7 * scale, cy + 1 * scale, 5.2 * scale, 0, Math.PI * 2);
      ctx.arc(cx - 2 * scale, cy - 4 * scale, 5.2 * scale, 0, Math.PI * 2);
      ctx.fill();

      ctx.fillStyle = '#c95622';
      ctx.beginPath();
      ctx.arc(cx + 8 * scale, cy - 1 * scale, 4.8 * scale, 0, Math.PI * 2);
      ctx.fill();

      ctx.fillStyle = '#ebf3e0';
      ctx.beginPath();
      ctx.arc(cx + 5 * scale, cy + 5 * scale, 3.2 * scale, 0, Math.PI * 2);
      ctx.fill();
    } else if (style === 'upma' || style === 'kesari') {
      // Saffron Kesari / Rava Upma mound with ghee sheen
      ctx.fillStyle = recipe ? recipe.color : '#e8a232';
      ctx.beginPath();
      ctx.arc(cx - 2 * scale, cy, 8 * scale, 0, Math.PI * 2);
      ctx.fill();

      ctx.fillStyle = '#fff3b8';
      ctx.beginPath();
      ctx.arc(cx - 4 * scale, cy - 2 * scale, 2.2 * scale, 0, Math.PI * 2);
      ctx.fill();

      ctx.fillStyle = '#e6f0dc';
      ctx.beginPath();
      ctx.arc(cx + 9 * scale, cy + 2 * scale, 3.2 * scale, 0, Math.PI * 2);
      ctx.fill();
    } else {
      // Golden folded Masala Dosa + chutney & sambar katoris
      ctx.fillStyle = recipe ? recipe.color : '#da9632';
      ctx.beginPath();
      ctx.moveTo(cx - 14 * scale, cy + 4 * scale);
      ctx.lineTo(cx + 2 * scale, cy - 8 * scale);
      ctx.lineTo(cx + 6 * scale, cy + 6 * scale);
      ctx.closePath();
      ctx.fill();
      ctx.strokeStyle = '#9e5d19';
      ctx.lineWidth = 1.2;
      ctx.stroke();

      ctx.fillStyle = '#c95622';
      ctx.beginPath();
      ctx.arc(cx + 10 * scale, cy - 3 * scale, 3.5 * scale, 0, Math.PI * 2);
      ctx.fill();

      ctx.fillStyle = '#eef5e4';
      ctx.beginPath();
      ctx.arc(cx + 10 * scale, cy + 4 * scale, 3.2 * scale, 0, Math.PI * 2);
      ctx.fill();
    }

    ctx.restore();
  }

  function renderStation(station, isHighlighted, canServeHere = false, elapsed = 0) {
    const wobbleX = station.invalidFlashTimer > 0
      ? Math.sin(station.invalidFlashTimer * 44) * 3.5
      : 0;
    const sx = station.x + wobbleX;
    const sy = station.y;
    const cx = sx + station.width * 0.5;
    const cy = sy + station.height * 0.5;
    let labelText = station.label;

    ctx.save();
    if (station.type === STATION_TYPES.INGREDIENT_BIN && station.activeInLevel === false) {
      ctx.globalAlpha = 0.72;
    }

    if (station.type === STATION_TYPES.SERVING_COUNTER) {
      // Sunlit Charcoal-Gold Service Pass with fresh emerald Banana Leaf tray
      drawRoundedRect(ctx, sx, sy, station.width, station.height, 10);
      ctx.fillStyle = '#171409';
      ctx.fill();

      drawRoundedRect(ctx, sx + 3, sy + 3, station.width - 6, station.height - 10, 7);
      ctx.fillStyle = '#292313';
      ctx.fill();
      ctx.strokeStyle = 'rgba(250, 204, 21, 0.7)';
      ctx.lineWidth = 1.6;
      ctx.stroke();

      // Fresh green banana leaf mat on the modern service bay
      drawBananaLeaf(cx - 6, cy - 3, 66, 28);

      // Sleek golden service chime
      ctx.fillStyle = '#facc15';
      ctx.beginPath();
      ctx.arc(sx + station.width - 20, sy + 18, 5.5, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = '#fef9c3';
      ctx.beginPath();
      ctx.arc(sx + station.width - 21.5, sy + 16, 1.8, 0, Math.PI * 2);
      ctx.fill();

      if (station.servedDish) {
        drawBananaLeafDish(station.servedDish.recipeId, cx - 6, cy - 3, 0.95);
        drawRisingDishSteam(cx - 6, cy - 8, elapsed, 0.95);
      }
    } else if (station.type === STATION_TYPES.INGREDIENT_BIN) {
      const ing = getIngredientById(station.ingredientId);
      const isCopper = (station.vesselType || ing?.vesselType) === 'copper';
      labelText = ing ? ing.shortLabel : station.label;

      // Sleek Modern Golden-Trim Culinary Ingredient Pod
      drawRoundedRect(ctx, sx, sy, station.width, station.height, 12);
      ctx.fillStyle = '#171409';
      ctx.fill();

      drawRoundedRect(ctx, sx + 3, sy + 3, station.width - 6, station.height - 12, 9);
      ctx.fillStyle = isCopper ? '#2b2412' : '#242010';
      ctx.fill();
      ctx.strokeStyle = isCopper ? 'rgba(250, 204, 21, 0.72)' : 'rgba(253, 224, 71, 0.52)';
      ctx.lineWidth = 1.5;
      ctx.stroke();

      // Illuminated recessed culinary dish ring
      ctx.fillStyle = '#120f06';
      ctx.beginPath();
      ctx.arc(cx, cy - 5, 18, 0, Math.PI * 2);
      ctx.fill();
      ctx.strokeStyle = isCopper ? '#facc15' : '#fde047';
      ctx.lineWidth = 2.2;
      ctx.stroke();

      // Vibrant fresh ingredient sample inside pod
      ctx.fillStyle = ing ? ing.color : '#fef9c3';
      ctx.beginPath();
      ctx.arc(cx, cy - 5, 13, 0, Math.PI * 2);
      ctx.fill();

      if (ing?.accent) {
        ctx.fillStyle = ing.accent;
        ctx.beginPath();
        ctx.arc(cx - 4, cy - 8, 3.2, 0, Math.PI * 2);
        ctx.arc(cx + 4, cy - 3, 2.4, 0, Math.PI * 2);
        ctx.fill();
      }
    } else if (station.type === STATION_TYPES.PREP_COUNTER) {
      // Sleek Sunlit Ivory-Quartz Prep Workstation with golden glow rail
      drawRoundedRect(ctx, sx, sy, station.width, station.height, 12);
      ctx.fillStyle = '#171409';
      ctx.fill();

      drawRoundedRect(ctx, sx + 4, sy + 4, station.width - 8, station.height - 14, 9);
      ctx.fillStyle = '#fef9c3';
      ctx.fill();
      ctx.strokeStyle = '#facc15';
      ctx.lineWidth = 1.8;
      ctx.stroke();

      // Clean architectural prep pad on cream-gold quartz deck
      drawRoundedRect(ctx, cx - 54, sy + 9, 108, 38, 7);
      ctx.fillStyle = '#fefce8';
      ctx.fill();
      ctx.strokeStyle = '#eab308';
      ctx.lineWidth = 1.3;
      ctx.stroke();

      if (station.platedDish) {
        drawBananaLeafDish(station.platedDish.recipeId, cx, sy + 28, 1.02);
        drawRisingDishSteam(cx, sy + 22, elapsed, 1.0);
        const dishRecipe = getRecipeById(station.platedDish.recipeId);
        if (dishRecipe) {
          labelText = dishRecipe.name;
        }
      } else if (Array.isArray(station.ingredients) && station.ingredients.length > 0) {
        const count = station.ingredients.length;
        const step = 32;
        const startIx = cx - ((count - 1) * step) * 0.5;
        station.ingredients.forEach((ingId, idx) => {
          const ing = getIngredientById(ingId);
          const ix = startIx + idx * step;
          const iy = sy + 26;
          ctx.fillStyle = '#171409';
          ctx.beginPath();
          ctx.arc(ix, iy, 11, 0, Math.PI * 2);
          ctx.fill();

          ctx.fillStyle = ing ? ing.color : '#ffffff';
          ctx.beginPath();
          ctx.arc(ix, iy, 8, 0, Math.PI * 2);
          ctx.fill();

          ctx.fillStyle = '#171409';
          ctx.font = 'bold 8.5px "Segoe UI", system-ui, sans-serif';
          ctx.textAlign = 'center';
          ctx.fillText(ing ? ing.shortLabel : ingId, ix, iy + 18);
        });
      }
    } else if (station.type === STATION_TYPES.PLATING_COUNTER) {
      // Sunlit Gold & Emerald Plating Counter with stacked Banana Leaves
      drawRoundedRect(ctx, sx, sy, station.width, station.height, 12);
      ctx.fillStyle = '#171409';
      ctx.fill();

      drawRoundedRect(ctx, sx + 4, sy + 4, station.width - 8, station.height - 14, 9);
      ctx.fillStyle = '#362e14';
      ctx.fill();
      ctx.strokeStyle = '#facc15';
      ctx.lineWidth = 1.8;
      ctx.stroke();

      drawBananaLeaf(cx - 5, cy - 6, 54, 22);
      drawBananaLeaf(cx + 4, cy - 3, 54, 22);

      if (station.platedDish) {
        drawBananaLeafDish(station.platedDish.recipeId, cx, cy - 4, 0.95);
        drawRisingDishSteam(cx, cy - 9, elapsed, 0.92);
      } else if (Array.isArray(station.ingredients) && station.ingredients.length > 0) {
        const count = station.ingredients.length;
        const step = 28;
        const startIx = cx - ((count - 1) * step) * 0.5;
        station.ingredients.forEach((ingId, idx) => {
          const ing = getIngredientById(ingId);
          const ix = startIx + idx * step;
          const iy = cy - 5;
          ctx.fillStyle = '#171409';
          ctx.beginPath();
          ctx.arc(ix, iy, 10, 0, Math.PI * 2);
          ctx.fill();
          ctx.fillStyle = ing ? ing.color : '#ffffff';
          ctx.beginPath();
          ctx.arc(ix, iy, 7.5, 0, Math.PI * 2);
          ctx.fill();
        });
      }
    }

    // Frost-chill lock overlay, invalid flash outline, or ready serve border
    if (station.chilledTimer > 0) {
      drawRoundedRect(ctx, sx - 3, sy - 3, station.width + 6, station.height + 6, 12);
      ctx.fillStyle = 'rgba(114, 214, 252, 0.32)';
      ctx.fill();
      ctx.strokeStyle = '#7ee4ff';
      ctx.lineWidth = 2.6;
      ctx.stroke();

      drawRoundedRect(ctx, cx - 38, sy - 22, 76, 16, 5);
      ctx.fillStyle = 'rgba(15, 42, 62, 0.92)';
      ctx.fill();
      ctx.strokeStyle = '#7ee4ff';
      ctx.lineWidth = 1.2;
      ctx.stroke();

      ctx.fillStyle = '#dff7ff';
      ctx.font = 'bold 9.5px "Segoe UI", system-ui, sans-serif';
      ctx.textAlign = 'center';
      ctx.fillText(`FROST ${station.chilledTimer.toFixed(1)}s`, cx, sy - 10.5);
    } else if (station.invalidFlashTimer > 0) {
      drawRoundedRect(ctx, sx - 4, sy - 4, station.width + 8, station.height + 8, 12);
      ctx.fillStyle = 'rgba(235, 110, 82, 0.16)';
      ctx.fill();
      ctx.strokeStyle = '#f07154';
      ctx.lineWidth = 2.6;
      ctx.stroke();
    } else if (station.platedDish) {
      drawRoundedRect(ctx, sx - 2, sy - 2, station.width + 4, station.height + 4, 11);
      ctx.strokeStyle = '#4ade80';
      ctx.lineWidth = 2.4;
      ctx.stroke();
    } else if (canServeHere) {
      drawRoundedRect(ctx, sx - 2, sy - 2, station.width + 4, station.height + 4, 11);
      ctx.strokeStyle = '#4ade80';
      ctx.lineWidth = 2.4;
      ctx.stroke();
    }

    if (isHighlighted && !(station.chilledTimer > 0)) {
      const zone = getStationInteractionZone(station);
      if (zone) {
        drawRoundedRect(ctx, zone.x, zone.y, zone.width, zone.height, 14);
        ctx.fillStyle = canServeHere
          ? 'rgba(74, 222, 128, 0.16)'
          : 'rgba(250, 204, 21, 0.14)';
        ctx.fill();
        ctx.setLineDash([6, 4]);
        ctx.strokeStyle = canServeHere
          ? 'rgba(74, 222, 128, 0.85)'
          : 'rgba(250, 204, 21, 0.85)';
        ctx.lineWidth = 1.6;
        ctx.stroke();
        ctx.setLineDash([]);
      }

      drawRoundedRect(ctx, sx - 3, sy - 3, station.width + 6, station.height + 6, 11);
      ctx.strokeStyle = canServeHere ? '#4ade80' : '#facc15';
      ctx.lineWidth = 2.8;
      ctx.stroke();

      const promptText = canServeHere
        ? 'Serve! [E]'
        : station.platedDish
          ? 'Take Dish [E]'
          : station.matchedRecipeId
            ? 'Plate! [E]'
            : 'Space / E';
      const pillW = Math.max(68, promptText.length * 6.5 + 14);
      const isGreenPrompt = canServeHere || station.matchedRecipeId || station.platedDish;

      drawRoundedRect(ctx, cx - pillW * 0.5, sy - 21, pillW, 16, 6);
      ctx.fillStyle = 'rgba(23, 20, 9, 0.94)';
      ctx.fill();
      ctx.strokeStyle = isGreenPrompt ? '#4ade80' : '#facc15';
      ctx.lineWidth = 1.3;
      ctx.stroke();

      ctx.fillStyle = isGreenPrompt ? '#86efac' : '#fef08a';
      ctx.font = 'bold 9.5px "Segoe UI", system-ui, sans-serif';
      ctx.textAlign = 'center';
      ctx.fillText(promptText, cx, sy - 10);
    }

    // Crisp high-contrast modern pill label on every station
    ctx.globalAlpha = 1;
    const labelW = Math.min(station.width - 8, Math.max(54, labelText.length * 6.4 + 14));
    drawRoundedRect(ctx, cx - labelW * 0.5, sy + station.height - 15, labelW, 14, 5);
    ctx.fillStyle = 'rgba(23, 20, 9, 0.92)';
    ctx.fill();

    ctx.fillStyle = '#fefce8';
    ctx.font = 'bold 10.5px "Segoe UI", system-ui, sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText(labelText, cx, sy + station.height - 4.5);
    ctx.restore();
  }

  function drawWindArrow(ctx, x, y, dx, dy, size = 8) {
    const px = -dy;
    const py = dx;
    ctx.beginPath();
    ctx.moveTo(x - dx * size + px * size * 0.75, y - dy * size + py * size * 0.75);
    ctx.lineTo(x + dx * size, y + dy * size);
    ctx.lineTo(x - dx * size - px * size * 0.75, y - dy * size - py * size * 0.75);
    ctx.stroke();
  }

  function renderHazardsAndTelegraphs(hazards = [], elapsed = 0) {
    for (const hazard of hazards) {
      if (!hazard || hazard.phase === HAZARD_PHASES.IDLE) {
        continue;
      }

      ctx.save();
      const pulse = 0.65 + 0.35 * Math.sin(elapsed * 12);
      const isCorridor =
        hazard.shape === 'CORRIDOR' || hazard.type === HAZARD_TYPES.GUST_DRAFT;
      const isTile = !isCorridor && hazard.shape === 'TILE';
      const isRectShape = isCorridor || isTile || typeof hazard.radius !== 'number';
      const remainingText = `${Math.max(0, hazard.remaining ?? hazard.phaseTimer ?? 0).toFixed(1)}s`;
      const cx = isRectShape ? hazard.cx ?? hazard.x + hazard.width * 0.5 : hazard.x;
      const cy = isRectShape ? hazard.cy ?? hazard.y + hazard.height * 0.5 : hazard.y;

      const isFrost = hazard.type === HAZARD_TYPES.SLIPPERY_FROST;
      const isSteam = hazard.type === HAZARD_TYPES.STEAM_VENT;
      const isGust = hazard.type === HAZARD_TYPES.GUST_DRAFT;

      if (hazard.phase === HAZARD_PHASES.TELEGRAPH) {
        const warnFill = isFrost
          ? `rgba(116, 214, 250, ${0.14 + 0.12 * pulse})`
          : isGust
            ? `rgba(143, 210, 245, ${0.14 + 0.12 * pulse})`
            : `rgba(245, 194, 75, ${0.18 + 0.14 * pulse})`;
        const warnStroke = isFrost ? '#8ae6ff' : isGust ? '#9ce0ff' : '#ffd24c';

        if (isCorridor) {
          if (hazard.isMoving) {
            ctx.strokeStyle = 'rgba(156, 224, 255, 0.45)';
            ctx.lineWidth = 2;
            ctx.setLineDash([5, 5]);
            ctx.beginPath();
            ctx.moveTo(hazard.startCx, hazard.startCy);
            ctx.lineTo(hazard.endCx, hazard.endCy);
            ctx.stroke();
            ctx.setLineDash([]);

            ctx.fillStyle = 'rgba(156, 224, 255, 0.55)';
            ctx.beginPath();
            ctx.arc(hazard.endCx, hazard.endCy, 7, 0, Math.PI * 2);
            ctx.fill();
          }

          drawRoundedRect(ctx, hazard.x, hazard.y, hazard.width, hazard.height, 14);
          ctx.fillStyle = warnFill;
          ctx.fill();
          ctx.setLineDash([8, 6]);
          ctx.strokeStyle = warnStroke;
          ctx.lineWidth = 2.4;
          ctx.stroke();
          ctx.setLineDash([]);

          // Preview wind direction chevrons scaled inside corridor bounds
          const chevronSpreadX = hazard.pushY ? Math.min(16, hazard.width * 0.22) : Math.min(46, hazard.width * 0.24);
          const chevronSpreadY = hazard.pushX ? Math.min(14, hazard.height * 0.2) : Math.min(36, hazard.height * 0.22);
          ctx.strokeStyle = warnStroke;
          ctx.lineWidth = 2.2;
          for (let i = -1; i <= 1; i += 1) {
            drawWindArrow(
              ctx,
              cx + (hazard.pushX || 0) * i * chevronSpreadX + (hazard.pushY ? i * chevronSpreadX : 0),
              cy + (hazard.pushY || 0) * i * chevronSpreadY + (hazard.pushX ? i * chevronSpreadY : 0),
              hazard.pushX || 1,
              hazard.pushY || 0,
              7
            );
          }
        } else if (isTile) {
          drawRoundedRect(ctx, hazard.x, hazard.y, hazard.width, hazard.height, 12);
          ctx.fillStyle = warnFill;
          ctx.fill();
          ctx.setLineDash([7, 5]);
          ctx.strokeStyle = '#ffbf47';
          ctx.lineWidth = 2.6;
          ctx.stroke();
          ctx.setLineDash([]);

          // Rising hot-stone charge core inside the floor tile
          const chargeScale = 0.25 + 0.72 * (hazard.progress || 0);
          const cw = hazard.width * chargeScale;
          const ch = hazard.height * chargeScale;
          drawRoundedRect(ctx, cx - cw * 0.5, cy - ch * 0.5, cw, ch, 8);
          ctx.fillStyle = 'rgba(255, 150, 56, 0.26)';
          ctx.fill();
        } else {
          // Dashed warning perimeter + rising inner telegraph + shrinking countdown arc
          ctx.fillStyle = warnFill;
          ctx.strokeStyle = warnStroke;
          ctx.lineWidth = 2.5;
          ctx.setLineDash([6, 5]);
          ctx.beginPath();
          ctx.arc(cx, cy, hazard.radius, 0, Math.PI * 2);
          ctx.fill();
          ctx.stroke();
          ctx.setLineDash([]);

          const fillRadius = Math.max(6, hazard.radius * (0.22 + 0.78 * (hazard.progress || 0)));
          ctx.fillStyle = isFrost
            ? 'rgba(130, 224, 255, 0.22)'
            : 'rgba(255, 206, 84, 0.22)';
          ctx.beginPath();
          ctx.arc(cx, cy, fillRadius, 0, Math.PI * 2);
          ctx.fill();

          const countdownRatio = Math.max(0.05, 1 - (hazard.progress || 0));
          ctx.strokeStyle = '#ffffff';
          ctx.lineWidth = 3;
          ctx.beginPath();
          ctx.arc(
            cx,
            cy,
            hazard.radius + 4,
            -Math.PI * 0.5,
            -Math.PI * 0.5 + Math.PI * 2 * countdownRatio
          );
          ctx.stroke();
        }

        // Countdown label badge
        const warnTitle = isGust
          ? `${hazard.isMoving ? 'SWEEP' : 'GUST'} ${remainingText}`
          : isTile
            ? `STONE ${remainingText}`
            : isFrost
              ? `CHILL ${remainingText}`
              : isSteam
                ? `STEAM ${remainingText}`
                : `FLARE ${remainingText}`;
        drawRoundedRect(ctx, cx - 42, cy - 11, 84, 20, 6);
        ctx.fillStyle = 'rgba(20, 30, 42, 0.9)';
        ctx.fill();
        ctx.strokeStyle = warnStroke;
        ctx.lineWidth = 1.3;
        ctx.stroke();

        ctx.fillStyle = '#fff5d6';
        ctx.font = 'bold 10px "Segoe UI", system-ui, sans-serif';
        ctx.textAlign = 'center';
        ctx.fillText(warnTitle, cx, cy + 2.5);
      } else if (hazard.phase === HAZARD_PHASES.ACTIVE) {
        if (isCorridor) {
          if (hazard.isMoving) {
            ctx.strokeStyle = 'rgba(182, 238, 255, 0.34)';
            ctx.lineWidth = 2;
            ctx.setLineDash([4, 6]);
            ctx.beginPath();
            ctx.moveTo(hazard.startCx, hazard.startCy);
            ctx.lineTo(hazard.endCx, hazard.endCy);
            ctx.stroke();
            ctx.setLineDash([]);
          }

          drawRoundedRect(ctx, hazard.x, hazard.y, hazard.width, hazard.height, 14);
          ctx.fillStyle = 'rgba(155, 218, 250, 0.32)';
          ctx.fill();
          ctx.strokeStyle = '#d4f3ff';
          ctx.lineWidth = 2.8;
          ctx.stroke();

          // Animated directional mist gust streaks & chevrons fitted to corridor span
          const flowSpeed = 140;
          const axisHalf = Math.max(24, (Math.abs(hazard.pushX || 0) > 0.5 ? hazard.width : hazard.height) * 0.36);
          const streakHalf = Math.min(16, axisHalf * 0.4);
          const crossHalf = Math.max(8, (Math.abs(hazard.pushX || 0) > 0.5 ? hazard.height : hazard.width) * 0.24);
          const loopSpan = Math.max(40, axisHalf * 1.8);
          for (let i = -2; i <= 2; i += 1) {
            const laneShift = (((elapsed * flowSpeed) + (i + 2) * (loopSpan * 0.2)) % loopSpan) - loopSpan * 0.5;
            const px = cx + (hazard.pushX || 0) * laneShift + (hazard.pushY ? i * (crossHalf * 0.5) : 0);
            const py = cy + (hazard.pushY || 0) * laneShift + (hazard.pushX ? i * (crossHalf * 0.5) : 0);

            ctx.strokeStyle = 'rgba(235, 249, 255, 0.88)';
            ctx.lineWidth = 2.4;
            ctx.beginPath();
            ctx.moveTo(px - (hazard.pushX || 0) * streakHalf, py - (hazard.pushY || 0) * streakHalf);
            ctx.lineTo(px + (hazard.pushX || 0) * streakHalf, py + (hazard.pushY || 0) * streakHalf);
            ctx.stroke();

            drawWindArrow(
              ctx,
              px + (hazard.pushX || 0) * (streakHalf * 0.8),
              py + (hazard.pushY || 0) * (streakHalf * 0.8),
              hazard.pushX || 1,
              hazard.pushY || 0,
              6
            );
          }

          const gustLabel = hazard.isMoving ? `MIST WAVE ${remainingText}` : `MIST GUST ${remainingText}`;
          drawRoundedRect(ctx, cx - 44, hazard.y - 12, 88, 17, 5);
          ctx.fillStyle = 'rgba(20, 44, 62, 0.92)';
          ctx.fill();
          ctx.strokeStyle = '#9ee2ff';
          ctx.lineWidth = 1.2;
          ctx.stroke();
          ctx.fillStyle = '#e5f8ff';
          ctx.font = 'bold 9.5px "Segoe UI", system-ui, sans-serif';
          ctx.textAlign = 'center';
          ctx.fillText(gustLabel, cx, hazard.y - 1);
        } else if (isTile) {
          // Heated dark granite tile with glowing ember cracks
          drawRoundedRect(ctx, hazard.x, hazard.y, hazard.width, hazard.height, 12);
          ctx.fillStyle = 'rgba(218, 86, 38, 0.44)';
          ctx.fill();
          ctx.strokeStyle = '#ff8a42';
          ctx.lineWidth = 3;
          ctx.stroke();

          ctx.strokeStyle = '#ffd16b';
          ctx.lineWidth = 2;
          ctx.beginPath();
          ctx.moveTo(hazard.x + 14, hazard.y + 18);
          ctx.lineTo(cx, cy - 4);
          ctx.lineTo(hazard.x + hazard.width - 14, hazard.y + 24);
          ctx.moveTo(cx - 18, hazard.y + hazard.height - 14);
          ctx.lineTo(cx, cy + 4);
          ctx.lineTo(hazard.x + hazard.width - 20, hazard.y + hazard.height - 16);
          ctx.stroke();

          drawRoundedRect(ctx, cx - 44, hazard.y - 12, 88, 17, 5);
          ctx.fillStyle = 'rgba(42, 20, 14, 0.92)';
          ctx.fill();
          ctx.strokeStyle = '#ff8a42';
          ctx.lineWidth = 1.2;
          ctx.stroke();
          ctx.fillStyle = '#ffebd4';
          ctx.font = 'bold 9px "Segoe UI", system-ui, sans-serif';
          ctx.textAlign = 'center';
          ctx.fillText(`HOT STONE ${remainingText}`, cx, hazard.y - 1);
        } else {
          let fill = 'rgba(229, 98, 52, 0.42)';
          let stroke = '#ff7b47';

          if (isFrost) {
            fill = 'rgba(104, 206, 245, 0.36)';
            stroke = '#aee9ff';
          } else if (isSteam) {
            fill = 'rgba(232, 242, 250, 0.46)';
            stroke = '#ffffff';
          }

          ctx.fillStyle = fill;
          ctx.strokeStyle = stroke;
          ctx.lineWidth = 3;
          ctx.beginPath();
          ctx.arc(cx, cy, hazard.radius, 0, Math.PI * 2);
          ctx.fill();
          ctx.stroke();

          // Orbiting steam/frost/heat visual motifs
          for (let k = 0; k < 3; k += 1) {
            const ang = elapsed * (isSteam ? 3.2 : 2.4) + (k * Math.PI * 2) / 3;
            const ox = cx + Math.cos(ang) * (hazard.radius * 0.48);
            const oy = cy + Math.sin(ang) * (hazard.radius * 0.48);
            ctx.fillStyle = isFrost
              ? 'rgba(218, 248, 255, 0.72)'
              : isSteam
                ? 'rgba(255, 255, 255, 0.78)'
                : 'rgba(255, 198, 108, 0.72)';
            ctx.beginPath();
            ctx.arc(ox, oy, 9 + 2 * Math.sin(elapsed * 8 + k), 0, Math.PI * 2);
            ctx.fill();
          }

          const activeLabel = isFrost
            ? `FROST ${remainingText}`
            : isSteam
              ? `SLOW ${remainingText}`
              : `HEAT ${remainingText}`;
          drawRoundedRect(ctx, cx - 36, cy - hazard.radius - 13, 72, 16, 5);
          ctx.fillStyle = 'rgba(22, 30, 40, 0.9)';
          ctx.fill();
          ctx.strokeStyle = stroke;
          ctx.lineWidth = 1.2;
          ctx.stroke();
          ctx.fillStyle = '#fff9ee';
          ctx.font = 'bold 9px "Segoe UI", system-ui, sans-serif';
          ctx.textAlign = 'center';
          ctx.fillText(activeLabel, cx, cy - hazard.radius - 2);
        }
      } else if (hazard.phase === HAZARD_PHASES.COOLDOWN) {
        const fade = Math.max(0.12, 1 - (hazard.progress || 0));
        ctx.globalAlpha = 0.52 * fade;
        ctx.setLineDash([4, 6]);
        ctx.strokeStyle = isFrost || isGust ? '#9bd8f5' : '#f2b885';
        ctx.lineWidth = 1.8;

        if (isRectShape) {
          drawRoundedRect(ctx, hazard.x + 4, hazard.y + 4, Math.max(12, hazard.width - 8), Math.max(12, hazard.height - 8), 12);
          ctx.stroke();
        } else {
          ctx.beginPath();
          ctx.arc(cx, cy, Math.max(12, hazard.radius * (0.94 - 0.14 * (hazard.progress || 0))), 0, Math.PI * 2);
          ctx.stroke();
        }
        ctx.setLineDash([]);

        ctx.fillStyle = '#dcecf7';
        ctx.font = 'bold 9px "Segoe UI", system-ui, sans-serif';
        ctx.textAlign = 'center';
        ctx.fillText(`COOLING ${remainingText}`, cx, cy + 3);
      }

      ctx.restore();
    }
  }

  function renderMoveTargetIndicator(player, elapsed) {
    if (!player?.moveTarget) return;
    const waypoints = [player.moveTarget];
    if (Array.isArray(player.pathQueue) && player.pathQueue.length > 0) {
      for (const wp of player.pathQueue) {
        if (wp) waypoints.push(wp);
      }
    }
    const finalPt = waypoints[waypoints.length - 1];
    const pulse = 1 + 0.14 * Math.sin(elapsed * 8);

    ctx.save();
    // Draw obstacle-free A* navigation trail in sunlit golden-yellow
    const startX = player.x + player.width * 0.5;
    const startY = player.y + player.height * 0.5;
    ctx.strokeStyle = 'rgba(202, 138, 4, 0.85)';
    ctx.lineWidth = 2.6;
    ctx.setLineDash([6, 5]);
    ctx.beginPath();
    ctx.moveTo(startX, startY);
    for (const wp of waypoints) {
      ctx.lineTo(wp.x, wp.y);
    }
    ctx.stroke();

    // Turning breadcrumb nodes
    ctx.setLineDash([]);
    if (waypoints.length > 1) {
      ctx.fillStyle = '#22c55e';
      for (let i = 0; i < waypoints.length - 1; i += 1) {
        ctx.beginPath();
        ctx.arc(waypoints[i].x, waypoints[i].y, 3.8, 0, Math.PI * 2);
        ctx.fill();
      }
    }

    // Modern golden destination halo
    ctx.strokeStyle = '#ca8a04';
    ctx.lineWidth = 2.4;
    ctx.setLineDash([5, 4]);
    ctx.beginPath();
    ctx.arc(finalPt.x, finalPt.y, 13 * pulse, 0, Math.PI * 2);
    ctx.stroke();

    ctx.fillStyle = 'rgba(250, 204, 21, 0.45)';
    ctx.beginPath();
    ctx.arc(finalPt.x, finalPt.y, 5.5, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
  }

  function renderPlayerChef(player, elapsed, chefTitle = '') {
    if (!player) return;
    const cx = player.x + player.width * 0.5;
    const isMoving = Math.abs(player.vx) > 2 || Math.abs(player.vy) > 2;
    const stride = isMoving ? Math.sin(player.walkCycle || elapsed * 14) : 0;
    const bob = isMoving ? Math.abs(stride) * -2.6 : 0;
    const fx = player.facingX ?? 0;
    const fy = player.facingY ?? 1;

    ctx.save();
    // Slow / chill status halo beneath the chef
    if (player.slowTimer > 0) {
      ctx.strokeStyle = '#7ee4ff';
      ctx.lineWidth = 2.4;
      ctx.setLineDash([5, 4]);
      ctx.beginPath();
      ctx.ellipse(cx, player.y + player.height - 2, 22, 9, 0, 0, Math.PI * 2);
      ctx.stroke();
      ctx.setLineDash([]);
    }

    // Drop shadow
    ctx.fillStyle = 'rgba(20, 16, 4, 0.34)';
    ctx.beginPath();
    ctx.ellipse(cx, player.y + player.height - 2, 18, 7, 0, 0, Math.PI * 2);
    ctx.fill();

    // Animated stepping shoes
    ctx.fillStyle = '#171409';
    ctx.beginPath();
    ctx.ellipse(cx - 7, player.y + player.height - 3 + stride * 3, 5, 3.2, 0, 0, Math.PI * 2);
    ctx.ellipse(cx + 7, player.y + player.height - 3 - stride * 3, 5, 3.2, 0, 0, Math.PI * 2);
    ctx.fill();

    // Crisp modern chef jacket
    drawRoundedRect(ctx, player.x + 6, player.y + 12 + bob, player.width - 12, player.height - 15, 10);
    ctx.fillStyle =
      player.stunTimer > 0
        ? '#f87171'
        : player.slowTimer > 0
          ? '#bae6fd'
          : '#ffffff';
    ctx.fill();
    ctx.strokeStyle = '#171409';
    ctx.lineWidth = 2;
    ctx.stroke();

    // Golden-yellow modern chef apron
    drawRoundedRect(ctx, player.x + 11, player.y + 22 + bob, player.width - 22, 15, 4);
    ctx.fillStyle = '#eab308';
    ctx.fill();

    // Chef head & directional gaze
    const headY = player.y + 13 + bob;
    ctx.fillStyle = '#f3c6a0';
    ctx.beginPath();
    ctx.arc(cx, headY, 11, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = '#3f3618';
    ctx.lineWidth = 1.4;
    ctx.stroke();

    if (fy > -0.45) {
      const lookX = fx * 3;
      const lookY = Math.max(-1.5, fy * 2);
      ctx.fillStyle = '#171409';
      ctx.beginPath();
      ctx.arc(cx - 3.6 + lookX, headY + lookY, 1.5, 0, Math.PI * 2);
      ctx.arc(cx + 3.6 + lookX, headY + lookY, 1.5, 0, Math.PI * 2);
      ctx.fill();
    }

    // Chef Toque Hat
    drawRoundedRect(ctx, cx - 10, player.y - 6 + bob, 20, 12, 5);
    ctx.fillStyle = '#ffffff';
    ctx.fill();
    ctx.strokeStyle = '#ca8a04';
    ctx.lineWidth = 1.5;
    ctx.stroke();

    // Held ingredient tray (supports 1 to 3 ingredients!) or banana-leaf plated dish
    const holdX = cx + fx * 18;
    const holdY = player.y + 22 + bob + fy * 14;
    const held = getHeldIngredients(player);
    if (!player.heldDish && held.length > 0) {
      if (held.length === 1) {
        const ing = getIngredientById(held[0]);
        ctx.fillStyle = ing ? ing.color : '#facc15';
        ctx.beginPath();
        ctx.arc(holdX, holdY, 9, 0, Math.PI * 2);
        ctx.fill();
        ctx.strokeStyle = '#171409';
        ctx.lineWidth = 2;
        ctx.stroke();

        if (ing) {
          drawRoundedRect(ctx, holdX - 24, holdY + 9, 48, 12, 4);
          ctx.fillStyle = 'rgba(23, 20, 9, 0.88)';
          ctx.fill();
          ctx.fillStyle = '#fef08a';
          ctx.font = 'bold 9px "Segoe UI", system-ui, sans-serif';
          ctx.textAlign = 'center';
          ctx.fillText(ing.shortLabel, holdX, holdY + 18);
        }
      } else {
        const spacing = 14;
        const trayW = held.length * spacing + 12;
        drawRoundedRect(ctx, holdX - trayW * 0.5, holdY - 10, trayW, 20, 9);
        ctx.fillStyle = 'rgba(23, 20, 9, 0.94)';
        ctx.fill();
        ctx.strokeStyle = '#facc15';
        ctx.lineWidth = 1.5;
        ctx.stroke();

        const startOx = holdX - ((held.length - 1) * spacing) * 0.5;
        held.forEach((ingId, idx) => {
          const ing = getIngredientById(ingId);
          ctx.fillStyle = ing ? ing.color : '#facc15';
          ctx.beginPath();
          ctx.arc(startOx + idx * spacing, holdY, 6.2, 0, Math.PI * 2);
          ctx.fill();
          ctx.strokeStyle = '#fef9c3';
          ctx.lineWidth = 1.2;
          ctx.stroke();
        });

        const comboLabel = held
          .map((id) => getIngredientById(id)?.shortLabel || id)
          .join('+');
        const pillComboW = Math.max(48, comboLabel.length * 5.2 + 12);
        drawRoundedRect(ctx, holdX - pillComboW * 0.5, holdY + 10, pillComboW, 12, 4);
        ctx.fillStyle = 'rgba(23, 20, 9, 0.9)';
        ctx.fill();
        ctx.fillStyle = '#fef08a';
        ctx.font = 'bold 8.5px "Segoe UI", system-ui, sans-serif';
        ctx.textAlign = 'center';
        ctx.fillText(comboLabel, holdX, holdY + 19);
      }
    } else if (player.heldDish) {
      drawBananaLeafDish(player.heldDish.recipeId, holdX, holdY, 0.78);
      drawRisingDishSteam(holdX, holdY - 6, elapsed, 0.78);
      const heldRecipe = getRecipeById(player.heldDish.recipeId);
      if (heldRecipe) {
        ctx.fillStyle = '#171409';
        const dW = Math.max(58, heldRecipe.name.length * 5.4 + 12);
        drawRoundedRect(ctx, holdX - dW * 0.5, holdY + 9, dW, 13, 4);
        ctx.fill();
        ctx.fillStyle = '#86efac';
        ctx.font = 'bold 9px "Segoe UI", system-ui, sans-serif';
        ctx.textAlign = 'center';
        ctx.fillText(heldRecipe.name, holdX, holdY + 18.5);
      }
    }

    // Overhead Chef [Name] designation nameplate
    const tagLabel = chefTitle || player.designation || 'Chef Guest';
    const isMaster = tagLabel.startsWith('Master Mountain Chef');
    const pillW = Math.max(70, Math.min(220, tagLabel.length * 6.5 + 20));
    drawRoundedRect(ctx, cx - pillW * 0.5, player.y - 27 + bob, pillW, 17, 7);
    ctx.fillStyle = isMaster ? 'rgba(42, 32, 6, 0.96)' : 'rgba(23, 20, 9, 0.92)';
    ctx.fill();
    ctx.strokeStyle = isMaster ? '#fef08a' : '#facc15';
    ctx.lineWidth = isMaster ? 1.8 : 1.3;
    ctx.stroke();

    ctx.fillStyle = isMaster ? '#fef08a' : '#fef9c3';
    ctx.font = 'bold 10px "Segoe UI", system-ui, sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText(tagLabel, cx, player.y - 15 + bob);

    ctx.restore();
  }

  const GUEST_COAT_COLORS = ['#3c6e8f', '#4e784a', '#6c4c7e', '#8d4c3c'];
  const GUEST_BEANIE_COLORS = ['#d96b38', '#e3aa38', '#56aed4', '#c94c63'];

  function renderCustomers(customers = [], elapsed = 0) {
    for (const customer of customers) {
      const slot = customer.slotIndex ?? 0;
      const ratio = customer.maxPatience > 0
        ? Math.max(0, Math.min(1, customer.patience / customer.maxPatience))
        : 1;
      const isUrgent = customer.state === 'WAITING' && ratio < 0.25;
      const urgentShake = isUrgent ? Math.sin(elapsed * 26) * 2.2 : 0;
      const bob = Math.sin(elapsed * 2.5 + (customer.bobOffset || 0)) * 2;
      const cx = customer.x + customer.width * 0.5 + urgentShake;
      const cy = customer.y + customer.height * 0.5 + bob;

      ctx.save();
      if (customer.state === 'LEAVING') {
        ctx.globalAlpha = Math.max(0.15, Math.min(1, customer.leaveTimer || 0.5));
      }

      // Guest coat
      drawRoundedRect(ctx, customer.x + 4 + urgentShake, customer.y + 18 + bob, customer.width - 8, 28, 8);
      ctx.fillStyle = GUEST_COAT_COLORS[slot % GUEST_COAT_COLORS.length];
      ctx.fill();
      ctx.strokeStyle = '#dce8f2';
      ctx.lineWidth = 1.5;
      ctx.stroke();

      // Head
      ctx.fillStyle = '#f2c8a8';
      ctx.beginPath();
      ctx.arc(cx, cy - 12, 11, 0, Math.PI * 2);
      ctx.fill();

      // Ski beanie
      ctx.fillStyle = GUEST_BEANIE_COLORS[slot % GUEST_BEANIE_COLORS.length];
      ctx.beginPath();
      ctx.arc(cx, cy - 16, 11, Math.PI, 0);
      ctx.fill();

      // Visual Order Bubble (target dish icon + name + required ingredient icons + patience bar)
      const recipe = getRecipeById(customer.recipeId);
      if (customer.state === 'LEAVING') {
        drawRoundedRect(ctx, cx - 36, customer.y - 46 + bob, 72, 22, 7);
        ctx.fillStyle = 'rgba(74, 24, 24, 0.94)';
        ctx.fill();
        ctx.strokeStyle = '#ef6969';
        ctx.lineWidth = 1.5;
        ctx.stroke();

        ctx.fillStyle = '#ffd6d6';
        ctx.font = 'bold 10px "Segoe UI", system-ui, sans-serif';
        ctx.textAlign = 'center';
        ctx.fillText('Left!', cx, customer.y - 31 + bob);
      } else if (recipe) {
        const bubbleW = 144;
        const bubbleH = 66;
        const bubbleX = cx - bubbleW * 0.5;
        const bubbleY = Math.max(12, customer.y - 96 + bob);
        const borderCol = ratio < 0.25 ? '#df4747' : ratio < 0.55 ? '#e59d24' : '#d49b4b';

        // Speech bubble card
        drawRoundedRect(ctx, bubbleX, bubbleY, bubbleW, bubbleH, 9);
        ctx.fillStyle = 'rgba(253, 248, 238, 0.97)';
        ctx.fill();
        ctx.strokeStyle = borderCol;
        ctx.lineWidth = isUrgent ? 2.4 : 1.7;
        ctx.stroke();

        // Pointer triangle down toward guest
        ctx.fillStyle = 'rgba(253, 248, 238, 0.97)';
        ctx.beginPath();
        ctx.moveTo(cx - 6, bubbleY + bubbleH - 1);
        ctx.lineTo(cx + 6, bubbleY + bubbleH - 1);
        ctx.lineTo(cx, bubbleY + bubbleH + 7);
        ctx.closePath();
        ctx.fill();

        // Target banana-leaf dish mini icon + dish name
        drawBananaLeafDish(recipe.id, bubbleX + 20, bubbleY + 15, 0.45);
        ctx.fillStyle = '#2a1c12';
        ctx.font = 'bold 9.5px "Segoe UI", system-ui, sans-serif';
        ctx.textAlign = 'left';
        ctx.fillText(recipe.name, bubbleX + 38, bubbleY + 18);

        // Required ingredient icons row
        const ingList = recipe.ingredients || [];
        const spacing = ingList.length >= 3 ? 42 : 52;
        const startIx = cx - ((ingList.length - 1) * spacing) * 0.5;
        const ingY = bubbleY + 35;

        ingList.forEach((ingId, idx) => {
          const ing = getIngredientById(ingId);
          const ix = startIx + idx * spacing;

          if (idx > 0) {
            ctx.fillStyle = '#8b6a4e';
            ctx.font = 'bold 9px "Segoe UI", system-ui, sans-serif';
            ctx.textAlign = 'center';
            ctx.fillText('+', ix - spacing * 0.5, ingY + 3);
          }

          ctx.fillStyle = ing ? ing.color : '#e2d2b5';
          ctx.beginPath();
          ctx.arc(ix, ingY, 7, 0, Math.PI * 2);
          ctx.fill();
          ctx.strokeStyle = '#5c3c24';
          ctx.lineWidth = 1.2;
          ctx.stroke();

          if (ing?.accent) {
            ctx.fillStyle = ing.accent;
            ctx.beginPath();
            ctx.arc(ix - 2, ingY - 2, 2, 0, Math.PI * 2);
            ctx.fill();
          }

          ctx.fillStyle = '#4f3522';
          ctx.font = 'bold 8px "Segoe UI", system-ui, sans-serif';
          ctx.textAlign = 'center';
          ctx.fillText(ing ? ing.shortLabel : ingId, ix, ingY + 14);
        });

        // Customer Patience indicator bar inside bottom of order bubble
        const barX = bubbleX + 8;
        const barY = bubbleY + bubbleH - 9;
        const barW = bubbleW - 16;
        const barH = 5;
        drawRoundedRect(ctx, barX, barY, barW, barH, 2.5);
        ctx.fillStyle = '#dccbb2';
        ctx.fill();

        if (ratio > 0) {
          const fillW = Math.max(4, barW * ratio);
          drawRoundedRect(ctx, barX, barY, fillW, barH, 2.5);
          ctx.fillStyle = ratio > 0.55 ? '#3ab06d' : ratio > 0.25 ? '#e59d24' : '#df4747';
          ctx.fill();
        }
      }

      ctx.restore();
    }
  }

  function renderLevelTimerBanner(state, elapsed = 0) {
    const x = 38;
    const y = 20;
    const w = 224;
    const h = 66;
    const safeSec = Math.max(0, Math.ceil(state.timer || 0));
    const mins = Math.floor(safeSec / 60);
    const secs = safeSec % 60;
    const formatted = `${String(mins).padStart(2, '0')}:${String(secs).padStart(2, '0')}`;
    const maxTimer = Math.max(1, state.maxTimer || 90);
    const ratio = Math.max(0, Math.min(1, (state.timer || 0) / maxTimer));
    const isUrgent = state.gamePhase === 'PLAYING' && (state.timer || 0) > 0 && (state.timer || 0) < 10;
    const urgentAlpha = isUrgent ? (0.55 + 0.45 * Math.sin(elapsed * 8)) : 1;

    ctx.save();
    drawRoundedRect(ctx, x, y, w, h, 11);
    ctx.fillStyle = isUrgent ? 'rgba(66, 22, 22, 0.92)' : 'rgba(20, 31, 44, 0.9)';
    ctx.fill();
    ctx.strokeStyle = isUrgent ? `rgba(242, 92, 92, ${urgentAlpha})` : '#d49b4b';
    ctx.lineWidth = isUrgent ? 2.4 : 1.8;
    ctx.stroke();

    ctx.fillStyle = '#f5c26b';
    ctx.font = 'bold 10px "Segoe UI", system-ui, sans-serif';
    ctx.textAlign = 'left';
    ctx.fillText(`SHIFT ${state.currentLevel || 1} CLOCK`, x + 12, y + 18);

    ctx.fillStyle = isUrgent ? '#ffd1d1' : '#fffaf0';
    ctx.font = 'bold 24px "Cascadia Mono", Consolas, monospace';
    ctx.fillText(formatted, x + 12, y + 45);

    // Orders progress pill on the right of the timer plaque
    drawRoundedRect(ctx, x + 118, y + 14, 94, 32, 7);
    ctx.fillStyle = 'rgba(255, 255, 255, 0.08)';
    ctx.fill();
    ctx.strokeStyle = 'rgba(212, 155, 75, 0.45)';
    ctx.lineWidth = 1;
    ctx.stroke();

    ctx.fillStyle = '#a9bfd4';
    ctx.font = 'bold 9px "Segoe UI", system-ui, sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText('ORDERS', x + 165, y + 26);

    ctx.fillStyle = '#f8ead6';
    ctx.font = 'bold 13px "Segoe UI", system-ui, sans-serif';
    ctx.fillText(`${state.ordersServed || 0} / ${state.ordersTarget || 4}`, x + 165, y + 41);

    // Bottom countdown progress track
    const barX = x + 12;
    const barY = y + h - 10;
    const barW = w - 24;
    drawRoundedRect(ctx, barX, barY, barW, 5, 2.5);
    ctx.fillStyle = 'rgba(255, 255, 255, 0.14)';
    ctx.fill();

    if (ratio > 0) {
      drawRoundedRect(ctx, barX, barY, Math.max(4, barW * ratio), 5, 2.5);
      ctx.fillStyle = isUrgent ? '#ef5d5d' : ratio > 0.35 ? '#48b878' : '#e59d24';
      ctx.fill();
    }

    // Active Combo multiplier pill tucked neatly below the timer plaque
    if ((state.combo || 1) >= 2) {
      drawRoundedRect(ctx, x, y + h + 6, 98, 22, 7);
      ctx.fillStyle = 'rgba(84, 52, 16, 0.94)';
      ctx.fill();
      ctx.strokeStyle = '#f5c26b';
      ctx.lineWidth = 1.5;
      ctx.stroke();

      ctx.fillStyle = '#ffe594';
      ctx.font = 'bold 11px "Segoe UI", system-ui, sans-serif';
      ctx.textAlign = 'center';
      ctx.fillText(`COMBO x${state.combo}`, x + 49, y + h + 21);
    }

    ctx.restore();
  }

  function renderHeadChefBadge(headChefState) {
    if (!headChefState) return;
    const bob = Math.sin(headChefState.bobPhase || 0) * 2.4;
    renderHeadChefSprite(ctx, headChefState, { x: 60, y: 656 + bob });
  }

  function drawSparkleShape(x, y, r) {
    const inner = r * 0.34;
    ctx.beginPath();
    ctx.moveTo(x, y - r);
    ctx.lineTo(x + inner, y - inner);
    ctx.lineTo(x + r, y);
    ctx.lineTo(x + inner, y + inner);
    ctx.lineTo(x, y + r);
    ctx.lineTo(x - inner, y + inner);
    ctx.lineTo(x - r, y);
    ctx.lineTo(x - inner, y - inner);
    ctx.closePath();
    ctx.fill();
  }

  function drawStarShape(x, y, outerR) {
    const innerR = outerR * 0.45;
    ctx.beginPath();
    for (let i = 0; i < 10; i += 1) {
      const ang = -Math.PI * 0.5 + (i * Math.PI) / 5;
      const rad = i % 2 === 0 ? outerR : innerR;
      const px = x + Math.cos(ang) * rad;
      const py = y + Math.sin(ang) * rad;
      if (i === 0) ctx.moveTo(px, py);
      else ctx.lineTo(px, py);
    }
    ctx.closePath();
    ctx.fill();
  }

  function drawHeartShape(x, y, r) {
    ctx.beginPath();
    ctx.moveTo(x, y + r * 0.55);
    ctx.quadraticCurveTo(x - r * 1.15, y - r * 0.1, x - r * 0.55, y - r * 0.72);
    ctx.quadraticCurveTo(x - r * 0.05, y - r * 1.05, x, y - r * 0.35);
    ctx.quadraticCurveTo(x + r * 0.05, y - r * 1.05, x + r * 0.55, y - r * 0.72);
    ctx.quadraticCurveTo(x + r * 1.15, y - r * 0.1, x, y + r * 0.55);
    ctx.closePath();
    ctx.fill();
  }

  function renderFXLayer(state) {
    // Render sparkle bursts, customer satisfaction hearts/stars, and ember/mist particles
    if (Array.isArray(state.fxParticles) && state.fxParticles.length > 0) {
      ctx.save();
      for (const p of state.fxParticles) {
        const alpha = Math.max(0, Math.min(1, p.life / (p.maxLife || 0.6)));
        const r = p.radius || 3.5;
        ctx.globalAlpha = alpha;
        ctx.fillStyle = p.color || '#ffd56b';

        if (p.shape === 'sparkle') {
          drawSparkleShape(p.x, p.y, r * 1.35);
        } else if (p.shape === 'star') {
          drawStarShape(p.x, p.y, r * 1.25);
        } else if (p.shape === 'heart') {
          drawHeartShape(p.x, p.y, r);
        } else {
          ctx.beginPath();
          ctx.arc(p.x, p.y, r, 0, Math.PI * 2);
          ctx.fill();
        }
      }
      ctx.restore();
    }

    // Render gentle rising floating feedback callouts
    if (Array.isArray(state.floatingTexts) && state.floatingTexts.length > 0) {
      ctx.save();
      ctx.font = 'bold 12px "Segoe UI", system-ui, sans-serif';
      ctx.textAlign = 'center';
      for (const ft of state.floatingTexts) {
        const alpha = Math.max(0, Math.min(1, ft.life / (ft.maxLife || 1.2)));
        const textW = Math.max(70, ft.text.length * 6.8 + 18);
        ctx.globalAlpha = alpha;
        drawRoundedRect(ctx, ft.x - textW * 0.5, ft.y - 14, textW, 22, 8);
        ctx.fillStyle = ft.bgColor || 'rgba(20, 30, 42, 0.9)';
        ctx.fill();
        ctx.strokeStyle = ft.borderColor || '#d49b4b';
        ctx.lineWidth = 1.4;
        ctx.stroke();

        ctx.fillStyle = ft.color || '#fff8ea';
        ctx.fillText(ft.text, ft.x, ft.y + 1);
      }
      ctx.restore();
    }

    if (state.gamePhase === 'PAUSED') {
      ctx.save();
      ctx.fillStyle = 'rgba(10, 17, 26, 0.55)';
      ctx.fillRect(0, 0, width, height);
      drawRoundedRect(ctx, width * 0.5 - 150, height * 0.5 - 48, 300, 96, 14);
      ctx.fillStyle = 'rgba(34, 24, 19, 0.96)';
      ctx.fill();
      ctx.strokeStyle = '#d49b4b';
      ctx.lineWidth = 2;
      ctx.stroke();

      ctx.fillStyle = '#f8ead6';
      ctx.font = 'bold 24px "Segoe UI", system-ui, sans-serif';
      ctx.textAlign = 'center';
      ctx.fillText('SHIFT PAUSED', width * 0.5, height * 0.5 - 4);
      ctx.fillStyle = '#a9bfd4';
      ctx.font = '13px "Segoe UI", system-ui, sans-serif';
      ctx.fillText('Press P or Pause to resume kitchen service', width * 0.5, height * 0.5 + 24);
      ctx.restore();
    }
  }

  function renderTutorialBeacon(stations = [], tutorialGuide = null, elapsed = 0) {
    if (!tutorialGuide?.targetStationId) return;
    const station = stations.find((s) => s.id === tutorialGuide.targetStationId);
    if (!station) return;

    const pulse = 0.5 + 0.5 * Math.sin(elapsed * 6.5);
    const pad = 4 + pulse * 5;
    const cx = station.x + station.width * 0.5;
    const isTopCounter = station.type === STATION_TYPES.SERVING_COUNTER;
    const bounce = Math.sin(elapsed * 7) * 4;

    ctx.save();

    // Pulsing outer glow ring around target tutorial station
    drawRoundedRect(
      ctx,
      station.x - pad,
      station.y - pad,
      station.width + pad * 2,
      station.height + pad * 2,
      13
    );
    ctx.fillStyle = `rgba(94, 227, 154, ${(0.08 + pulse * 0.12).toFixed(3)})`;
    ctx.fill();
    ctx.strokeStyle = `rgba(116, 242, 174, ${(0.6 + pulse * 0.4).toFixed(3)})`;
    ctx.lineWidth = 3;
    ctx.stroke();

    // Floating step pill + pointing triangle (placed below top counters so customer bubbles stay clear)
    const label = tutorialGuide.badgeText || 'NEXT STEP';
    const pillW = Math.max(92, label.length * 6.6 + 18);
    const pillH = 20;

    if (isTopCounter) {
      const tipY = station.y + station.height + 6 + Math.abs(bounce);
      const pillY = tipY + 10;

      ctx.fillStyle = '#74f2ae';
      ctx.beginPath();
      ctx.moveTo(cx, tipY);
      ctx.lineTo(cx - 7, tipY + 9);
      ctx.lineTo(cx + 7, tipY + 9);
      ctx.closePath();
      ctx.fill();

      drawRoundedRect(ctx, cx - pillW * 0.5, pillY, pillW, pillH, 6);
      ctx.fillStyle = 'rgba(15, 36, 28, 0.94)';
      ctx.fill();
      ctx.strokeStyle = '#74f2ae';
      ctx.lineWidth = 1.6;
      ctx.stroke();

      ctx.fillStyle = '#d9ffe8';
      ctx.font = 'bold 10px "Segoe UI", system-ui, sans-serif';
      ctx.textAlign = 'center';
      ctx.fillText(label, cx, pillY + 13.5);
    } else {
      const tipY = station.y - 23 - Math.abs(bounce);
      const pillY = tipY - pillH - 8;

      ctx.fillStyle = '#74f2ae';
      ctx.beginPath();
      ctx.moveTo(cx, tipY);
      ctx.lineTo(cx - 7, tipY - 9);
      ctx.lineTo(cx + 7, tipY - 9);
      ctx.closePath();
      ctx.fill();

      drawRoundedRect(ctx, cx - pillW * 0.5, pillY, pillW, pillH, 6);
      ctx.fillStyle = 'rgba(15, 36, 28, 0.94)';
      ctx.fill();
      ctx.strokeStyle = '#74f2ae';
      ctx.lineWidth = 1.6;
      ctx.stroke();

      ctx.fillStyle = '#d9ffe8';
      ctx.font = 'bold 10px "Segoe UI", system-ui, sans-serif';
      ctx.textAlign = 'center';
      ctx.fillText(label, cx, pillY + 13.5);
    }

    ctx.restore();
  }

  function renderScreenFlash(state) {
    if (!(state?.screenFlashTimer > 0)) return;
    const duration = Math.max(0.05, state.screenFlashDuration || 0.2);
    const ratio = Math.max(0, Math.min(1, state.screenFlashTimer / duration));
    const alpha = (state.screenFlashAlpha || 0.14) * ratio;
    if (alpha <= 0.005) return;

    ctx.save();
    if (typeof ctx.setTransform === 'function') {
      ctx.setTransform(scaleX, 0, 0, scaleY, 0, 0);
    }
    ctx.globalAlpha = alpha;
    ctx.fillStyle = state.screenFlashColor || '#ffffff';
    ctx.fillRect(0, 0, width, height);
    ctx.restore();
  }

  function renderFrame(state, context = {}) {
    const elapsed = state.elapsedTime || 0;
    const backingW = canvas.width || width;
    const backingH = canvas.height || height;

    let shakeX = 0;
    let shakeY = 0;
    if (state.screenShakeTimer > 0 && state.screenShakeMagnitude > 0) {
      const shakeDur = Math.max(0.05, state.screenShakeDuration || 0.2);
      const decay = Math.max(0, Math.min(1, state.screenShakeTimer / shakeDur));
      const amp = state.screenShakeMagnitude * decay;
      shakeX = Math.sin(elapsed * 68) * amp;
      shakeY = Math.cos(elapsed * 55) * amp * 0.75;
    }

    if (typeof ctx.setTransform === 'function') {
      ctx.setTransform(1, 0, 0, 1, 0, 0);
      ctx.clearRect(0, 0, backingW, backingH);
      ctx.setTransform(scaleX, 0, 0, scaleY, shakeX * scaleX, shakeY * scaleY);
    } else {
      ctx.clearRect(0, 0, width, height);
    }

    const levelNum = state.currentLevel || 1;
    const levelTheme = getLevelConfig(levelNum)?.levelTheme || null;

    if (ensureStaticCaches(context.floorBounds, levelNum, levelTheme)) {
      ctx.drawImage(skyCacheCanvas, 0, 0, width, height);
      renderMistLayer(elapsed);
      ctx.drawImage(arenaFloorCacheCanvas, 0, 0, width, height);
      renderKitchenArena(context.floorBounds, state.stations, context.highlightedStationId, elapsed, state, true);
    } else {
      renderMountainBackdrop(elapsed, levelTheme);
      renderMistLayer(elapsed);
      renderKitchenArena(context.floorBounds, state.stations, context.highlightedStationId, elapsed, state);
    }
    renderFloatingMistMotes(elapsed);
    renderTutorialBeacon(state.stations, context.tutorialGuide, elapsed);
    renderMoveTargetIndicator(state.player, elapsed);
    renderHazardsAndTelegraphs(state.activeHazards, elapsed);
    renderCustomers(state.activeCustomers, elapsed);
    renderLevelTimerBanner(state, elapsed);
    renderPlayerChef(state.player, elapsed, state.chefTitle);
    renderHeadChefBadge(context.headChefVisualState);
    renderFXLayer(state);
    renderScreenFlash(state);
  }

  return {
    resizeCanvas,
    screenToWorld,
    renderFrame,
    renderMountainBackdrop,
    renderMistLayer,
    renderFloatingMistMotes,
    drawRisingDishSteam,
    renderLodgeArchitecture,
    renderTimberAndStoneFloor,
    renderKitchenArena,
    renderTutorialBeacon,
    renderHazardsAndTelegraphs,
    renderPlayerChef,
    renderCustomers,
    renderLevelTimerBanner,
    renderFXLayer,
    renderScreenFlash,
  };
}

    return { createRenderer };
  })();

  const __mod_main = (() => {
/**
 * QuickChef(G0115) — Master Entry Point & Game Loop Orchestrator
 * Manages requestAnimationFrame with clamped deltaTime, input bindings,
 * HUD synchronization, and modular subsystem coordination.
 */

const { GAME_PHASES,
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
  updateBestStarsInState } = __mod_state;
const { loadProgress,
  markMasterChefEarned,
  previewChefProfile,
  recordLevelHighScore,
  recordLevelStars,
  sanitizeChefName,
  saveChefProfile,
  setMutedPreference,
  unlockLevel } = __mod_storage;
const { TOTAL_LEVELS, formatLevelStory, getLevelConfig } = __mod_level;
const { createTimeTaskSession, evaluateWordPairMatch } = __mod_tasks;
const { combineAndPlateIngredients,
  evaluateIngredientPlacement,
  evaluateMultiIngredientPlacement,
  findMatchingRecipe,
  getIngredientById,
  getRecipeById,
  getRecipesForPool,
  isOrderMatch } = __mod_recipes;
const { STATION_TYPES,
  createCustomerSpawner,
  createDefaultKitchenLayout,
  createPlatedDish,
  createPlayerChef,
  getHeldIngredients,
  updatePlayerChef } = __mod_entities;
const { computeStationApproachPoint,
  findNearestInteractable,
  findShortestPath,
  findStationAtPoint,
  withinProximityRadius } = __mod_collision;
const { HAZARD_EFFECTS, HAZARD_TYPES, createHazardEngine } = __mod_hazards;
const { computeLevel1TutorialGuide,
  createHeadChefController } = __mod_headchef;
const { createRenderer } = __mod_renderer;
const { createAudioEngine } = __mod_audio;
const { createCutscenePlayer } = __mod_cutscene;

const MAX_DELTA_SECONDS = 0.05;

function clampDeltaSeconds(nowMs, prevMs, maxDelta = MAX_DELTA_SECONDS) {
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

function bootstrap() {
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

    return { MAX_DELTA_SECONDS, clampDeltaSeconds, bootstrap };
  })();
})();
