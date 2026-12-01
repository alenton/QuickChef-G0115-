/**
 * QuickChef(G0115) — Competing 2D Arena Hazard Pattern Engine
 * Implements structured, readable 2D hazard patterns with three core visible states:
 *   1. TELEGRAPH (warning outline + countdown timer before activation)
 *   2. ACTIVE (slows chef movement, chills/blocks a station briefly, or pushes via mist gust)
 *   3. COOLDOWN (safe fade-out recovery before returning to IDLE)
 */

import { checkHazardCollisions, getEntityCenter } from './collision.js';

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

const HAZARD_DEFAULTS = Object.freeze({
  [HAZARD_TYPES.STEAM_VENT]: {
    shape: 'CIRCLE',
    radius: 50,
    effect: 'SLOW',
    slowMultiplier: 0.45,
    slowDuration: 0.75,
    cooldownDuration: 1.4,
    label: 'STEAM VENT',
  },
  [HAZARD_TYPES.SLIPPERY_FROST]: {
    shape: 'CIRCLE',
    radius: 62,
    effect: 'CHILL_STATION',
    slowMultiplier: 0.52,
    slowDuration: 0.7,
    chillDuration: 2.3,
    cooldownDuration: 1.5,
    label: 'CHILL FROST',
  },
  [HAZARD_TYPES.HOT_PAN_FLARE]: {
    shape: 'CIRCLE',
    radius: 58,
    effect: 'BLOCK_STATION',
    slowMultiplier: 0.48,
    slowDuration: 0.6,
    chillDuration: 2.1,
    pushForce: 155,
    cooldownDuration: 1.5,
    label: 'TAWA FLARE',
  },
  [HAZARD_TYPES.GUST_DRAFT]: {
    shape: 'CORRIDOR',
    radius: 74,
    effect: 'PUSH',
    pushForce: 195,
    cooldownDuration: 1.4,
    label: 'MIST GUST',
  },
});

function buildWalkwayAnchors(bounds) {
  const fx = (t) => bounds.x + bounds.width * t;
  const fy = (t) => bounds.y + bounds.height * t;
  return [
    { id: 'upper_left', x: fx(0.24), y: fy(0.27) },
    { id: 'upper_center', x: fx(0.5), y: fy(0.26) },
    { id: 'upper_right', x: fx(0.76), y: fy(0.27) },
    { id: 'lower_right', x: fx(0.76), y: fy(0.69) },
    { id: 'lower_center', x: fx(0.5), y: fy(0.69) },
    { id: 'lower_left', x: fx(0.24), y: fy(0.69) },
    { id: 'wing_left', x: fx(0.175), y: fy(0.5) },
    { id: 'wing_right', x: fx(0.825), y: fy(0.5) },
  ];
}

function buildGustCorridors(bounds) {
  const fx = (t) => bounds.x + bounds.width * t;
  const fy = (t) => bounds.y + bounds.height * t;
  const horizWidth = Math.max(240, Math.round(bounds.width * 0.64));
  const vertHeight = Math.max(180, Math.round(bounds.height * 0.6));

  return [
    {
      id: 'gust_upper_east',
      x: fx(0.5),
      y: fy(0.265),
      width: horizWidth,
      height: 76,
      pushDirX: 1,
      pushDirY: 0,
      label: 'MIST GUST →',
    },
    {
      id: 'gust_lower_west',
      x: fx(0.5),
      y: fy(0.695),
      width: horizWidth,
      height: 76,
      pushDirX: -1,
      pushDirY: 0,
      label: '← MIST GUST',
    },
    {
      id: 'gust_upper_west',
      x: fx(0.5),
      y: fy(0.265),
      width: horizWidth,
      height: 76,
      pushDirX: -1,
      pushDirY: 0,
      label: '← MIST GUST',
    },
    {
      id: 'gust_lower_east',
      x: fx(0.5),
      y: fy(0.695),
      width: horizWidth,
      height: 76,
      pushDirX: 1,
      pushDirY: 0,
      label: 'MIST GUST →',
    },
    {
      id: 'gust_left_south',
      x: fx(0.175),
      y: fy(0.5),
      width: 82,
      height: vertHeight,
      pushDirX: 0,
      pushDirY: 1,
      label: 'MIST GUST ↓',
    },
    {
      id: 'gust_right_north',
      x: fx(0.825),
      y: fy(0.5),
      width: 82,
      height: vertHeight,
      pushDirX: 0,
      pushDirY: -1,
      label: '↑ MIST GUST',
    },
  ];
}

