/**
 * QuickChef(G0115) — 2D Sprite AABB Collision & Station Interaction Zone Engine
 * Pure spatial geometry helpers with zero rendering side effects.
 */

export const DEFAULT_INTERACT_PADDING = 26;
const CORNER_SLIDE_THRESHOLD = 10;

export function rectsOverlap(a, b) {
  if (!a || !b) return false;
  return (
    a.x < b.x + b.width &&
    a.x + a.width > b.x &&
    a.y < b.y + b.height &&
    a.y + a.height > b.y
  );
}

export function expandRect(rect, padding = 0) {
  if (!rect) return null;
  return {
    x: rect.x - padding,
    y: rect.y - padding,
    width: rect.width + padding * 2,
    height: rect.height + padding * 2,
  };
}

export function getEntityCenter(entity) {
  return {
    x: entity.x + (entity.width || 0) * 0.5,
    y: entity.y + (entity.height || 0) * 0.5,
  };
}

export function distanceBetweenPoints(x1, y1, x2, y2) {
  return Math.hypot(x2 - x1, y2 - y1);
}

/**
 * Shortest Euclidean distance from point (px, py) to rectangle boundary (0 if inside).
 */
export function distancePointToRect(px, py, rect) {
  if (!rect) return Infinity;
  const nearestX = Math.max(rect.x, Math.min(px, rect.x + rect.width));
  const nearestY = Math.max(rect.y, Math.min(py, rect.y + rect.height));
  return Math.hypot(px - nearestX, py - nearestY);
}

export function circleRectOverlap(circle, rect) {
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
export function getStationInteractionZone(station, fallbackPadding = DEFAULT_INTERACT_PADDING) {
  if (!station) return null;
  const pad = station.interactionPadding ?? fallbackPadding;
  return expandRect(station, pad);
}

/**
 * Checks whether an entity overlaps a station's interaction hitbox or radius.
 */
export function withinProximityRadius(entityA, entityB, radius = 84) {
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
export function resolveAABBMovement(entity, dx, dy, solidRects = [], bounds = null) {
  if (!entity) return { x: 0, y: 0 };
  const maxStep = Math.max(8, Math.min(entity.width || 44, entity.height || 44) * 0.35);
  const travel = Math.max(Math.abs(dx), Math.abs(dy));
  const substeps = Math.max(1, Math.ceil(travel / maxStep));
  const stepX = dx / substeps;
  const stepY = dy / substeps;

  for (let i = 0; i < substeps; i += 1) {
    resolveSingleStepAABB(entity, stepX, stepY, solidRects, bounds);
  }

  return { x: entity.x, y: entity.y };
}

/**
 * Finds a station hit by world coordinates (x, y) within an optional padding margin.
 */
export function findStationAtPoint(worldX, worldY, stations = [], padding = 10) {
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

/**
 * Computes the nearest unobstructed standing center point adjacent to a station
 * so click-to-station navigation brings the chef cleanly within interaction range.
 */
export function computeStationApproachPoint(player, station, solidStations = [], bounds = null) {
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
  let bestPoint = null;
  let bestDist = Infinity;

  for (const pt of candidates) {
    const testRect = {
      x: pt.x - pw * 0.5,
      y: pt.y - ph * 0.5,
      width: pw,
      height: ph,
    };

    if (!canOccupy(testRect, solidStations, bounds)) continue;

    const d = distanceBetweenPoints(pCenter.x, pCenter.y, pt.x, pt.y);
    if (d < bestDist) {
      bestDist = d;
      bestPoint = pt;
    }
  }

  return bestPoint;
}

/**
 * Finds the nearest interactable station whose 2D proximity hitbox overlaps the player,
 * ranking by edge distance with a subtle facing-alignment tie-breaker.
 */
export function findNearestInteractable(player, stations = [], fallbackPadding = DEFAULT_INTERACT_PADDING) {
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
 * Supports both circular hazards (vents, frost patches, flares) and directional corridor lanes.
 */
export function checkHazardCollisions(player, hazards = []) {
  if (!player || !Array.isArray(hazards)) return [];
  const hits = [];

  for (const hazard of hazards) {
    if (!hazard || hazard.phase !== 'ACTIVE') continue;
    if (
      hazard.shape === 'CORRIDOR' &&
      typeof hazard.width === 'number' &&
      typeof hazard.height === 'number'
    ) {
      const corridorRect = {
        x: hazard.x - hazard.width * 0.5,
        y: hazard.y - hazard.height * 0.5,
        width: hazard.width,
        height: hazard.height,
      };
      if (rectsOverlap(player, corridorRect)) {
        hits.push(hazard);
      }
    } else if (typeof hazard.radius === 'number') {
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
