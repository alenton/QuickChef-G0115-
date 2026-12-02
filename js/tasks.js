/**
 * QuickChef(G0115) — Post-Level-5 Extra Time Word-Matching Task Engine
 * Unlocks from Level 6 onward: chefs match South Indian ingredient words
 * and dish recipes under pressure to earn bonus shift seconds.
 */

export const WORD_MATCH_BANK = Object.freeze([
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
export function createTimeTaskSession(levelConfig, attemptIndex = 0) {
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

export function evaluateWordPairMatch(leftId, rightId) {
  return Boolean(leftId && rightId && leftId === rightId);
}