function createHazardSlot(pattern, index, floorBounds, patternOffset = 0) {
  const meta = HAZARD_DEFAULTS[pattern.type] || HAZARD_DEFAULTS[HAZARD_TYPES.STEAM_VENT];
  const anchors = buildWalkwayAnchors(floorBounds);
  const gusts = buildGustCorridors(floorBounds);
  const anchor = anchors[(index + patternOffset) % anchors.length];
  const gust = gusts[(index + patternOffset) % gusts.length];

  const interval = pattern.interval ?? 8.0;
  const telegraphDuration = pattern.telegraph ?? 1.6;
  const activeDuration = pattern.active ?? 2.4;

  const isGust = pattern.type === HAZARD_TYPES.GUST_DRAFT;

  return {
    id: `hz_${pattern.type}_${index}`,
    type: pattern.type,
    shape: meta.shape,
    label: isGust ? gust.label : meta.label,
    phase: HAZARD_PHASES.IDLE,
    x: isGust ? gust.x : anchor.x,
    y: isGust ? gust.y : anchor.y,
    width: isGust ? gust.width : undefined,
    height: isGust ? gust.height : undefined,
    radius: meta.radius,
    effect: meta.effect,
    slowMultiplier: meta.slowMultiplier ?? 1,
    slowDuration: meta.slowDuration ?? 0,
    chillDuration: meta.chillDuration ?? Math.min(2.2, activeDuration),
    pushDirX: isGust ? gust.pushDirX : 0,
    pushDirY: isGust ? gust.pushDirY : 0,
    pushForce: meta.pushForce ?? 0,
    interval,
    telegraphDuration,
    activeDuration,
    cooldownDuration: meta.cooldownDuration ?? 1.4,
    phaseTimer: Math.max(0.9, interval * (0.35 + index * 0.25) + patternOffset * 0.7),
    cursor: index + patternOffset,
    targetStationId: null,
    hasImpactedThisCycle: false,
    didTriggerStationEffect: false,
    bounds: {
      x: floorBounds.x,
      y: floorBounds.y,
      width: floorBounds.width,
      height: floorBounds.height,
    },
  };
}

function isNearOtherHazard(candidateX, candidateY, selfHazard, allHazards) {
  return allHazards.some((other) => {
    if (!other || other.id === selfHazard.id) return false;
    if (other.phase === HAZARD_PHASES.IDLE) return false;
    return Math.hypot(other.x - candidateX, other.y - candidateY) < 115;
  });
}

function selectStationTarget(hazard, stations, allHazards) {
  if (!Array.isArray(stations) || stations.length === 0) return null;

  const busyStationIds = new Set(
    allHazards
      .filter(
        (h) =>
          h &&
          h.id !== hazard.id &&
          h.targetStationId &&
          (h.phase === HAZARD_PHASES.TELEGRAPH || h.phase === HAZARD_PHASES.ACTIVE)
      )
      .map((h) => h.targetStationId)
  );

  const desiredTypes =
    hazard.type === HAZARD_TYPES.HOT_PAN_FLARE
      ? ['STOVE']
      : ['INGREDIENT_BIN', 'STOVE', 'PREP_COUNTER'];

  let candidates = stations.filter(
    (st) =>
      st &&
      st.activeInLevel !== false &&
      desiredTypes.includes(st.type) &&
      !busyStationIds.has(st.id) &&
      !(st.blockedTimer > 0)
  );

  // Prefer ingredient bins & stoves over the sole prep counter so crafting stays flowing
  if (hazard.type === HAZARD_TYPES.SLIPPERY_FROST) {
    const preferred = candidates.filter(
      (st) => st.type === 'INGREDIENT_BIN' || st.type === 'STOVE'
    );
    if (preferred.length > 0) {
      candidates = preferred;
    }
  }

  if (candidates.length === 0) return null;
  const pickIndex = hazard.cursor % candidates.length;
  return candidates[pickIndex];
}

