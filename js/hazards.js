/**
 * QuickChef(G0115) — Structured 2D Arena Hazard Pattern Engine
 * Implements structured, readable spatial hazard patterns with explicit:
 *   1. TELEGRAPH warning (visual outline, countdown ring/timer, wind/station preview)
 *   2. ACTIVE hazard (movement slow, brief station chill/block, or directional mist gust push)
 *   3. COOLDOWN recovery state
 */

import {
  checkHazardCollisions,
  circleRectOverlap,
  rectsOverlap,
} from './collision.js';

export const HAZARD_PHASES = Object.freeze({
  IDLE: 'IDLE',
  TELEGRAPH: 'TELEGRAPH',
  ACTIVE: 'ACTIVE',
  COOLDOWN: 'COOLDOWN',
});

export const HAZARD_TYPES = Object.freeze({
  STEAM_VENT: 'STEAM_VENT',
  SLIPPERY_FROST: 'SLIPPERY_FROST',
  HOT_PAN_FLARE: 'HOT_PAN_FLARE',
  GUST_DRAFT: 'GUST_DRAFT',
});

export const HAZARD_EFFECTS = Object.freeze({
  SLOW: 'SLOW',
  CHILL_STATION: 'CHILL_STATION',
  PUSH: 'PUSH',
});

export const HAZARD_DEFAULTS = Object.freeze({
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

export function createHazardEngine(hazardPatterns = [], floorBounds, stations = []) {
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
