/**
 * QuickChef(G0115) — 12-Level Mountain Lodge South Indian Campaign Configuration
 * Each level defines customer targets, timers, South Indian recipe pools, and hazard patterns.
 */

export const TOTAL_LEVELS = 12;

export const LEVELS = Object.freeze([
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
    headChefIntro: 'Tutorial Shift! Follow my glowing highlights: pick two ingredients, combine at the Prep Counter, and serve both guests on banana leaves!',
  },
  {
    level: 2,
    name: 'Misty Pass & Hot-Stone Rush',
    customerCount: 5,
    maxConcurrentCustomers: 2,
    timerSeconds: 105,
    customerPatienceSeconds: 42,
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
    headChefIntro: 'Read the rhythm, Chef! Alpine Mist Gusts sweep alternating aisles while timed Hot-Stone Tiles heat the crossroads — adapt your lane while plating Coconut Dosa & Idli Sambar!',
  },
  {
    level: 3,
    name: 'Pine Ridge Tiffin Hour',
    customerCount: 6,
    maxConcurrentCustomers: 2,
    timerSeconds: 105,
    customerPatienceSeconds: 38,
    recipePool: ['idli_sambar', 'ghee_rava_upma', 'coconut_dosa'],
    hazardPatterns: [
      { type: 'STEAM_VENT', interval: 8.5, telegraph: 1.7, active: 2.5, count: 1 },
      { type: 'SLIPPERY_FROST', interval: 11.0, telegraph: 1.6, active: 4.0, count: 1 },
    ],
    targetScore: 850,
    headChefIntro: 'Hikers crave Ghee Rava Upma! Mind the frost patches near the copper and stone pantry bins.',
  },
  {
    level: 4,
    name: 'Masala Dosa Hearth',
    customerCount: 6,
    maxConcurrentCustomers: 3,
    timerSeconds: 110,
    customerPatienceSeconds: 36,
    recipePool: ['masala_dosa', 'coconut_dosa', 'filter_kaapi'],
    hazardPatterns: [
      { type: 'SLIPPERY_FROST', interval: 9.0, telegraph: 1.5, active: 4.2, count: 1 },
      { type: 'HOT_PAN_FLARE', interval: 10.5, telegraph: 1.8, active: 2.2, count: 1 },
    ],
    targetScore: 1050,
    headChefIntro: 'Three-ingredient Crispy Masala Dosa joins the banana-leaf menu! Combine Batter, Potato Masala, and Chutney.',
  },
  {
    level: 5,
    name: 'Gondola Tiffin Rush',
    customerCount: 7,
    maxConcurrentCustomers: 3,
    timerSeconds: 115,
    customerPatienceSeconds: 35,
    recipePool: ['masala_dosa', 'rava_masala_dosa', 'idli_sambar'],
    hazardPatterns: [
      { type: 'STEAM_VENT', interval: 7.5, telegraph: 1.5, active: 2.4, count: 2 },
      { type: 'GUST_DRAFT', interval: 11.5, telegraph: 1.8, active: 2.6, count: 1 },
    ],
    targetScore: 1300,
    headChefIntro: 'Gondola crowd incoming! Swap Batter for Roasted Rava to crisp up Rava Masala Dosas fast.',
  },
  {
    level: 6,
    name: 'Snowstorm Ghee Roast',
    customerCount: 8,
    maxConcurrentCustomers: 3,
    timerSeconds: 120,
    customerPatienceSeconds: 34,
    recipePool: ['ghee_roast_thali', 'idli_sambar', 'ghee_rava_upma'],
    hazardPatterns: [
      { type: 'GUST_DRAFT', interval: 9.5, telegraph: 1.6, active: 2.8, count: 1 },
      { type: 'SLIPPERY_FROST', interval: 8.5, telegraph: 1.4, active: 4.0, count: 2 },
    ],
    targetScore: 1550,
    headChefIntro: 'Blizzard outside! Warm guests up with Ghee Roast Sambar — Batter, Golden Ghee, and Tamarind Sambar.',
  },
  {
    level: 7,
    name: 'Sous Chef Sweet Kesari',
    customerCount: 8,
    maxConcurrentCustomers: 3,
    timerSeconds: 120,
    customerPatienceSeconds: 32,
    recipePool: ['rava_kesari', 'masala_dosa', 'filter_kaapi'],
    hazardPatterns: [
      { type: 'HOT_PAN_FLARE', interval: 8.0, telegraph: 1.5, active: 2.4, count: 2 },
      { type: 'STEAM_VENT', interval: 8.8, telegraph: 1.5, active: 2.3, count: 2 },
    ],
    targetScore: 1750,
    headChefIntro: 'Welcome to Sous Chef tier! Plate Saffron Rava Kesari using Rava, Desi Ghee, and Frothed Milk.',
  },
  {
    level: 8,
    name: 'Alpine Udupi Express',
    customerCount: 9,
    maxConcurrentCustomers: 3,
    timerSeconds: 125,
    customerPatienceSeconds: 31,
    recipePool: ['masala_dosa', 'ghee_roast_thali', 'rava_kesari'],
    hazardPatterns: [
      { type: 'STEAM_VENT', interval: 7.2, telegraph: 1.4, active: 2.5, count: 2 },
      { type: 'GUST_DRAFT', interval: 9.0, telegraph: 1.5, active: 2.6, count: 1 },
      { type: 'SLIPPERY_FROST', interval: 10.0, telegraph: 1.4, active: 3.8, count: 1 },
    ],
    targetScore: 2050,
    headChefIntro: 'Full 3-ingredient tiffin frenzy! Chain banana-leaf deliveries to build fiery combos.',
  },
  {
    level: 9,
    name: 'Aurora Terrace Darshini',
    customerCount: 10,
    maxConcurrentCustomers: 4,
    timerSeconds: 130,
    customerPatienceSeconds: 30,
    recipePool: ['rava_masala_dosa', 'ghee_roast_thali', 'rava_kesari', 'idli_sambar'],
    hazardPatterns: [
      { type: 'HOT_PAN_FLARE', interval: 7.4, telegraph: 1.35, active: 2.4, count: 2 },
      { type: 'SLIPPERY_FROST', interval: 8.0, telegraph: 1.35, active: 4.0, count: 2 },
    ],
    targetScore: 2350,
    headChefIntro: 'All four banana-leaf service bays are open under the alpine glow! Keep your footing on the frost.',
  },
  {
    level: 10,
    name: 'Summit Chettinad Kitchen',
    customerCount: 11,
    maxConcurrentCustomers: 4,
    timerSeconds: 130,
    customerPatienceSeconds: 28,
    recipePool: ['ghee_roast_thali', 'masala_dosa', 'rava_masala_dosa', 'filter_kaapi'],
    hazardPatterns: [
      { type: 'STEAM_VENT', interval: 6.5, telegraph: 1.3, active: 2.5, count: 2 },
      { type: 'HOT_PAN_FLARE', interval: 7.5, telegraph: 1.3, active: 2.3, count: 2 },
      { type: 'GUST_DRAFT', interval: 8.5, telegraph: 1.4, active: 2.6, count: 1 },
    ],
    targetScore: 2650,
    headChefIntro: 'Double tawa flares and mountain gusts! Route cleanly between the copper pantry and prep counter.',
  },
  {
    level: 11,
    name: 'Glacier Dakshin Gala',
    customerCount: 12,
    maxConcurrentCustomers: 4,
    timerSeconds: 135,
    customerPatienceSeconds: 27,
    recipePool: ['masala_dosa', 'rava_masala_dosa', 'ghee_roast_thali', 'rava_kesari'],
    hazardPatterns: [
      { type: 'STEAM_VENT', interval: 6.0, telegraph: 1.25, active: 2.5, count: 3 },
      { type: 'SLIPPERY_FROST', interval: 7.2, telegraph: 1.25, active: 4.0, count: 2 },
      { type: 'HOT_PAN_FLARE', interval: 7.8, telegraph: 1.25, active: 2.4, count: 2 },
    ],
    targetScore: 3050,
    headChefIntro: 'Pure 3-ingredient South Indian mastery! Every gourmet banana-leaf feast is on the board.',
  },
  {
    level: 12,
    name: 'Grand Banana-Leaf Sadya',
    customerCount: 14,
    maxConcurrentCustomers: 4,
    timerSeconds: 145,
    customerPatienceSeconds: 26,
    recipePool: [
      'masala_dosa',
      'rava_masala_dosa',
      'ghee_roast_thali',
      'rava_kesari',
      'idli_sambar',
      'filter_kaapi',
    ],
    hazardPatterns: [
      { type: 'STEAM_VENT', interval: 5.5, telegraph: 1.2, active: 2.5, count: 3 },
      { type: 'SLIPPERY_FROST', interval: 6.8, telegraph: 1.2, active: 4.2, count: 2 },
      { type: 'HOT_PAN_FLARE', interval: 7.0, telegraph: 1.2, active: 2.4, count: 2 },
      { type: 'GUST_DRAFT', interval: 8.0, telegraph: 1.3, active: 2.7, count: 2 },
    ],
    targetScore: 3600,
    headChefIntro: 'The Grand Alpine Banana-Leaf Sadya! Prove you are the supreme South Indian QuickChef!',
  },
]);

export function isValidLevel(levelNumber) {
  const num = Number(levelNumber);
  return Number.isInteger(num) && num >= 1 && num <= TOTAL_LEVELS;
}

export function getLevelConfig(levelNumber) {
  const num = Number.parseInt(levelNumber, 10);
  if (!Number.isFinite(num)) return LEVELS[0];
  const clamped = Math.max(1, Math.min(TOTAL_LEVELS, num));
  return LEVELS[clamped - 1];
}