function relocateHazard(hazard, player, allHazards, stations) {
  hazard.cursor = (hazard.cursor || 0) + 1;
  hazard.targetStationId = null;

  if (hazard.type === HAZARD_TYPES.GUST_DRAFT) {
    const corridors = buildGustCorridors(hazard.bounds);
    const playerCenter = player ? getEntityCenter(player) : null;
    let chosen = corridors[hazard.cursor % corridors.length];

    // Prefer a gust lane not duplicating another currently busy gust lane
    for (let offset = 0; offset < corridors.length; offset += 1) {
      const candidate = corridors[(hazard.cursor + offset) % corridors.length];
      const occupied = allHazards.some(
        (other) =>
          other.id !== hazard.id &&
          other.phase !== HAZARD_PHASES.IDLE &&
          other.type === HAZARD_TYPES.GUST_DRAFT &&
          Math.abs(other.x - candidate.x) < 30 &&
          Math.abs(other.y - candidate.y) < 30
      );
      if (!occupied) {
        chosen = candidate;
        break;
      }
    }

    // Avoid spawning immediately under the player if another clear lane exists
    if (playerCenter && Math.abs(playerCenter.y - chosen.y) < 34 && corridors.length > 1) {
      const alt = corridors[(hazard.cursor + 1) % corridors.length];
      if (!isNearOtherHazard(alt.x, alt.y, hazard, allHazards)) {
        chosen = alt;
      }
    }

    hazard.x = chosen.x;
    hazard.y = chosen.y;
    hazard.width = chosen.width;
    hazard.height = chosen.height;
    hazard.pushDirX = chosen.pushDirX;
    hazard.pushDirY = chosen.pushDirY;
    hazard.label = chosen.label;
    return;
  }

  if (
    hazard.type === HAZARD_TYPES.SLIPPERY_FROST ||
    hazard.type === HAZARD_TYPES.HOT_PAN_FLARE
  ) {
    const targetStation = selectStationTarget(hazard, stations, allHazards);
    if (targetStation) {
      hazard.targetStationId = targetStation.id;
      hazard.x = targetStation.x + targetStation.width * 0.5;
      hazard.y = targetStation.y + targetStation.height * 0.5;
      return;
    }
  }

  const anchors = buildWalkwayAnchors(hazard.bounds);
  const playerCenter = player ? getEntityCenter(player) : null;
  let chosen = anchors[hazard.cursor % anchors.length];

  for (let offset = 0; offset < anchors.length; offset += 1) {
    const candidate = anchors[(hazard.cursor + offset) % anchors.length];
    const farFromPlayer =
      !playerCenter || Math.hypot(candidate.x - playerCenter.x, candidate.y - playerCenter.y) > 95;
    if (!isNearOtherHazard(candidate.x, candidate.y, hazard, allHazards) && farFromPlayer) {
      chosen = candidate;
      break;
    }
  }

  hazard.x = chosen.x;
  hazard.y = chosen.y;
}

