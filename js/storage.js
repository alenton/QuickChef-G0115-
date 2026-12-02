/**
 * QuickChef(G0115) — Safe Persistent LocalStorage Wrapper
 * Stores and loads per-chef progression profiles (unlocked levels 1-12,
 * high scores, stars, designations) plus audio preference cleanly across sessions.
 */

export const STORAGE_KEY = 'quickchef_g0115_progress_v1';
export const MIN_LEVEL = 1;
export const MAX_LEVEL = 12;
export const SOUS_CHEF_LEVEL_THRESHOLD = 7;
export const MASTER_CHEF_TITLE = 'Master Mountain Chef';

export const DEFAULT_SAVE_DATA = Object.freeze({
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

export function clampLevel(level) {
  const numeric = Number.parseInt(level, 10);
  if (Number.isNaN(numeric)) return MIN_LEVEL;
  return Math.max(MIN_LEVEL, Math.min(MAX_LEVEL, numeric));
}

export function sanitizeChefName(rawName) {
  if (typeof rawName !== 'string') return '';
  return rawName.replace(/\s+/g, ' ').trim().slice(0, 18);
}

export function getChefProfileKey(rawName) {
  const clean = sanitizeChefName(rawName || '');
  return (clean || 'Guest').toLowerCase();
}

/**
 * Computes the chef designation for a level:
 *  - After clearing Level 12: "Master Mountain Chef [Name]"
 *  - Levels 1..6:  "Chef [Name]"
 *  - Levels 7..12: "Sous Chef [Name]"
 */
export function formatChefDesignation(chefName, level = MIN_LEVEL, masterEarned = false) {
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

export function isStorageAvailable() {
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

export function loadProgress() {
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

export function saveProgress(partial = {}) {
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
export function previewChefProfile(chefName) {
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
export function saveChefProfile(chefName, levelForTitle = null) {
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

export function unlockLevel(levelNumber) {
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

export function markMasterChefEarned() {
  const current = loadProgress();
  return saveProgress({
    unlockedLevel: MAX_LEVEL,
    masterChefEarned: true,
    chefTitle: formatChefDesignation(current.chefName, MAX_LEVEL, true),
  });
}

export function recordLevelHighScore(levelNumber, score) {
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

export function getBestScore(levelNumber) {
  const lvl = clampLevel(levelNumber);
  const current = loadProgress();
  return current.highScores[lvl] || 0;
}

export function recordLevelStars(levelNumber, stars) {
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

export function getBestStars(levelNumber) {
  const lvl = clampLevel(levelNumber);
  const current = loadProgress();
  return current.bestStars[lvl] || 0;
}

export const recordBestScore = recordLevelHighScore;

export function setMutedPreference(muted) {
  return saveProgress({ muted: Boolean(muted) });
}

export function resetProgress() {
  const fresh = cloneDefaults();
  writeStorage(fresh);
  return fresh;
}
