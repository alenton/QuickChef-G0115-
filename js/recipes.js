/**
 * QuickChef(G0115) — South Indian Ingredient Catalog & 2-/3-Ingredient Recipe Engine
 * Handles order-independent South Indian ingredient combinations and banana-leaf dish matching.
 */

export const INGREDIENTS = Object.freeze({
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

export const RECIPES = Object.freeze([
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

export function normalizeIngredients(ingredientList = []) {
  return [...ingredientList]
    .filter((id) => typeof id === 'string' && Boolean(INGREDIENTS[id]))
    .sort()
    .join('+');
}

const SIGNATURE_MAP = new Map(
  RECIPES.map((recipe) => [normalizeIngredients(recipe.ingredients), recipe])
);

export function getIngredientById(ingredientId) {
  return INGREDIENTS[ingredientId] || null;
}

export function getRecipeById(recipeId) {
  return RECIPE_MAP.get(recipeId) || null;
}

export function getRecipesForPool(recipePool = []) {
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
export function findMatchingRecipe(ingredientList = [], allowedRecipeIds = null) {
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
export function getPotentialRecipes(currentIngredients = [], allowedRecipeIds = null) {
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
export function evaluateIngredientPlacement(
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
export function evaluateMultiIngredientPlacement(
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
export function combineAndPlateIngredients(currentIngredients = [], allowedRecipeIds = null) {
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
export function canAddIngredient(currentIngredients = [], nextIngredientId, allowedRecipeIds = null) {
  return evaluateIngredientPlacement(currentIngredients, nextIngredientId, allowedRecipeIds).ok;
}

/**
 * Checks whether a plated dish satisfies a customer's requested recipe ID.
 */
export function isOrderMatch(platedRecipeId, customerOrderRecipeId) {
  if (!platedRecipeId || !customerOrderRecipeId) return false;
  return platedRecipeId === customerOrderRecipeId;
}