export function createHazardEngine(hazardPatterns = [], floorBounds, stations = []) {
  let hazards = [];
  let trackedStations = Array.isArray(stations) ? stations : [];

  function reset(patterns = [], bounds = floorBounds, stationList = trackedStations) {
    hazards = [];
    trackedStations = Array.isArray(stationList) ? stationList : [];
    if (!Array.isArray(patterns) || !bounds) return hazards;
    patterns.forEach((pattern, pIdx) => {
      const count = Math.max(1, pattern.count || 1);
      for (let i = 0; i < count; i += 1) {
        hazards.push(createHazardSlot(pattern, i, bounds, pIdx));
      }
    });
    return hazards;
  }

  reset(hazardPatterns, floorBounds, trackedStations);

  function computePlayerEffect(hazard, player) {
    if (hazard.type === HAZARD_TYPES.GUST_DRAFT) {
      return {
        kind: 'HAZARD_EFFECT',
        effect: 'PUSH',
        pushVx: hazard.pushDirX * hazard.pushForce,
        pushVy: hazard.pushDirY * hazard.pushForce,
        hazard,
      };
    }

    if (hazard.type === HAZARD_TYPES.HOT_PAN_FLARE) {
      const center = player ? getEntityCenter(player) : { x: hazard.x, y: hazard.y };
      const dx = center.x - hazard.x;
      const dy = center.y - hazard.y;
      const len = Math.hypot(dx, dy) || 1;
      return {
        kind: 'HAZARD_EFFECT',
        effect: 'FLARE_PUSH_SLOW',
        pushVx: (dx / len) * (hazard.pushForce || 140),
        pushVy: (dy / len) * (hazard.pushForce || 140),
        slowMultiplier: hazard.slowMultiplier,
        slowDuration: hazard.slowDuration,
        hazard,
      };
    }

    return {
      kind: 'HAZARD_EFFECT',
      effect: 'SLOW',
      slowMultiplier: hazard.slowMultiplier,
      slowDuration: hazard.slowDuration,
      hazard,
    };
  }

  function advanceHazardState(hazard, dt, player, events) {
    hazard.phaseTimer -= dt;
    let guard = 0;

    while (hazard.phaseTimer <= 0 && guard < 6) {
      guard += 1;
      const overshoot = -hazard.phaseTimer;

      if (hazard.phase === HAZARD_PHASES.IDLE) {
        relocateHazard(hazard, player, hazards, trackedStations);
        hazard.phase = HAZARD_PHASES.TELEGRAPH;
        hazard.phaseTimer = Math.max(0.05, hazard.telegraphDuration) - overshoot;
        hazard.hasImpactedThisCycle = false;
        hazard.didTriggerStationEffect = false;
        events.push({ kind: 'TELEGRAPH_START', hazard });
      } else if (hazard.phase === HAZARD_PHASES.TELEGRAPH) {
        hazard.phase = HAZARD_PHASES.ACTIVE;
        hazard.phaseTimer = Math.max(0.05, hazard.activeDuration) - overshoot;
        events.push({ kind: 'ACTIVE_START', hazard });

        if (hazard.targetStationId && !hazard.didTriggerStationEffect) {
          const station = trackedStations.find((s) => s.id === hazard.targetStationId);
          if (station) {
            const blockKind =
              hazard.type === HAZARD_TYPES.SLIPPERY_FROST ? 'CHILL' : 'FLARE';
            const duration = Math.min(
              hazard.activeDuration,
              hazard.chillDuration ?? 2.2
            );
            station.blockedTimer = Math.max(station.blockedTimer || 0, duration);
            station.blockedKind = blockKind;
            if (blockKind === 'CHILL') {
              station.chilledTimer = Math.max(station.chilledTimer || 0, duration);
            }
            hazard.didTriggerStationEffect = true;
            events.push({
              kind: 'STATION_BLOCKED',
              blockKind,
              duration,
              hazard,
              station,
            });
          }
        }
      } else if (hazard.phase === HAZARD_PHASES.ACTIVE) {
        hazard.phase = HAZARD_PHASES.COOLDOWN;
        hazard.phaseTimer = Math.max(0.05, hazard.cooldownDuration) - overshoot;
        events.push({ kind: 'COOLDOWN_START', hazard });
      } else {
        hazard.phase = HAZARD_PHASES.IDLE;
        hazard.targetStationId = null;
        hazard.phaseTimer =
          Math.max(
            1.8,
            hazard.interval - hazard.telegraphDuration - hazard.cooldownDuration
          ) - overshoot;
      }
    }
  }

  function update(dt, player) {
    const events = [];
    const safeDt = Math.max(0, dt || 0);

    for (const hazard of hazards) {
      advanceHazardState(hazard, safeDt, player, events);
    }

    if (player) {
      const hits = checkHazardCollisions(player, hazards);
      for (const hit of hits) {
        events.push(computePlayerEffect(hit, player));
        if (!hit.hasImpactedThisCycle) {
          hit.hasImpactedThisCycle = true;
          events.push({ kind: 'PLAYER_IMPACT', effect: hit.effect, hazard: hit });
        }
      }
    }

    return events;
  }

  return {
    reset,
    update,
    setStations: (stationList) => {
      trackedStations = Array.isArray(stationList) ? stationList : [];
    },
    getHazards: () => hazards,
    getActiveHazards: () => hazards.filter((h) => h.phase === HAZARD_PHASES.ACTIVE),
    getTelegraphHazards: () => hazards.filter((h) => h.phase === HAZARD_PHASES.TELEGRAPH),
  };
}
