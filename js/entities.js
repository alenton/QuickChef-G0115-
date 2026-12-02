/**
 * QuickChef(G0115) — South Indian Kitchen Arena Entities & Station Layout
 * Defines player chef, copper/stone ingredient stations, central prep counter,
 * compost/trash bin, banana-leaf plating pass, and customer service bays.
 */

import { INGREDIENTS, getRecipesForPool } from './recipes.js';
import {
  distanceBetweenPoints,
  getEntityCenter,
  resolveAABBMovement,
} from './collision.js';

export const ARENA_CONFIG = Object.freeze({
  canvasWidth: 1280,
  canvasHeight: 720,
  floorBounds: {
    x: 110,
    y: 190,
    width: 1060,
    height: 482,
  },
});

export const STATION_TYPES = Object.freeze({
  INGREDIENT_BIN: 'INGREDIENT_BIN',
  PREP_COUNTER: 'PREP_COUNTER',
  STOVE: 'STOVE',
  PLATING_COUNTER: 'PLATING_COUNTER',
  SERVING_COUNTER: 'SERVING_COUNTER',
  TRASH_BIN: 'TRASH_BIN',
});

export function createPlayerChef(x = 618, y = 480, designation = 'Chef Guest') {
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
export function getHeldIngredients(player) {
  if (!player) return [];
  if (Array.isArray(player.heldIngredients) && player.heldIngredients.length > 0) {
    return player.heldIngredients;
  }
  return player.heldIngredientId ? [player.heldIngredientId] : [];
}

export function resolveFacingDirection(dx, dy, fallback = 'down') {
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
export function updatePlayerChef(player, keyboardVec, stations, floorBounds, dt) {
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

export function createStation(config) {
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

export function createPlatedDish(recipeId, x = 0, y = 0) {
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

export function createCustomer({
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
export function createCustomerSpawner(levelConfig, customerSlots = []) {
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
export function createDefaultKitchenLayout(levelConfig) {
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
