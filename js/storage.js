/**
 * QuickChef(G0115) — Safe Persistent LocalStorage Wrapper
 * Stores and loads player name, chef designation, unlocked level progress (1-12),
 * best scores, and mute preference without ever throwing in restricted browser contexts.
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

  const rawScores = raw.highScores && typeof raw.highScores === 'object' && !Array.isArray(raw.highScores)
    ? raw.highScores
    : raw.bestScores && typeof raw.bestScores === 'object' && !Array.isArray(raw.bestScores)
      ? raw.bestScores
      : null;

  if (rawScores) {
    for (let lvl = MIN_LEVEL; lvl <= MAX_LEVEL; lvl += 1) {
      const val = Number(rawScores[lvl]);
      if (Number.isFinite(val) && val > 0) {
        safe.highScores[lvl] = Math.floor(val);
      }
    }
  }

  const rawStars = raw.bestStars && typeof raw.bestStars === 'object' && !Array.isArray(raw.bestStars)
    ? raw.bestStars
    : null;
  if (rawStars) {
    for (let lvl = MIN_LEVEL; lvl <= MAX_LEVEL; lvl += 1) {
      const starsVal = Number(rawStars[lvl]);
      if (Number.isFinite(starsVal) && starsVal > 0) {
        safe.bestStars[lvl] = Math.max(1, Math.min(3, Math.floor(starsVal)));
      }
    }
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
  const mergedScores = { ...current.highScores };
  const incomingScores = partial.highScores || partial.bestScores;
  if (incomingScores && typeof incomingScores === 'object' && !Array.isArray(incomingScores)) {
    for (let lvl = MIN_LEVEL; lvl <= MAX_LEVEL; lvl += 1) {
      if (Object.prototype.hasOwnProperty.call(incomingScores, lvl)) {
        mergedScores[lvl] = incomingScores[lvl];
      }
    }
  }

  const mergedStars = { ...current.bestStars };
  if (partial.bestStars && typeof partial.bestStars === 'object' && !Array.isArray(partial.bestStars)) {
    for (let lvl = MIN_LEVEL; lvl <= MAX_LEVEL; lvl += 1) {
      if (Object.prototype.hasOwnProperty.call(partial.bestStars, lvl)) {
        mergedStars[lvl] = partial.bestStars[lvl];
      }
    }
  }

  const next = sanitizeSaveData({
    ...current,
    ...partial,
    highScores: mergedScores,
    bestStars: mergedStars,
  });
  writeStorage(next);
  return next;
}

export function saveChefProfile(chefName, levelForTitle = null) {
  const current = loadProgress();
  const cleanName = sanitizeChefName(chefName);
  const titleLevel = levelForTitle !== null ? clampLevel(levelForTitle) : current.unlockedLevel;
  return saveProgress({
    chefName: cleanName,
    chefTitle: formatChefDesignation(cleanName, titleLevel, current.masterChefEarned),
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
